import { randomUUID } from "node:crypto";
import { CAMPAIGN_READY, CONSENT_VERSION } from "../../lib/campaign";
import { hasBadWord } from "../../lib/names";
import { getStore, hashToken, newId, type Entry } from "../../lib/store";

const TOP = 20;
const MAX_CLEARED = 1000;
const MAX_SCORE = 10_000_000;

const fail = (status: number, error: string) => Response.json({ error }, { status });

// Sign-up needs both somewhere to keep the data and a finished privacy notice.
function openStore() {
  if (process.env.NODE_ENV === "production" && !CAMPAIGN_READY) return null;
  return getStore();
}

const beats = (a: { cleared: number; score: number }, b: { cleared: number; score: number }) =>
  a.cleared !== b.cleared ? a.cleared > b.cleared : a.score > b.score;

function maskName(name: string): string {
  const chars = Array.from(name);
  if (chars.length <= 2) return `${chars[0]}○`;
  return `${chars[0]}${"○".repeat(Math.min(3, chars.length - 2))}${chars[chars.length - 1]}`;
}

function board(entries: Entry[], token: string | null) {
  const sorted = [...entries].sort(
    (a, b) => b.cleared - a.cleared || b.score - a.score || a.achievedAt.localeCompare(b.achievedAt)
  );
  // One place per email, so signing up on two devices doesn't take two.
  const seen = new Map<string, number>();
  const unique = sorted.filter((e) => !seen.has(e.email) && seen.set(e.email, seen.size + 1));
  const own = token ? entries.find((e) => e.tokenHash === hashToken(token)) : undefined;
  return {
    entries: unique.slice(0, TOP).map((e, i) => ({
      place: i + 1,
      name: maskName(e.name),
      cleared: e.cleared,
      score: e.score,
      mine: e.tokenHash === own?.tokenHash,
    })),
    // Looked up by this browser's own entry, never by email: saying "that email
    // already signed up" would let anyone check who has taken part.
    mine: own
      ? {
          place: sorted.filter((e) => e.email !== own.email && beats(e, own)).map((e) => e.email)
            .filter((email, i, all) => all.indexOf(email) === i).length + 1,
          cleared: own.cleared,
          score: own.score,
        }
      : null,
  };
}

const bearer = (request: Request) => request.headers.get("authorization")?.match(/^Bearer ([\w-]{36})$/)?.[1] ?? null;

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  // Requiring JSON also stops other sites from posting here with a plain form.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return null;
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

function readResult(body: Record<string, unknown>) {
  const { cleared, score } = body;
  if (!Number.isInteger(cleared) || !Number.isInteger(score)) return null;
  const c = cleared as number;
  const s = score as number;
  return c >= 0 && c <= MAX_CLEARED && s >= 0 && s <= MAX_SCORE ? { cleared: c, score: s } : null;
}

export async function GET(request: Request) {
  const token = bearer(request);
  const store = openStore();
  if (!store) return Response.json({ open: false, entries: [], mine: null });
  return Response.json({ open: true, ...board(await store.all(), token) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const store = openStore();
  if (!store) return fail(503, "目前尚未開放登錄");
  const body = await readBody(request);
  const result = body && readResult(body);
  if (!body || !result) return fail(400, "資料格式不正確");

  const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!name || name.length > 50) return fail(400, "請填寫姓名（50 字以內）");
  if (hasBadWord(name)) return fail(400, "姓名裡有不適合的字，請修改後再送出");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, "請填寫正確的 Email");
  if (body.consentVersion !== CONSENT_VERSION) return fail(400, "請先閱讀並同意個資與活動說明");

  const token = randomUUID();
  const now = new Date().toISOString();
  await store.add({
    id: newId(),
    tokenHash: hashToken(token),
    name,
    email,
    consentVersion: CONSENT_VERSION,
    consentAt: now,
    ...result,
    achievedAt: now,
  });
  return Response.json({ token, ...board(await store.all(), token) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const store = openStore();
  if (!store) return fail(503, "目前尚未開放登錄");
  const token = bearer(request);
  const body = await readBody(request);
  const result = body && readResult(body);
  if (!token || !result) return fail(400, "資料格式不正確");
  const found = await store.change(hashToken(token), (e) =>
    beats(result, e) ? { ...e, ...result, achievedAt: new Date().toISOString() } : e
  );
  return found ? Response.json(board(await store.all(), token)) : fail(404, "找不到登錄資料");
}

export async function DELETE(request: Request) {
  const store = getStore();
  const token = bearer(request);
  if (!store || !token) return fail(400, "找不到登錄資料");
  return (await store.change(hashToken(token), () => null)) ? new Response(null, { status: 204 }) : fail(404, "找不到登錄資料");
}
