# FinTrack Pro 💎

A premium finance management web application with dark glassmorphism UI, real-time charts, and full MongoDB persistence.

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env .env.local
# Edit .env with your MongoDB URI and JWT secret

# 3. Start server
npm start         # production
npm run dev       # development (nodemon)
```

Open → http://localhost:5000

## Project Structure

```
fintrack-pro/
├── server.js                  # Express entry point
├── .env                       # Environment variables
├── package.json
├── models/
│   ├── User.js                # User schema (name, email, password, income, savingsGoal)
│   └── Transaction.js         # Transaction schema (userId, amount, category, type, date)
├── controllers/
│   ├── authController.js      # Register + Login with JWT
│   ├── transactionController.js  # CRUD + summary + analytics
│   └── userController.js      # Profile get/update
├── middleware/
│   └── auth.js                # JWT verification middleware
├── routes/
│   ├── auth.js                # /api/auth/*
│   ├── transactions.js        # /api/transactions/*
│   └── user.js                # /api/user/*
└── frontend/
    ├── index.html             # Single-page layout
    ├── style.css              # Premium dark glassmorphism theme
    └── script.js              # Vanilla JS app logic
```

## API Endpoints

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | /api/auth/register | No | Create account |
| POST | /api/auth/login | No | Login + get token |
| GET | /api/user/profile | Yes | Get user profile |
| PUT | /api/user/profile | Yes | Update income/savings goal |
| POST | /api/transactions/add | Yes | Add transaction |
| GET | /api/transactions | Yes | Get all transactions |
| DELETE | /api/transactions/:id | Yes | Delete transaction |
| GET | /api/transactions/summary | Yes | Income/expense/balance totals |
| GET | /api/transactions/analytics | Yes | Monthly chart data + category breakdown |

## Features

- 🔐 JWT Authentication with persistent sessions
- 📊 Animated line charts (Chart.js) — Income vs Expenses + Savings Growth
- 💎 Dark glassmorphism UI with pastel accent colors
- 🔢 Animated counter values on dashboard
- 📱 Responsive — mobile sidebar with hamburger toggle
- 🎯 Savings goal progress bar
- 💡 Smart financial insights engine
- 🏷️ Category chips with emoji icons
- 🗑️ Delete transactions
- 🔍 Filter + search transactions
- 🍞 Toast notifications