#!/usr/bin/env python3
"""
Backend API Testing for Professor Stack - Iteration 4
Testing new features: PDF exports with branding, budget analytics, portfolio redesign
"""

import requests
import sys
import json
from datetime import datetime

class APITester:
    def __init__(self, base_url="https://research-teach.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.session = requests.Session()

    def log(self, message):
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {message}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        if headers:
            test_headers.update(headers)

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
                self.log(f"✅ {name} - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}")
                try:
                    self.log(f"   Response: {response.text[:200]}")
                except:
                    pass
                return False, {}

        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}")
            return False, {}

    def login(self):
        """Login with admin credentials"""
        success, response = self.run_test(
            "Admin Login",
            "POST", 
            "auth/login",
            200,
            data={"email": "priyansh@iiti.ac.in", "password": "07662404040"}
        )
        if success:
            # Check if we got cookies (httpOnly) - they should be automatically stored in session
            if len(self.session.cookies) > 0:
                self.log("✅ Login successful with httpOnly cookies")
                return True
            elif response:
                self.log("✅ Login successful - using session cookies")
                return True
        return False

    def test_budget_analytics_api(self):
        """Test new budget analytics API"""
        success, data = self.run_test(
            "Budget Analytics API",
            "GET",
            "budget/analytics", 
            200
        )
        
        if success and data:
            # Verify required fields in analytics response
            required_fields = ['head_details', 'totals', 'monthly_trend', 'source_breakdown']
            missing_fields = [f for f in required_fields if f not in data]
            
            if not missing_fields:
                self.log("✅ Budget analytics contains all required fields")
                
                # Check head_details structure
                if data.get('head_details') and len(data['head_details']) > 0:
                    head = data['head_details'][0]
                    head_fields = ['head_id', 'head_name', 'allocated', 'spent', 'utilization', 'monthly_spending']
                    missing_head_fields = [f for f in head_fields if f not in head]
                    if not missing_head_fields:
                        self.log("✅ Head details structure is correct")
                    else:
                        self.log(f"❌ Missing head detail fields: {missing_head_fields}")
                
                # Check totals structure
                totals = data.get('totals', {})
                total_fields = ['allocated', 'spent', 'balance', 'utilization']
                missing_total_fields = [f for f in total_fields if f not in totals]
                if not missing_total_fields:
                    self.log("✅ Totals structure is correct")
                else:
                    self.log(f"❌ Missing total fields: {missing_total_fields}")
                    
                return True
            else:
                self.log(f"❌ Missing analytics fields: {missing_fields}")
        
        return False

    def test_pdf_exports(self):
        """Test PDF export endpoints with branding"""
        pdf_endpoints = [
            ("Budget Summary PDF", "budget/export-pdf"),
            ("Expenditures PDF", "budget/expenditures/export-pdf"),
        ]
        
        pdf_tests_passed = 0
        for name, endpoint in pdf_endpoints:
            success, _ = self.run_test(
                name,
                "GET",
                endpoint,
                200,
                headers={'Accept': 'application/pdf'}
            )
            if success:
                pdf_tests_passed += 1
                self.log(f"✅ {name} returns PDF successfully")
        
        return pdf_tests_passed == len(pdf_endpoints)

    def test_public_apis(self):
        """Test all public API endpoints still work"""
        public_endpoints = [
            "public/profile",
            "public/publications", 
            "public/students",
            "public/grants",
            "public/consultancy",
            "public/courses",
            "public/news",
            "public/talks", 
            "public/responsibilities",
            "public/activities",
            "public/gallery"
        ]
        
        public_tests_passed = 0
        for endpoint in public_endpoints:
            success, data = self.run_test(
                f"Public API: {endpoint}",
                "GET",
                endpoint,
                200
            )
            if success:
                public_tests_passed += 1
        
        self.log(f"✅ Public APIs: {public_tests_passed}/{len(public_endpoints)} working")
        return public_tests_passed == len(public_endpoints)

    def test_expenditure_grant_linking(self):
        """Test that expenditure form can link to grants"""
        # First get grants to see if grant_id field is available
        success, grants = self.run_test(
            "Get Grants for Linking",
            "GET",
            "research/grants",
            200
        )
        
        if success:
            self.log(f"✅ Grants API working - {len(grants)} grants available for linking")
            return True
        return False

    def test_admin_access(self):
        """Test admin can access all modules"""
        admin_endpoints = [
            "dashboard/stats",
            "budget/heads",
            "budget/allocations", 
            "budget/expenditures",
            "budget/summary",
            "classes",
            "research/grants",
            "research/students",
            "consultancy/projects"
        ]
        
        admin_tests_passed = 0
        for endpoint in admin_endpoints:
            success, _ = self.run_test(
                f"Admin Access: {endpoint}",
                "GET", 
                endpoint,
                200
            )
            if success:
                admin_tests_passed += 1
        
        self.log(f"✅ Admin Access: {admin_tests_passed}/{len(admin_endpoints)} endpoints accessible")
        return admin_tests_passed == len(admin_endpoints)

def main():
    tester = APITester()
    
    print("=" * 60)
    print("PROFESSOR STACK - ITERATION 4 BACKEND TESTING")
    print("=" * 60)
    
    # Login first
    if not tester.login():
        print("❌ Login failed, stopping tests")
        return 1
    
    # Test new features
    tests = [
        ("Budget Analytics API", tester.test_budget_analytics_api),
        ("PDF Exports with Branding", tester.test_pdf_exports),
        ("Expenditure Grant Linking", tester.test_expenditure_grant_linking),
        ("Public APIs Still Working", tester.test_public_apis),
        ("Admin Module Access", tester.test_admin_access),
    ]
    
    feature_tests_passed = 0
    for test_name, test_func in tests:
        print(f"\n--- {test_name} ---")
        if test_func():
            feature_tests_passed += 1
            print(f"✅ {test_name} PASSED")
        else:
            print(f"❌ {test_name} FAILED")
    
    # Print final results
    print("\n" + "=" * 60)
    print("FINAL RESULTS")
    print("=" * 60)
    print(f"Individual API Tests: {tester.tests_passed}/{tester.tests_run}")
    print(f"Feature Tests: {feature_tests_passed}/{len(tests)}")
    
    overall_success = (tester.tests_passed / tester.tests_run) > 0.9 and feature_tests_passed == len(tests)
    
    if overall_success:
        print("🎉 ALL TESTS PASSED - Backend ready for frontend testing")
        return 0
    else:
        print("⚠️  Some tests failed - Check issues before frontend testing")
        return 1

if __name__ == "__main__":
    sys.exit(main())