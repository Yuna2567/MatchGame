import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export interface Entry {
  id: string;
  /** SHA-256 of the token held by the player's browser. */
  tokenHash: string;
  name: string;
  email: string;
  consentVersion: string;
  consentAt: string;
  cleared: number;
  score: number;
  achievedAt: string;
}

export interface EntryStore {
  all(): Promise<Entry[]>;
  add(entry: Entry): Promise<void>;
  /** Applies the change to one entry; returning null deletes it. */
  change(tokenHash: string, fn: (entry: Entry) => Entry | null): Promise<boolean>;
}

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const newId = () => randomUUID();

// For trying the flow on one computer only: a plain JSON file, kept out of git.
// Serverless hosts have no lasting disk, so this can never be used in production.
function localFileStore(): EntryStore {
  const file = path.join(process.cwd(), ".data", "entries.json");
  let queue: Promise<unknown> = Promise.resolve();
  const read = async (): Promise<Entry[]> => {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw e;
    }
  };
  const write = async (entries: Entry[]) => {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(`${file}.tmp`, JSON.stringify(entries, null, 2), { mode: 0o600 });
    await rename(`${file}.tmp`, file);
  };
  const serialize = <T,>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.then(fn);
    queue = run.catch(() => {});
    return run;
  };
  return {
    all: () => serialize(read),
    add: (entry) => serialize(async () => write([...(await read()), entry])),
    change: (tokenHash, fn) =>
      serialize(async () => {
        const entries = await read();
        const i = entries.findIndex((e) => e.tokenHash === tokenHash);
        if (i < 0) return false;
        const next = fn(entries[i]);
        entries.splice(i, 1, ...(next ? [next] : []));
        await write(entries);
        return true;
      }),
  };
}

// TODO: once the organizer picks where personal data may be kept, return an
// EntryStore for that database here when running in production.
const store: EntryStore | null = process.env.NODE_ENV === "production" ? null : localFileStore();

export const getStore = () => store;
