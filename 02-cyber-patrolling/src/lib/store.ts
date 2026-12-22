import { sha256 } from "./hash";
import { DEFAULT_SCORING } from "./scoring-config";
import type { AppState, AuditEntry } from "./types";

const GENESIS = "0".repeat(64);
const MAX_SESSIONS = 200;
const STORAGE_KEY = "kaval-patrol-state-v1";

interface SessionSlot {
  state: AppState;
  touchedAt: number;
}

function emptyState(): AppState {
  return {
    batch: null,
    indicators: [],
    records: [],
    patrolEvents: [],
    patrolRunning: false,
    patrolCompletedAt: null,
    scoring: structuredClone(DEFAULT_SCORING),
    audit: [],
    monitoring: [],
    notices: [],
  };
}

const globalStore = globalThis as unknown as {
  kavalSessions?: Map<string, SessionSlot>;
  __kavalSessionIdProvider?: () => string;
};

function getSessionId(): string {
  if (typeof window !== "undefined") return "browser";
  return globalStore.__kavalSessionIdProvider?.() ?? "anonymous";
}

function loadBrowserState(): AppState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppState;
    parsed.patrolRunning = false;
    return parsed;
  } catch {
    return null;
  }
}

export function persistBrowserState(): void {
  if (typeof window === "undefined") return;
  try {
    const slot = sessions().get("browser");
    if (slot) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slot.state));
    }
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

function sessions(): Map<string, SessionSlot> {
  globalStore.kavalSessions ??= new Map();
  return globalStore.kavalSessions;
}

function evictIfNeeded(): void {
  const map = sessions();
  if (map.size <= MAX_SESSIONS) return;
  const oldest = [...map.entries()].sort((a, b) => a[1].touchedAt - b[1].touchedAt);
  for (const [id] of oldest.slice(0, map.size - MAX_SESSIONS)) {
    map.delete(id);
  }
}

export function getState(): AppState {
  const id = getSessionId();
  const map = sessions();
  let slot = map.get(id);
  if (!slot) {
    const restored = id === "browser" ? loadBrowserState() : null;
    slot = { state: restored ?? emptyState(), touchedAt: Date.now() };
    map.set(id, slot);
    evictIfNeeded();
    if (!restored) {
      appendAudit("system", "store.init", "app", "Visitor demo session initialised");
    }
  } else {
    slot.touchedAt = Date.now();
  }
  return slot.state;
}

export function resetState(): AppState {
  const id = getSessionId();
  const slot = { state: emptyState(), touchedAt: Date.now() };
  sessions().set(id, slot);
  appendAudit("system", "store.reset", "app", "Demo state reset");
  persistBrowserState();
  return slot.state;
}

export function appendAudit(actor: string, action: string, entity: string, detail: string): AuditEntry {
  const id = getSessionId();
  const map = sessions();
  let slot = map.get(id);
  if (!slot) {
    slot = { state: emptyState(), touchedAt: Date.now() };
    map.set(id, slot);
  }
  const state = slot.state;
  const prevHash = state.audit.at(-1)?.hash ?? GENESIS;
  const at = new Date().toISOString();
  const hash = sha256(`${prevHash}|${at}|${actor}|${action}|${entity}|${detail}`);
  const entry: AuditEntry = {
    id: `AUD-${state.audit.length + 1}`,
    at,
    actor,
    action,
    entity,
    detail,
    hash,
    prevHash,
  };
  state.audit.push(entry);
  if (state.audit.length > 2000) {
    state.audit.splice(0, state.audit.length - 2000);
  }
  persistBrowserState();
  return entry;
}
