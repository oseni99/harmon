export function decodeJwtPayload(token: string): Record<string, unknown> {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid JWT format.");
  }

  const payload = parts[1];
  const base64 = payload
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(payload.length / 4) * 4, "=");
  let json: string;
  if (
    typeof Buffer !== "undefined" &&
    typeof process !== "undefined" &&
    process.versions?.node
  ) {
    json = Buffer.from(payload, "base64url").toString("utf8");
  } else {
    const bytes = Uint8Array.from(globalThis.atob(base64), (c) =>
      c.charCodeAt(0),
    );
    json = new TextDecoder().decode(bytes);
  }
  return JSON.parse(json) as Record<string, unknown>;
}
