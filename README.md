# Job Tracker API

A REST API to track job applications. Each user can see and manage only their own.

## Tech stack
Node.js, Express, PostgreSQL (Neon), JWT, bcrypt

## Setup
1. Run `npm install`
2. Create the tables:
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL
);
CREATE TABLE applications (
  id SERIAL PRIMARY KEY,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Applied',
  created_at TIMESTAMP DEFAULT NOW(),
  user_id INTEGER REFERENCES users(id)
);
```
3. Create a `.env` file with `DATABASE_URL` and `JWT_SECRET`
4. Run `node index.js`

## Endpoints
| Method | Route | Purpose |
|---|---|---|
| GET | /health | Check the server |
| POST | /signup | Create an account |
| POST | /login | Get a token |
| GET | /applications | List your applications |
| POST | /applications | Add one |
| PUT | /applications/:id | Update one |
| DELETE | /applications/:id | Delete one |

The `/applications` routes need the header `Authorization: Bearer <token>`.