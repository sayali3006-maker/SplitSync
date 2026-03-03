# Split Expense Tracker

A Google Pay–style split expense app: **email** as primary login, verification codes sent by **email (SMTP)**. Create groups, add members by email/name/phone, and split expenses **equally**, **by amount**, **by percentage**, or **by shares**.

## Stack

- **Frontend:** React (Vite), React Router, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** SQL (SQLite by default; optional MySQL)

## Quick start

### 1. Backend

```bash
cd backend
npm install
```

By default the app uses **SQLite** (no MySQL needed). Database file: `backend/data/split_expense.sqlite`.

To use **MySQL**, create a DB and set in `backend/.env`:

```env
DB_HOST=localhost
DB_NAME=split_expense
DB_USER=root
DB_PASSWORD=yourpassword
```

Then:

```bash
npm run dev
```

Server runs at `http://localhost:5000`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at `http://localhost:5173`. API calls are proxied to the backend.

### 3. Email verification (login / signup / forgot password)

- **Dev:** Set `EMAIL_DEV_MODE=true` in `backend/.env`. Verification codes are printed in the backend console (e.g. `[EMAIL DEV] To: user@example.com | Code: 123456`).
- **Production:** Configure SMTP in `.env` (Gmail, SendGrid, Mailtrap, etc.) and set `EMAIL_DEV_MODE=false`. See `backend/.env.example` and `backend/ENV_SETUP.md` for step-by-step SMTP setup.

### 4. Database tables and dummy data

- **Tables:** On first run, the backend runs Sequelize `sync` and creates/updates tables. To create tables manually (MySQL), run `backend/sql/schema.sql`.
- **Dummy data:** From `backend` run `npm run seed` to create users `alice@example.com`, `bob@example.com`, `carol@example.com` (password: `password123`) and a sample group + expense.

### 5. Payments (Razorpay)

- Add **Razorpay** keys to `backend/.env`: get test keys from [Razorpay Dashboard → API Keys](https://dashboard.razorpay.com/app/keys).
  - `RAZORPAY_KEY_ID=rzp_test_xxxx`
  - `RAZORPAY_KEY_SECRET=xxxx`
- Users can **Pay with Razorpay** for their split; after payment they can **View receipt** (expense details, amount paid, date/time, payment ID). Offline payments (“I paid by other means”) still work and show a receipt without Razorpay IDs.

## Features

- **Auth:** Sign up / Log in with **email**. A verification code is sent to your email (SMTP). Forgot password: code sent to email. Registration includes name, password, optional phone and profile photo.
- **Groups:** Create a group, search users by **email, name, or phone**, add them as members.
- **Expenses:** Add an expense to a group and choose:
  1. **Split equally**
  2. **Split by amount** (custom ₹ per person)
  3. **Split by percentage** (e.g. 50%, 30%, 20%)
  4. **Split by shares** (e.g. 1:2:1)
- **Dashboard:** All splits assigned to you; **3/5 paid**–style status; mark your share as paid.
- **Expense detail:** View all participants and amounts; creator sees full details; you can mark your split as paid.
- **Leave group:** Leave a group you’re in (from group detail).
- **Dark mode:** Toggle in the app header.

## Project structure

```
ExpenseTracker/
├── backend/
│   ├── src/
│   │   ├── config/database.js
│   │   ├── middleware/auth.js
│   │   ├── models/         # User, Otp, Group, GroupMember, Expense, ExpenseSplit
│   │   ├── routes/         # auth, groups, expenses
│   │   ├── services/otpService.js
│   │   └── index.js
│   └── data/               # SQLite DB (auto-created)
├── frontend/
│   └── src/
│       ├── components/
│       ├── context/        # Auth, Theme
│       ├── lib/api.js
│       ├── pages/          # Landing, Login, Signup, Dashboard, Groups, CreateExpense, etc.
│       └── App.jsx
└── README.md
```

## API overview

- `POST /api/auth/send-otp-register`, `POST /api/auth/register` (with OTP)
- `POST /api/auth/send-otp-login`, `POST /api/auth/login`
- `POST /api/auth/send-otp-forgot`, `POST /api/auth/reset-password`
- `GET /api/auth/me` (protected)
- `GET/POST /api/groups`, `GET /api/groups/:id`, `POST /api/groups/:id/leave`
- `GET /api/groups/search/users?q=...` (search by email, name, or phone)
- `POST /api/expenses` (create with `splitType`: equal | amount | percentage | shares)
- `GET /api/expenses/group/:groupId`, `GET /api/expenses/:id`
- `GET /api/expenses/dashboard/splits` (splits for current user)
- `POST /api/expenses/:id/mark-paid`

Enjoy splitting bills the simple way.
