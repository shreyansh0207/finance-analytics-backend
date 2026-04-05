const fetch = require('node-fetch');

const API_BASE = 'http://localhost:3000/api';

// Set global fetch for Node.js
global.fetch = fetch;

let authToken = null;
let testUsers = {};
let testRecords = [];

// Test utilities
async function apiCall(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...(authToken && { 'Authorization': `Bearer ${authToken}` })
        },
        ...options
    };
    
    const response = await fetch(url, config);
    const data = await response.json();
    
    if (!response.ok) {
        throw new Error(data.error || data.message || `HTTP ${response.status}`);
    }
    
    return data;
}

function log(message, type = 'INFO') {
    console.log(`[${type}] ${message}`);
}

function logSuccess(message) {
    console.log(`✅ ${message}`);
}

function logError(message) {
    console.log(`❌ ${message}`);
}

// Test functions
async function testHealthCheck() {
    log('Testing health check...');
    try {
        const data = await apiCall('/health');
        logSuccess('Health check passed');
        return true;
    } catch (error) {
        logError(`Health check failed: ${error.message}`);
        return false;
    }
}

async function testAuthentication() {
    log('Testing authentication...');
    
    try {
        // Test admin login
        const adminLogin = await apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email: 'admin@finance.com',
                password: 'admin123'
            })
        });
        
        authToken = adminLogin.token;
        testUsers.admin = adminLogin.user;
        logSuccess('Admin login successful');
        
        // Test viewer login
        const viewerLogin = await apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email: 'viewer@example.com',
                password: 'password123'
            })
        });
        
        testUsers.viewer = viewerLogin.user;
        logSuccess('Viewer login successful');
        
        // Test analyst login
        const analystLogin = await apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email: 'analyst@example.com',
                password: 'password123'
            })
        });
        
        testUsers.analyst = analystLogin.user;
        logSuccess('Analyst login successful');
        
        return true;
    } catch (error) {
        logError(`Authentication test failed: ${error.message}`);
        return false;
    }
}

async function testUserManagement() {
    log('Testing user management...');
    
    try {
        // Test getting all users (admin only)
        const users = await apiCall('/users');
        logSuccess(`Retrieved ${users.users.length} users`);
        
        // Test creating a new user
        const newUser = await apiCall('/users', {
            method: 'POST',
            body: JSON.stringify({
                username: 'testuser',
                email: 'test@example.com',
                password: 'test123',
                role_id: 2
            })
        });
        
        testUsers.newUser = newUser.user;
        logSuccess('Created new user successfully');
        
        // Test updating user
        await apiCall(`/users/${testUsers.newUser.id}`, {
            method: 'PUT',
            body: JSON.stringify({
                status: 'inactive'
            })
        });
        logSuccess('Updated user status successfully');
        
        return true;
    } catch (error) {
        logError(`User management test failed: ${error.message}`);
        return false;
    }
}

async function testFinancialRecords() {
    log('Testing financial records...');
    
    try {
        // Test creating records with different users
        const recordData = {
            amount: 100.50,
            type: 'income',
            category: 'Test Category',
            date: '2024-04-01',
            description: 'Test income record'
        };
        
        // Admin creates record
        const adminRecord = await apiCall('/financial-records', {
            method: 'POST',
            body: JSON.stringify(recordData)
        });
        testRecords.push(adminRecord.record);
        logSuccess('Admin created record successfully');
        
        // Analyst creates record
        authToken = testUsers.analyst.token;
        const analystRecord = await apiCall('/financial-records', {
            method: 'POST',
            body: JSON.stringify({
                ...recordData,
                amount: 75.25,
                type: 'expense'
            })
        });
        testRecords.push(analystRecord.record);
        logSuccess('Analyst created record successfully');
        
        // Test getting records
        const records = await apiCall('/financial-records');
        logSuccess(`Retrieved ${records.records.length} records`);
        
        // Test filtering records
        const filteredRecords = await apiCall('/financial-records?type=income');
        logSuccess(`Filtered records: ${filteredRecords.records.length} income records`);
        
        return true;
    } catch (error) {
        logError(`Financial records test failed: ${error.message}`);
        return false;
    }
}

async function testDashboardAnalytics() {
    log('Testing dashboard analytics...');
    
    try {
        // Test dashboard data
        const dashboard = await apiCall('/dashboard');
        logSuccess('Retrieved dashboard data');
        
        // Test summary stats
        const summary = await apiCall('/financial-records/summary/stats');
        logSuccess('Retrieved summary statistics');
        
        // Test category summary
        const categories = await apiCall('/financial-records/summary/categories');
        logSuccess(`Retrieved ${categories.categories.length} category summaries`);
        
        // Test trends
        const trends = await apiCall('/financial-records/summary/trends');
        logSuccess(`Retrieved ${trends.trends.length} trend data points`);
        
        return true;
    } catch (error) {
        logError(`Dashboard analytics test failed: ${error.message}`);
        return false;
    }
}

async function testAccessControl() {
    log('Testing access control...');
    
    try {
        // Test viewer permissions (should not be able to create users)
        authToken = testUsers.viewer.token;
        
        try {
            await apiCall('/users', {
                method: 'POST',
                body: JSON.stringify({
                    username: 'unauthorized',
                    email: 'unauthorized@test.com',
                    password: 'test123',
                    role_id: 1
                })
            });
            logError('Viewer was able to create user (access control failed)');
            return false;
        } catch (error) {
            logSuccess('Viewer correctly denied access to user creation');
        }
        
        // Test viewer trying to access admin endpoints
        try {
            await apiCall('/roles');
            logError('Viewer was able to access roles (access control failed)');
            return false;
        } catch (error) {
            logSuccess('Viewer correctly denied access to roles');
        }
        
        // Test analyst permissions (should be able to access analytics)
        authToken = testUsers.analyst.token;
        const analytics = await apiCall('/financial-records/summary/stats');
        logSuccess('Analyst successfully accessed analytics');
        
        // Test admin permissions (should have full access)
        authToken = testUsers.admin.token;
        const roles = await apiCall('/roles');
        logSuccess('Admin successfully accessed roles');
        
        return true;
    } catch (error) {
        logError(`Access control test failed: ${error.message}`);
        return false;
    }
}

async function testValidation() {
    log('Testing input validation...');
    
    try {
        authToken = testUsers.admin.token;
        
        // Test invalid financial record
        try {
            await apiCall('/financial-records', {
                method: 'POST',
                body: JSON.stringify({
                    amount: -100, // Invalid negative amount
                    type: 'invalid_type', // Invalid type
                    category: '', // Empty category
                    date: 'invalid-date' // Invalid date
                })
            });
            logError('Invalid record was accepted (validation failed)');
            return false;
        } catch (error) {
            logSuccess('Invalid record correctly rejected');
        }
        
        // Test invalid user creation
        try {
            await apiCall('/users', {
                method: 'POST',
                body: JSON.stringify({
                    username: 'ab', // Too short
                    email: 'invalid-email', // Invalid email
                    password: '123', // Too short
                    role_id: 999 // Non-existent role
                })
            });
            logError('Invalid user was accepted (validation failed)');
            return false;
        } catch (error) {
            logSuccess('Invalid user correctly rejected');
        }
        
        return true;
    } catch (error) {
        logError(`Validation test failed: ${error.message}`);
        return false;
    }
}

async function testRoleManagement() {
    log('Testing role management...');
    
    try {
        authToken = testUsers.admin.token;
        
        // Test getting roles
        const roles = await apiCall('/roles');
        logSuccess(`Retrieved ${roles.roles.length} roles`);
        
        // Test creating a role
        const newRole = await apiCall('/roles', {
            method: 'POST',
            body: JSON.stringify({
                name: 'test_role',
                permissions: ['read_dashboard', 'read_records']
            })
        });
        logSuccess('Created new role successfully');
        
        // Test getting users by role
        const roleUsers = await apiCall(`/roles/${newRole.role.id}/users`);
        logSuccess(`Retrieved users for role: ${roleUsers.users.length} users`);
        
        return true;
    } catch (error) {
        logError(`Role management test failed: ${error.message}`);
        return false;
    }
}

async function cleanupTestData() {
    log('Cleaning up test data...');
    
    try {
        authToken = testUsers.admin.token;
        
        // Delete test records
        for (const record of testRecords) {
            await apiCall(`/financial-records/${record.id}`, {
                method: 'DELETE'
            });
        }
        logSuccess('Deleted test records');
        
        // Delete test users
        if (testUsers.newUser) {
            await apiCall(`/users/${testUsers.newUser.id}`, {
                method: 'DELETE'
            });
            logSuccess('Deleted test user');
        }
        
        return true;
    } catch (error) {
        logError(`Cleanup failed: ${error.message}`);
        return false;
    }
}

// Main test runner
async function runAllTests() {
    console.log('🚀 Starting Finance Backend System Tests\n');
    
    const tests = [
        { name: 'Health Check', fn: testHealthCheck },
        { name: 'Authentication', fn: testAuthentication },
        { name: 'User Management', fn: testUserManagement },
        { name: 'Financial Records', fn: testFinancialRecords },
        { name: 'Dashboard Analytics', fn: testDashboardAnalytics },
        { name: 'Access Control', fn: testAccessControl },
        { name: 'Input Validation', fn: testValidation },
        { name: 'Role Management', fn: testRoleManagement }
    ];
    
    let passed = 0;
    let failed = 0;
    
    for (const test of tests) {
        console.log(`\n--- ${test.name} ---`);
        try {
            const result = await test.fn();
            if (result) {
                passed++;
            } else {
                failed++;
            }
        } catch (error) {
            logError(`Test failed with exception: ${error.message}`);
            failed++;
        }
    }
    
    // Cleanup
    console.log(`\n--- Cleanup ---`);
    await cleanupTestData();
    
    // Results
    console.log('\n📊 Test Results:');
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`📈 Success Rate: ${((passed / (passed + failed)) * 100).toFixed(1)}%`);
    
    if (failed === 0) {
        console.log('\n🎉 All tests passed! The system is working correctly.');
    } else {
        console.log('\n⚠️  Some tests failed. Please check the implementation.');
    }
}

// Run tests if this file is executed directly
if (require.main === module) {
    runAllTests().catch(error => {
        console.error('Test runner failed:', error);
        process.exit(1);
    });
}

module.exports = { runAllTests };
