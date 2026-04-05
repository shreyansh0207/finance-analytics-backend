-- Sample data for testing the Finance Backend
-- Run this after initializing the database

-- Insert sample users with different roles
INSERT OR IGNORE INTO users (username, email, password_hash, role_id) VALUES 
('viewer1', 'viewer@example.com', '$2a$10$rQZ8ZnhGKsXvU2.8s9jO2OxQZ5h5Q5Q5Q5Q5Q5Q5Q5Q5Q5Q5Q5Q5Q5', 1),
('analyst1', 'analyst@example.com', '$2a$10$rQZ8ZnhGKsXvU2.8s9jO2OxQZ5h5Q5Q5Q5Q5Q5Q5Q5Q5Q5Q5Q5Q5Q5', 2),
('admin2', 'admin2@example.com', '$2a$10$rQZ8ZnhGKsXvU2.8s9jO2OxQZ5h5Q5Q5Q5Q5Q5Q5Q5Q5Q5Q5Q5Q5Q5', 3);

-- Note: All passwords are 'password123' for testing
-- You should change these in production

-- Get user IDs for the sample users
-- viewer1: ID 2, analyst1: ID 3, admin2: ID 4 (assuming admin is ID 1)

-- Insert sample financial records
INSERT OR IGNORE INTO financial_records (user_id, amount, type, category, date, description) VALUES 
-- Income records
(2, 5000.00, 'income', 'Salary', '2024-01-15', 'Monthly salary'),
(2, 1500.00, 'income', 'Freelance', '2024-01-20', 'Web design project'),
(3, 4500.00, 'income', 'Salary', '2024-01-15', 'Monthly salary'),
(3, 800.00, 'income', 'Investment', '2024-01-25', 'Stock dividend'),
(4, 6000.00, 'income', 'Salary', '2024-01-15', 'Monthly salary'),
(4, 2000.00, 'income', 'Bonus', '2024-01-30', 'Performance bonus'),

-- Expense records
(2, 1200.00, 'expense', 'Rent', '2024-01-01', 'Monthly rent'),
(2, 300.00, 'expense', 'Groceries', '2024-01-05', 'Weekly groceries'),
(2, 150.00, 'expense', 'Utilities', '2024-01-10', 'Electricity bill'),
(2, 80.00, 'expense', 'Transportation', '2024-01-12', 'Gas and parking'),
(3, 1500.00, 'expense', 'Rent', '2024-01-01', 'Monthly rent'),
(3, 450.00, 'expense', 'Groceries', '2024-01-08', 'Weekly groceries'),
(3, 200.00, 'expense', 'Entertainment', '2024-01-15', 'Concert tickets'),
(3, 120.00, 'expense', 'Healthcare', '2024-01-20', 'Doctor visit'),
(4, 2000.00, 'expense', 'Rent', '2024-01-01', 'Monthly rent'),
(4, 600.00, 'expense', 'Groceries', '2024-01-07', 'Weekly groceries'),
(4, 250.00, 'expense', 'Dining', '2024-01-14', 'Restaurant dinner'),
(4, 180.00, 'expense', 'Shopping', '2024-01-22', 'Clothing and accessories'),

-- February 2024 records
(2, 5000.00, 'income', 'Salary', '2024-02-15', 'Monthly salary'),
(2, 1200.00, 'expense', 'Rent', '2024-02-01', 'Monthly rent'),
(2, 320.00, 'expense', 'Groceries', '2024-02-05', 'Weekly groceries'),
(3, 4500.00, 'income', 'Salary', '2024-02-15', 'Monthly salary'),
(3, 1500.00, 'expense', 'Rent', '2024-02-01', 'Monthly rent'),
(3, 480.00, 'expense', 'Groceries', '2024-02-08', 'Weekly groceries'),
(4, 6000.00, 'income', 'Salary', '2024-02-15', 'Monthly salary'),
(4, 2000.00, 'expense', 'Rent', '2024-02-01', 'Monthly rent'),
(4, 650.00, 'expense', 'Groceries', '2024-02-07', 'Weekly groceries'),

-- March 2024 records
(2, 5000.00, 'income', 'Salary', '2024-03-15', 'Monthly salary'),
(2, 1200.00, 'expense', 'Rent', '2024-03-01', 'Monthly rent'),
(2, 350.00, 'expense', 'Groceries', '2024-03-05', 'Weekly groceries'),
(3, 4500.00, 'income', 'Salary', '2024-03-15', 'Monthly salary'),
(3, 1500.00, 'expense', 'Rent', '2024-03-01', 'Monthly rent'),
(3, 520.00, 'expense', 'Groceries', '2024-03-08', 'Weekly groceries'),
(4, 6000.00, 'income', 'Salary', '2024-03-15', 'Monthly salary'),
(4, 2000.00, 'expense', 'Rent', '2024-03-01', 'Monthly rent'),
(4, 700.00, 'expense', 'Groceries', '2024-03-07', 'Weekly groceries');

-- Query to verify data insertion
SELECT 
  u.username,
  u.role_name,
  COUNT(fr.id) as record_count,
  SUM(CASE WHEN fr.type = 'income' THEN fr.amount ELSE 0 END) as total_income,
  SUM(CASE WHEN fr.type = 'expense' THEN fr.amount ELSE 0 END) as total_expenses
FROM users u
LEFT JOIN financial_records fr ON u.id = fr.user_id
GROUP BY u.id, u.username, u.role_name
ORDER BY u.username;
