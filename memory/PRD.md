# Professor Stack - PRD

## Original Problem Statement
Prof. Priyansh Singh (IIT Indore, Civil Engineering) needs a comprehensive academic management system with modern public-facing portfolio website syncing real-time with admin portal. 4 modules: Teaching, Research, Consultancy (IIT Indore format), Budget.

## Architecture
- Frontend: React 19 + Tailwind + Shadcn/UI + Phosphor Icons + Recharts
- Backend: FastAPI + Motor (MongoDB) + JWT auth (httpOnly cookies)
- Database: MongoDB
- Exports: openpyxl (Excel), reportlab (PDF)

## Admin Credentials
- Email: priyansh@iiti.ac.in
- Password: 07662404040

## What's Been Implemented
### Phase 1 - Core Modules
- JWT auth, admin-only user creation, all 4 modules
### Phase 2 - Portfolio & Enhancements  
- Public portfolio, publication categories, enhanced research student fields
### Phase 3 - Major Feature Upgrade
- Modern multi-section portfolio with real-time DB sync
- Hero panel with news/vacancies/events managed from portal
- Photo gallery, talks, responsibilities, activities sections
- Content management system (5 content types) in admin portal
- Fixed consultancy overhead: 20% of NET cost (not subtotal)
- Green/red attendance toggles
- Course archiving
- Grant budget heads (Equipment, Consumable, etc.) linked to budget
- Research student integrated dashboard
- Dark/light logo integration
- Component splitting for maintainability (ClassDetail, Research)
