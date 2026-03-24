/**
 * Shared RDS Data API client for Lambda functions.
 *
 * The Data API lets us execute SQL against Aurora Serverless over HTTPS —
 * no VPC, no connection pool, no pg client to manage.
 *
 * Resource.Database is injected by SST at runtime when `link: [db]` is set
 * on the Lambda function in sst.config.ts.
 */
import {
  RDSDataClient,
  ExecuteStatementCommand,
  type SqlParameter,
} from "@aws-sdk/client-rds-data";
import { Resource } from "sst";

const client = new RDSDataClient({});

const DATABASE_NAME = process.env.DATABASE_NAME ?? "appdb";

/**
 * Run a single SQL statement against Aurora via the Data API.
 *
 * Uses `formatRecordsAs: "JSON"` so rows come back as plain objects
 * instead of the verbose column-metadata format.
 *
 * @param query  SQL string with named parameters using :name syntax
 * @param params Array of SqlParameter objects (see helpers below)
 */
export async function sql<T = Record<string, unknown>>(
  query: string,
  params: SqlParameter[] = []
): Promise<T[]> {
  const result = await client.send(
    new ExecuteStatementCommand({
      resourceArn: Resource.Database.clusterArn,
      secretArn: Resource.Database.secretArn,
      database: DATABASE_NAME,
      sql: query,
      parameters: params,
      // JSON format returns a single JSON string in `formattedRecords`
      // which is much easier to work with than the default typed-field format.
      formatRecordsAs: "JSON",
    })
  );

  if (!result.formattedRecords) return [];
  return JSON.parse(result.formattedRecords) as T[];
}

// ---------------------------------------------------------------------------
// Parameter helpers — keep SQL injection out by always using named params.
// ---------------------------------------------------------------------------

export function str(name: string, value: string): SqlParameter {
  return { name, value: { stringValue: value } };
}

export function num(name: string, value: number): SqlParameter {
  return { name, value: { longValue: value } };
}
