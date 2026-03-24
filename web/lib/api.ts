/**
 * Thin API client for the frontend.
 *
 * NEXT_PUBLIC_API_URL is set at build time by SST (see sst.config.ts).
 * For local Next.js development, create web/.env.local:
 *
 *   NEXT_PUBLIC_API_URL=https://<your-sst-dev-api-url>
 *
 * Get the dev API URL from: npx sst dev (printed in the console output).
 */

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export interface Note {
  id: number;
  text: string;
  created_at: string;
}

export async function getNotes(): Promise<Note[]> {
  const res = await fetch(`${BASE}/notes`);
  if (!res.ok) throw new Error(`GET /notes failed: ${res.status}`);
  return res.json() as Promise<Note[]>;
}

export async function createNote(text: string): Promise<Note> {
  const res = await fetch(`${BASE}/notes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(`POST /notes failed: ${res.status}`);
  return res.json() as Promise<Note>;
}
