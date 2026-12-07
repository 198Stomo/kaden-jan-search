import { json, readJson, requireAuth } from "../_lib.js";
export async function onRequestGet({ request, env }) {
  if (!(await requireAuth(request, env))) return json({error:"ログイン期限が切れました。再ログインしてください"},401);
  if (!env.DB) return json({error:"共有データベースが未設定です"},503);
  const url = new URL(request.url); const q = (url.searchParams.get("q") || "").trim().slice(0,100);
  const rows = q
    ? await env.DB.prepare("SELECT payload_json FROM products WHERE search_text LIKE ? ORDER BY updated_at DESC LIMIT 150").bind(`%${q}%`).all()
    : await env.DB.prepare("SELECT payload_json FROM products ORDER BY updated_at DESC LIMIT 150").all();
  const products = (rows.results || []).map(r => { try { return JSON.parse(r.payload_json); } catch { return null; } }).filter(Boolean);
  return json({ products });
}
export async function onRequestPost({ request, env }) {
  if (!(await requireAuth(request, env))) return json({error:"ログイン期限が切れました。再ログインしてください"},401);
  if (!env.DB) return json({error:"共有データベースが未設定です"},503);
  let p; try { p = await readJson(request, 50000); } catch { return json({error:"商品データを読み取れません"},400); }
  const id = String(p.id || crypto.randomUUID()).slice(0,80);
  const data = { ...p, id };
  const payload = JSON.stringify(data);
  if (payload.length > 45000) return json({error:"商品データが大きすぎます"},413);
  const search = [p.name,p.maker,p.model,...(p.rows||[]).flatMap(r=>[r.color,r.jan])].filter(Boolean).join(" ").slice(0,2000).toLowerCase();
  const now = new Date().toISOString();
  await env.DB.prepare(`INSERT INTO products (id,name,maker,model,search_text,payload_json,updated_at)
    VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,maker=excluded.maker,model=excluded.model,search_text=excluded.search_text,payload_json=excluded.payload_json,updated_at=excluded.updated_at`)
    .bind(id, String(p.name||"").slice(0,300), String(p.maker||"").slice(0,200), String(p.model||"").slice(0,200), search, payload, now).run();
  return json({ ok:true, id });
}
