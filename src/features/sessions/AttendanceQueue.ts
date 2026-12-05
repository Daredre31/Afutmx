import { ApiError } from "../../lib/api";
import { sessionsApi } from "./sessions.api";

export type SyncStatus = "saved" | "saving" | "offline" | "error";
export type SyncSnapshot = { present: ReadonlySet<string>; status: SyncStatus; unsaved: number; error: string | null };

const storageKey = (sessionId: string) => `attendance-pending:${sessionId}`;

function readStored(sessionId: string): Map<string, boolean> {
  try {
    const raw = localStorage.getItem(storageKey(sessionId));
    return new Map(Object.entries(raw ? (JSON.parse(raw) as Record<string, boolean>) : {}));
  } catch {
    return new Map();
  }
}

/*
 * Autosave for the marking screen.
 *
 *  - A tap changes the screen at once and is queued.
 *  - Taps made close together are sent as one request.
 *  - Requests go one at a time, so an "on" then "off" tap can never arrive out of order.
 *  - If the network drops, the queue keeps retrying. Unsaved taps are also kept on the phone,
 *    so a dead battery or a closed tab does not lose them: they are re-sent next time.
 *  - The server is always the source of truth for what is saved; this only carries taps to it.
 */
export class AttendanceQueue {
  private pending: Map<string, boolean>;
  private present: Set<string>;
  private status: SyncStatus = "saved";
  private error: string | null = null;
  private listeners = new Set<() => void>();
  private inflight: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private snap: SyncSnapshot;

  private readonly sessionId: string;

  constructor(sessionId: string, serverPresent: string[]) {
    this.sessionId = sessionId;
    this.pending = readStored(sessionId);
    this.present = new Set(serverPresent);
    // Taps that were never saved last time are applied on top of what the server has.
    this.pending.forEach((value, id) => (value ? this.present.add(id) : this.present.delete(id)));
    this.snap = this.build();
  }

  /* ---- subscription (used by React's useSyncExternalStore) ---- */
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  getSnapshot = () => this.snap;

  private build(): SyncSnapshot {
    return { present: new Set(this.present), status: this.status, unsaved: this.pending.size, error: this.error };
  }
  private emit() {
    this.snap = this.build();
    this.listeners.forEach((l) => l());
  }

  /* ---- lifecycle ---- */
  private onOnline = () => void this.flush();

  start() {
    window.addEventListener("online", this.onOnline);
    if (this.pending.size > 0) void this.flush(); // re-send taps left over from last time
  }

  dispose() {
    window.removeEventListener("online", this.onOnline);
    clearTimeout(this.timer);
  }

  /* ---- taps ---- */
  toggle(studentId: string) {
    if (this.status === "error") return;
    const next = !this.present.has(studentId);
    if (next) this.present.add(studentId);
    else this.present.delete(studentId);
    this.pending.set(studentId, next);
    this.persist();
    this.emit();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), 300);
  }

  private persist() {
    try {
      if (this.pending.size === 0) localStorage.removeItem(storageKey(this.sessionId));
      else localStorage.setItem(storageKey(this.sessionId), JSON.stringify(Object.fromEntries(this.pending)));
    } catch {
      /* storage can be unavailable (private mode); autosave to the server still works */
    }
  }

  private setStatus(status: SyncStatus, error: string | null = null) {
    this.status = status;
    this.error = error;
    this.emit();
  }

  /* ---- sending ---- */
  flush(): Promise<void> {
    clearTimeout(this.timer);
    this.inflight ??= this.run().finally(() => {
      this.inflight = null;
    });
    return this.inflight;
  }

  // Resolves true only when everything on screen is saved on the server.
  async flushNow(): Promise<boolean> {
    await this.flush();
    return this.pending.size === 0 && this.status === "saved";
  }

  private async run() {
    while (this.pending.size > 0) {
      const batch = new Map(this.pending);
      const add: string[] = [];
      const remove: string[] = [];
      batch.forEach((value, id) => (value ? add : remove).push(id));
      this.setStatus("saving");

      try {
        await sessionsApi.mark(this.sessionId, { add, remove });
      } catch (err) {
        const permanent = err instanceof ApiError && err.status >= 400 && err.status < 500 && err.status !== 429;
        if (permanent) {
          // e.g. the session was locked from another device: these taps can never be saved
          this.pending.clear();
          this.persist();
          this.setStatus("error", (err as ApiError).message);
        } else {
          this.setStatus("offline");
          this.timer = setTimeout(() => void this.flush(), 4000);
        }
        return;
      }

      // Drop only the taps that were just saved; anything tapped meanwhile stays queued.
      batch.forEach((value, id) => {
        if (this.pending.get(id) === value) this.pending.delete(id);
      });
      this.persist();
    }
    this.setStatus("saved");
  }
}
