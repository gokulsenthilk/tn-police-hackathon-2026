export async function sha256Hex(input: string): Promise<string> {
  if (typeof globalThis !== "undefined" && globalThis.crypto && globalThis.crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return fallbackHashHex(input);
}

export function fallbackHashHex(input: string): string {
  // Deterministic 64-hex digest fallback when SubtleCrypto is unavailable in non-secure contexts
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  let h3 = 0x9e3779b9 ^ input.length;
  let h4 = 0x85ebca6b ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
    h3 = Math.imul(h3 ^ ch, 2246822519);
    h4 = Math.imul(h4 ^ ch, 3266489917);
  }
  const part = (n: number) => ((n >>> 0).toString(16).padStart(8, "0"));
  return (
    part(h1) +
    part(h2) +
    part(h3) +
    part(h4) +
    part(h1 ^ h3) +
    part(h2 ^ h4) +
    part(h1 + h2) +
    part(h3 + h4)
  );
}

export function formatIstTime(isoString?: string): string {
  const date = isoString ? new Date(isoString) : new Date();
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date) + " IST";
}
