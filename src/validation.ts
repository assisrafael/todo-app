export const MAX_TITLE_LENGTH = 200;

export type TitleResult = { ok: true; title: string } | { ok: false; error: string };

export function validateTitle(raw: unknown): TitleResult {
  const title = typeof raw === 'string' ? raw.trim() : '';
  if (!title) return { ok: false, error: 'Title cannot be empty.' };
  if (title.length > MAX_TITLE_LENGTH) {
    return { ok: false, error: `Title cannot be longer than ${MAX_TITLE_LENGTH} characters.` };
  }
  return { ok: true, title };
}
