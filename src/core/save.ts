// セーブとロード。中身は JSON。版（v）を持たせ、形が変わったら migrate で直す。
import { SAVE_VERSION, type GameState } from './state.ts';

export const SAVE_KEY = 'bw2.save';

export interface SaveFile { v: number; savedAt: number; state: GameState }

/** 古い版のセーブを今の形に直す。版を上げたらここに1段足す。 */
// 版1（土台の仮ループ）は形がちがいすぎるので読まない（試作1から版2）
const MIGRATIONS: Record<number, (s: any) => any> = {
  // 1: (s) => ({ ...s, newField: 0, v: 2 }),
};

export function serialize(s: GameState, now: number): string {
  const f: SaveFile = { v: SAVE_VERSION, savedAt: now, state: s };
  return JSON.stringify(f);
}

export function deserialize(text: string): SaveFile | null {
  try {
    const f = JSON.parse(text) as SaveFile;
    if (!f || typeof f !== 'object' || !f.state || typeof f.v !== 'number') return null;
    let st: any = f.state;
    let v = f.v;
    while (v < SAVE_VERSION) {
      const m = MIGRATIONS[v];
      if (!m) return null;
      st = m(st);
      v++;
    }
    if (v > SAVE_VERSION) return null; // 新しすぎる版は読まない
    st.v = SAVE_VERSION;
    return { v, savedAt: f.savedAt ?? 0, state: st as GameState };
  } catch {
    return null;
  }
}

/** 書き出し・読み込み（引っ越し用の文字列） */
export const exportString = (s: GameState, now: number) => btoa(unescape(encodeURIComponent(serialize(s, now))));
export const importString = (code: string) => {
  try { return deserialize(decodeURIComponent(escape(atob(code.trim())))); } catch { return null; }
};

export interface Storage { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

export function saveTo(store: Storage, s: GameState, now: number): boolean {
  try { store.setItem(SAVE_KEY, serialize(s, now)); return true; } catch { return false; }
}
export function loadFrom(store: Storage): SaveFile | null {
  const raw = store.getItem(SAVE_KEY);
  return raw ? deserialize(raw) : null;
}
