# Taskly: To-Do List Web App

**Live app:** https://YOUR-URL.onrender.com
**Test account:** `demo@example.com` / `Demo1234!` (3 lists, mix of done and open items)

## What was built
A full-stack to-do app with user accounts. Users sign up and log in, create, rename and delete lists (with a delete confirmation), and add, edit, complete, uncomplete and delete items. Each list shows its open count. Stretch goals included: due dates with overdue highlighting, All/Open/Done filter tabs.

## Stack and hosting
- Frontend: React, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod
- Backend: Node.js, Express, TypeScript, Prisma
- Database: PostgreSQL (Neon)
- Auth: Argon2 password hashing, JWT in an httpOnly cookie
- Hosting: Render (single service; Express serves the built frontend)

## Security
Passwords are hashed with Argon2. Sessions use httpOnly, secure cookies over HTTPS. Every list and item query is scoped to the logged-in user's id, so other users' data returns 404. Secrets live in environment variables, not in the repo.

## Run locally
Requirements: Node 20+, PostgreSQL (or Docker).

```bash
git clone https://github.com/nem74/todo-app.git && cd todo-app

# database
docker run --name todo-db -e POSTGRES_USER=todo -e POSTGRES_PASSWORD=todo -e POSTGRES_DB=todo_db -p 5432:5432 -d postgres:16

# backend
cd backend
cp .env.example .env        # set DATABASE_URL and JWT_SECRET
npm install
npx prisma migrate dev
npm run db:seed             # optional demo account
npm run dev                 # http://localhost:4000

# frontend (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

## Known issues
- The free hosting tier may take about 50 seconds to wake after inactivity.
- No password reset or social login.