const VISITOR_KEY = "bgx_vid";
const SESSION_KEY = "bgx_sid";
const RETURN_KEY = "bgx_seen";

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_KEY);
    if (existing) return existing;
    const id = createId("v");
    localStorage.setItem(VISITOR_KEY, id);
    return id;
  } catch {
    return createId("v_tmp");
  }
}

export function getSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const id = createId("s");
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return createId("s_tmp");
  }
}

export function markAndDetectReturnVisitor(): boolean {
  try {
    const seen = localStorage.getItem(RETURN_KEY);
    if (seen) return true;
    localStorage.setItem(RETURN_KEY, "1");
    return false;
  } catch {
    return false;
  }
}

export function getDeviceClass(): "mobile" | "tablet" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  const width = window.innerWidth;
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}

export function getViewportLabel(): string {
  if (typeof window === "undefined") return "unknown";
  return `${window.innerWidth}x${window.innerHeight}`;
}
