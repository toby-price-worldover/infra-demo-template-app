# infra-demo

Minimal full-stack template: **Next.js + SST + Aurora PostgreSQL (Data API) + Lambda**.

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (static export → S3 + CloudFront) |
| API | API Gateway (HTTP API) + Lambda |
| Database | Aurora Serverless v2 (PostgreSQL) via RDS Data API |
| Infrastructure | SST v3 (Ion) |

The browser never talks directly to Aurora. All requests go:

```
Browser → API Gateway → Lambda → Aurora (Data API)
```

---

## Project structure

```
.
├── sst.config.ts         # All infrastructure defined here
├── package.json          # Root deps (SST, AWS SDK, tsx)
├── tsconfig.json
│
├── functions/
│   ├── db.ts             # Shared RDS Data API client
│   ├── health.ts         # GET /health
│   └── notes.ts          # GET /notes, POST /notes
│
├── db/
│   ├── schema.sql        # Table definitions
│   └── migrate.ts        # Migration runner (uses sst shell)
│
└── web/                  # Next.js app
    ├── next.config.ts    # output: "export" for static hosting
    ├── package.json
    ├── lib/api.ts        # API client (fetch wrappers)
    └── app/
        ├── layout.tsx
        ├── page.tsx      # Notes UI
        └── globals.css
```

---

## Prerequisites

- Node.js 20+
- AWS CLI configured (`aws configure` or `AWS_PROFILE` env var)
- SST v3 installed globally or via npx

---

## Install dependencies

```bash
# Root (SST + Lambda deps)
npm install

# Frontend
cd web && npm install && cd ..
```

---

## Local development

SST `dev` mode runs your Lambda functions locally and proxies traffic through
a live API Gateway URL in AWS. You still need an AWS account for this.

```bash
# 1. Start SST dev (deploys a dev stack and runs Lambdas locally)
npx sst dev

# SST prints something like:
#   Api: https://abc123.execute-api.us-east-1.amazonaws.com
#   Site: https://xyz.cloudfront.net

# 2. Create web/.env.local with the API URL from the output above
echo "NEXT_PUBLIC_API_URL=https://abc123.execute-api.us-east-1.amazonaws.com" > web/.env.local

# 3. In a second terminal, start the Next.js dev server
cd web && npm run dev
# → http://localhost:3000
```

> **First time only:** after `sst dev` brings up the database, run the migration:
> ```bash
> npm run migrate:dev
> ```

---

## Deploy

```bash
# Deploy to dev
npm run deploy:dev

# Deploy to staging
npm run deploy:staging

# Deploy to prod
npm run deploy:prod
```

After each deploy, SST prints the API and site URLs.

> The site URL is a CloudFront distribution. DNS propagation can take a minute.

---

## Run migrations

Migrations use `sst shell` to inject AWS credentials and Resource bindings,
then run `db/migrate.ts` against the live Aurora cluster via the Data API.

```bash
npm run migrate:dev
npm run migrate:staging
npm run migrate:prod
```

Run this once after first deploy, and again whenever you add SQL to `db/schema.sql`.

---

## API endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness + database connectivity check |
| GET | `/notes` | List all notes (newest first) |
| POST | `/notes` | Create a note — body: `{ "text": "..." }` |

---

## Stages

SST stages map to independent AWS deployments. Resources are namespaced by stage
so `dev`, `staging`, and `prod` never share infrastructure.

```bash
npx sst deploy --stage dev
npx sst deploy --stage staging
npx sst deploy --stage prod
```

`prod` is configured with `removal: "retain"` so resources are not destroyed
if you accidentally run `sst remove --stage prod`.

---

## Assumptions & limitations

- **Aurora cold start:** Aurora Serverless v2 can take up to ~30s to resume from
  idle. This affects the first request after a period of inactivity in dev/staging.
  It's not an issue under sustained load.

- **No auth:** This template has no authentication. Add API Gateway authorizers
  or a middleware layer before exposing to the internet.

- **Single region:** Everything deploys to one AWS region. Set `AWS_REGION` in
  your environment or add a `region` field to `sst.config.ts` if needed.

- **Static frontend limitations:** `output: "export"` means no SSR, no server
  actions, and no ISR. All data fetching is client-side. This is intentional —
  it keeps the frontend hostable on S3 without a compute layer.

- **Database name:** The Aurora cluster is configured with `database: "appdb"`.
  If you change this, update `DATABASE_NAME` in `sst.config.ts` too.
