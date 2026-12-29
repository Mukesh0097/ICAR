export const COOKIE = "icar_session";
export const SESSION_DAYS = 60;

const enc = new TextEncoder();
async function hmac(message: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
export async function makeToken(password: string) {
  const expires = String(Date.now() + SESSION_DAYS * 86_400_000);
  return `${expires}.${await hmac(expires, password)}`;
}
export async function validToken(token: string | undefined, password: string | undefined) {
  if (!token || !password) return false;
  const [expires, sig] = token.split(".");
  if (!sig || Number(expires) < Date.now()) return false;
  return same(sig, await hmac(expires, password));
}
export async function passwordMatches(given: string, password: string) {
  // Compare digests so the comparison time does not depend on the password.
  return same(await hmac(given, "compare"), await hmac(password, "compare"));
}
