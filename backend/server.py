from dotenv import load_dotenv
from pathlib import Path
import os

ROOT_DIR = Path(__file__).resolve().parent
APP_ROOT = ROOT_DIR.parent
FRONTEND_BUILD_DIR = APP_ROOT / "frontend" / "build"
FRONTEND_BUILD_DIR_RESOLVED = FRONTEND_BUILD_DIR.resolve()
load_dotenv(ROOT_DIR / '.env')
MEMORY_DIR = Path(os.environ.get("APP_MEMORY_DIR", str(APP_ROOT / "memory"))).resolve()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, File, UploadFile, Depends, Query as QueryParam
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import logging
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Dict, Any
import uuid
import io
from openpyxl import Workbook, load_workbook
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.units import inch, mm
from reportlab.platypus import SimpleDocTemplate, Table as RLTable, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ.get("JWT_SECRET")
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "priyansh@iiti.ac.in")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "07662404040")

# ── Auth Helpers ──
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(hours=12), "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])}, {"password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def require_admin(user: dict):
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")

# ── PDF Helper ──
LOGO_URL = "https://customer-assets.emergentagent.com/job_research-teach/artifacts/o2tn65l6_Untitled-6.png"

def download_logo():
    """Download logo once for PDF use. Preserve aspect ratio."""
    try:
        import requests as req
        from PIL import Image as PILImage
        r = req.get(LOGO_URL, timeout=10)
        if r.status_code == 200:
            img_bytes = io.BytesIO(r.content)
            pil_img = PILImage.open(io.BytesIO(r.content))
            w, h = pil_img.size
            return img_bytes, w, h
    except Exception:
        pass
    return None, 0, 0

_logo_cache = None
_logo_dims = (0, 0)

def get_logo():
    global _logo_cache, _logo_dims
    if _logo_cache is None:
        _logo_cache, w, h = download_logo()
        _logo_dims = (w, h)
    if _logo_cache:
        _logo_cache.seek(0)
    return _logo_cache, _logo_dims

def build_pdf_table(title: str, headers: list, rows: list, landscape_mode=False, subtitle=""):
    buf = io.BytesIO()
    page = landscape(A4) if landscape_mode else A4
    doc = SimpleDocTemplate(buf, pagesize=page, topMargin=25, bottomMargin=25, leftMargin=30, rightMargin=30)
    styles = getSampleStyleSheet()
    elements = []

    # Header with logo
    from reportlab.platypus import Image as RLImage
    logo, dims = get_logo()
    header_data = []
    if logo:
        # Preserve aspect ratio: scale to 36px height
        target_h = 36
        orig_w, orig_h = dims if dims[1] > 0 else (1, 1)
        target_w = target_h * orig_w / orig_h
        logo_img = RLImage(logo, width=target_w, height=target_h)
        header_data = [[logo_img, Paragraph(f"<b>{title}</b><br/><font size=8 color='#64748B'>{subtitle or 'Dr. Priyansh Singh | IIT Indore'}</font>",
            ParagraphStyle('Header', fontName='Helvetica-Bold', fontSize=12, leading=16))]]
    else:
        header_data = [["", Paragraph(f"<b>{title}</b><br/><font size=8 color='#64748B'>{subtitle or 'Dr. Priyansh Singh | IIT Indore'}</font>",
            ParagraphStyle('Header', fontName='Helvetica-Bold', fontSize=12, leading=16))]]

    header_table = RLTable(header_data, colWidths=[60, page[0] - 120])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    elements.append(header_table)
    elements.append(Spacer(1, 8))

    # Separator line
    from reportlab.platypus import HRFlowable
    elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#0F172A')))
    elements.append(Spacer(1, 10))

    # Data table
    data = [headers] + rows
    t = RLTable(data, repeatRows=1)
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0F172A')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 8),
        ('FONTSIZE', (0, 1), (-1, -1), 7),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#CBD5E1')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8FAFC')]),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    elements.append(t)

    # Footer
    elements.append(Spacer(1, 12))
    footer_style = ParagraphStyle('Footer', fontSize=6, textColor=colors.HexColor('#94A3B8'), alignment=1)
    elements.append(Paragraph(f"Created by Prof Priyansh Singh (priyansh@iiti.ac.in) | Generated {datetime.now(timezone.utc).strftime('%d %b %Y %H:%M UTC')}", footer_style))

    doc.build(elements)
    buf.seek(0)
    return buf

# ── Pydantic Models ──
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str
    department: Optional[str] = ""
    designation: Optional[str] = ""

class UserUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    department: Optional[str] = None
    designation: Optional[str] = None
    password: Optional[str] = None

class ClassCreate(BaseModel):
    name: str
    code: str
    semester: str
    year: int
    description: Optional[str] = ""
    archived: bool = False

class StudentCreate(BaseModel):
    name: str
    email: EmailStr
    roll_number: str
    program: str

class AttendanceRecord(BaseModel):
    student_id: str
    date: str
    status: str

class MarksRecord(BaseModel):
    student_id: str
    component: str
    max_marks: float
    obtained_marks: float

class TAPermission(BaseModel):
    ta_user_id: str
    can_edit_attendance: bool = True
    can_edit_marks: bool = True
    view_only: bool = False

class GrantCreate(BaseModel):
    title: str
    funding_agency: str
    amount: float
    status: str = "Draft"
    pi_name: str = ""
    co_pis: Optional[str] = ""
    start_date: Optional[str] = ""
    end_date: Optional[str] = ""
    description: Optional[str] = ""

class ResearchStudentCreate(BaseModel):
    name: str
    email: Optional[str] = ""
    program: str
    thesis_title: Optional[str] = ""
    research_area: Optional[str] = ""
    supervisor: Optional[str] = ""
    co_supervisor: Optional[str] = ""
    enrollment_date: Optional[str] = ""
    expected_completion: Optional[str] = ""
    completion_date: Optional[str] = ""
    roll_number: Optional[str] = ""
    funding_source: Optional[str] = ""
    status: str = "Active"
    visible_on_website: bool = True

class MilestoneCreate(BaseModel):
    student_id: str
    title: str
    deadline: Optional[str] = ""
    status: str = "Pending"
    notes: Optional[str] = ""

class MeetingCreate(BaseModel):
    student_id: str
    date: str
    notes: str
    action_items: Optional[str] = ""

class PublicationCreate(BaseModel):
    title: str
    journal_conference: str
    authors: str
    year: int
    category: str = "Journal"
    status: str = "Draft"
    doi: Optional[str] = ""
    volume: Optional[str] = ""
    pages: Optional[str] = ""
    publisher: Optional[str] = ""
    abstract: Optional[str] = ""
    student_id: Optional[str] = ""
    visible_on_website: bool = True

class ConsultancyCreate(BaseModel):
    project_title: str
    objective: Optional[str] = ""
    methodology: Optional[str] = ""
    industry_type: Optional[str] = ""
    client_name: str
    client_address: Optional[str] = ""
    client_email: Optional[str] = ""
    client_gst: Optional[str] = ""
    po_number: Optional[str] = ""
    nature: str = "R&D&T"
    pi_name: str = ""
    pi_employee_id: Optional[str] = ""
    co_pis: Optional[str] = ""
    duration: Optional[str] = ""
    start_date: Optional[str] = ""
    end_date: Optional[str] = ""
    status: str = "Active"

class ConsultancyCostingUpdate(BaseModel):
    cf_pi: float = 0
    cf_copi1: float = 0
    cf_copi2: float = 0
    cf_outside_expert: float = 0
    pss: float = 0
    pss_details: Optional[str] = ""
    oe: float = 0
    ce: float = 0
    overhead_percent: float = 20
    cnl: float = 0
    gst_percent: float = 18

class ConsultancyPaymentCreate(BaseModel):
    consultancy_id: str
    amount: float
    date: str
    invoice_number: Optional[str] = ""
    status: str = "Pending"
    notes: Optional[str] = ""

class BudgetHeadCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    source: Optional[str] = ""

class FundAllocationCreate(BaseModel):
    head_id: str
    amount: float
    source: str
    date: str
    notes: Optional[str] = ""

class ExpenditureCreate(BaseModel):
    head_id: str
    amount: float
    date: str
    description: str
    reference_number: Optional[str] = ""
    vendor: Optional[str] = ""
    notes: Optional[str] = ""
    consultancy_id: Optional[str] = ""
    grant_id: Optional[str] = ""

# ── New Models for Website Content ──
class NewsCreate(BaseModel):
    title: str
    content: str
    category: str = "news"
    date: Optional[str] = ""
    link: Optional[str] = ""
    pinned: bool = False

class TalkCreate(BaseModel):
    title: str
    event: str
    date: str
    location: Optional[str] = ""
    description: Optional[str] = ""
    link: Optional[str] = ""

class ResponsibilityCreate(BaseModel):
    title: str
    organization: Optional[str] = ""
    period: Optional[str] = ""
    description: Optional[str] = ""
    current: bool = True

class ActivityCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    date: Optional[str] = ""
    category: str = "Other"

class GalleryItemCreate(BaseModel):
    title: str
    image_url: Optional[str] = ""
    caption: Optional[str] = ""
    category: Optional[str] = ""

class GrantHeadCreate(BaseModel):
    grant_id: str
    name: str
    allocated: float = 0

class ClassComponentCreate(BaseModel):
    class_id: str
    name: str
    weightage: float
    max_marks: float

# ═══════════════════════════════════════════
# AUTH ENDPOINTS
# ═══════════════════════════════════════════
@api_router.post("/auth/login")
async def login(req: LoginRequest, response: Response):
    email = req.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=43200, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return {"email": user["email"], "name": user["name"], "role": user["role"], "_id": user_id, "department": user.get("department", ""), "designation": user.get("designation", "")}

@api_router.post("/auth/logout")
async def logout(response: Response, current_user: dict = Depends(get_current_user)):
    response.delete_cookie("access_token")
    response.delete_cookie("refresh_token")
    return {"message": "Logged out"}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

# ═══════════════════════════════════════════
# USER MANAGEMENT (Admin Only)
# ═══════════════════════════════════════════
@api_router.post("/users")
async def create_user(data: UserCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    email = data.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already exists")
    doc = {
        "email": email, "password_hash": hash_password(data.password),
        "name": data.name, "role": data.role,
        "department": data.department, "designation": data.designation,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.users.insert_one(doc)
    return {"id": str(result.inserted_id), "email": email, "name": data.name, "role": data.role}

@api_router.get("/users")
async def get_users(role: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if role:
        query["role"] = role
    users = []
    async for u in db.users.find(query, {"password_hash": 0}):
        u["_id"] = str(u["_id"])
        users.append(u)
    return users

@api_router.put("/users/{user_id}")
async def update_user(user_id: str, data: UserUpdate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    update = {}
    if data.name is not None:
        update["name"] = data.name
    if data.role is not None:
        update["role"] = data.role
    if data.department is not None:
        update["department"] = data.department
    if data.designation is not None:
        update["designation"] = data.designation
    if data.password is not None:
        update["password_hash"] = hash_password(data.password)
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": update})
    return {"message": "User updated"}

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    if user_id == current_user["_id"]:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    await db.users.delete_one({"_id": ObjectId(user_id)})
    return {"message": "User deleted"}

# ═══════════════════════════════════════════
# TEACHING MODULE
# ═══════════════════════════════════════════
@api_router.post("/classes")
async def create_class(data: ClassCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin"]:
        raise HTTPException(status_code=403, detail="Only admin can create classes")
    doc = {
        "id": str(uuid.uuid4()), "name": data.name, "code": data.code,
        "semester": data.semester, "year": data.year, "description": data.description,
        "professor_id": current_user["_id"], "ta_permissions": [],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.classes.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/classes")
async def get_classes(current_user: dict = Depends(get_current_user)):
    query = {}
    if current_user["role"] == "ta":
        query = {"ta_permissions.ta_user_id": current_user["_id"]}
    return await db.classes.find(query, {"_id": 0}).to_list(1000)

@api_router.get("/classes/{class_id}")
async def get_class(class_id: str, current_user: dict = Depends(get_current_user)):
    c = await db.classes.find_one({"id": class_id}, {"_id": 0})
    if not c:
        raise HTTPException(status_code=404, detail="Class not found")
    return c

@api_router.delete("/classes/{class_id}")
async def delete_class(class_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.classes.delete_one({"id": class_id})
    await db.students.delete_many({"class_id": class_id})
    await db.attendance.delete_many({"class_id": class_id})
    await db.marks.delete_many({"class_id": class_id})
    return {"message": "Class and all associated data deleted"}

@api_router.put("/classes/{class_id}")
async def update_class(class_id: str, data: ClassCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.classes.update_one({"id": class_id}, {"$set": data.model_dump()})
    return {"message": "Class updated"}

@api_router.post("/classes/{class_id}/students")
async def add_student(class_id: str, student: StudentCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "ta"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    doc = {
        "id": str(uuid.uuid4()), "name": student.name, "email": student.email.lower(),
        "roll_number": student.roll_number, "program": student.program,
        "class_id": class_id, "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.students.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.delete("/classes/{class_id}/students/{student_id}")
async def delete_student(class_id: str, student_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    await db.students.delete_one({"id": student_id, "class_id": class_id})
    await db.attendance.delete_many({"student_id": student_id, "class_id": class_id})
    await db.marks.delete_many({"student_id": student_id, "class_id": class_id})
    return {"message": "Student removed"}

@api_router.get("/classes/{class_id}/students")
async def get_students(class_id: str, current_user: dict = Depends(get_current_user)):
    return await db.students.find({"class_id": class_id}, {"_id": 0}).to_list(1000)

@api_router.post("/classes/{class_id}/students/import")
async def import_students(class_id: str, file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "ta"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    contents = await file.read()
    wb = load_workbook(io.BytesIO(contents))
    ws = wb.active
    imported = 0
    for row in ws.iter_rows(min_row=2, values_only=True):
        if row[0] and row[1]:
            doc = {
                "id": str(uuid.uuid4()),
                "roll_number": str(row[0]).strip(),
                "name": str(row[1]).strip(),
                "email": str(row[2]).strip().lower() if row[2] else "",
                "program": str(row[3]).strip() if row[3] else "BTech",
                "class_id": class_id,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.students.insert_one(doc)
            imported += 1
    return {"message": f"{imported} students imported"}

@api_router.post("/classes/{class_id}/attendance")
async def mark_attendance(class_id: str, records: List[AttendanceRecord], current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "ta"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    for r in records:
        doc = {"id": str(uuid.uuid4()), "class_id": class_id, "student_id": r.student_id,
               "date": r.date, "status": r.status, "marked_by": current_user["_id"],
               "created_at": datetime.now(timezone.utc).isoformat()}
        await db.attendance.update_one(
            {"class_id": class_id, "student_id": r.student_id, "date": r.date},
            {"$set": doc}, upsert=True)
    return {"message": "Attendance saved"}

@api_router.get("/classes/{class_id}/attendance")
async def get_attendance(class_id: str, current_user: dict = Depends(get_current_user)):
    return await db.attendance.find({"class_id": class_id}, {"_id": 0}).to_list(10000)

@api_router.post("/classes/{class_id}/marks")
async def add_marks(class_id: str, records: List[MarksRecord], current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "ta"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    for r in records:
        doc = {"id": str(uuid.uuid4()), "class_id": class_id, "student_id": r.student_id,
               "component": r.component, "max_marks": r.max_marks, "obtained_marks": r.obtained_marks,
               "added_by": current_user["_id"], "created_at": datetime.now(timezone.utc).isoformat()}
        await db.marks.update_one(
            {"class_id": class_id, "student_id": r.student_id, "component": r.component},
            {"$set": doc}, upsert=True)
    return {"message": "Marks saved"}

@api_router.get("/classes/{class_id}/marks")
async def get_marks(class_id: str, current_user: dict = Depends(get_current_user)):
    return await db.marks.find({"class_id": class_id}, {"_id": 0}).to_list(10000)

@api_router.post("/classes/{class_id}/ta-permissions")
async def set_ta_permission(class_id: str, perm: TAPermission, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.classes.update_one(
        {"id": class_id},
        {"$pull": {"ta_permissions": {"ta_user_id": perm.ta_user_id}}}
    )
    await db.classes.update_one(
        {"id": class_id},
        {"$push": {"ta_permissions": perm.model_dump()}}
    )
    return {"message": "TA permissions updated"}

@api_router.delete("/classes/{class_id}/ta-permissions/{ta_user_id}")
async def remove_ta_permission(class_id: str, ta_user_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.classes.update_one({"id": class_id}, {"$pull": {"ta_permissions": {"ta_user_id": ta_user_id}}})
    return {"message": "TA removed"}

# PDF exports for Teaching
@api_router.get("/classes/{class_id}/students/export-pdf")
async def export_students_pdf(class_id: str, current_user: dict = Depends(get_current_user)):
    cls = await db.classes.find_one({"id": class_id}, {"_id": 0})
    students = await db.students.find({"class_id": class_id}, {"_id": 0}).to_list(1000)
    headers = ["S.No", "Roll Number", "Name", "Email", "Program"]
    rows = [[str(i+1), s["roll_number"], s["name"], s["email"], s["program"]] for i, s in enumerate(students)]
    buf = build_pdf_table(f"{cls['code']} - {cls['name']} | Student List", headers, rows)
    return StreamingResponse(buf, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename={cls['code']}_students.pdf"})

@api_router.get("/classes/{class_id}/attendance/export-pdf")
async def export_attendance_pdf(class_id: str, date: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    cls = await db.classes.find_one({"id": class_id}, {"_id": 0})
    students = await db.students.find({"class_id": class_id}, {"_id": 0}).to_list(1000)
    query = {"class_id": class_id}
    if date:
        query["date"] = date
    att = await db.attendance.find(query, {"_id": 0}).to_list(10000)
    dates = sorted(set(a["date"] for a in att))
    headers = ["S.No", "Roll Number", "Name"] + dates
    att_map = {}
    for a in att:
        att_map[(a["student_id"], a["date"])] = a["status"]
    rows = []
    for i, s in enumerate(students):
        row = [str(i+1), s["roll_number"], s["name"]]
        for d in dates:
            row.append(att_map.get((s["id"], d), "-"))
        rows.append(row)
    buf = build_pdf_table(f"{cls['code']} - Attendance", headers, rows, landscape_mode=True)
    return StreamingResponse(buf, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename={cls['code']}_attendance.pdf"})

@api_router.get("/classes/{class_id}/marks/export-pdf")
async def export_marks_pdf(class_id: str, current_user: dict = Depends(get_current_user)):
    cls = await db.classes.find_one({"id": class_id}, {"_id": 0})
    students = await db.students.find({"class_id": class_id}, {"_id": 0}).to_list(1000)
    all_marks = await db.marks.find({"class_id": class_id}, {"_id": 0}).to_list(10000)
    components = sorted(set(m["component"] for m in all_marks))
    headers = ["S.No", "Roll Number", "Name"] + components
    marks_map = {}
    for m in all_marks:
        marks_map[(m["student_id"], m["component"])] = f"{m['obtained_marks']}/{m['max_marks']}"
    rows = []
    for i, s in enumerate(students):
        row = [str(i+1), s["roll_number"], s["name"]]
        for c in components:
            row.append(marks_map.get((s["id"], c), "-"))
        rows.append(row)
    buf = build_pdf_table(f"{cls['code']} - Marks", headers, rows, landscape_mode=True)
    return StreamingResponse(buf, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename={cls['code']}_marks.pdf"})

# ═══════════════════════════════════════════
# RESEARCH MODULE
# ═══════════════════════════════════════════
@api_router.post("/research/grants")
async def create_grant(data: GrantCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_by": current_user["_id"],
           "created_at": datetime.now(timezone.utc).isoformat()}
    await db.grants.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/research/grants")
async def get_grants(current_user: dict = Depends(get_current_user)):
    return await db.grants.find({}, {"_id": 0}).to_list(1000)

@api_router.put("/research/grants/{grant_id}")
async def update_grant(grant_id: str, data: GrantCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.grants.update_one({"id": grant_id}, {"$set": data.model_dump()})
    return {"message": "Grant updated"}

@api_router.delete("/research/grants/{grant_id}")
async def delete_grant(grant_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.grants.delete_one({"id": grant_id})
    return {"message": "Grant deleted"}

@api_router.post("/research/students")
async def create_research_student(data: ResearchStudentCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_by": current_user["_id"],
           "created_at": datetime.now(timezone.utc).isoformat()}
    await db.research_students.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/research/students")
async def get_research_students(current_user: dict = Depends(get_current_user)):
    return await db.research_students.find({}, {"_id": 0}).to_list(1000)

@api_router.put("/research/students/{student_id}")
async def update_research_student(student_id: str, data: ResearchStudentCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.research_students.update_one({"id": student_id}, {"$set": data.model_dump()})
    return {"message": "Student updated"}

@api_router.delete("/research/students/{student_id}")
async def delete_research_student(student_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.research_students.delete_one({"id": student_id})
    await db.milestones.delete_many({"student_id": student_id})
    await db.meetings.delete_many({"student_id": student_id})
    return {"message": "Student and records deleted"}

@api_router.post("/research/milestones")
async def create_milestone(data: MilestoneCreate, current_user: dict = Depends(get_current_user)):
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.milestones.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/research/milestones")
async def get_milestones(student_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    q = {"student_id": student_id} if student_id else {}
    return await db.milestones.find(q, {"_id": 0}).to_list(1000)

@api_router.put("/research/milestones/{milestone_id}")
async def update_milestone(milestone_id: str, data: MilestoneCreate, current_user: dict = Depends(get_current_user)):
    await db.milestones.update_one({"id": milestone_id}, {"$set": data.model_dump()})
    return {"message": "Milestone updated"}

@api_router.delete("/research/milestones/{milestone_id}")
async def delete_milestone(milestone_id: str, current_user: dict = Depends(get_current_user)):
    await db.milestones.delete_one({"id": milestone_id})
    return {"message": "Deleted"}

@api_router.post("/research/meetings")
async def create_meeting(data: MeetingCreate, current_user: dict = Depends(get_current_user)):
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.meetings.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/research/meetings")
async def get_meetings(student_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    q = {"student_id": student_id} if student_id else {}
    return await db.meetings.find(q, {"_id": 0}).to_list(1000)

@api_router.delete("/research/meetings/{meeting_id}")
async def delete_meeting(meeting_id: str, current_user: dict = Depends(get_current_user)):
    await db.meetings.delete_one({"id": meeting_id})
    return {"message": "Deleted"}

@api_router.put("/research/meetings/{meeting_id}")
async def update_meeting(meeting_id: str, data: MeetingCreate, current_user: dict = Depends(get_current_user)):
    await db.meetings.update_one({"id": meeting_id}, {"$set": data.model_dump()})
    return {"message": "Updated"}

@api_router.post("/research/publications")
async def create_publication(data: PublicationCreate, current_user: dict = Depends(get_current_user)):
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_by": current_user["_id"],
           "created_at": datetime.now(timezone.utc).isoformat()}
    await db.publications.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/research/publications")
async def get_publications(current_user: dict = Depends(get_current_user)):
    return await db.publications.find({}, {"_id": 0}).to_list(1000)

@api_router.put("/research/publications/{pub_id}")
async def update_publication(pub_id: str, data: PublicationCreate, current_user: dict = Depends(get_current_user)):
    await db.publications.update_one({"id": pub_id}, {"$set": data.model_dump()})
    return {"message": "Updated"}

@api_router.delete("/research/publications/{pub_id}")
async def delete_publication(pub_id: str, current_user: dict = Depends(get_current_user)):
    await db.publications.delete_one({"id": pub_id})
    return {"message": "Deleted"}

# Research PDF exports
@api_router.get("/research/grants/export-pdf")
async def export_grants_pdf(current_user: dict = Depends(get_current_user)):
    grants = await db.grants.find({}, {"_id": 0}).to_list(1000)
    headers = ["S.No", "Title", "Agency", "Amount", "Status", "PI", "Start", "End"]
    rows = [[str(i+1), g["title"], g["funding_agency"], str(g["amount"]), g["status"],
             g.get("pi_name",""), g.get("start_date",""), g.get("end_date","")] for i, g in enumerate(grants)]
    buf = build_pdf_table("Grant Proposals", headers, rows, landscape_mode=True)
    return StreamingResponse(buf, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=grants.pdf"})

@api_router.get("/research/publications/export-pdf")
async def export_publications_pdf(current_user: dict = Depends(get_current_user)):
    pubs = await db.publications.find({}, {"_id": 0}).to_list(1000)
    headers = ["S.No", "Title", "Journal/Conference", "Authors", "Year", "Status", "DOI"]
    rows = [[str(i+1), p["title"], p["journal_conference"], p["authors"], str(p["year"]),
             p["status"], p.get("doi","")] for i, p in enumerate(pubs)]
    buf = build_pdf_table("Publications", headers, rows, landscape_mode=True)
    return StreamingResponse(buf, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=publications.pdf"})

# ═══════════════════════════════════════════
# CONSULTANCY MODULE
# ═══════════════════════════════════════════
@api_router.post("/consultancy/projects")
async def create_consultancy(data: ConsultancyCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {
        "id": str(uuid.uuid4()), **data.model_dump(),
        "costing": {"cf_pi": 0, "cf_copi1": 0, "cf_copi2": 0, "cf_outside_expert": 0,
                    "pss": 0, "pss_details": "", "oe": 0, "ce": 0,
                    "overhead_percent": 20, "cnl": 0, "gst_percent": 18},
        "created_by": current_user["_id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.consultancy.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/consultancy/projects")
async def get_consultancies(current_user: dict = Depends(get_current_user)):
    return await db.consultancy.find({}, {"_id": 0}).to_list(1000)

@api_router.get("/consultancy/projects/{project_id}")
async def get_consultancy(project_id: str, current_user: dict = Depends(get_current_user)):
    c = await db.consultancy.find_one({"id": project_id}, {"_id": 0})
    if not c:
        raise HTTPException(status_code=404, detail="Not found")
    return c

@api_router.put("/consultancy/projects/{project_id}")
async def update_consultancy(project_id: str, data: ConsultancyCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.consultancy.update_one({"id": project_id}, {"$set": data.model_dump()})
    return {"message": "Updated"}

@api_router.delete("/consultancy/projects/{project_id}")
async def delete_consultancy(project_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.consultancy.delete_one({"id": project_id})
    await db.consultancy_payments.delete_many({"consultancy_id": project_id})
    return {"message": "Deleted"}

@api_router.put("/consultancy/projects/{project_id}/costing")
async def update_costing(project_id: str, data: ConsultancyCostingUpdate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.consultancy.update_one({"id": project_id}, {"$set": {"costing": data.model_dump()}})
    return {"message": "Costing updated"}

@api_router.post("/consultancy/payments")
async def create_payment(data: ConsultancyPaymentCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.consultancy_payments.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/consultancy/payments")
async def get_payments(consultancy_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    q = {"consultancy_id": consultancy_id} if consultancy_id else {}
    return await db.consultancy_payments.find(q, {"_id": 0}).to_list(1000)

@api_router.put("/consultancy/payments/{payment_id}")
async def update_payment(payment_id: str, data: ConsultancyPaymentCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.consultancy_payments.update_one({"id": payment_id}, {"$set": data.model_dump()})
    return {"message": "Updated"}

@api_router.delete("/consultancy/payments/{payment_id}")
async def delete_payment(payment_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.consultancy_payments.delete_one({"id": payment_id})
    return {"message": "Deleted"}

@api_router.get("/consultancy/projects/{project_id}/export-pdf")
async def export_consultancy_pdf(project_id: str, current_user: dict = Depends(get_current_user)):
    proj = await db.consultancy.find_one({"id": project_id}, {"_id": 0})
    if not proj:
        raise HTTPException(status_code=404, detail="Not found")
    c = proj.get("costing", {})
    sub_total = c.get("cf_pi",0)+c.get("cf_copi1",0)+c.get("cf_copi2",0)+c.get("cf_outside_expert",0)+c.get("pss",0)+c.get("oe",0)+c.get("ce",0)
    oh_pct = c.get("overhead_percent", 20)
    cnl = c.get("cnl", 0)
    # OH = oh_pct% of Net; Net = SubTotal + OH + CNL => Net = (SubTotal + CNL) / (1 - oh_pct/100)
    net = (sub_total + cnl) / (1 - oh_pct / 100) if oh_pct < 100 else sub_total + cnl
    oh_amt = net * oh_pct / 100
    gst = net * c.get("gst_percent",18)/100
    total = net + gst
    headers = ["S.No", "Particulars", "Amount (INR)"]
    rows = [
        ["1", "Consultancy Fee - PI", f"{c.get('cf_pi',0):,.2f}"],
        ["2", "Consultancy Fee - 1st Co-PI", f"{c.get('cf_copi1',0):,.2f}"],
        ["3", "Consultancy Fee - 2nd Co-PI", f"{c.get('cf_copi2',0):,.2f}"],
        ["4", "Consultancy Fee - Outside Expert", f"{c.get('cf_outside_expert',0):,.2f}"],
        ["5", f"Project Staff Salaries ({c.get('pss_details','')})", f"{c.get('pss',0):,.2f}"],
        ["6", "Operational Expenses", f"{c.get('oe',0):,.2f}"],
        ["7", "Capital Expenditure", f"{c.get('ce',0):,.2f}"],
        ["8", "Sub Total (1-7)", f"{sub_total:,.2f}"],
        ["9", f"Overheads ({oh_pct}% of Net Project Cost)", f"{oh_amt:,.2f}"],
        ["10", "Contract Negotiation/Legal", f"{cnl:,.2f}"],
        ["11", "Net Project Cost (8+9+10)", f"{net:,.2f}"],
        ["12", f"GST ({c.get('gst_percent',18)}%)", f"{gst:,.2f}"],
        ["13", "Total Project Cost (11+12)", f"{total:,.2f}"],
    ]
    buf = build_pdf_table(f"Costing - {proj['project_title']}", headers, rows)
    return StreamingResponse(buf, media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=consultancy_{proj['project_title'][:20]}.pdf"})

# ═══════════════════════════════════════════
# BUDGET MODULE
# ═══════════════════════════════════════════
@api_router.post("/budget/heads")
async def create_budget_head(data: BudgetHeadCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.budget_heads.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/budget/heads")
async def get_budget_heads(current_user: dict = Depends(get_current_user)):
    return await db.budget_heads.find({}, {"_id": 0}).to_list(1000)

@api_router.put("/budget/heads/{head_id}")
async def update_budget_head(head_id: str, data: BudgetHeadCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.budget_heads.update_one({"id": head_id}, {"$set": data.model_dump()})
    return {"message": "Updated"}

@api_router.delete("/budget/heads/{head_id}")
async def delete_budget_head(head_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.budget_heads.delete_one({"id": head_id})
    return {"message": "Deleted"}

@api_router.post("/budget/allocations")
async def create_allocation(data: FundAllocationCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_by": current_user["_id"],
           "created_at": datetime.now(timezone.utc).isoformat()}
    await db.budget_allocations.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/budget/allocations")
async def get_allocations(head_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    q = {"head_id": head_id} if head_id else {}
    return await db.budget_allocations.find(q, {"_id": 0}).to_list(1000)

@api_router.delete("/budget/allocations/{alloc_id}")
async def delete_allocation(alloc_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.budget_allocations.delete_one({"id": alloc_id})
    return {"message": "Deleted"}

@api_router.put("/budget/allocations/{alloc_id}")
async def update_allocation(alloc_id: str, data: FundAllocationCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.budget_allocations.update_one({"id": alloc_id}, {"$set": data.model_dump()})
    return {"message": "Updated"}

@api_router.post("/budget/expenditures")
async def create_expenditure(data: ExpenditureCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_by": current_user["_id"],
           "created_at": datetime.now(timezone.utc).isoformat()}
    await db.budget_expenditures.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/budget/expenditures")
async def get_expenditures(head_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    q = {"head_id": head_id} if head_id else {}
    return await db.budget_expenditures.find(q, {"_id": 0}).to_list(1000)

@api_router.delete("/budget/expenditures/{exp_id}")
async def delete_expenditure(exp_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.budget_expenditures.delete_one({"id": exp_id})
    return {"message": "Deleted"}

@api_router.put("/budget/expenditures/{exp_id}")
async def update_expenditure(exp_id: str, data: ExpenditureCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.budget_expenditures.update_one({"id": exp_id}, {"$set": data.model_dump()})
    return {"message": "Updated"}

@api_router.get("/budget/summary")
async def get_budget_summary(current_user: dict = Depends(get_current_user)):
    heads = await db.budget_heads.find({}, {"_id": 0}).to_list(1000)
    allocations = await db.budget_allocations.find({}, {"_id": 0}).to_list(10000)
    expenditures = await db.budget_expenditures.find({}, {"_id": 0}).to_list(10000)
    summary = []
    for h in heads:
        allocated = sum(a["amount"] for a in allocations if a["head_id"] == h["id"])
        spent = sum(e["amount"] for e in expenditures if e["head_id"] == h["id"])
        summary.append({"head_id": h["id"], "head_name": h["name"], "allocated": allocated, "spent": spent, "balance": allocated - spent})
    return summary

@api_router.get("/budget/export-pdf")
async def export_budget_pdf(current_user: dict = Depends(get_current_user)):
    summary = await get_budget_summary(current_user)
    headers = ["S.No", "Budget Head", "Allocated", "Spent", "Balance"]
    rows = [[str(i+1), s["head_name"], f"{s['allocated']:,.2f}", f"{s['spent']:,.2f}", f"{s['balance']:,.2f}"] for i, s in enumerate(summary)]
    total_alloc = sum(s["allocated"] for s in summary)
    total_spent = sum(s["spent"] for s in summary)
    rows.append(["", "TOTAL", f"{total_alloc:,.2f}", f"{total_spent:,.2f}", f"{total_alloc-total_spent:,.2f}"])
    buf = build_pdf_table("Budget Summary Report", headers, rows, subtitle="Budget Allocation vs Expenditure")
    return StreamingResponse(buf, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=budget_summary.pdf"})

@api_router.get("/budget/expenditures/export-pdf")
async def export_expenditures_pdf(head_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    q = {"head_id": head_id} if head_id else {}
    exps = await db.budget_expenditures.find(q, {"_id": 0}).to_list(10000)
    heads = await db.budget_heads.find({}, {"_id": 0}).to_list(1000)
    head_map = {h["id"]: h["name"] for h in heads}
    headers = ["S.No", "Date", "Head", "Description", "Vendor", "Ref.", "Amount"]
    rows = [[str(i+1), e["date"], head_map.get(e["head_id"], ""), e["description"],
             e.get("vendor", ""), e.get("reference_number", ""), f"{e['amount']:,.2f}"] for i, e in enumerate(exps)]
    total = sum(e["amount"] for e in exps)
    rows.append(["", "", "", "", "", "TOTAL", f"{total:,.2f}"])
    title = f"Expenditure Report - {head_map.get(head_id, 'All Heads')}" if head_id else "Expenditure Report - All Heads"
    buf = build_pdf_table(title, headers, rows, landscape_mode=True, subtitle="Detailed Expenditure Statement")
    return StreamingResponse(buf, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=expenditures.pdf"})

@api_router.get("/budget/analytics")
async def budget_analytics(current_user: dict = Depends(get_current_user)):
    heads = await db.budget_heads.find({}, {"_id": 0}).to_list(1000)
    allocs = await db.budget_allocations.find({}, {"_id": 0}).to_list(10000)
    exps = await db.budget_expenditures.find({}, {"_id": 0}).to_list(10000)
    grants = await db.grants.find({}, {"_id": 0}).to_list(1000)
    cons = await db.consultancy.find({}, {"_id": 0}).to_list(1000)

    # Per-head breakdown
    head_details = []
    for h in heads:
        h_allocs = [a for a in allocs if a["head_id"] == h["id"]]
        h_exps = [e for e in exps if e["head_id"] == h["id"]]
        allocated = sum(a["amount"] for a in h_allocs)
        spent = sum(e["amount"] for e in h_exps)
        utilization = round((spent / allocated * 100), 1) if allocated > 0 else 0
        # Monthly spending
        monthly = {}
        for e in h_exps:
            month = e["date"][:7] if e.get("date") else "Unknown"
            monthly[month] = monthly.get(month, 0) + e["amount"]
        head_details.append({
            "head_id": h["id"], "head_name": h["name"], "source": h.get("source", ""),
            "allocated": allocated, "spent": spent, "balance": allocated - spent,
            "utilization": utilization, "alloc_count": len(h_allocs), "exp_count": len(h_exps),
            "monthly_spending": [{"month": k, "amount": v} for k, v in sorted(monthly.items())],
            "recent_expenses": sorted(h_exps, key=lambda x: x.get("date", ""), reverse=True)[:5]
        })

    # Overall monthly trend
    monthly_all = {}
    for e in exps:
        month = e["date"][:7] if e.get("date") else "Unknown"
        monthly_all[month] = monthly_all.get(month, 0) + e["amount"]

    # Source-wise allocation
    source_map = {}
    for a in allocs:
        src = a.get("source", "Other")
        source_map[src] = source_map.get(src, 0) + a["amount"]

    total_alloc = sum(a["amount"] for a in allocs)
    total_spent = sum(e["amount"] for e in exps)

    return {
        "head_details": head_details,
        "totals": {"allocated": total_alloc, "spent": total_spent, "balance": total_alloc - total_spent,
                   "utilization": round((total_spent / total_alloc * 100), 1) if total_alloc > 0 else 0},
        "monthly_trend": [{"month": k, "amount": v} for k, v in sorted(monthly_all.items())],
        "source_breakdown": [{"source": k, "amount": v} for k, v in sorted(source_map.items(), key=lambda x: -x[1])],
        "grant_count": len(grants), "consultancy_count": len(cons)
    }

# ═══════════════════════════════════════════
# WEBSITE CONTENT MANAGEMENT
# ═══════════════════════════════════════════
@api_router.post("/content/news")
async def create_news(data: NewsCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.news.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.post("/content/talks")
async def create_talk(data: TalkCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.talks.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.post("/content/responsibilities")
async def create_responsibility(data: ResponsibilityCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.responsibilities.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.post("/content/activities")
async def create_activity(data: ActivityCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.activities.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.post("/content/gallery")
async def create_gallery_item(data: GalleryItemCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.gallery.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/content/{collection}")
async def get_content(collection: str, current_user: dict = Depends(get_current_user)):
    if collection not in ["news", "talks", "responsibilities", "activities", "gallery"]:
        raise HTTPException(status_code=400, detail="Invalid collection")
    return await db[collection].find({}, {"_id": 0}).to_list(1000)

@api_router.delete("/content/{collection}/{item_id}")
async def delete_content(collection: str, item_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    if collection not in ["news", "talks", "responsibilities", "activities", "gallery"]:
        raise HTTPException(status_code=400, detail="Invalid collection")
    await db[collection].delete_one({"id": item_id})
    return {"message": "Deleted"}

@api_router.put("/content/{collection}/{item_id}")
async def update_content(collection: str, item_id: str, data: dict, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    if collection not in ["news", "talks", "responsibilities", "activities", "gallery"]:
        raise HTTPException(status_code=400, detail="Invalid collection")
    data.pop("id", None)
    data.pop("_id", None)
    data.pop("created_at", None)
    await db[collection].update_one({"id": item_id}, {"$set": data})
    return {"message": "Updated"}

# ═══════════════════════════════════════════
# GRANT BUDGET HEADS
# ═══════════════════════════════════════════
@api_router.post("/research/grants/{grant_id}/heads")
async def create_grant_head(grant_id: str, data: GrantHeadCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.grant_heads.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/research/grants/{grant_id}/heads")
async def get_grant_heads(grant_id: str, current_user: dict = Depends(get_current_user)):
    return await db.grant_heads.find({"grant_id": grant_id}, {"_id": 0}).to_list(100)

@api_router.delete("/research/grants/heads/{head_id}")
async def delete_grant_head(head_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.grant_heads.delete_one({"id": head_id})
    return {"message": "Deleted"}

# ═══════════════════════════════════════════
# CLASS COMPONENTS (WEIGHTAGE)
# ═══════════════════════════════════════════
@api_router.post("/classes/{class_id}/components")
async def create_class_component(class_id: str, data: ClassComponentCreate, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    doc = {"id": str(uuid.uuid4()), **data.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.class_components.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/classes/{class_id}/components")
async def get_class_components(class_id: str, current_user: dict = Depends(get_current_user)):
    return await db.class_components.find({"class_id": class_id}, {"_id": 0}).to_list(100)

@api_router.delete("/classes/components/{comp_id}")
async def delete_class_component(comp_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    await db.class_components.delete_one({"id": comp_id})
    return {"message": "Deleted"}

# ═══════════════════════════════════════════
# CLASS ARCHIVE
# ═══════════════════════════════════════════
@api_router.put("/classes/{class_id}/archive")
async def toggle_archive_class(class_id: str, current_user: dict = Depends(get_current_user)):
    require_admin(current_user)
    cls = await db.classes.find_one({"id": class_id}, {"_id": 0})
    if not cls:
        raise HTTPException(status_code=404, detail="Not found")
    new_val = not cls.get("archived", False)
    await db.classes.update_one({"id": class_id}, {"$set": {"archived": new_val}})
    return {"archived": new_val}

# ═══════════════════════════════════════════
# RESEARCH STUDENT DASHBOARD
# ═══════════════════════════════════════════
@api_router.get("/research/students/{student_id}/dashboard")
async def research_student_dashboard(student_id: str, current_user: dict = Depends(get_current_user)):
    student = await db.research_students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Not found")
    milestones = await db.milestones.find({"student_id": student_id}, {"_id": 0}).to_list(100)
    meetings = await db.meetings.find({"student_id": student_id}, {"_id": 0}).to_list(100)
    publications = await db.publications.find({"student_id": student_id}, {"_id": 0}).to_list(100)
    total_ms = len(milestones)
    done_ms = sum(1 for m in milestones if m.get("status") == "Completed")
    return {
        "student": student, "milestones": milestones, "meetings": meetings,
        "publications": publications, "milestone_progress": {"total": total_ms, "completed": done_ms}
    }

# ═══════════════════════════════════════════
# DASHBOARD
# ═══════════════════════════════════════════
@api_router.get("/dashboard/stats")
async def dashboard_stats(current_user: dict = Depends(get_current_user)):
    total_classes = await db.classes.count_documents({})
    total_students = await db.students.count_documents({})
    total_grants = await db.grants.count_documents({})
    active_grants = await db.grants.count_documents({"status": {"$in": ["Submitted", "Under Review", "Approved"]}})
    total_consultancy = await db.consultancy.count_documents({})
    active_consultancy = await db.consultancy.count_documents({"status": "Active"})
    total_publications = await db.publications.count_documents({})
    research_students = await db.research_students.count_documents({})
    allocs = await db.budget_allocations.find({}, {"_id": 0}).to_list(10000)
    exps = await db.budget_expenditures.find({}, {"_id": 0}).to_list(10000)
    total_budget = sum(a["amount"] for a in allocs)
    total_spent = sum(e["amount"] for e in exps)
    return {
        "total_classes": total_classes, "total_students": total_students,
        "total_grants": total_grants, "active_grants": active_grants,
        "total_consultancy": total_consultancy, "active_consultancy": active_consultancy,
        "total_publications": total_publications, "research_students": research_students,
        "total_budget": total_budget, "total_spent": total_spent
    }

# ═══════════════════════════════════════════
# PASSWORD CHANGE
# ═══════════════════════════════════════════
class PasswordChange(BaseModel):
    current_password: str
    new_password: str

@api_router.post("/auth/change-password")
async def change_password(data: PasswordChange, current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"_id": ObjectId(current_user["_id"])})
    if not verify_password(data.current_password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    await db.users.update_one({"_id": ObjectId(current_user["_id"])}, {"$set": {"password_hash": hash_password(data.new_password)}})
    return {"message": "Password changed successfully"}

# ═══════════════════════════════════════════
# ATTENDANCE STATS
# ═══════════════════════════════════════════
@api_router.get("/classes/{class_id}/attendance/stats")
async def get_attendance_stats(class_id: str, current_user: dict = Depends(get_current_user)):
    students = await db.students.find({"class_id": class_id}, {"_id": 0}).to_list(1000)
    attendance = await db.attendance.find({"class_id": class_id}, {"_id": 0}).to_list(10000)
    dates = list(set(a["date"] for a in attendance))
    total_sessions = len(dates)
    stats = []
    for s in students:
        present = sum(1 for a in attendance if a["student_id"] == s["id"] and a["status"] == "present")
        pct = round((present / total_sessions * 100), 1) if total_sessions > 0 else 0
        stats.append({"student_id": s["id"], "name": s["name"], "roll_number": s["roll_number"],
                       "total_sessions": total_sessions, "present": present, "absent": total_sessions - present, "percentage": pct})
    return stats

# ═══════════════════════════════════════════
# CALENDAR EVENTS (aggregated from all modules)
# ═══════════════════════════════════════════
@api_router.get("/calendar/events")
async def get_calendar_events(current_user: dict = Depends(get_current_user)):
    events = []
    # Milestones
    milestones = await db.milestones.find({}, {"_id": 0}).to_list(1000)
    r_students = await db.research_students.find({}, {"_id": 0}).to_list(1000)
    rs_map = {s["id"]: s["name"] for s in r_students}
    for m in milestones:
        if m.get("deadline"):
            events.append({"id": m["id"], "title": m["title"], "date": m["deadline"],
                           "type": "milestone", "status": m.get("status", ""),
                           "detail": rs_map.get(m.get("student_id"), "")})
    # Meetings
    meetings = await db.meetings.find({}, {"_id": 0}).to_list(1000)
    for mt in meetings:
        if mt.get("date"):
            events.append({"id": mt["id"], "title": f"Meeting: {rs_map.get(mt.get('student_id'), '')}",
                           "date": mt["date"], "type": "meeting", "status": "",
                           "detail": mt.get("notes", "")[:80]})
    # Grants deadlines
    grants = await db.grants.find({}, {"_id": 0}).to_list(1000)
    for g in grants:
        if g.get("end_date"):
            events.append({"id": g["id"], "title": f"Grant: {g['title'][:40]}",
                           "date": g["end_date"], "type": "grant", "status": g.get("status", ""),
                           "detail": g.get("funding_agency", "")})
        if g.get("start_date"):
            events.append({"id": f"{g['id']}-start", "title": f"Grant Start: {g['title'][:40]}",
                           "date": g["start_date"], "type": "grant-start", "status": g.get("status", ""),
                           "detail": g.get("funding_agency", "")})
    # Consultancy deadlines
    cons = await db.consultancy.find({}, {"_id": 0}).to_list(1000)
    for c in cons:
        if c.get("end_date"):
            events.append({"id": c["id"], "title": f"Consultancy: {c['project_title'][:40]}",
                           "date": c["end_date"], "type": "consultancy", "status": c.get("status", ""),
                           "detail": c.get("client_name", "")})
    # News/events
    news = await db.news.find({"category": "event"}, {"_id": 0}).to_list(100)
    for n in news:
        if n.get("date"):
            events.append({"id": n["id"], "title": n["title"],
                           "date": n["date"], "type": "event", "status": "",
                           "detail": n.get("content", "")[:80]})
    return sorted(events, key=lambda x: x.get("date", ""))

# ═══════════════════════════════════════════
# PUBLIC PORTFOLIO API (No Auth Required)
# ═══════════════════════════════════════════
@api_router.get("/public/profile")
async def public_profile():
    return {
        "name": "Dr. Priyansh Singh",
        "designation": "Assistant Professor",
        "department": "Civil Engineering",
        "institution": "Indian Institute of Technology Indore",
        "avatar": "https://priyanshsingh.com/author/priyansh-singh/avatar_hu7f0bb49c1ea0c076f9aaf263c9269b51_60761_270x270_fill_q75_lanczos_center.jpg",
        "bio": "Priyansh Singh is an Assistant Professor in the Discipline of Civil Engineering at Indian Institute of Technology Indore (IITI). His areas of interest include Pavement Materials Characterization and Modeling Behavior, Pavement Modeling, Design, Construction and Evaluation, Pavement Recycling, Innovative Materials and Technologies in Pavement Engineering, Rheology and Maintenance and Rehabilitation of Pavements.",
        "interests": [
            "Pavement Materials Characterization and Modeling Behavior",
            "Pavement Modeling, Design, Construction and Evaluation",
            "Innovative Materials and Technologies in Pavement Engineering",
            "Rheology",
            "Pavement Recycling, Maintenance and Rehabilitation of Pavements"
        ],
        "education": [
            {"degree": "PhD in Pavement Materials", "year": "2019", "institution": "Indian Institute of Technology Delhi"},
            {"degree": "MTech in Transportation System Engineering", "year": "2013", "institution": "Indian Institute of Technology Guwahati"},
            {"degree": "B.E. Civil Engineering", "year": "2011", "institution": "Jabalpur Engineering College"}
        ],
        "experience": [
            {"title": "Assistant Professor", "org": "IIT Indore", "period": "June 2020 - Present"},
            {"title": "Assistant Professor", "org": "BITS Pilani, Pilani Campus", "period": "July 2018 - June 2020"},
            {"title": "Assistant Professor", "org": "JK Lakshmipat University", "period": "March 2018 - June 2018"},
        ],
        "contact": {
            "email": "priyansh@iiti.ac.in",
            "phone": "0731-6603362",
            "office": "POD 1D Room No 311",
            "address": "IIT Indore, Khandwa Road, Simrol 453552"
        },
        "social": {
            "google_scholar": "https://scholar.google.com/citations?user=kYN0oBMAAAAJ&hl=en",
            "twitter": "https://twitter.com/catchpriyansh",
            "github": "https://github.com/catchpriyansh",
            "linkedin": "https://linkedin.com/in/catchpriyansh"
        }
    }

@api_router.get("/public/publications")
async def public_publications():
    pubs = await db.publications.find({"visible_on_website": {"$ne": False}}, {"_id": 0}).sort("year", -1).to_list(1000)
    return pubs

@api_router.get("/public/students")
async def public_students():
    students = await db.research_students.find({"visible_on_website": {"$ne": False}}, {"_id": 0}).to_list(1000)
    return students

@api_router.get("/public/grants")
async def public_grants():
    grants = await db.grants.find({}, {"_id": 0}).to_list(1000)
    return grants

@api_router.get("/public/consultancy")
async def public_consultancy():
    projects = await db.consultancy.find({}, {"_id": 0, "costing": 0}).to_list(1000)
    return projects

@api_router.get("/public/courses")
async def public_courses():
    classes = await db.classes.find({}, {"_id": 0, "ta_permissions": 0}).to_list(1000)
    return classes

@api_router.get("/public/news")
async def public_news():
    return await db.news.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)

@api_router.get("/public/talks")
async def public_talks():
    return await db.talks.find({}, {"_id": 0}).sort("date", -1).to_list(100)

@api_router.get("/public/responsibilities")
async def public_responsibilities():
    return await db.responsibilities.find({}, {"_id": 0}).to_list(100)

@api_router.get("/public/activities")
async def public_activities():
    return await db.activities.find({}, {"_id": 0}).to_list(100)

@api_router.get("/public/gallery")
async def public_gallery():
    return await db.gallery.find({}, {"_id": 0}).to_list(100)

# ═══════════════════════════════════════════
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

def resolve_frontend_asset_path(requested_path: str) -> Optional[Path]:
    if not FRONTEND_BUILD_DIR.exists() or not requested_path:
        return None

    candidate = (FRONTEND_BUILD_DIR / requested_path).resolve()
    try:
        candidate.relative_to(FRONTEND_BUILD_DIR_RESOLVED)
    except ValueError:
        return None

    return candidate if candidate.is_file() else None

if FRONTEND_BUILD_DIR.exists():
    static_dir = FRONTEND_BUILD_DIR / "static"
    if static_dir.exists():
        app.mount("/static", StaticFiles(directory=static_dir), name="frontend-static")

    @app.get("/", include_in_schema=False)
    async def serve_frontend_index():
        return FileResponse(FRONTEND_BUILD_DIR / "index.html")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_frontend(full_path: str):
        asset_path = resolve_frontend_asset_path(full_path)
        if asset_path:
            return FileResponse(asset_path)
        return FileResponse(FRONTEND_BUILD_DIR / "index.html")

@app.on_event("startup")
async def startup():
    try:
        await db.users.create_index("email", unique=True)
    except Exception as e:
        logger.warning(f"Index: {e}")

    # Seed admin
    existing = await db.users.find_one({"email": ADMIN_EMAIL})
    if existing is None:
        await db.users.insert_one({
            "email": ADMIN_EMAIL, "password_hash": hash_password(ADMIN_PASSWORD),
            "name": "Dr. Priyansh Singh", "role": "admin",
            "department": "Civil Engineering", "designation": "Professor",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info(f"Admin created: {ADMIN_EMAIL}")
    elif not verify_password(ADMIN_PASSWORD, existing["password_hash"]):
        await db.users.update_one({"email": ADMIN_EMAIL}, {"$set": {"password_hash": hash_password(ADMIN_PASSWORD)}})

    MEMORY_DIR.mkdir(parents=True, exist_ok=True)
    with open(MEMORY_DIR / "test_credentials.md", "w") as f:
        f.write("# Test Credentials\n\n## Admin\n")
        f.write(f"- Email: {ADMIN_EMAIL}\n- Password: {ADMIN_PASSWORD}\n- Role: admin\n\n")
        f.write("## Auth Endpoints\n/api/auth/login\n/api/auth/logout\n/api/auth/me\n")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
