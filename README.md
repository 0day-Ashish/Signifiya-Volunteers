# Signifya Attendance System

Volunteer attendance system with **PostgreSQL**, **Prisma**, and **admin-based access**. Each of the 3 admins manages their own volunteers and marks attendance day by day.

## Setup

### 1. Environment

Create a `.env` in the project root:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/signifya_attendance"
JWT_SECRET="your-secret-key"

# Admin accounts (used by db:seed). Set at least Admin 1.
ADMIN_1_EMAIL="admin1@yourdomain.com"
ADMIN_1_PASSWORD="your-secure-password"
ADMIN_1_NAME="Admin One"

# Optional: 2nd and 3rd admins
ADMIN_2_EMAIL="admin2@yourdomain.com"
ADMIN_2_PASSWORD="another-secure-password"
ADMIN_2_NAME="Admin Two"
ADMIN_3_EMAIL="admin3@yourdomain.com"
ADMIN_3_PASSWORD="third-secure-password"
ADMIN_3_NAME="Admin Three"
```

Use your real PostgreSQL `USER`, `PASSWORD`, and DB name. Create the DB if needed, e.g.:

```bash
createdb signifya_attendance
```

---

### Connect Supabase

1. **Create a project** at [supabase.com](https://supabase.com) → New project. Note the database password you set.

2. **Get the connection string**  
   In the Supabase dashboard: **Project Settings** (gear) → **Database** → **Connection string** → **URI**.

3. **Use the Session-mode URI** (port `5432`) for Prisma and your Express server. It looks like:

   ```
   postgresql://postgres.[PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres
   ```

   Replace `[YOUR-PASSWORD]` with your **database password** (the one you chose when creating the project, or reset under **Database** → **Database password**). The `postgres` at the end is the database name; keep it.

4. **Put it in `.env`** (and add `ADMIN_1_EMAIL`, `ADMIN_1_PASSWORD`, `ADMIN_1_NAME` as in the env example above):

5. **Apply schema and seed**:

   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

**If `db:push` fails with a connection error:**

- Ensure your IP is allowed: **Database** → **Connection pooling** (or **Settings**). Supabase sometimes restricts to certain IPs; you can enable “Allow all” for dev or add your IP.
- Use **Session mode** (port `5432`) for `prisma db push` / `prisma migrate`, not Transaction mode (port `6543`).

### 2. Database

```bash
npm run db:generate   # Prisma client
npm run db:push       # Create/update tables (or: npm run db:migrate)
npm run db:seed       # Seed admins from ADMIN_* vars in .env
```

### 3. Run

- **Backend** (port 3001):  
  `npm run dev:server`

- **Frontend** (Vite, proxies /api to backend):  
  `npm run dev`

## Admin accounts

Admins are created by `npm run db:seed` from `.env`:

- **ADMIN_1_EMAIL**, **ADMIN_1_PASSWORD**, **ADMIN_1_NAME** — required (at least one admin)
- **ADMIN_2_***, **ADMIN_3_*** — optional

Sign in with the email and password you set for each admin. Each admin sees only their own volunteers and attendance. Register volunteers first, then mark attendance.

## Deploy / Hosting

See **[HOSTING.md](./HOSTING.md)** for step-by-step deployment on **Render** or **Railway** (one server for API + React, using Supabase as Postgres).
