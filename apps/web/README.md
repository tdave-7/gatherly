# Gatherly web

Gatherly helps groups plan trips and events together. The web app is built with
Next.js and uses the NestJS API and Supabase authentication.

## Local development

Create `apps/web/.env.local` with the values in [`.env.example`](./.env.example).
Run the API separately, then start the web app from the repository root:

```sh
npm install
npm run dev --workspace web
```

The web app expects these public environment variables:

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL of the running Gatherly API |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable/anon key |

Only use the Supabase publishable/anon key here. Never put a service-role key
or database password in a `NEXT_PUBLIC_` variable.

## Deploy the web app to Vercel

1. Import this repository into Vercel.
2. Set the project **Root Directory** to `apps/web`; use the detected Next.js
   framework and default build settings.
3. Add the three variables above in Vercel **Project Settings → Environment
   Variables**. `NEXT_PUBLIC_API_URL` must point to the deployed API over HTTPS.
4. In Render, create a Blueprint from this repository; it will use the root
   [`render.yaml`](../../render.yaml) to build and run the NestJS API. Set
   `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, and `CORS_ORIGINS` when
   prompted. `CORS_ORIGINS` is a comma-separated list of exact web origins,
   such as `https://your-gatherly-app.vercel.app`.
5. In Supabase Auth URL Configuration, set the deployed Vercel address as the
   Site URL and add it to the allowed redirect URLs.
6. Redeploy the web project after setting its environment variables.

The Vercel project serves the Next.js frontend. The NestJS API and PostgreSQL
database must also be deployed for sign-in and group/plan features to work.
