## Goal
- Build a production-ready Learning Management System (LMS) web app for managing internship programs with React (frontend), Node.js/Express (backend), and PostgreSQL (database, Prisma ORM).

## Constraints & Preferences
- Two user roles: **Intern** (accesses course content, submits projects, earns certificates) and **Mentor** (manages interns, sends messages, tracks progress).
- Course content organized in weekly modules (Week 1…Week N) with video lectures (YouTube/MP4), theory text (Markdown), quizzes (embedded or URL), external lab/IDE links, and project submission.
- AI Chatbot component (`<AIChatbot />`) per content block, collapsible panel, OpenAI API, per-content system prompt, last-10-message context, typing indicator.
- Discussion forum with reply threads, upvotes, anonymous posting, #tags, @mention → notification.
- Certificate: Stripe Checkout (redirect), PDF download (Puppeteer), LinkedIn deep-link.
- Feedback: 1–5 star ratings (content/mentor/platform), open comment, anonymous toggle.
- Mentor Panel: view interns + progress, send messages (one or all), review projects, manage course modules per week, publish/draft toggle.
- JWT authentication with refresh tokens, role-based access control, bcrypt password hashing.
- Styling: Tailwind CSS (brand-50..900 palette), dark mode, responsive, Lucide icons, react-hot-toast.
- PostgreSQL 18, Prisma ORM 5.22.
- Single-page intern portal with 60px icon sidebar, 5 tabs: Dashboard, My Learning, Discussion, Certificate, Feedback.
- Folder structure: `client/src/api/axios.js`, `client/src/components/common/`, `client/src/components/layout/`, `client/src/components/tabs/`, `client/src/pages/DashboardPage.jsx`, `client/src/hooks/useDarkMode.js`.

## Progress
### Done
- **Full MongoDB→PostgreSQL migration**: Deleted all 8 Mongoose models (`models/*.js`). Removed `mongoose` and `mongodb-memory-server` from `package.json`. The server now connects exclusively to PostgreSQL via Prisma.
- **`server/prisma/schema.prisma`**: 8 models (User, Course, Progress, Project, Discussion, Certificate, Feedback, Notification) with no explicit `@relation` fields — all FK relationships use scalar `String` ID columns. Schema pushed successfully (`prisma db push`), DB auto-created.
- **`server/config/db.js`**: Prisma singleton (`prisma`) + `connectDB()` + `seedDemoData()` that auto-seeds when the DB is empty (creates mentor, 5 interns, course with 5 week modules, 2 sample discussions).
- **`server/config/index.js`**: Cleaned up — removed `mongoUri`, uses `DATABASE_URL` from `.env` only.
- **All 9 controllers rewritten** to use `prisma.*` calls instead of Mongoose:
  - `authController.js` — `prisma.user.findUnique/create/update`, bcrypt compare, JWT auth + refresh tokens
  - `courseController.js` — `prisma.course.findUnique`, `prisma.progress.upsert`, JSON module mutations
  - `projectController.js` — `prisma.project.create/findMany/update`, `progress.projectsSubmitted` increment
  - `discussionController.js` — `prisma.discussion.create/findMany/findUnique/update`, JSON votes/replies
  - `certificateController.js` — `prisma.certificate.findUnique/create/update`, Stripe PI + webhook, PDF gen
  - `feedbackController.js` — `prisma.feedback.findFirst/create/update/findMany`
  - `notificationController.js` — `prisma.notification.findMany/createMany/update/updateMany`, sendMessage
  - `mentorController.js` — `prisma.course.findFirst`, `prisma.user.findMany`, `prisma.progress.findMany`, `prisma.project.findMany`, `prisma.feedback.findMany`
  - `chatController.js` — unchanged (no DB calls, pure OpenAI)
- **Route files with inline Mongoose rewritten** to use Prisma:
  - `courseWeeks.js` — `prisma.course.findUnique` + `prisma.progress.findUnique`
  - `discussionPosts.js` — `prisma.discussion.create/findMany/findUnique/update` with JSON votes/replies
  - `intern.js` — stats, messages, quiz-attempt, projects (multer), certificate, feedback, my-projects
  - `payments.js` — Stripe checkout session + webhook handling `prisma.certificate`
  - `notificationRead.js` — `prisma.notification.updateMany`
- **`middleware/auth.js`** — updated `User.findById` → `prisma.user.findUnique`
- **All route files that import controllers** (`auth.js`, `courses.js`, `projects.js`, `discussions.js`, `certificates.js`, `feedback.js`, `notifications.js`, `mentor.js`) — unchanged (they import from controllers, not models directly).
- **Server `.env`** — Updated `DATABASE_URL` to `postgresql://postgres:postgres@localhost:5432/lms` (working credentials matching existing devorbit-backend).
- **Server runs on port 5000** with full API verified: `/api/auth/login`, `/api/intern/stats`, `/api/courses/:id/weeks`, `/api/discussion/posts` (CRUD + vote + reply), `/api/notifications` (list + mark-read), `/api/payments/create-checkout`, `/api/mentor/dashboard`, `/api/mentor/interns`, `/api/certificates/eligibility`, `/api/intern/certificate`, `/api/intern/feedback`.
- **Client** (unchanged from previous builds): Full React intern portal with sidebar, topbar, 5 tabs, Axios JWT interceptor, dark mode, Tailwind CSS — verified build at 385 KB gzipped JS.

### In Progress
- (none — core LMS is fully built and verified with both processes running)

### Blocked
- Stripe keys are placeholders (`sk_test_placeholder`, `pk_test_placeholder`) — real keys needed for payment flow.
- OpenAI API key is optional; AI chatbot returns 503 without it.

## Key Decisions
- **No Prisma `@relation` annotations** — all relationships use scalar `String` ID columns. Avoids circular reference errors and keeps the schema simple. Controllers do explicit lookups (e.g., `prisma.user.findUnique({ where: { id: course.mentorId } })`).
- **JSONB columns** for embedded data: Course.modules, Discussion.votes/replies, Feedback.ratings, Progress.quizScores. Read as native JS arrays/objects, mutate, write back via `prisma.update`.
- **`prisma db push`** instead of migrations for rapid dev.
- **Tab switching via Layout component state** — simpler than React Router sub-routes for 5-tab SPA.
- **Auto-seed in db.js** — when DB is empty, creates demo data. Runs once per Prisma push/reset.
- **Two Stripe webhook paths** — `/api/payments/webhook` (in `payments.js` route, handles `checkout.session.completed`) and `/api/certificates/stripe-webhook` (in `certificateController.js`, handles `payment_intent.succeeded`). Only `payments.js` webhook is actively used by the client.

## Next Steps
1. Ensure `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/lms` is in `server/.env`.
2. Run `cd server && npx prisma generate && npx prisma db push` to sync schema.
3. Start server: `cd server && node index.js`.
4. Start client: `cd client && npm run dev`.
5. Open http://localhost:5173 and log in with `alice@test.com` / `password123`.
6. (Optional) Set real Stripe keys for payment flow.
7. (Optional) Set `OPENAI_API_KEY` for AI chatbot.

## Critical Context
- Server `.env` needs `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/lms` (confirmed working).
- PostgreSQL user `postgres` with password `postgres` on localhost:5432. Database `lms` is auto-created by Prisma.
- `server/seed.js` is a legacy MongoDB seed file — no longer used. Seeding is automatic in `server/config/db.js`.
- Puppeteer for certificate PDF — needs Chromium; on deploy set `PUPPETEER_SKIP_DOWNLOAD=false`.
- Server port: 5000; Client port: 5173 (Vite proxies `/api` to server).
- All file uploads go to `server/uploads/` via Multer disk storage.
- `.env.example` files exist in both `client/` and `server/`.

## Relevant Files
- `server/prisma/schema.prisma`: 8 Prisma models (no explicit relations)
- `server/config/db.js`: Prisma singleton + auto-seed
- `server/config/index.js`: Config (no mongoUri)
- `server/middleware/auth.js`: JWT auth via Prisma
- `server/controllers/authController.js`: Register/login/refresh/me/profile (bcrypt, JWT)
- `server/controllers/courseController.js`: Course CRUD, module completion, upsert
- `server/controllers/projectController.js`: Project submit/review/list
- `server/controllers/discussionController.js`: Posts, replies, votes (JSON fields)
- `server/controllers/certificateController.js`: Eligibility, Stripe PI, PDF gen, webhook
- `server/controllers/feedbackController.js`: Submit/list feedback
- `server/controllers/notificationController.js`: Notifications, mentor messages
- `server/controllers/mentorController.js`: Mentor dashboard, intern detail
- `server/routes/intern.js`: Intern-specific endpoints (stats, projects, quiz, cert, feedback)
- `server/routes/payments.js`: Stripe checkout + webhook
- `client/src/components/layout/Layout.jsx`: Main app shell (sidebar + topbar + tab content)
- `client/src/components/tabs/*`: 5 tab components (Dashboard, MyLearning, Discussion, Certificate, Feedback)
