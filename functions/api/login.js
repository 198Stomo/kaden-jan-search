import { json, readJson, makeToken } from "../_lib.js";
export async function onRequestPost({ request, env }) {
  if (!env.STORE_PASSCODE || !env.SESSION_SECRET) return json({ error:"店舗ログインのサーバー設定が未完了です" }, 503);
  let body; try { body = await readJson(request, 3000); } catch { return json({error:"入力を読み取れません"},400); }
  const supplied = String(body.passcode || "");
  if (!supplied || supplied !== env.STORE_PASSCODE) return json({ error:"パスコードが違います" }, 401);
  return json({ token: await makeToken(env.SESSION_SECRET), expiresInDays: 60 });
}
