import type { APIGatewayProxyHandlerV2 } from "aws-lambda";
import { sql, str } from "./db";

interface Note {
  id: number;
  text: string;
  created_at: string;
}

// GET /notes — return all notes newest-first
export const list: APIGatewayProxyHandlerV2 = async () => {
  const notes = await sql<Note>(
    "SELECT id, text, created_at FROM notes ORDER BY created_at DESC"
  );

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(notes),
  };
};

// POST /notes — create a new note
// Body: { "text": "..." }
export const create: APIGatewayProxyHandlerV2 = async (event) => {
  let body: unknown;
  try {
    body = JSON.parse(event.body ?? "{}");
  } catch {
    return {
      statusCode: 400,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "invalid JSON body" }),
    };
  }

  const text =
    body && typeof body === "object" && "text" in body
      ? String((body as { text: unknown }).text).trim()
      : "";

  if (!text) {
    return {
      statusCode: 400,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "text is required" }),
    };
  }

  // Named parameter :text prevents SQL injection
  const [note] = await sql<Note>(
    "INSERT INTO notes (text) VALUES (:text) RETURNING id, text, created_at",
    [str("text", text)]
  );

  return {
    statusCode: 201,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(note),
  };
};
