/**
 * Penyimpanan aman: localStorage/sessionStorage bisa diblokir
 * (iframe tersandbox, file://, mode privat). Semua akses dibungkus
 * try/catch dengan fallback memori agar aplikasi tidak crash.
 */

const mem = new Map<string, string>();

export const safeStorage = {
  get(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return mem.get(key) ?? null;
    }
  },
  set(key: string, value: string) {
    mem.set(key, value);
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* abaikan — data hanya tersimpan di memori sesi ini */
    }
  },
  remove(key: string) {
    mem.delete(key);
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* abaikan */
    }
  },
};

export const safeSession = {
  get(key: string): string | null {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return mem.get("session:" + key) ?? null;
    }
  },
  set(key: string, value: string) {
    mem.set("session:" + key, value);
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      /* abaikan */
    }
  },
  remove(key: string) {
    mem.delete("session:" + key);
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      /* abaikan */
    }
  },
};

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = safeStorage.get(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown): boolean {
  try {
    safeStorage.set(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
