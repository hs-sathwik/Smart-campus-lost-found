# Smart Campus Lost-and-Found System Using Multiple Programming Paradigms

A full-stack, production-oriented campus property recovery platform designed for colleges and universities. Built with **React + Vite**, **Tailwind CSS**, and a **local Node.js backend** with a **SQLite** database, password sign-in, and on-disk image storage.

---

## Key Features

- **Role-Based Access Control (RBAC)**:
  - **Student & Faculty**: Register, sign in, report lost/found items with image uploads, search/filter items, submit ownership claims, track reports, edit/delete eligible reports, receive notifications, and update profiles.
  - **Administrator**: Dedicated Admin Console with KPI cards, SVG analytics charts, approval/rejection queue, ownership claim verification, user role/suspension management, and fraudulent listing moderation.
- **Smart Duplicate & Match Detection**: Automatically computes similarity across category, campus location, title, and description to warn users of existing matching reports before submission.
- **Multiple Programming Paradigms**:
  - **Imperative** (`src/utils/imperative.js`): Sequential workflows, loops, and stage-by-stage error handling.
  - **Object-Oriented** (`src/models/`): `BaseEntity`, `User`, `CampusItem`, `LostItem`, `FoundItem`, `ClaimRequest` with ES2022 private fields, inheritance, and polymorphism.
  - **Functional** (`src/utils/functional.js`, `src/utils/validators.js`): Pure immutable pipelines (`filter`, `map`, `reduce`) and composable validators.
  - **Event-Driven** (`src/context/AuthContext.jsx`, `src/hooks/useNotifications.js`): Cross-tab auth events, notification timers, debounced search, and drag-and-drop file upload events.
  - Dedicated interactive documentation page inside the app at `/paradigms`.

---

## Project Structure

```text
smart-campus-lost-found/
├── server/                      # Local backend (Node.js, no extra packages)
│   ├── index.js                 # HTTP server, uploads, static files
│   ├── db.js                    # SQLite schema and default categories
│   ├── auth.js                  # Password hashing, sessions, role checks
│   └── routes/                  # auth, items, claims/notifications/contact, admin
├── scripts/                     # dev, seed, make-admin
├── src/                         # React frontend
├── data/                        # Created on first run: campus.db and uploads/
├── package.json
└── vite.config.js
```

---

## Running Locally

Requires **Node.js 22.13 or newer** (`node -v`). No database install or cloud account is needed.

```bash
npm install
npm run seed      # optional: demo items and a demo admin (password is printed once)
npm run dev       # API on :4000, app on http://localhost:5173
```

**Make your own account an admin** (register in the app first):

```bash
npm run make-admin -- you@university.edu
```

**Forgot password:** there is no mail server, so the reset link is printed in the terminal running the server.

**Single-server mode:**

```bash
npm run build
npm start         # app and API on http://localhost:4000
```

**Reset all data:** stop the server and delete the `data/` folder.

## Notes

- The server listens on `127.0.0.1` only. It speaks plain HTTP, so put it behind HTTPS before exposing it to a network.
- Serverless hosts such as Vercel do not keep local files. To host this, use a server with a persistent disk.

---

## Verification Checklist

- [x] Role-based registration (`student` / `faculty`) & secure admin promotion
- [x] Lost & found submission with image upload/preview & duplicate detection
- [x] Search, multi-criteria filtering, and sorting on `/browse`
- [x] Claim submission, admin ownership verification, and recovery status tracking
- [x] Auto-refreshing notifications
- [x] Fraudulent listing flagging & admin moderation
- [x] SPA refresh routing from the local server
- [x] Paradigm documentation page at `/paradigms`
