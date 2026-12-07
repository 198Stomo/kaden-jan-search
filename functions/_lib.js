export function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}
export async function readJson(request, maxBytes = 60000) {
  const text = await request.text();
  if (text.length > maxBytes) throw new Error("入力が大きすぎます");
  return JSON.parse(text || "{}");
}
function b64url(bytes) {
  let binary = ""; for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name:"HMAC", hash:"SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value))));
}
export async function makeToken(secret) {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ role:"staff", exp: Math.floor(Date.now()/1000) + 60*60*24*60 })));
  return payload + "." + await sign(payload, secret);
}
export async function requireAuth(request, env) {
  const header = request.headers.get("Authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const [payload, signature] = token.split(".");
  if (!payload || !signature || !env.SESSION_SECRET) return false;
  const expected = await sign(payload, env.SESSION_SECRET);
  if (signature.length !== expected.length) return false;
  let diff = 0; for (let i=0;i<signature.length;i++) diff |= signature.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return false;
  try { let padded = payload.replace(/-/g,"+").replace(/_/g,"/"); padded += "=".repeat((4 - padded.length % 4) % 4); const decoded = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(padded), c=>c.charCodeAt(0)))); return decoded.role === "staff" && decoded.exp > Math.floor(Date.now()/1000); }
  catch { return false; }
}
export function dayTokyo() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone:"Asia/Tokyo", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map(p=>[p.type,p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}
