// The best score and earned badges kept in this browser between runs. Storage may be missing (a private
// window, a sandboxed page): every read and write is guarded, and the game plays the same without it.

const KEY = 'not-on-the-menu.v1';

export function loadRecord() {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      return { best: Number(data.best) || 0, badges: Array.isArray(data.badges) ? data.badges.filter((b) => typeof b === 'string') : [], runs: Number(data.runs) || 0, escapes: Number(data.escapes) || 0, difficulty: typeof data.difficulty === 'string' ? data.difficulty : 'normal' };
    }
  } catch {
    /* no storage: start fresh */
  }
  return { best: 0, badges: [], runs: 0, escapes: 0, difficulty: 'normal' };
}

export function saveRecord(record) {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(record));
  } catch {
    /* no storage: nothing kept */
  }
}
