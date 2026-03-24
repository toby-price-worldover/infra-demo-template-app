/**
 * Database migration runner.
 *
 * Run via SST shell so Resource bindings (clusterArn, secretArn) are injected:
 *
 *   npm run migrate:dev       # deploys to dev stage
 *   npm run migrate:staging
 *   npm run migrate:prod
 *
 * Under the hood these all run:
 *   sst shell --stage <stage> -- tsx db/migrate.ts
 *
 * For an MVP, this is a simple one-shot script that runs schema.sql.
 * If you need versioned migrations later, replace this with a tool like
 * node-postgres + a migrations table, or Flyway.
 *
 * IMPORTANT: Run this once after first deploy, and again whenever you add
 * a new .sql file to db/.
 */

import {
  RDSDataClient,
  ExecuteStatementCommand,
} from "@aws-sdk/client-rds-data";
import { Resource } from "sst";
import { readFileSync } from "fs";
import { join } from "path";

const client = new RDSDataClient({});
const DATABASE_NAME = process.env.DATABASE_NAME ?? "appdb";

async function runStatement(sqlText: string) {
  await client.send(
    new ExecuteStatementCommand({
      resourceArn: Resource.Database.clusterArn,
      secretArn: Resource.Database.secretArn,
      database: DATABASE_NAME,
      sql: sqlText,
    })
  );
}

async function migrate() {
  // Run from the project root (sst shell sets CWD to project root)
  const schemaPath = join(process.cwd(), "db", "schema.sql");
  const schema = readFileSync(schemaPath, "utf-8");

  // Split on semicolons, skip blank lines and comment-only lines
  const statements = schema
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith("--"));

  console.log(`Running ${statements.length} statement(s) against "${DATABASE_NAME}"...`);

  for (const stmt of statements) {
    console.log(`  → ${stmt.slice(0, 60).replace(/\s+/g, " ")}...`);
    await runStatement(stmt);
  }

  console.log("Migration complete.");
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
