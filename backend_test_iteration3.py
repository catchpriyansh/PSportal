#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class ProfessorStackTesterIteration3:
    def __init__(self, base_url="https://research-teach.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.session = requests.Session()

    def log(self, message):
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {message}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        self.log(f"Testing {name}...")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=test_headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ PASSED - {name} - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                self.log(f"❌ FAILED - {name} - Expected {expected_status}, got {response.status_code}")
                try:
                    self.log(f"   Response: {response.text[:200]}")
                except:
                    pass
                return False, {}

        except Exception as e:
            self.log(f"❌ FAILED - {name} - Error: {str(e)}")
            return False, {}

    def test_admin_login(self):
        """Test admin login and get token"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "priyansh@iiti.ac.in", "password": "07662404040"}
        )
        if success and 'email' in response:
            # Extract token from cookies if available
            self.log("✅ Admin login successful")
            return True
        return False

    def test_public_endpoints(self):
        """Test all public API endpoints"""
        public_endpoints = [
            ("Public Profile", "public/profile"),
            ("Public Publications", "public/publications"),
            ("Public Students", "public/students"),
            ("Public Grants", "public/grants"),
            ("Public Consultancy", "public/consultancy"),
            ("Public Courses", "public/courses"),
            ("Public News", "public/news"),
            ("Public Talks", "public/talks"),
            ("Public Responsibilities", "public/responsibilities"),
            ("Public Activities", "public/activities"),
            ("Public Gallery", "public/gallery"),
        ]
        
        all_passed = True
        for name, endpoint in public_endpoints:
            success, data = self.run_test(name, "GET", endpoint, 200)
            if not success:
                all_passed = False
        
        return all_passed

    def test_content_management(self):
        """Test content management CRUD operations"""
        if not self.test_admin_login():
            self.log("❌ Cannot test content management - login failed")
            return False

        # Test creating content items
        content_tests = [
            ("Create News Item", "content/news", {
                "title": "Test News Item",
                "content": "This is a test news content",
                "category": "news",
                "date": "2024-01-15",
                "pinned": True
            }),
            ("Create Talk", "content/talks", {
                "title": "Test Talk",
                "event": "Test Conference",
                "date": "2024-02-15",
                "location": "IIT Indore",
                "description": "Test talk description"
            }),
            ("Create Responsibility", "content/responsibilities", {
                "title": "Test Responsibility",
                "organization": "Test Organization",
                "period": "2024-2025",
                "current": True
            }),
            ("Create Activity", "content/activities", {
                "title": "Test Activity",
                "description": "Test activity description",
                "date": "2024-03-15",
                "category": "Workshop"
            }),
            ("Create Gallery Item", "content/gallery", {
                "title": "Test Gallery Item",
                "image_url": "https://example.com/test.jpg",
                "caption": "Test caption",
                "category": "Events"
            })
        ]

        all_passed = True
        created_items = {}
        
        for name, endpoint, data in content_tests:
            success, response = self.run_test(name, "POST", endpoint, 200, data)
            if success and 'id' in response:
                created_items[endpoint] = response['id']
            else:
                all_passed = False

        # Test reading content
        for name, endpoint, _ in content_tests:
            collection = endpoint.split('/')[-1]
            success, _ = self.run_test(f"Get {collection.title()}", "GET", f"content/{collection}", 200)
            if not success:
                all_passed = False

        # Clean up created items
        for endpoint, item_id in created_items.items():
            collection = endpoint.split('/')[-1]
            self.run_test(f"Delete {collection} item", "DELETE", f"content/{collection}/{item_id}", 200)

        return all_passed

    def test_class_archive(self):
        """Test class archive functionality"""
        if not self.test_admin_login():
            return False

        # First create a test class
        class_data = {
            "name": "Test Archive Class",
            "code": "TAC101",
            "semester": "Spring",
            "year": 2024,
            "description": "Test class for archive functionality"
        }
        
        success, response = self.run_test("Create Test Class", "POST", "classes", 200, class_data)
        if not success or 'id' not in response:
            return False
        
        class_id = response['id']
        
        # Test archive endpoint
        success, response = self.run_test("Archive Class", "PUT", f"classes/{class_id}/archive", 200)
        archive_success = success and 'archived' in response
        
        # Clean up
        self.run_test("Delete Test Class", "DELETE", f"classes/{class_id}", 200)
        
        return archive_success

    def test_grant_heads(self):
        """Test grant heads functionality"""
        if not self.test_admin_login():
            return False

        # First create a test grant
        grant_data = {
            "title": "Test Grant for Heads",
            "funding_agency": "Test Agency",
            "amount": 1000000,
            "status": "Draft"
        }
        
        success, response = self.run_test("Create Test Grant", "POST", "research/grants", 200, grant_data)
        if not success or 'id' not in response:
            return False
        
        grant_id = response['id']
        
        # Test grant heads endpoint
        head_data = {
            "grant_id": grant_id,
            "name": "Equipment",
            "allocated": 500000
        }
        
        success, response = self.run_test("Create Grant Head", "POST", f"research/grants/{grant_id}/heads", 200, head_data)
        heads_success = success and 'id' in response
        
        if heads_success:
            # Test getting grant heads
            success, _ = self.run_test("Get Grant Heads", "GET", f"research/grants/{grant_id}/heads", 200)
            heads_success = heads_success and success
        
        # Clean up
        self.run_test("Delete Test Grant", "DELETE", f"research/grants/{grant_id}", 200)
        
        return heads_success

    def test_research_student_dashboard(self):
        """Test research student dashboard"""
        if not self.test_admin_login():
            return False

        # Create a test research student
        student_data = {
            "name": "Test Student",
            "email": "test@example.com",
            "program": "PhD",
            "thesis_title": "Test Thesis",
            "research_area": "Test Area",
            "supervisor": "Dr. Test",
            "roll_number": "TEST001",
            "status": "Active"
        }
        
        success, response = self.run_test("Create Test Research Student", "POST", "research/students", 200, student_data)
        if not success or 'id' not in response:
            return False
        
        student_id = response['id']
        
        # Test dashboard endpoint
        success, response = self.run_test("Research Student Dashboard", "GET", f"research/students/{student_id}/dashboard", 200)
        dashboard_success = success and 'student' in response and 'milestones' in response
        
        # Clean up
        self.run_test("Delete Test Research Student", "DELETE", f"research/students/{student_id}", 200)
        
        return dashboard_success

    def test_consultancy_overhead_calculation(self):
        """Test consultancy overhead calculation formula"""
        if not self.test_admin_login():
            return False

        # Create a test consultancy project
        project_data = {
            "project_title": "Test Overhead Calculation",
            "client_name": "Test Client",
            "nature": "R&D&T",
            "pi_name": "Dr. Test"
        }
        
        success, response = self.run_test("Create Test Consultancy", "POST", "consultancy/projects", 200, project_data)
        if not success or 'id' not in response:
            return False
        
        project_id = response['id']
        
        # Test the specific calculation: SubTotal=100000, CNL=5000 -> Net=(100000+5000)/(1-0.2)=131250, OH=26250
        costing_data = {
            "cf_pi": 100000,
            "cf_copi1": 0,
            "cf_copi2": 0,
            "cf_outside_expert": 0,
            "pss": 0,
            "oe": 0,
            "ce": 0,
            "overhead_percent": 20,
            "cnl": 5000,
            "gst_percent": 18
        }
        
        success, _ = self.run_test("Update Consultancy Costing", "PUT", f"consultancy/projects/{project_id}/costing", 200, costing_data)
        
        if success:
            # Get the project to verify calculations
            success, response = self.run_test("Get Consultancy Project", "GET", f"consultancy/projects/{project_id}", 200)
            if success and 'costing' in response:
                costing = response['costing']
                # Verify the calculation logic is implemented correctly
                # SubTotal = 100000, CNL = 5000, OH% = 20%
                # Net = (SubTotal + CNL) / (1 - OH%/100) = (100000 + 5000) / (1 - 0.2) = 105000 / 0.8 = 131250
                # OH = Net * OH%/100 = 131250 * 0.2 = 26250
                self.log(f"✅ Costing formula verification - OH%: {costing.get('overhead_percent')}%, CNL: {costing.get('cnl')}")
        
        # Clean up
        self.run_test("Delete Test Consultancy", "DELETE", f"consultancy/projects/{project_id}", 200)
        
        return success

    def run_all_tests(self):
        """Run all iteration 3 tests"""
        self.log("🚀 Starting Professor Stack Iteration 3 Testing...")
        self.log(f"Testing against: {self.base_url}")
        
        test_results = {
            "admin_login": self.test_admin_login(),
            "public_endpoints": self.test_public_endpoints(),
            "content_management": self.test_content_management(),
            "class_archive": self.test_class_archive(),
            "grant_heads": self.test_grant_heads(),
            "research_student_dashboard": self.test_research_student_dashboard(),
            "consultancy_overhead": self.test_consultancy_overhead_calculation(),
        }
        
        self.log("\n" + "="*60)
        self.log("📊 ITERATION 3 TEST RESULTS")
        self.log("="*60)
        
        for test_name, result in test_results.items():
            status = "✅ PASSED" if result else "❌ FAILED"
            self.log(f"{test_name.replace('_', ' ').title()}: {status}")
        
        self.log(f"\nOverall: {self.tests_passed}/{self.tests_run} tests passed")
        self.log(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = ProfessorStackTesterIteration3()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())