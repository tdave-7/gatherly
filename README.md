# Gatherly

Gatherly is a small group-planning app for making trips and events easier to
organize together. Create a group, add people who already have accounts, and
keep the plan details in one place.

## What it does

- Sign up and sign in with Supabase Auth
- Create and browse groups
- Add or remove group members
- Create and manage trip and event plans, including dates and budgets

## Built with

- **Web:** Next.js, React, TypeScript, Tailwind CSS
- **API:** NestJS, Prisma, PostgreSQL
- **Auth and database:** Supabase
- **Deployment:** Vercel for the web app and Render for the API

## Run locally

Install dependencies from the repository root:

```sh
npm install
```

Create `apps/api/.env` from [`apps/api/.env.example`](./apps/api/.env.example)
and `apps/web/.env.local` from
[`apps/web/.env.example`](./apps/web/.env.example). Add your Supabase
development project values to those local files.

Start the API and web app in separate terminals:

```sh
npm run start:dev --workspace api
```

```sh
npm run dev --workspace web
```

The API uses port `3000`. If Next.js selects a different port because `3000` is
occupied, it will print the web URL in the terminal.

## Deploy

1. Deploy the API from [`render.yaml`](./render.yaml) using Render Blueprints.
   Configure `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, and
   `CORS_ORIGINS` in Render. Set `CORS_ORIGINS` to the exact Vercel app origin.
2. Import this repository into Vercel and set the project root directory to
   `apps/web`.
3. Configure `NEXT_PUBLIC_API_URL` with the deployed API URL, plus
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Add the Vercel production URL to Supabase Auth's Site URL and allowed
   redirect URLs.

Use environment-variable settings in the hosting dashboards for real
credentials. Never commit database passwords or Supabase service-role keys.
