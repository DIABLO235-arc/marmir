/**
 * Kunci akses admin marmir_life.
 *
 * - Kata sandi bawaan: admin123 (bisa diganti di Admin → Keamanan,
 *   disimpan sebagai hash SHA-256 di localStorage).
 * - Sesi admin disimpan di sessionStorage (hilang saat tab ditutup).
 * - Semua komponen diberi tahu lewat event "marmir:auth".
 *
 * Catatan: ini pengaman sisi klien untuk mencegah iseng — bukan
 * keamanan server sungguhan.
 */
import { safeSession, safeStorage } from "./safeStorage";

export const DEFAULT_PASSWORD = "admin123";
export const SESSION_KEY = "marmir.admin.session";
const LEGACY_SESSION_KEY = "kenangan.admin.session";
const HASH_KEY = "marmir.admin.hash";
export const AUTH_EVENT = "marmir:auth";

async function hashPassword(pw: string): Promise<string> {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("marmir_life:" + pw));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    // Fallback bila crypto.subtle tidak tersedia (file://, browser lama)
    let h = 5381;
    const s = "marmir_life:" + pw;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return "fnv" + h.toString(16);
  }
}

export async function verifyPassword(pw: string): Promise<boolean> {
  const stored = safeStorage.get(HASH_KEY);
  if (!stored) return pw === DEFAULT_PASSWORD;
  return (await hashPassword(pw)) === stored;
}

export async function setPassword(pw: string) {
  safeStorage.set(HASH_KEY, await hashPassword(pw));
}

export function resetPassword() {
  safeStorage.remove(HASH_KEY);
}

export function hasCustomPassword(): boolean {
  return safeStorage.get(HASH_KEY) !== null;
}

export function isAdmin(): boolean {
  return safeSession.get(SESSION_KEY) === "1" || safeSession.get(LEGACY_SESSION_KEY) === "1";
}

export function setAdmin(on: boolean) {
  if (on) safeSession.set(SESSION_KEY, "1");
  else {
    safeSession.remove(SESSION_KEY);
    safeSession.remove(LEGACY_SESSION_KEY);
  }
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function subscribeAuth(cb: () => void): () => void {
  window.addEventListener(AUTH_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(AUTH_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
