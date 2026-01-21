# How to Host Signifya Attendance

One server runs both the **API** and the **React app**. Use **Supabase** for Postgres (no extra server).

---

## Before you host

1. **GitHub**  
   - Push the project to a GitHub repository.

2. **Supabase (Postgres)**  
   - [supabase.com](https://supabase.com) → **New project** → set a **database password**.  
   - **Project Settings** → **Database** → **Connection string** → **URI**.  
   - Use **Session mode** (port `5432`). Example:
     ```
     postgresql://postgres.[PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres
     ```
   - Replace `[YOUR-PASSWORD]` with your DB password.

3. **Env vars you’ll need**

   | Variable | Purpose |
   |----------|---------|
   | `DATABASE_URL` | Supabase Postgres URI (Session, port 5432) |
   | `JWT_SECRET` | Long random string, e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
   | `ADMIN_1_EMAIL` | Login email for first admin |
   | `ADMIN_1_PASSWORD` | Login password |
   | `ADMIN_1_NAME` | Display name |
   | `ADMIN_2_*` … `ADMIN_50_*` | Optional, same pattern |

---

## Option A: Render

### 1. New Web Service

1. [render.com](https://render.com) → **Dashboard** → **New** → **Web Service**.
2. Connect the GitHub repo and select it.
3. **Name:** e.g. `signifya-attendance`.

### 2. Build & start

- **Runtime:** Node  
- **Build command:**
  ```bash
  npm install && npx prisma generate && npm run build
  ```
- **Start command:**
  ```bash
  npm run start
  ```

If you use the **Blueprint** (`render.yaml` in the repo): **New** → **Blueprint** and connect the repo; it will prefill these.

### 3. Environment variables

In the service → **Environment**:

| Key | Value |
|-----|--------|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Your Supabase URI |
| `JWT_SECRET` | Long random string |
| `ADMIN_1_EMAIL` | your@email.com |
| `ADMIN_1_PASSWORD` | strong-password |
| `ADMIN_1_NAME` | Your Name |

Add `ADMIN_2_EMAIL`, `ADMIN_2_PASSWORD`, `ADMIN_2_NAME`, etc. if you want more admins.

### 4. Deploy

- Click **Create Web Service** (or **Deploy**).
- **PORT** is set by Render; the app uses `process.env.PORT`.

### 5. Database: first-time only

After the **first successful deploy**, run once:

**Option 1 – Render Shell**

- Open the service → **Shell** (or **Logs** → run a one-off).
- If the shell has `DATABASE_URL` in the environment:
  ```bash
  npx prisma db push
  npx prisma db seed
  ```

**Option 2 – from your machine**

```bash
DATABASE_URL="your-supabase-uri" npx prisma db push
DATABASE_URL="your-supabase-uri" npm run db:seed
```

### 6. Use the app

- Open the Render URL (e.g. `https://signifya-attendance.onrender.com`).
- Log in with `ADMIN_1_EMAIL` / `ADMIN_1_PASSWORD`.

**Free tier:** the instance sleeps after ~15 min of no traffic; the first request after that can take 30–60 seconds.

---

## Option B: Railway

### 1. Create project

1. [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**.
2. Select the repo.

### 2. Variables

In the project or service → **Variables**, add:

- `NODE_ENV` = `production`
- `DATABASE_URL` = Supabase URI
- `JWT_SECRET` = long random string
- `ADMIN_1_EMAIL`, `ADMIN_1_PASSWORD`, `ADMIN_1_NAME` (and optionally `ADMIN_2_*`, …)

### 3. Build & start

- **Build command:**
  ```bash
  npm install && npx prisma generate && npm run build
  ```
- **Start command:**
  ```bash
  npm run start
  ```
- **Root directory:** leave blank if the app is at the repo root.

### 4. Deploy and DB

- Deploy. **PORT** is provided by Railway.
- After the first deploy, once:
  ```bash
  DATABASE_URL="your-supabase-uri" npx prisma db push
  DATABASE_URL="your-supabase-uri" npm run db:seed
  ```
  (from your machine or a Railway run that has `DATABASE_URL`.)

### 5. Public URL

- **Settings** → **Networking** → add a **Public URL**.
- Open it and log in with `ADMIN_1_EMAIL` / `ADMIN_1_PASSWORD`.

---

## How it works

- **Build:** `npm run build` → `tsc` (type-check) + `vite build` → `dist/` (React SPA).  
- **Start:** `npm run start` → `tsx server/index.ts` (Express).  
- **Server:**  
  - Serves `/api/*` as the API.  
  - Serves `dist/` and `index.html` for the SPA.  
- **Database:** Prisma uses `DATABASE_URL` from `prisma.config.ts` / env.  
- **Admins:** Seeded from `ADMIN_1_*` … `ADMIN_50_*` by `npm run db:seed`.

---

## Checklist

- [ ] Repo on GitHub, connected to Render or Railway  
- [ ] Supabase project and `DATABASE_URL` (Session, 5432)  
- [ ] Env: `NODE_ENV`, `DATABASE_URL`, `JWT_SECRET`, `ADMIN_1_EMAIL`, `ADMIN_1_PASSWORD`, `ADMIN_1_NAME`  
- [ ] Build: `npm install && npx prisma generate && npm run build`  
- [ ] Start: `npm run start`  
- [ ] Once after first deploy: `npx prisma db push` and `npm run db:seed`  
- [ ] Log in at the service URL with `ADMIN_1_EMAIL` / `ADMIN_1_PASSWORD`
