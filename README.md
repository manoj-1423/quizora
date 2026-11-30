# Quizora

A React + TypeScript quiz application with an Express API, MongoDB persistence, and cookie-based authentication.

## Requirements

- Node.js 20.19+ or 22.12+
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## Setup

1. Install dependencies from the project root:

   ```powershell
   npm install
   ```

2. The project is split into two workspaces:

   ```text
   client/  React + TypeScript frontend
   server/  Express + TypeScript API and MongoDB models
   ```

   Configure `server/.env` with your MongoDB Atlas connection string and a strong `JWT_SECRET`. This file is ignored by Git; use `server/.env.example` as a template. The application connects to the `quizora` database.

3. Load the sample categories and quizzes (the seed uses upserts and does not overwrite existing records):

   ```powershell
   npm run seed
   ```

4. Start the API and web app:

   ```powershell
   npm run dev
   ```

   Open http://localhost:5173. The API listens on http://localhost:4000 and Vite proxies `/api` requests to it.

## Optional admin seed

Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `server/.env`, then run `npm run seed`. This creates the admin user only if that email does not already exist. Admin accounts are not available through public registration.

## Useful commands

- `npm run build` builds both workspaces.
- `npm run seed` inserts sample categories and published quizzes.
- `GET http://localhost:4000/api/health` reports API and database startup health.

Quiz questions and answers are stored in MongoDB. Correct choices are excluded from the active quiz response; scoring and result review are produced by the server after submission. Authentication uses an HttpOnly cookie and bcrypt password hashes.

## Deploying the client and API separately

When deploying the client to Vercel and the API to Render, set `VITE_API_URL` in the Vercel project to the Render API origin (for example, `https://your-api.onrender.com`, without `/api`) and redeploy the client. Set `CLIENT_URL` in Render to the exact Vercel site origin. The production session cookie is configured for secure cross-origin requests.

On Render, set `NODE_ENV=production`, `NODE_VERSION=22`, `MONGODB_URI`, and a strong `JWT_SECRET`. Keep secrets in the hosting provider's environment settings, not in Git.