#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class NewFeaturesAPITester:
    def __init__(self, base_url="https://research-teach.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Test credentials
        self.admin_creds = {"email": "priyansh@iiti.ac.in", "password": "07662404040"}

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

    def make_request(self, method, endpoint, data=None, expected_status=200, auth_required=True):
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

    def test_public_api_endpoints(self):
        """Test public API endpoints that don't require authentication"""
        print("\n🌐 Testing Public API Endpoints (No Auth Required)...")
        
        # Test public profile
        success, response = self.make_request('GET', 'public/profile', auth_required=False)
        if success:
            profile = response.json()
            self.log_test("Public Profile API", True)
            
            # Check required profile fields
            required_fields = ['name', 'designation', 'department', 'institution', 'bio', 'interests', 'education', 'experience', 'contact', 'social']
            for field in required_fields:
                if field in profile:
                    self.log_test(f"Profile Field: {field}", True)
                else:
                    self.log_test(f"Profile Field: {field}", False, "Field missing")
        else:
            self.log_test("Public Profile API", False, f"Status: {response.status_code}")
        
        # Test public publications
        success, response = self.make_request('GET', 'public/publications', auth_required=False)
        if success:
            publications = response.json()
            self.log_test("Public Publications API", True)
            if isinstance(publications, list):
                self.log_test("Publications is List", True)
            else:
                self.log_test("Publications is List", False, f"Expected list, got {type(publications)}")
        else:
            self.log_test("Public Publications API", False, f"Status: {response.status_code}")
        
        # Test public students
        success, response = self.make_request('GET', 'public/students', auth_required=False)
        if success:
            students = response.json()
            self.log_test("Public Students API", True)
            if isinstance(students, list):
                self.log_test("Students is List", True)
            else:
                self.log_test("Students is List", False, f"Expected list, got {type(students)}")
        else:
            self.log_test("Public Students API", False, f"Status: {response.status_code}")
        
        # Test public grants
        success, response = self.make_request('GET', 'public/grants', auth_required=False)
        if success:
            grants = response.json()
            self.log_test("Public Grants API", True)
            if isinstance(grants, list):
                self.log_test("Grants is List", True)
            else:
                self.log_test("Grants is List", False, f"Expected list, got {type(grants)}")
        else:
            self.log_test("Public Grants API", False, f"Status: {response.status_code}")
        
        # Test public consultancy
        success, response = self.make_request('GET', 'public/consultancy', auth_required=False)
        if success:
            consultancy = response.json()
            self.log_test("Public Consultancy API", True)
            if isinstance(consultancy, list):
                self.log_test("Consultancy is List", True)
            else:
                self.log_test("Consultancy is List", False, f"Expected list, got {type(consultancy)}")
        else:
            self.log_test("Public Consultancy API", False, f"Status: {response.status_code}")
        
        # Test public courses
        success, response = self.make_request('GET', 'public/courses', auth_required=False)
        if success:
            courses = response.json()
            self.log_test("Public Courses API", True)
            if isinstance(courses, list):
                self.log_test("Courses is List", True)
            else:
                self.log_test("Courses is List", False, f"Expected list, got {type(courses)}")
        else:
            self.log_test("Public Courses API", False, f"Status: {response.status_code}")

    def test_enhanced_publication_model(self):
        """Test enhanced publication model with category field"""
        print("\n📚 Testing Enhanced Publication Model...")
        
        # Login as admin
        self.make_request('POST', 'auth/login', self.admin_creds)
        
        # Test creating publications with different categories
        categories = ['Journal', 'Conference', 'Book Chapter', 'Book']
        
        for category in categories:
            test_publication = {
                "title": f"Test {category} Publication",
                "journal_conference": f"Test {category} Venue",
                "authors": "Test Author",
                "year": 2026,
                "category": category,
                "status": "Published",
                "visible_on_website": True
            }
            
            success, response = self.make_request('POST', 'research/publications', test_publication, 200)
            self.log_test(f"Create {category} Publication", success, "" if success else f"Status: {response.status_code}")

    def test_enhanced_research_student_model(self):
        """Test enhanced research student model with new fields"""
        print("\n👨‍🎓 Testing Enhanced Research Student Model...")
        
        # Login as admin
        self.make_request('POST', 'auth/login', self.admin_creds)
        
        # Test creating research student with enhanced fields
        enhanced_student = {
            "name": "Enhanced Test Student",
            "email": "enhanced.student@test.edu",
            "program": "PhD",
            "thesis_title": "Advanced Research in Test Engineering",
            "research_area": "Pavement Materials and Testing",
            "supervisor": "Dr. Priyansh Singh",
            "co_supervisor": "Dr. Co-Supervisor",
            "roll_number": "2026PHD001",
            "funding_source": "CSIR Fellowship",
            "enrollment_date": "2026-01-01",
            "expected_completion": "2029-12-31",
            "status": "Active",
            "visible_on_website": True
        }
        
        success, response = self.make_request('POST', 'research/students', enhanced_student, 200)
        if success:
            student_data = response.json()
            self.log_test("Create Enhanced Research Student", True)
            
            # Check if all enhanced fields are present
            enhanced_fields = ['thesis_title', 'research_area', 'supervisor', 'co_supervisor', 'roll_number', 'funding_source']
            for field in enhanced_fields:
                if field in student_data:
                    self.log_test(f"Enhanced Field: {field}", True)
                else:
                    self.log_test(f"Enhanced Field: {field}", False, "Field missing in response")
        else:
            self.log_test("Create Enhanced Research Student", False, f"Status: {response.status_code}")

    def test_password_change_endpoint(self):
        """Test password change functionality"""
        print("\n🔐 Testing Password Change Endpoint...")
        
        # Login as admin
        success, response = self.make_request('POST', 'auth/login', self.admin_creds)
        if not success:
            self.log_test("Password Change Test Setup", False, "Could not login")
            return
        
        # Test password change with correct current password
        password_change_data = {
            "current_password": "07662404040",
            "new_password": "newpassword123"
        }
        
        success, response = self.make_request('POST', 'auth/change-password', password_change_data, 200)
        if success:
            self.log_test("Password Change with Correct Current Password", True)
            
            # Change password back to original
            password_change_back = {
                "current_password": "newpassword123",
                "new_password": "07662404040"
            }
            
            success, response = self.make_request('POST', 'auth/change-password', password_change_back, 200)
            self.log_test("Password Change Back to Original", success, "" if success else f"Status: {response.status_code}")
        else:
            self.log_test("Password Change with Correct Current Password", False, f"Status: {response.status_code}")
        
        # Test password change with incorrect current password
        wrong_password_data = {
            "current_password": "wrongpassword",
            "new_password": "newpassword123"
        }
        
        success, response = self.make_request('POST', 'auth/change-password', wrong_password_data, 400)
        self.log_test("Password Change with Wrong Current Password (Should Fail)", success, "" if success else f"Expected 400, got {response.status_code}")

    def test_attendance_toggle_functionality(self):
        """Test attendance toggle functionality"""
        print("\n📅 Testing Attendance Toggle Functionality...")
        
        # Login as admin
        self.make_request('POST', 'auth/login', self.admin_creds)
        
        # Get existing classes
        success, response = self.make_request('GET', 'classes')
        if not success or not response.json():
            self.log_test("Attendance Toggle Test Setup", False, "No classes available")
            return
        
        class_id = response.json()[0]['id']
        
        # Get students in the class
        success, response = self.make_request('GET', f'classes/{class_id}/students')
        if not success or not response.json():
            self.log_test("Attendance Toggle Test Setup", False, "No students in class")
            return
        
        student_id = response.json()[0]['id']
        
        # Test marking attendance as present
        attendance_present = [{
            "student_id": student_id,
            "date": "2026-01-20",
            "status": "present"
        }]
        
        success, response = self.make_request('POST', f'classes/{class_id}/attendance', attendance_present)
        self.log_test("Mark Attendance as Present", success, "" if success else f"Status: {response.status_code}")
        
        # Test toggling to absent
        attendance_absent = [{
            "student_id": student_id,
            "date": "2026-01-20",
            "status": "absent"
        }]
        
        success, response = self.make_request('POST', f'classes/{class_id}/attendance', attendance_absent)
        self.log_test("Toggle Attendance to Absent", success, "" if success else f"Status: {response.status_code}")

    def run_all_tests(self):
        """Run all new feature tests"""
        print(f"🚀 Starting New Features API Tests")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Run test suites for new features
        self.test_public_api_endpoints()
        self.test_enhanced_publication_model()
        self.test_enhanced_research_student_model()
        self.test_password_change_endpoint()
        self.test_attendance_toggle_functionality()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 New Features Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All new feature tests passed!")
            return 0
        else:
            print(f"❌ {self.tests_run - self.tests_passed} tests failed")
            return 1

def main():
    tester = NewFeaturesAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())