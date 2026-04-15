#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class ProfessorStackAPITester:
    def __init__(self, base_url="https://research-teach.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Test credentials from /app/memory/test_credentials.md
        self.admin_creds = {"email": "priyansh@iiti.ac.in", "password": "07662404040"}
        
        # Test data
        self.test_class_id = None
        self.test_student_id = None
        self.test_ta_id = None

    def log_test(self, name, success, details=""):
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def make_request(self, method, endpoint, data=None, expected_status=200):
        """Make HTTP request and return response"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=headers)
            
            success = response.status_code == expected_status
            return success, response
            
        except Exception as e:
            return False, str(e)

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("\n🔐 Testing Authentication Endpoints...")
        
        # Test admin login
        success, response = self.make_request('POST', 'auth/login', self.admin_creds)
        if success:
            self.log_test("Admin Login", True)
            # Check if cookies are set
            if 'access_token' in response.cookies:
                self.log_test("Access Token Cookie Set", True)
            else:
                self.log_test("Access Token Cookie Set", False, "No access_token cookie found")
        else:
            self.log_test("Admin Login", False, f"Status: {response.status_code if hasattr(response, 'status_code') else response}")
            return False
        
        # Test /auth/me endpoint
        success, response = self.make_request('GET', 'auth/me')
        if success:
            user_data = response.json()
            self.log_test("Get Current User", True)
            if user_data.get('role') == 'admin':
                self.log_test("Admin Role Verification", True)
            else:
                self.log_test("Admin Role Verification", False, f"Expected admin, got {user_data.get('role')}")
        else:
            self.log_test("Get Current User", False, f"Status: {response.status_code}")
        
        # Test logout
        success, response = self.make_request('POST', 'auth/logout')
        self.log_test("Logout", success, "" if success else f"Status: {response.status_code}")
        
        return True

    def test_dashboard_stats(self):
        """Test dashboard stats endpoint"""
        print("\n📊 Testing Dashboard Stats...")
        
        # Login first
        self.make_request('POST', 'auth/login', self.admin_creds)
        
        success, response = self.make_request('GET', 'dashboard/stats')
        if success:
            stats = response.json()
            self.log_test("Dashboard Stats", True)
            
            # Check required fields
            required_fields = ['total_classes', 'total_students', 'total_grants', 'active_grants', 'total_consultancy', 'active_consultancy', 'total_publications', 'research_students', 'total_budget', 'total_spent']
            for field in required_fields:
                if field in stats:
                    self.log_test(f"Stats Field: {field}", True)
                else:
                    self.log_test(f"Stats Field: {field}", False, "Field missing")
        else:
            self.log_test("Dashboard Stats", False, f"Status: {response.status_code}")

    def test_class_management(self):
        """Test class CRUD operations"""
        print("\n🏫 Testing Class Management...")
        
        # Login as admin
        self.make_request('POST', 'auth/login', self.admin_creds)
        
        # Create a test class
        test_class = {
            "name": "Test Structural Analysis",
            "code": "CE301",
            "semester": "Spring",
            "year": 2026,
            "description": "Test class for API testing"
        }
        
        success, response = self.make_request('POST', 'classes', test_class, 200)
        if success:
            class_data = response.json()
            self.test_class_id = class_data.get('id')
            self.log_test("Create Class", True)
        else:
            self.log_test("Create Class", False, f"Status: {response.status_code}, Response: {response.text if hasattr(response, 'text') else response}")
            return False
        
        # Get all classes
        success, response = self.make_request('GET', 'classes')
        if success:
            classes = response.json()
            self.log_test("Get Classes", True)
            if len(classes) > 0:
                self.log_test("Classes List Not Empty", True)
            else:
                self.log_test("Classes List Not Empty", False, "No classes found")
        else:
            self.log_test("Get Classes", False, f"Status: {response.status_code}")
        
        # Get specific class
        if self.test_class_id:
            success, response = self.make_request('GET', f'classes/{self.test_class_id}')
            if success:
                self.log_test("Get Specific Class", True)
            else:
                self.log_test("Get Specific Class", False, f"Status: {response.status_code}")
        
        return True

    def test_student_management(self):
        """Test student management in classes"""
        print("\n👨‍🎓 Testing Student Management...")
        
        if not self.test_class_id:
            self.log_test("Student Management", False, "No test class available")
            return False
        
        # Add a student to the class
        test_student = {
            "name": "Test Student",
            "email": "test.student@university.edu",
            "roll_number": "2023001",
            "program": "BTech"
        }
        
        success, response = self.make_request('POST', f'classes/{self.test_class_id}/students', test_student, 200)
        if success:
            student_data = response.json()
            self.test_student_id = student_data.get('id')
            self.log_test("Add Student to Class", True)
        else:
            self.log_test("Add Student to Class", False, f"Status: {response.status_code}, Response: {response.text if hasattr(response, 'text') else response}")
            return False
        
        # Get students in class
        success, response = self.make_request('GET', f'classes/{self.test_class_id}/students')
        if success:
            students = response.json()
            self.log_test("Get Class Students", True)
            if len(students) > 0:
                self.log_test("Students List Not Empty", True)
            else:
                self.log_test("Students List Not Empty", False, "No students found")
        else:
            self.log_test("Get Class Students", False, f"Status: {response.status_code}")
        
        return True

    def test_attendance_management(self):
        """Test attendance marking and retrieval"""
        print("\n📅 Testing Attendance Management...")
        
        if not self.test_class_id or not self.test_student_id:
            self.log_test("Attendance Management", False, "No test class or student available")
            return False
        
        # Mark attendance
        attendance_records = [{
            "student_id": self.test_student_id,
            "date": "2026-01-15",
            "status": "present"
        }]
        
        success, response = self.make_request('POST', f'classes/{self.test_class_id}/attendance', attendance_records)
        if success:
            self.log_test("Mark Attendance", True)
        else:
            self.log_test("Mark Attendance", False, f"Status: {response.status_code}")
            return False
        
        # Get attendance
        success, response = self.make_request('GET', f'classes/{self.test_class_id}/attendance')
        if success:
            attendance = response.json()
            self.log_test("Get Attendance", True)
            if len(attendance) > 0:
                self.log_test("Attendance Records Not Empty", True)
            else:
                self.log_test("Attendance Records Not Empty", False, "No attendance records found")
        else:
            self.log_test("Get Attendance", False, f"Status: {response.status_code}")
        
        return True

    def test_marks_management(self):
        """Test marks management"""
        print("\n📝 Testing Marks Management...")
        
        if not self.test_class_id or not self.test_student_id:
            self.log_test("Marks Management", False, "No test class or student available")
            return False
        
        # Add marks
        marks_records = [{
            "student_id": self.test_student_id,
            "component": "Assignment 1",
            "max_marks": 100.0,
            "obtained_marks": 85.0
        }]
        
        success, response = self.make_request('POST', f'classes/{self.test_class_id}/marks', marks_records)
        if success:
            self.log_test("Add Marks", True)
        else:
            self.log_test("Add Marks", False, f"Status: {response.status_code}")
            return False
        
        # Get marks
        success, response = self.make_request('GET', f'classes/{self.test_class_id}/marks')
        if success:
            marks = response.json()
            self.log_test("Get Marks", True)
            if len(marks) > 0:
                self.log_test("Marks Records Not Empty", True)
            else:
                self.log_test("Marks Records Not Empty", False, "No marks records found")
        else:
            self.log_test("Get Marks", False, f"Status: {response.status_code}")
        
        return True

    def test_ta_management(self):
        """Test TA assignment and management"""
        print("\n👨‍🏫 Testing TA Management...")
        
        if not self.test_class_id:
            self.log_test("TA Management", False, "No test class available")
            return False
        
        # Get available TAs
        success, response = self.make_request('GET', 'users?role=ta')
        if success:
            tas = response.json()
            self.log_test("Get Available TAs", True)
            if len(tas) > 0:
                self.test_ta_id = tas[0].get('email')  # Use email as ID for TA assignment
                self.log_test("TAs List Not Empty", True)
            else:
                self.log_test("TAs List Not Empty", False, "No TAs found")
                return False
        else:
            self.log_test("Get Available TAs", False, f"Status: {response.status_code}")
            return False
        
        # Assign TA to class
        ta_assignment = {"ta_id": self.test_ta_id}
        success, response = self.make_request('POST', f'classes/{self.test_class_id}/tas', ta_assignment)
        if success:
            self.log_test("Assign TA to Class", True)
        else:
            self.log_test("Assign TA to Class", False, f"Status: {response.status_code}")
            return False
        
        # Get class TAs
        success, response = self.make_request('GET', f'classes/{self.test_class_id}/tas')
        if success:
            class_tas = response.json()
            self.log_test("Get Class TAs", True)
            if len(class_tas) > 0:
                self.log_test("Class TAs Not Empty", True)
            else:
                self.log_test("Class TAs Not Empty", False, "No TAs assigned to class")
        else:
            self.log_test("Get Class TAs", False, f"Status: {response.status_code}")
        
        return True

    def test_research_module(self):
        """Test research module endpoints"""
        print("\n🔬 Testing Research Module...")
        
        # Login as admin
        self.make_request('POST', 'auth/login', self.admin_creds)
        
        # Test grants
        test_grant = {
            "title": "Test Research Grant",
            "funding_agency": "Test Agency",
            "amount": 500000.0,
            "status": "Draft",
            "pi_name": "Prof. Test",
            "start_date": "2026-01-01",
            "end_date": "2026-12-31"
        }
        
        success, response = self.make_request('POST', 'research/grants', test_grant, 200)
        grant_id = None
        if success:
            grant_data = response.json()
            grant_id = grant_data.get('id')
            self.log_test("Create Grant", True)
        else:
            self.log_test("Create Grant", False, f"Status: {response.status_code}")
        
        # Get grants
        success, response = self.make_request('GET', 'research/grants')
        self.log_test("Get Grants", success, "" if success else f"Status: {response.status_code}")
        
        # Test research students
        test_student = {
            "name": "Test Research Student",
            "email": "research.student@test.edu",
            "program": "PhD",
            "thesis_title": "Test Thesis",
            "status": "Active"
        }
        
        success, response = self.make_request('POST', 'research/students', test_student, 200)
        student_id = None
        if success:
            student_data = response.json()
            student_id = student_data.get('id')
            self.log_test("Create Research Student", True)
        else:
            self.log_test("Create Research Student", False, f"Status: {response.status_code}")
        
        # Get research students
        success, response = self.make_request('GET', 'research/students')
        self.log_test("Get Research Students", success, "" if success else f"Status: {response.status_code}")
        
        # Test publications
        test_publication = {
            "title": "Test Publication",
            "journal_conference": "Test Journal",
            "authors": "Test Author",
            "year": 2026,
            "status": "Published"
        }
        
        success, response = self.make_request('POST', 'research/publications', test_publication, 200)
        self.log_test("Create Publication", success, "" if success else f"Status: {response.status_code}")
        
        # Get publications
        success, response = self.make_request('GET', 'research/publications')
        self.log_test("Get Publications", success, "" if success else f"Status: {response.status_code}")
        
        return True

    def test_consultancy_module(self):
        """Test consultancy module endpoints"""
        print("\n💼 Testing Consultancy Module...")
        
        # Login as admin
        self.make_request('POST', 'auth/login', self.admin_creds)
        
        # Create consultancy project
        test_project = {
            "project_title": "Test Consultancy Project",
            "client_name": "Test Client",
            "pi_name": "Prof. Test",
            "nature": "R&D&T",
            "status": "Active"
        }
        
        success, response = self.make_request('POST', 'consultancy/projects', test_project, 200)
        project_id = None
        if success:
            project_data = response.json()
            project_id = project_data.get('id')
            self.log_test("Create Consultancy Project", True)
        else:
            self.log_test("Create Consultancy Project", False, f"Status: {response.status_code}")
        
        # Get consultancy projects
        success, response = self.make_request('GET', 'consultancy/projects')
        self.log_test("Get Consultancy Projects", success, "" if success else f"Status: {response.status_code}")
        
        # Test costing update
        if project_id:
            test_costing = {
                "cf_pi": 100000.0,
                "cf_copi1": 50000.0,
                "pss": 200000.0,
                "oe": 50000.0,
                "overhead_percent": 20.0,
                "gst_percent": 18.0
            }
            
            success, response = self.make_request('PUT', f'consultancy/projects/{project_id}/costing', test_costing, 200)
            self.log_test("Update Consultancy Costing", success, "" if success else f"Status: {response.status_code}")
        
        return True

    def test_budget_module(self):
        """Test budget module endpoints"""
        print("\n💰 Testing Budget Module...")
        
        # Login as admin
        self.make_request('POST', 'auth/login', self.admin_creds)
        
        # Create budget head
        test_head = {
            "name": "Test Budget Head",
            "description": "Test budget head for API testing",
            "source": "Government Grant"
        }
        
        success, response = self.make_request('POST', 'budget/heads', test_head, 200)
        head_id = None
        if success:
            head_data = response.json()
            head_id = head_data.get('id')
            self.log_test("Create Budget Head", True)
        else:
            self.log_test("Create Budget Head", False, f"Status: {response.status_code}")
        
        # Get budget heads
        success, response = self.make_request('GET', 'budget/heads')
        self.log_test("Get Budget Heads", success, "" if success else f"Status: {response.status_code}")
        
        # Test fund allocation
        if head_id:
            test_allocation = {
                "head_id": head_id,
                "amount": 1000000.0,
                "source": "Government Grant",
                "date": "2026-01-01"
            }
            
            success, response = self.make_request('POST', 'budget/allocations', test_allocation, 200)
            self.log_test("Create Fund Allocation", success, "" if success else f"Status: {response.status_code}")
        
        # Get allocations
        success, response = self.make_request('GET', 'budget/allocations')
        self.log_test("Get Fund Allocations", success, "" if success else f"Status: {response.status_code}")
        
        # Test expenditure
        if head_id:
            test_expenditure = {
                "head_id": head_id,
                "amount": 50000.0,
                "date": "2026-01-15",
                "description": "Test expenditure",
                "vendor": "Test Vendor"
            }
            
            success, response = self.make_request('POST', 'budget/expenditures', test_expenditure, 200)
            self.log_test("Create Expenditure", success, "" if success else f"Status: {response.status_code}")
        
        # Get expenditures
        success, response = self.make_request('GET', 'budget/expenditures')
        self.log_test("Get Expenditures", success, "" if success else f"Status: {response.status_code}")
        
        # Get budget summary
        success, response = self.make_request('GET', 'budget/summary')
        self.log_test("Get Budget Summary", success, "" if success else f"Status: {response.status_code}")
        
        return True

    def test_budget_edit_functionality(self):
        """Test budget allocation and expenditure edit functionality"""
        print("\n✏️ Testing Budget Edit Functionality...")
        
        # Login as admin
        self.make_request('POST', 'auth/login', self.admin_creds)
        
        # Create budget head first
        test_head = {
            "name": "Test Edit Budget Head",
            "description": "Test budget head for edit testing",
            "source": "Test Grant"
        }
        
        success, response = self.make_request('POST', 'budget/heads', test_head, 200)
        head_id = None
        if success:
            head_data = response.json()
            head_id = head_data.get('id')
            self.log_test("Create Budget Head for Edit Test", True)
        else:
            self.log_test("Create Budget Head for Edit Test", False, f"Status: {response.status_code}")
            return False
        
        # Create allocation to edit
        test_allocation = {
            "head_id": head_id,
            "amount": 500000.0,
            "source": "Initial Grant",
            "date": "2026-01-01",
            "notes": "Initial allocation"
        }
        
        success, response = self.make_request('POST', 'budget/allocations', test_allocation, 200)
        alloc_id = None
        if success:
            alloc_data = response.json()
            alloc_id = alloc_data.get('id')
            self.log_test("Create Allocation for Edit Test", True)
        else:
            self.log_test("Create Allocation for Edit Test", False, f"Status: {response.status_code}")
            return False
        
        # Test PUT update for allocation
        updated_allocation = {
            "head_id": head_id,
            "amount": 750000.0,
            "source": "Updated Grant",
            "date": "2026-01-01",
            "notes": "Updated allocation amount"
        }
        
        success, response = self.make_request('PUT', f'budget/allocations/{alloc_id}', updated_allocation, 200)
        self.log_test("Update Allocation via PUT", success, "" if success else f"Status: {response.status_code}")
        
        # Create expenditure to edit
        test_expenditure = {
            "head_id": head_id,
            "amount": 25000.0,
            "date": "2026-01-15",
            "description": "Initial expenditure",
            "vendor": "Test Vendor",
            "notes": "Initial expense"
        }
        
        success, response = self.make_request('POST', 'budget/expenditures', test_expenditure, 200)
        exp_id = None
        if success:
            exp_data = response.json()
            exp_id = exp_data.get('id')
            self.log_test("Create Expenditure for Edit Test", True)
        else:
            self.log_test("Create Expenditure for Edit Test", False, f"Status: {response.status_code}")
            return False
        
        # Test PUT update for expenditure
        updated_expenditure = {
            "head_id": head_id,
            "amount": 35000.0,
            "date": "2026-01-15",
            "description": "Updated expenditure description",
            "vendor": "Updated Vendor",
            "notes": "Updated expense details"
        }
        
        success, response = self.make_request('PUT', f'budget/expenditures/{exp_id}', updated_expenditure, 200)
        self.log_test("Update Expenditure via PUT", success, "" if success else f"Status: {response.status_code}")
        
        return True

    def test_calendar_events_api(self):
        """Test calendar events API that aggregates from multiple sources"""
        print("\n📅 Testing Calendar Events API...")
        
        # Login as admin
        self.make_request('POST', 'auth/login', self.admin_creds)
        
        # Create test data for calendar events
        
        # 1. Create research student and milestone
        test_student = {
            "name": "Calendar Test Student",
            "email": "calendar.student@test.edu",
            "program": "PhD",
            "thesis_title": "Calendar Test Thesis",
            "status": "Active"
        }
        
        success, response = self.make_request('POST', 'research/students', test_student, 200)
        student_id = None
        if success:
            student_data = response.json()
            student_id = student_data.get('id')
            self.log_test("Create Student for Calendar Test", True)
        else:
            self.log_test("Create Student for Calendar Test", False, f"Status: {response.status_code}")
        
        # 2. Create milestone with deadline
        if student_id:
            test_milestone = {
                "student_id": student_id,
                "title": "Calendar Test Milestone",
                "deadline": "2026-03-15",
                "status": "Pending",
                "notes": "Test milestone for calendar"
            }
            
            success, response = self.make_request('POST', 'research/milestones', test_milestone, 200)
            self.log_test("Create Milestone for Calendar", success, "" if success else f"Status: {response.status_code}")
        
        # 3. Create meeting
        if student_id:
            test_meeting = {
                "student_id": student_id,
                "date": "2026-02-20",
                "notes": "Calendar test meeting"
            }
            
            success, response = self.make_request('POST', 'research/meetings', test_meeting, 200)
            self.log_test("Create Meeting for Calendar", success, "" if success else f"Status: {response.status_code}")
        
        # 4. Create grant with dates
        test_grant = {
            "title": "Calendar Test Grant",
            "funding_agency": "Test Agency",
            "amount": 500000.0,
            "status": "Active",
            "pi_name": "Prof. Test",
            "start_date": "2026-01-01",
            "end_date": "2026-12-31"
        }
        
        success, response = self.make_request('POST', 'research/grants', test_grant, 200)
        self.log_test("Create Grant for Calendar", success, "" if success else f"Status: {response.status_code}")
        
        # 5. Create consultancy with dates
        test_consultancy = {
            "project_title": "Calendar Test Consultancy",
            "client_name": "Test Client",
            "pi_name": "Prof. Test",
            "start_date": "2026-02-01",
            "end_date": "2026-11-30",
            "status": "Active"
        }
        
        success, response = self.make_request('POST', 'consultancy/projects', test_consultancy, 200)
        self.log_test("Create Consultancy for Calendar", success, "" if success else f"Status: {response.status_code}")
        
        # 6. Create news event
        test_news = {
            "title": "Calendar Test Event",
            "content": "Test event for calendar",
            "category": "event",
            "date": "2026-04-10"
        }
        
        success, response = self.make_request('POST', 'content/news', test_news, 200)
        self.log_test("Create News Event for Calendar", success, "" if success else f"Status: {response.status_code}")
        
        # Test calendar events API
        success, response = self.make_request('GET', 'calendar/events')
        if success:
            events = response.json()
            self.log_test("Get Calendar Events", True)
            
            # Check if events are returned
            if len(events) > 0:
                self.log_test("Calendar Events Not Empty", True)
                
                # Check for different event types
                event_types = set(event.get('type') for event in events)
                expected_types = {'milestone', 'meeting', 'grant', 'grant-start', 'consultancy', 'event'}
                
                for event_type in expected_types:
                    if event_type in event_types:
                        self.log_test(f"Calendar Event Type: {event_type}", True)
                    else:
                        self.log_test(f"Calendar Event Type: {event_type}", False, "Event type not found in response")
                
                # Check event structure
                sample_event = events[0]
                required_fields = ['id', 'title', 'date', 'type']
                for field in required_fields:
                    if field in sample_event:
                        self.log_test(f"Calendar Event Field: {field}", True)
                    else:
                        self.log_test(f"Calendar Event Field: {field}", False, "Required field missing")
            else:
                self.log_test("Calendar Events Not Empty", False, "No events returned")
        else:
            self.log_test("Get Calendar Events", False, f"Status: {response.status_code}")
        
        return True

    def test_user_management(self):
        """Test user management endpoints"""
        print("\n👥 Testing User Management...")
        
        # Login as admin
        self.make_request('POST', 'auth/login', self.admin_creds)
        
        # Create test TA user
        test_ta = {
            "email": "test.ta@iiti.ac.in",
            "password": "testpass123",
            "name": "Test TA",
            "role": "ta",
            "department": "Computer Science"
        }
        
        success, response = self.make_request('POST', 'users', test_ta, 200)
        ta_id = None
        if success:
            ta_data = response.json()
            ta_id = ta_data.get('id')
            self.log_test("Create TA User", True)
        else:
            self.log_test("Create TA User", False, f"Status: {response.status_code}")
        
        # Get all users
        success, response = self.make_request('GET', 'users')
        self.log_test("Get All Users", success, "" if success else f"Status: {response.status_code}")
        
        # Get users by role
        success, response = self.make_request('GET', 'users?role=ta')
        self.log_test("Get Users by Role", success, "" if success else f"Status: {response.status_code}")
        
        return True

    def run_all_tests(self):
        """Run all test suites"""
        print(f"🚀 Starting Professor Stack API Tests")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Run test suites
        self.test_auth_endpoints()
        self.test_dashboard_stats()
        self.test_user_management()
        self.test_class_management()
        self.test_student_management()
        self.test_attendance_management()
        self.test_marks_management()
        self.test_research_module()
        self.test_consultancy_module()
        self.test_budget_module()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print(f"❌ {self.tests_run - self.tests_passed} tests failed")
            return 1

def main():
    tester = ProfessorStackAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())