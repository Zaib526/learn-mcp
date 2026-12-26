import { z } from "zod";

// Stockroom account notes, e.g. "Called Ali at Karachi Foods, wants a price list on Friday".
// One schema per shape gives the TypeScript type, the runtime check and the JSON Schema.

export const NOTE_CATEGORIES = ["call", "meeting", "follow_up", "other"] as const;

export const NoteId = z
	.string()
	.uuid()
	.describe("The note's ID, as returned by list_notes or create_note.");

export const Note = z.object({
	id: z.string(),
	title: z.string(),
	body: z.string(),
	category: z.enum(NOTE_CATEGORIES),
	createdAt: z.string(),
});
export type Note = z.infer<typeof Note>;

/** What list_notes shows per note: enough to choose one, never the full body. */
export const NoteSummary = Note.pick({ id: true, title: true, category: true, createdAt: true });
export type NoteSummary = z.infer<typeof NoteSummary>;

// KV key for a note. Every note key shares this prefix so list_notes can page through them.
const PREFIX = "note:";
export const noteKey = (id: string): string => `${PREFIX}${id}`;

/** Stores the note's body as the value and its summary as KV metadata, so listing needs no extra reads. */
export async function saveNote(kv: KVNamespace, note: Note): Promise<void> {
	const summary: NoteSummary = {
		id: note.id,
		title: note.title,
		category: note.category,
		createdAt: note.createdAt,
	};
	await kv.put(noteKey(note.id), JSON.stringify(note), { metadata: summary });
}

export async function readNote(kv: KVNamespace, id: string): Promise<Note | null> {
	const raw = await kv.get(noteKey(id));
	return raw === null ? null : Note.parse(JSON.parse(raw));
}

export async function listNotes(
	kv: KVNamespace,
	limit: number,
	cursor?: string,
): Promise<{ notes: NoteSummary[]; nextCursor: string | null }> {
	const page = await kv.list<NoteSummary>({ prefix: PREFIX, limit, cursor });
	const notes = page.keys.flatMap((key) => (key.metadata ? [key.metadata] : []));
	return { notes, nextCursor: page.list_complete ? null : page.cursor };
}
