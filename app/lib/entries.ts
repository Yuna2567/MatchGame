// Browser side of /api/entries. The token is this browser's only link to its
// entry; name and email are never kept on the device.
const TOKEN_KEY = "matchgame:entry-token";

export interface BoardRow {
  place: number;
  name: string;
  cleared: number;
  score: number;
  mine: boolean;
}

export interface BoardData {
  open: boolean;
  entries: BoardRow[];
  mine: { place: number; cleared: number; score: number } | null;
}

function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

async function call(method: string, body?: unknown) {
  const token = getToken();
  const res = await fetch("/api/entries", {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "連線失敗，請稍後再試");
  return data;
}

export const fetchBoard = (): Promise<BoardData> => call("GET");

export async function register(input: {
  name: string;
  email: string;
  consentVersion: string;
  cleared: number;
  score: number;
}): Promise<BoardData> {
  const { token, ...board } = await call("POST", input);
  setToken(token);
  return { open: true, ...board };
}

/** Sends a better result for an existing entry; null when not signed up. */
export async function submitResult(cleared: number, score: number): Promise<BoardData | null> {
  if (!getToken()) return null;
  return { open: true, ...(await call("PATCH", { cleared, score })) };
}

export async function deleteEntry(): Promise<void> {
  await call("DELETE");
  setToken(null);
}
