import requests
import sys
import json
from datetime import datetime

class ArtistGalleryAPITester:
    def __init__(self, base_url="https://brushwork-gallery.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                if files:
                    # Remove Content-Type for multipart/form-data
                    headers.pop('Content-Type', None)
                    response = requests.post(url, data=data, files=files, headers=headers)
                else:
                    response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                if files:
                    headers.pop('Content-Type', None)
                    response = requests.put(url, data=data, files=files, headers=headers)
                else:
                    response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                "test": name,
                "error": str(e)
            })
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API Status", "GET", "", 200)

    def test_login(self, username="admin", password="admin123"):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"username": username, "password": password}
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   Token obtained: {self.token[:20]}...")
            return True
        return False

    def test_auth_verify(self):
        """Test token verification"""
        if not self.token:
            print("❌ No token available for verification")
            return False
        return self.run_test("Auth Verification", "GET", "auth/verify", 200)[0]

    def test_categories_crud(self):
        """Test categories CRUD operations"""
        results = []
        
        # Get categories
        success, categories = self.run_test("Get Categories", "GET", "categories", 200)
        results.append(success)
        
        # Create category
        category_data = {
            "name": f"Test Category {datetime.now().strftime('%H%M%S')}",
            "description": "Test category description"
        }
        success, created_category = self.run_test(
            "Create Category", "POST", "categories", 200, data=category_data
        )
        results.append(success)
        
        if success and 'id' in created_category:
            category_id = created_category['id']
            
            # Get single category
            success, _ = self.run_test(
                "Get Single Category", "GET", f"categories/{category_id}", 200
            )
            results.append(success)
            
            # Update category
            update_data = {
                "name": f"Updated Category {datetime.now().strftime('%H%M%S')}",
                "description": "Updated description"
            }
            success, _ = self.run_test(
                "Update Category", "PUT", f"categories/{category_id}", 200, data=update_data
            )
            results.append(success)
            
            # Delete category
            success, _ = self.run_test(
                "Delete Category", "DELETE", f"categories/{category_id}", 200
            )
            results.append(success)
        
        return all(results)

    def test_mediums_crud(self):
        """Test mediums CRUD operations"""
        results = []
        
        # Get mediums
        success, mediums = self.run_test("Get Mediums", "GET", "mediums", 200)
        results.append(success)
        
        # Create medium
        medium_data = {
            "name": f"Test Medium {datetime.now().strftime('%H%M%S')}",
            "description": "Test medium description"
        }
        success, created_medium = self.run_test(
            "Create Medium", "POST", "mediums", 200, data=medium_data
        )
        results.append(success)
        
        if success and 'id' in created_medium:
            medium_id = created_medium['id']
            
            # Get single medium
            success, _ = self.run_test(
                "Get Single Medium", "GET", f"mediums/{medium_id}", 200
            )
            results.append(success)
            
            # Update medium
            update_data = {
                "name": f"Updated Medium {datetime.now().strftime('%H%M%S')}",
                "description": "Updated description"
            }
            success, _ = self.run_test(
                "Update Medium", "PUT", f"mediums/{medium_id}", 200, data=update_data
            )
            results.append(success)
            
            # Delete medium
            success, _ = self.run_test(
                "Delete Medium", "DELETE", f"mediums/{medium_id}", 200
            )
            results.append(success)
        
        return all(results)

    def test_paintings_endpoints(self):
        """Test paintings endpoints (without file upload for now)"""
        results = []
        
        # Get paintings
        success, paintings = self.run_test("Get Paintings", "GET", "paintings", 200)
        results.append(success)
        
        # Test with query parameters
        success, _ = self.run_test(
            "Get Paintings with Filters", "GET", 
            "paintings?sort_by=created_at&sort_order=desc&limit=10", 200
        )
        results.append(success)
        
        return all(results)

    def test_dashboard_stats(self):
        """Test dashboard stats endpoint"""
        if not self.token:
            print("❌ No token available for dashboard stats")
            return False
        return self.run_test("Dashboard Stats", "GET", "dashboard/stats", 200)[0]

    def test_enquiries_endpoint(self):
        """Test enquiries endpoint"""
        if not self.token:
            print("❌ No token available for enquiries")
            return False
        return self.run_test("Get Enquiries", "GET", "enquiries", 200)[0]

def main():
    print("🎨 Artist Gallery API Testing")
    print("=" * 50)
    
    tester = ArtistGalleryAPITester()
    
    # Test sequence
    tests = [
        ("Root Endpoint", tester.test_root_endpoint),
        ("Admin Login", tester.test_login),
        ("Auth Verification", tester.test_auth_verify),
        ("Categories CRUD", tester.test_categories_crud),
        ("Mediums CRUD", tester.test_mediums_crud),
        ("Paintings Endpoints", tester.test_paintings_endpoints),
        ("Dashboard Stats", tester.test_dashboard_stats),
        ("Enquiries Endpoint", tester.test_enquiries_endpoint),
    ]
    
    for test_name, test_func in tests:
        print(f"\n{'='*20} {test_name} {'='*20}")
        try:
            test_func()
        except Exception as e:
            print(f"❌ Test suite error: {e}")
    
    # Print summary
    print(f"\n{'='*50}")
    print(f"📊 FINAL RESULTS")
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.failed_tests:
        print(f"\n❌ Failed Tests:")
        for failure in tester.failed_tests:
            print(f"  - {failure}")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())