# CyberCTF

CyberCTF is a production-minded Capture The Flag platform with an Express API, MongoDB persistence, JWT authentication, protected admin tools, and a handcrafted vanilla HTML/CSS/JS frontend.

## Installation

```bash
npm install
```

## MongoDB Setup

Run MongoDB locally, then use the default URI from `.env`:

```bash
mongod
```

The app seeds the database automatically on startup when there are no challenges or users. You can also seed manually:

```bash
npm run seed
```

## Environment Variables

Copy `.env.example` to `.env` and edit values for your machine or deployment.

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port used by Express |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign auth tokens |
| `JWT_EXPIRES_IN` | Token lifetime |
| `CLIENT_ORIGIN` | Allowed browser origin |
| `ADMIN_EMAIL` | Seeded admin account email |
| `ADMIN_PASSWORD` | Seeded admin account password |

## Running Locally

```bash
npm start
```

Open `http://localhost:5000`.

## Default Accounts

Admin:

- Email: `admin@cyberctf.local`
- Password: `AdminPass123!`

Seeded player:

- Email: `mira@cyberctf.local`
- Password: `PlayerPass123!`

## API Documentation

Authentication:

- `POST /api/register` creates a user and returns a JWT.
- `POST /api/login` authenticates a user and returns a JWT.
- `GET /api/profile` returns the current user profile.
- `PUT /api/profile` updates profile details.

Challenges:

- `GET /api/questions` lists challenges without flags.
- `GET /api/questions/:id` returns one challenge without the flag.
- `POST /api/questions/:id/submit` submits a flag.
- `POST /api/questions/:id/hint` reveals a hint and deducts points once.

Leaderboard:

- `GET /api/leaderboard` returns ranked players.

Admin:

- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `GET /api/admin/submissions`
- `POST /api/admin/questions`
- `PUT /api/admin/questions/:id`
- `DELETE /api/admin/questions/:id`
- `POST /api/admin/questions/:id/upload`
- `POST /api/admin/reset-scores`

Admin routes require a JWT for a user with role `admin`.

## Folder Structure

```text
client/
  css/
  js/
  assets/
  pages/
server/
  config/
  controllers/
  middleware/
  models/
  routes/
  uploads/
  utils/
public/
```

## Deployment Guide

1. Provision MongoDB Atlas or another MongoDB-compatible database.
2. Set `NODE_ENV=production`.
3. Set a strong `JWT_SECRET`.
4. Set `CLIENT_ORIGIN` to the deployed domain.
5. Run `npm install --omit=dev`.
6. Start with `npm start` behind a process manager or platform runtime.
7. Rotate the seeded admin password after first login.

## Security

CyberCTF uses Helmet, CORS restrictions, rate limiting, Mongo sanitization, bcrypt-compatible password hashing through `bcryptjs`, JWT auth, server-side flag validation, duplicate solve prevention, role-protected admin routes, and request validation.
