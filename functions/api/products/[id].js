import { json, requireAuth } from "../../_lib.js";
export async function onRequestDelete({ request, env, params }) {
  if (!(await requireAuth(request, env))) return json({error:"ログイン期限が切れました。再ログインしてください"},401);
  if (!env.DB) return json({error:"共有データベースが未設定です"},503);
  await env.DB.prepare("DELETE FROM products WHERE id=?").bind(String(params.id||"").slice(0,80)).run();
  return json({ ok:true });
}
