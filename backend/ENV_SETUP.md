# Environment & SMTP Setup

## 1. Copy environment file

```bash
cp .env.example .env
```

Edit `.env` and set the values below.

---

## 2. Required variables (all flows)

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `JWT_SECRET` | Secret for signing auth tokens (use a long random string in production) | `your-secret-key` |
| `FRONTEND_URL` | Frontend origin for CORS | `http://localhost:5173` |

---

## 3. Database (pick one)

**Option A – SQLite (default, no extra setup)**  
Leave `DB_HOST` and `DB_NAME` **unset**. The app will use `backend/data/split_expense.sqlite`.

**Option B – MySQL**  
Create a database, then set:

```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=split_expense
DB_USER=root
DB_PASSWORD=your_mysql_password
```

Create tables either by running the app once (Sequelize sync) or by running `sql/schema.sql` in MySQL.

---

## 4. Email (SMTP) – verification for login, register, forgot password

Verification codes are sent to the user’s **email**. Configure SMTP in `.env`.

### Step 1: Development without real email

Set:

```env
EMAIL_DEV_MODE=true
```

Verification codes will be **printed in the server console** (e.g. `[EMAIL DEV] To: user@example.com | Code: 123456`). No SMTP needed.

### Step 2: Send real emails – add SMTP variables

| Variable | Description | Example |
|----------|-------------|---------|
| `SMTP_HOST` | SMTP server hostname | `smtp.gmail.com` |
| `SMTP_PORT` | Port (465 for TLS, 587 for STARTTLS) | `465` or `587` |
| `SMTP_SECURE` | Use TLS (true for 465) | `true` or `false` |
| `SMTP_USER` | SMTP login / email | Your email or `apikey` (SendGrid) |
| `SMTP_PASS` | SMTP password or API key | App password / API key |
| `SMTP_FROM` | From address (optional; defaults to `SMTP_USER`) | `noreply@yourdomain.com` |

Set `EMAIL_DEV_MODE=false` or remove it when using real SMTP.

### Step 3: Example – Gmail

1. Enable 2FA on the Google account.
2. Create an [App Password](https://myaccount.google.com/apppasswords).
3. In `.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your.email@gmail.com
SMTP_PASS=xxxx xxxx xxxx xxxx
SMTP_FROM=your.email@gmail.com
EMAIL_DEV_MODE=false
```

### Step 4: Example – SendGrid

1. Create an API key at [SendGrid](https://sendgrid.com).
2. In `.env`:

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASS=SG.your_api_key_here
SMTP_FROM=verified-sender@yourdomain.com
EMAIL_DEV_MODE=false
```

### Step 5: Example – Mailtrap (testing)

1. Sign up at [Mailtrap](https://mailtrap.io) and get SMTP credentials.
2. In `.env`:

```env
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_SECURE=false
SMTP_USER=your_mailtrap_user
SMTP_PASS=your_mailtrap_pass
SMTP_FROM=noreply@test.com
EMAIL_DEV_MODE=false
```

---

## 5. Summary checklist

- [ ] Copy `.env.example` to `.env`
- [ ] Set `JWT_SECRET` and `FRONTEND_URL`
- [ ] Choose database: leave DB vars empty for SQLite, or set MySQL vars
- [ ] For email: set `EMAIL_DEV_MODE=true` (console codes) or configure SMTP and set `EMAIL_DEV_MODE=false`
