import { cookies } from "next/headers";
import { decodeSession, SESSION_COOKIE } from "./session";
import type { Session } from "./types";

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE)?.value);
}
