import {
  saveAssignment,
  saveBook,
  saveCertificate,
  saveEvent,
  saveProject,
} from './firestoreService';

/** Items added with questline-cli.mjs wait on this computer until the signed-in app saves them. */
interface InboxEntry {
  id: string;
  kind: string;
  data: { title: string } & Record<string, unknown>;
}

const SAVERS: Record<string, (uid: string, data: InboxEntry['data']) => Promise<string>> = {
  event: (uid, data) => saveEvent(uid, data),
  assignment: (uid, data) => saveAssignment(uid, data),
  certificate: (uid, data) => saveCertificate(uid, data),
  book: (uid, data) => saveBook(uid, data),
  project: (uid, data) => saveProject(uid, data),
};

/** The inbox exists only when the app runs on the user's own computer. */
export const hasTerminalInbox = ['localhost', '127.0.0.1'].includes(window.location.hostname);

const post = (path: string, body: object) =>
  fetch(`/api/inbox/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export async function saveTerminalInbox(uid: string): Promise<{ saved: number; failed: number }> {
  const result = { saved: 0, failed: 0 };
  const res = await fetch('/api/inbox');
  if (!res.ok) return result;
  const { entries } = (await res.json()) as { entries: InboxEntry[] };
  for (const entry of entries) {
    // Claiming first means two open windows can't both save the same item.
    if (!(await post('claim', { id: entry.id })).ok) continue;
    try {
      const save = SAVERS[entry.kind];
      if (!save) throw new Error(`Unknown kind: ${entry.kind}`);
      await save(uid, entry.data);
      result.saved += 1;
      await post('finish', { id: entry.id, ok: true });
    } catch (err) {
      console.error(err);
      result.failed += 1;
      await post('finish', { id: entry.id, ok: false });
    }
  }
  return result;
}
