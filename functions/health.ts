import type { APIGatewayProxyHandlerV2 } from "aws-lambda";
import { sql } from "./db";

export const handler: APIGatewayProxyHandlerV2 = async () => {
  // Ping the database so we can confirm connectivity, not just Lambda liveness.
  let dbStatus = "ok";
  try {
    await sql("SELECT 1");
  } catch (err) {
    dbStatus = err instanceof Error ? err.message : "error";
  }

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      status: "ok",
      db: dbStatus,
      timestamp: new Date().toISOString(),
    }),
  };
};
