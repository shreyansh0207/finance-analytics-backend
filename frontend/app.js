// Global variables
let currentUser = null;
let authToken = null;
let charts = {};

// API Configuration
const API_BASE = 'http://localhost:3000/api';

// Utility functions
function showLoading() {
    document.getElementById('loadingOverlay').classList.remove('hidden');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.add('hidden');
}

function showMessage(message, type = 'success') {
    const container = document.getElementById('messageContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = `p-4 rounded-lg mb-3 fade-in ${
        type === 'success' ? 'bg-green-100 border border-green-400 text-green-700' :
        type === 'error' ? 'bg-red-100 border border-red-400 text-red-700' :
        'bg-blue-100 border border-blue-400 text-blue-700'
    }`;
    messageDiv.innerHTML = `
        <div class="flex items-center">
            <i class="fas ${
                type === 'success' ? 'fa-check-circle' :
                type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'
            } mr-2"></i>
            <span>${message}</span>
        </div>
    `;
    
    container.appendChild(messageDiv);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

async function apiCall(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...(authToken && { 'Authorization': `Bearer ${authToken}` })
        },
        ...options
    };
    
    try {
        const response = await fetch(url, config);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || data.message || 'API request failed');
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Authentication functions
async function login(email, password) {
    try {
        const data = await apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        
        authToken = data.token;
        currentUser = data.user;
        
        // Store in localStorage
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        return data;
    } catch (error) {
        throw error;
    }
}

function logout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    
    document.getElementById('loginPage').classList.remove('hidden');
    document.getElementById('dashboardPage').classList.add('hidden');
    
    // Clear any existing data
    Object.values(charts).forEach(chart => chart.destroy());
    charts = {};
}

function checkAuthStatus() {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('currentUser');
    
    if (token && user) {
        authToken = token;
        currentUser = JSON.parse(user);
        return true;
    }
    return false;
}

// UI Navigation
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.add('hidden');
    });
    
    // Show selected section
    document.getElementById(`${sectionName}Section`).classList.remove('hidden');
    
    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('bg-blue-100', 'text-blue-600');
    });
    
    event.target.classList.add('bg-blue-100', 'text-blue-600');
    
    // Load section data
    switch(sectionName) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'records':
            loadRecords();
            break;
        case 'users':
            loadUsers();
            break;
        case 'roles':
            loadRoles();
            break;
        case 'profile':
            loadProfile();
            break;
    }
}

// Dashboard functions
async function loadDashboard() {
    try {
        showLoading();
        const data = await apiCall('/dashboard');
        const dashboard = data.dashboard;
        
        // Update summary cards
        document.getElementById('totalIncome').textContent = `$${dashboard.summary.total_income.toFixed(2)}`;
        document.getElementById('totalExpenses').textContent = `$${dashboard.summary.total_expenses.toFixed(2)}`;
        document.getElementById('netBalance').textContent = `$${dashboard.summary.net_balance.toFixed(2)}`;
        document.getElementById('totalRecords').textContent = dashboard.summary.total_records;
        
        // Update charts
        updateTrendsChart(dashboard.trends);
        updateCategoryChart(dashboard.categories);
        
        // Update recent activity
        updateRecentActivity(dashboard.recent_activity);
        
    } catch (error) {
        showMessage('Failed to load dashboard: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

function updateTrendsChart(trends) {
    const ctx = document.getElementById('trendsChart').getContext('2d');
    
    if (charts.trends) {
        charts.trends.destroy();
    }
    
    charts.trends = new Chart(ctx, {
        type: 'line',
        data: {
            labels: trends.map(t => t.month),
            datasets: [{
                label: 'Income',
                data: trends.map(t => t.income),
                borderColor: 'rgb(34, 197, 94)',
                backgroundColor: 'rgba(34, 197, 94, 0.1)',
                tension: 0.1
            }, {
                label: 'Expenses',
                data: trends.map(t => t.expense),
                borderColor: 'rgb(239, 68, 68)',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'top',
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toFixed(0);
                        }
                    }
                }
            }
        }
    });
}

function updateCategoryChart(categories) {
    const ctx = document.getElementById('categoryChart').getContext('2d');
    
    if (charts.category) {
        charts.category.destroy();
    }
    
    const labels = categories.map(c => c.category);
    const incomeData = categories.map(c => c.income);
    const expenseData = categories.map(c => c.expense);
    
    charts.category = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Income',
                data: incomeData,
                backgroundColor: 'rgba(34, 197, 94, 0.8)'
            }, {
                label: 'Expenses',
                data: expenseData,
                backgroundColor: 'rgba(239, 68, 68, 0.8)'
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'top',
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toFixed(0);
                        }
                    }
                }
            }
        }
    });
}

function updateRecentActivity(activity) {
    const container = document.getElementById('recentActivity');
    
    if (activity.length === 0) {
        container.innerHTML = '<p class="text-gray-500">No recent activity</p>';
        return;
    }
    
    container.innerHTML = activity.map(record => `
        <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div class="flex items-center">
                <i class="fas ${record.type === 'income' ? 'fa-arrow-up text-green-500' : 'fa-arrow-down text-red-500'} mr-3"></i>
                <div>
                    <p class="font-medium">${record.category}</p>
                    <p class="text-sm text-gray-600">${record.description || 'No description'}</p>
                </div>
            </div>
            <div class="text-right">
                <p class="font-semibold ${record.type === 'income' ? 'text-green-600' : 'text-red-600'}">
                    ${record.type === 'income' ? '+' : '-'}$${record.amount.toFixed(2)}
                </p>
                <p class="text-sm text-gray-500">${new Date(record.date).toLocaleDateString()}</p>
            </div>
        </div>
    `).join('');
}

// Financial Records functions
async function loadRecords() {
    try {
        showLoading();
        
        const params = new URLSearchParams();
        const type = document.getElementById('filterType').value;
        const category = document.getElementById('filterCategory').value;
        const dateFrom = document.getElementById('filterDateFrom').value;
        const dateTo = document.getElementById('filterDateTo').value;
        
        if (type) params.append('type', type);
        if (category) params.append('category', category);
        if (dateFrom) params.append('date_from', dateFrom);
        if (dateTo) params.append('date_to', dateTo);
        
        const data = await apiCall(`/financial-records?${params}`);
        const records = data.records;
        
        const tbody = document.getElementById('recordsTableBody');
        
        if (records.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-gray-500">No records found</td></tr>';
            return;
        }
        
        tbody.innerHTML = records.map(record => `
            <tr>
                <td class="px-6 py-4 whitespace-nowrap">${new Date(record.date).toLocaleDateString()}</td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="px-2 py-1 text-xs rounded-full ${
                        record.type === 'income' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }">
                        ${record.type}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">${record.category}</td>
                <td class="px-6 py-4 whitespace-nowrap font-semibold ${
                    record.type === 'income' ? 'text-green-600' : 'text-red-600'
                }">
                    ${record.type === 'income' ? '+' : '-'}$${record.amount.toFixed(2)}
                </td>
                <td class="px-6 py-4">${record.description || '-'}</td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <button onclick="editRecord(${record.id})" class="text-blue-600 hover:text-blue-800 mr-3">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="deleteRecord(${record.id})" class="text-red-600 hover:text-red-800">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        showMessage('Failed to load records: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

function showAddRecordModal() {
    document.getElementById('recordModalTitle').textContent = 'Add Financial Record';
    document.getElementById('recordForm').reset();
    document.getElementById('recordId').value = '';
    document.getElementById('recordDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('recordModal').classList.remove('hidden');
}

async function editRecord(id) {
    try {
        showLoading();
        const data = await apiCall(`/financial-records/${id}`);
        const record = data.record;
        
        document.getElementById('recordModalTitle').textContent = 'Edit Financial Record';
        document.getElementById('recordId').value = record.id;
        document.getElementById('recordAmount').value = record.amount;
        document.getElementById('recordType').value = record.type;
        document.getElementById('recordCategory').value = record.category;
        document.getElementById('recordDate').value = record.date;
        document.getElementById('recordDescription').value = record.description || '';
        
        document.getElementById('recordModal').classList.remove('hidden');
    } catch (error) {
        showMessage('Failed to load record: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

async function deleteRecord(id) {
    if (!confirm('Are you sure you want to delete this record?')) {
        return;
    }
    
    try {
        showLoading();
        await apiCall(`/financial-records/${id}`, { method: 'DELETE' });
        showMessage('Record deleted successfully');
        loadRecords();
    } catch (error) {
        showMessage('Failed to delete record: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

async function saveRecord(event) {
    event.preventDefault();
    
    const recordId = document.getElementById('recordId').value;
    const recordData = {
        amount: parseFloat(document.getElementById('recordAmount').value),
        type: document.getElementById('recordType').value,
        category: document.getElementById('recordCategory').value,
        date: document.getElementById('recordDate').value,
        description: document.getElementById('recordDescription').value
    };
    
    try {
        showLoading();
        
        if (recordId) {
            await apiCall(`/financial-records/${recordId}`, {
                method: 'PUT',
                body: JSON.stringify(recordData)
            });
            showMessage('Record updated successfully');
        } else {
            await apiCall('/financial-records', {
                method: 'POST',
                body: JSON.stringify(recordData)
            });
            showMessage('Record created successfully');
        }
        
        closeModal('recordModal');
        loadRecords();
        
    } catch (error) {
        showMessage('Failed to save record: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

// User Management functions
async function loadUsers() {
    try {
        showLoading();
        const data = await apiCall('/users');
        const users = data.users;
        
        const tbody = document.getElementById('usersTableBody');
        
        if (users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-gray-500">No users found</td></tr>';
            return;
        }
        
        tbody.innerHTML = users.map(user => `
            <tr>
                <td class="px-6 py-4 whitespace-nowrap">${user.username}</td>
                <td class="px-6 py-4 whitespace-nowrap">${user.email}</td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="px-2 py-1 text-xs rounded-full bg-purple-100 text-purple-800">
                        ${user.role_name}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="px-2 py-1 text-xs rounded-full ${
                        user.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }">
                        ${user.status}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <button onclick="toggleUserStatus(${user.id}, '${user.status}')" class="text-yellow-600 hover:text-yellow-800 mr-3">
                        <i class="fas ${user.status === 'active' ? 'fa-user-slash' : 'fa-user-check'}"></i>
                    </button>
                    <button onclick="deleteUser(${user.id})" class="text-red-600 hover:text-red-800">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        showMessage('Failed to load users: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

function showAddUserModal() {
    document.getElementById('userForm').reset();
    document.getElementById('userModal').classList.remove('hidden');
}

async function saveUser(event) {
    event.preventDefault();
    
    const userData = {
        username: document.getElementById('userUsername').value,
        email: document.getElementById('userEmail').value,
        password: document.getElementById('userPassword').value,
        role_id: parseInt(document.getElementById('userRole').value)
    };
    
    try {
        showLoading();
        await apiCall('/users', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
        
        showMessage('User created successfully');
        closeModal('userModal');
        loadUsers();
        
    } catch (error) {
        showMessage('Failed to create user: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

async function toggleUserStatus(userId, currentStatus) {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    
    try {
        showLoading();
        await apiCall(`/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify({ status: newStatus })
        });
        
        showMessage(`User ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`);
        loadUsers();
        
    } catch (error) {
        showMessage('Failed to update user status: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user?')) {
        return;
    }
    
    try {
        showLoading();
        await apiCall(`/users/${userId}`, { method: 'DELETE' });
        showMessage('User deleted successfully');
        loadUsers();
        
    } catch (error) {
        showMessage('Failed to delete user: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

// Role Management functions
async function loadRoles() {
    try {
        showLoading();
        const data = await apiCall('/roles');
        const roles = data.roles;
        
        const tbody = document.getElementById('rolesTableBody');
        
        tbody.innerHTML = roles.map(role => `
            <tr>
                <td class="px-6 py-4 whitespace-nowrap">${role.name}</td>
                <td class="px-6 py-4">
                    <div class="flex flex-wrap gap-1">
                        ${role.permissions.map(perm => `
                            <span class="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                                ${perm}
                            </span>
                        `).join('')}
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <button onclick="showEditRoleModal(${role.id})" class="text-blue-600 hover:text-blue-800 mr-3">
                        <i class="fas fa-edit"></i>
                    </button>
                    ${role.name !== 'admin' ? `
                        <button onclick="deleteRole(${role.id})" class="text-red-600 hover:text-red-800">
                            <i class="fas fa-trash"></i>
                        </button>
                    ` : ''}
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        showMessage('Failed to load roles: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

// Profile functions
function loadProfile() {
    if (!currentUser) return;
    
    document.getElementById('profileUsername').value = currentUser.username;
    document.getElementById('profileEmail').value = currentUser.email;
    document.getElementById('profileRole').value = currentUser.role_name;
    document.getElementById('profileStatus').value = currentUser.status;
}

async function changePassword(event) {
    event.preventDefault();
    
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmNewPassword = document.getElementById('confirmNewPassword').value;
    
    if (newPassword !== confirmNewPassword) {
        showMessage('New passwords do not match', 'error');
        return;
    }
    
    try {
        showLoading();
        await apiCall('/users/password', {
            method: 'PUT',
            body: JSON.stringify({
                current_password: currentPassword,
                new_password: newPassword
            })
        });
        
        showMessage('Password changed successfully');
        document.getElementById('changePasswordForm').reset();
        
    } catch (error) {
        showMessage('Failed to change password: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

// Modal functions
function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

// Initialize app
function initializeApp() {
    // Check if user is already logged in
    if (checkAuthStatus()) {
        showDashboard();
    } else {
        showLoginPage();
    }
}

function showLoginPage() {
    document.getElementById('loginPage').classList.remove('hidden');
    document.getElementById('dashboardPage').classList.add('hidden');
}

function showDashboard() {
    document.getElementById('loginPage').classList.add('hidden');
    document.getElementById('dashboardPage').classList.remove('hidden');
    
    // Update user info
    document.getElementById('userName').textContent = currentUser.username;
    document.getElementById('userRole').textContent = `(${currentUser.role_name})`;
    
    // Show/hide admin-only navigation
    const isAdmin = currentUser.role_name === 'admin';
    document.getElementById('usersNav').classList.toggle('hidden', !isAdmin);
    document.getElementById('rolesNav').classList.toggle('hidden', !isAdmin);
    
    // Show/hide add record button based on permissions
    const canWriteRecords = currentUser.permissions.includes('write_records');
    document.getElementById('addRecordBtn').classList.toggle('hidden', !canWriteRecords);
    
    // Load dashboard by default
    loadDashboard();
}

// Event listeners
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    try {
        showLoading();
        await login(email, password);
        showDashboard();
        showMessage('Login successful');
    } catch (error) {
        document.getElementById('loginError').classList.remove('hidden');
        document.getElementById('loginErrorText').textContent = error.message;
    } finally {
        hideLoading();
    }
});

document.getElementById('recordForm').addEventListener('submit', saveRecord);
document.getElementById('userForm').addEventListener('submit', saveUser);
document.getElementById('changePasswordForm').addEventListener('submit', changePassword);

// Close modals when clicking outside
document.querySelectorAll('[id$="Modal"]').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.add('hidden');
        }
    });
});

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', initializeApp);
