# Finance Data Processing and Access Control Backend

A comprehensive backend system for managing financial records with role-based access control, built with Node.js, Express, and SQLite.

## Features

- **User Management**: Create, update, and manage users with role-based permissions
- **Role-Based Access Control**: Three-tier permission system (Viewer, Analyst, Admin)
- **Financial Records**: Complete CRUD operations for income/expense tracking
- **Dashboard Analytics**: Summary statistics, trends, and category-wise analysis
- **Authentication**: JWT-based authentication with secure password hashing
- **Data Validation**: Comprehensive input validation using Joi
- **Error Handling**: Centralized error handling with appropriate HTTP status codes

## Architecture

### Role Permissions

- **Viewer**: Can view dashboard data and read records
- **Analyst**: Can view records, access insights, and read analytics
- **Admin**: Full access including user management and record operations

### Database Schema

The system uses SQLite with three main tables:
- `users`: User accounts with role assignments
- `roles`: Role definitions with permission sets
- `financial_records`: Financial transactions and entries

## Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd finance-backend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Initialize the database:
```bash
npm run init-db
```

5. Start the server:
```bash
# Development mode
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000`

### Default Credentials

After database initialization, a default admin account is created:
- **Email**: admin@finance.com
- **Password**: admin123

## API Documentation

### Authentication

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@finance.com",
  "password": "admin123"
}
```

#### Get Profile
```http
GET /api/auth/profile
Authorization: Bearer <token>
```

### Users (Admin Only)

#### Get All Users
```http
GET /api/users
Authorization: Bearer <token>
```

#### Create User
```http
POST /api/users
Authorization: Bearer <token>
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "password123",
  "role_id": 2
}
```

### Financial Records

#### Get Records
```http
GET /api/financial-records?type=income&category=Salary
Authorization: Bearer <token>
```

#### Create Record
```http
POST /api/financial-records
Authorization: Bearer <token>
Content-Type: application/json

{
  "amount": 5000.00,
  "type": "income",
  "category": "Salary",
  "date": "2024-01-15",
  "description": "Monthly salary"
}
```

### Dashboard

#### Get Dashboard Data
```http
GET /api/dashboard?date_from=2024-01-01&date_to=2024-12-31
Authorization: Bearer <token>
```

## Project Structure

```
finance-backend/
├── src/
│   ├── app.js                 # Main application file
│   ├── database/
│   │   ├── connection.js      # Database connection management
│   │   └── init.js            # Database initialization
│   ├── middleware/
│   │   ├── auth.js            # Authentication middleware
│   │   ├── validation.js      # Input validation
│   │   └── errorHandler.js    # Error handling
│   ├── models/
│   │   ├── User.js            # User model
│   │   ├── Role.js            # Role model
│   │   └── FinancialRecord.js # Financial record model
│   └── routes/
│       ├── auth.js            # Authentication routes
│       ├── users.js           # User management routes
│       ├── roles.js           # Role management routes
│       ├── financialRecords.js # Financial record routes
│       └── dashboard.js       # Dashboard routes
├── package.json
├── .env
└── README.md
```

## Environment Variables

```env
PORT=3000
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
DB_PATH=./finance.db
```

## Security Features

- **Password Hashing**: Uses bcryptjs for secure password storage
- **JWT Authentication**: Token-based authentication with expiration
- **Input Validation**: Comprehensive validation using Joi schemas
- **Role-Based Access**: Permission checks on all protected routes
- **SQL Injection Protection**: Parameterized queries throughout
- **CORS Protection**: Configurable CORS settings
- **Security Headers**: Helmet middleware for security headers

## Data Models

### User Model
```javascript
{
  id: number,
  username: string,
  email: string,
  role_id: number,
  status: 'active' | 'inactive',
  created_at: datetime,
  updated_at: datetime
}
```

### Financial Record Model
```javascript
{
  id: number,
  user_id: number,
  amount: decimal,
  type: 'income' | 'expense',
  category: string,
  date: date,
  description: string,
  created_at: datetime,
  updated_at: datetime
}
```

### Role Model
```javascript
{
  id: number,
  name: string,
  permissions: array,
  created_at: datetime
}
```

## Error Handling

The API provides consistent error responses:

```javascript
{
  "error": "Error Type",
  "message": "Detailed error message",
  "details": [
    {
      "field": "field_name",
      "message": "Validation error message"
    }
  ]
}
```

## Development

### Running Tests
```bash
npm test
```

### Database Reset
```bash
npm run init-db
```

### Adding New Permissions

1. Update the default roles in `src/database/init.js`
2. Add permission checks to relevant routes using `requirePermission`
3. Update documentation

## Assumptions and Design Decisions

1. **Database Choice**: SQLite was chosen for simplicity and portability
2. **Authentication**: JWT tokens with 24-hour expiration
3. **Password Policy**: Minimum 6 characters, hashed with bcrypt
4. **Date Format**: ISO 8601 format for all dates
5. **Currency**: All amounts stored as decimal with 2 precision
6. **Soft Deletes**: Not implemented - records are permanently deleted
7. **Pagination**: Basic limit/offset pagination for record lists

## Potential Enhancements

- **Rate Limiting**: API rate limiting per user
- **Audit Logging**: Track all data modifications
- **Email Notifications**: Password reset and account notifications
- **File Upload**: Support for receipt attachments
- **Advanced Search**: Full-text search capabilities
- **Data Export**: CSV/PDF export functionality
- **Multi-tenancy**: Support for multiple organizations
- **Real-time Updates**: WebSocket integration for live dashboard

## License

MIT License
