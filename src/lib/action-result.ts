/** The return shape of every server action (see CLAUDE.md). */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
