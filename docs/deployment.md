# Deploying AFTERSHIFT

The application runs as a Next.js server with a PostgreSQL connection. Keep local development and production on separate databases. Use the same application commit for the verification run and the deployment.

## Verify a release locally

Install the Node version declared in package.json and PostgreSQL command-line tools. Start from a clean clone.

```sh
npm ci
npm run db:local
npm run migrate
npm run verify
npm run e2e
```

## Provision an isolated production project

Select a personal Vercel Hobby scope for an eligible noncommercial project. Confirm the actual plan using `vercel teams ls`. Create a fresh project with the Next.js preset and link this checkout to it. Check the displayed project name before adding a database. Hobby is subject to usage limits. [Vercel Hobby terms](https://vercel.com/legal/terms#4-hobby-plan)

In Vercel CLI 68 the Neon Marketplace integration advertises the Free plan ID `free_v3`. Check the current plan list before provisioning. The following command creates a dedicated Postgres database, skips built-in Neon Auth and connects it to production. [Marketplace integration commands](https://vercel.com/docs/cli/integration) · [Neon plans and quotas](https://neon.com/docs/introduction/plans)

```sh
vercel integration add neon --help
vercel integration add neon --billing-plan free_v3 --name aftershift-db --meta region=iad1 --meta auth=false --no-env-pull -e production
```

Alternatively, create a new Free project directly in Neon and add its pooled TLS connection string to the Vercel project's production server environment as `DATABASE_URL`. In either setup, review the provider console's selected plan and quota. Keep keys and connection strings out of source, terminal transcripts and public variables.

Use a local shell with the dedicated production connection in its process environment to run `npm run migrate`. The shell variable takes precedence over .env.local. Check the destination in the Neon console before running migrations. A temporary claimable Neon database expires after 72 hours unless claimed. The January 2027 judging period extends beyond that lifetime. [Neon Launchpad](https://neon.com/blog/neon-launchpad)

## Configure live inference

Gemini is optional for deterministic rehearsal. Live mode needs a server-side `GEMINI_API_KEY` and an account-supported `GEMINI_MODEL`. Obtain a restricted key from a separate Free Tier AI Studio project. Check that project's model list, current model pricing and remaining requests in AI Studio. Set `GEMINI_FREE_TIER_CONFIRMED=true` only after checking those values. Google lists free-tier data as eligible for product improvement. Use synthetic notices for the first live run. [Google AI Studio keys](https://aistudio.google.com/apikey) · [Billing tiers](https://ai.google.dev/gemini-api/docs/billing) · [Model pricing](https://ai.google.dev/gemini-api/docs/pricing)

## Verify the deployed build

Deploy from the linked project after the local checks pass, using `vercel --prod`. Record the assigned production URL and commit in the release notes. Open the URL in a new private browsing session and exercise the judge workflow, including a failed rehearsal, successful rehearsal, approval and reset. Refresh between steps to confirm persistence. Open a second private browser profile to verify independent state. Check a narrow viewport and ensure the public page loads without a Vercel login. Keep all deployment protection changes scoped to the new project.

The competition resources request a public GitHub or GitLab repository with a working README, a judge-accessible URL, and a 2–4 minute public or unlisted YouTube or Vimeo video. Verify these links in a signed-out browser and submit before December 31, 2026 at 10:15 a.m. Eastern. [Submission checklist](https://zyrelyx-global-ai-hackathon.devpost.com/resources) · [Schedule](https://zyrelyx-global-ai-hackathon.devpost.com/details/dates)
