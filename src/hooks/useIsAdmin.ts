import { useEffect, useState } from "react";
import { isAdmin, subscribeAuth } from "../utils/lock";

/** Status admin reaktif — berubah otomatis saat login/logout. */
export function useIsAdmin(): boolean {
  const [admin, setAdmin] = useState<boolean>(() => isAdmin());
  useEffect(() => subscribeAuth(() => setAdmin(isAdmin())), []);
  return admin;
}
