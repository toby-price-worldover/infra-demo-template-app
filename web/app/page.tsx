"use client";

/**
 * Home page — lists notes and lets you create new ones.
 *
 * This is a client component (data fetched in the browser) because the app
 * is a Next.js static export. There is no server at runtime — just S3 + CDN.
 * All data flows through the API Gateway → Lambda → Aurora (Data API) path.
 */

import { useState, useEffect, useCallback } from "react";
import { getNotes, createNote, type Note } from "@/lib/api";

export default function Home() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNotes = useCallback(async () => {
    try {
      setNotes(await getNotes());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notes");
    }
  }, []);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setError(null);
    try {
      await createNote(trimmed);
      setText("");
      await loadNotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create note");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <h1>Notes</h1>

      <form className="form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a note and press Add..."
          disabled={submitting}
        />
        <button type="submit" disabled={submitting || !text.trim()}>
          {submitting ? "Adding…" : "Add"}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      <ul className="note-list">
        {notes.map((note) => (
          <li key={note.id} className="note-item">
            <p>{note.text}</p>
            <time dateTime={note.created_at}>
              {new Date(note.created_at).toLocaleString()}
            </time>
          </li>
        ))}
      </ul>
    </main>
  );
}
