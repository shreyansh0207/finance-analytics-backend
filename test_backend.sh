#!/bin/bash

API_BASE="http://localhost:3000/api"
AUTH_TOKEN=""

echo "🚀 Testing Finance Backend API"
echo "================================"

# Function to make API calls
api_call() {
    local method=$1
    local endpoint=$2
    local data=$3
    
    if [ -n "$data" ]; then
        response=$(curl -s -w "\n%{http_code}" -X $method \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $AUTH_TOKEN" \
            -d "$data" \
            "$API_BASE$endpoint")
    else
        response=$(curl -s -w "\n%{http_code}" -X $method \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $AUTH_TOKEN" \
            "$API_BASE$endpoint")
    fi
    
    # Extract status code (last line)
    status_code=$(echo "$response" | tail -n1)
    # Extract response body (everything except last line)
    body=$(echo "$response" | sed '$d')
    
    echo "$body"
    return $status_code
}

# Test 1: Health Check
echo "1. Testing Health Check..."
response=$(api_call "GET" "/health")
if [[ $? -eq 200 ]]; then
    echo "✅ Health check passed"
else
    echo "❌ Health check failed"
fi
echo ""

# Test 2: Admin Login
echo "2. Testing Admin Login..."
response=$(api_call "POST" "/auth/login" '{"email":"admin@finance.com","password":"admin123"}' "")
if [[ $? -eq 200 ]]; then
    echo "✅ Admin login successful"
    # Extract token from response
    AUTH_TOKEN=$(echo "$response" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    echo "   Token: ${AUTH_TOKEN:0:20}..."
else
    echo "❌ Admin login failed"
    exit 1
fi
echo ""

# Test 3: Get Users (Admin)
echo "3. Testing Get Users..."
response=$(api_call "GET" "/users")
if [[ $? -eq 200 ]]; then
    user_count=$(echo "$response" | grep -o '"users":\[' | wc -l)
    echo "✅ Get users successful"
    echo "   Retrieved users list"
else
    echo "❌ Get users failed"
fi
echo ""

# Test 4: Create Financial Record
echo "4. Testing Create Financial Record..."
record_data='{"amount":150.75,"type":"income","category":"Test Income","date":"2024-04-01","description":"Test record"}'
response=$(api_call "POST" "/financial-records" "$record_data")
if [[ $? -eq 201 ]]; then
    echo "✅ Create financial record successful"
    # Extract record ID
    record_id=$(echo "$response" | grep -o '"id":[0-9]*' | cut -d':' -f2)
    echo "   Created record ID: $record_id"
else
    echo "❌ Create financial record failed"
fi
echo ""

# Test 5: Get Dashboard Data
echo "5. Testing Get Dashboard..."
response=$(api_call "GET" "/dashboard")
if [[ $? -eq 200 ]]; then
    echo "✅ Get dashboard successful"
    # Check for summary data
    if echo "$response" | grep -q "total_income"; then
        echo "   Dashboard contains summary data"
    fi
else
    echo "❌ Get dashboard failed"
fi
echo ""

# Test 6: Get Financial Records
echo "6. Testing Get Financial Records..."
response=$(api_call "GET" "/financial-records")
if [[ $? -eq 200 ]]; then
    record_count=$(echo "$response" | grep -o '"records":\[' | wc -l)
    echo "✅ Get financial records successful"
    echo "   Retrieved records list"
else
    echo "❌ Get financial records failed"
fi
echo ""

# Test 7: Get Roles (Admin)
echo "7. Testing Get Roles..."
response=$(api_call "GET" "/roles")
if [[ $? -eq 200 ]]; then
    echo "✅ Get roles successful"
    role_count=$(echo "$response" | grep -o '"roles":\[' | wc -l)
    echo "   Retrieved roles list"
else
    echo "❌ Get roles failed"
fi
echo ""

# Test 8: Test Viewer Login and Permissions
echo "8. Testing Viewer Login..."
viewer_response=$(curl -s -X POST \
    -H "Content-Type: application/json" \
    -d '{"email":"viewer@example.com","password":"password123"}' \
    "$API_BASE/auth/login")

viewer_token=$(echo "$viewer_response" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$viewer_token" ]; then
    echo "✅ Viewer login successful"
    
    # Test viewer accessing dashboard (should work)
    viewer_dashboard=$(curl -s -X GET \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $viewer_token" \
        "$API_BASE/dashboard")
    
    if echo "$viewer_dashboard" | grep -q "total_income"; then
        echo "✅ Viewer can access dashboard"
    else
        echo "❌ Viewer cannot access dashboard"
    fi
    
    # Test viewer creating user (should fail)
    viewer_create_user=$(curl -s -w "%{http_code}" -X POST \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $viewer_token" \
        -d '{"username":"test","email":"test@test.com","password":"test123","role_id":1}' \
        "$API_BASE/users")
    
    if [[ "$viewer_create_user" -eq 403 ]]; then
        echo "✅ Viewer correctly denied access to user creation"
    else
        echo "❌ Viewer was able to create user (access control issue)"
    fi
else
    echo "❌ Viewer login failed"
fi
echo ""

# Test 9: Test Validation
echo "9. Testing Input Validation..."
invalid_record='{"amount":-100,"type":"invalid_type","category":"","date":"invalid-date"}'
validation_response=$(api_call "POST" "/financial-records" "$invalid_record")

if [[ $? -eq 400 ]]; then
    echo "✅ Input validation working correctly"
else
    echo "❌ Input validation failed"
fi
echo ""

echo "📊 Backend API Tests Complete"
echo "================================"
echo "All basic functionality tests have been executed."
echo "Check the results above to verify system integrity."
