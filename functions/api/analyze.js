import { json, readJson, requireAuth, dayTokyo } from "../_lib.js";
async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");
}
function extractText(data) {
  if (typeof data.output_text === "string" && data.output_text.trim()) return data.output_text.trim();
  const result=[];
  for (const step of (data.steps||[])) for (const part of (step.content||[])) if (part.type === "text" && part.text) result.push(part.text);
  return result.join("\n\n").trim();
}
export async function onRequestPost({ request, env }) {
  if (!(await requireAuth(request, env))) return json({error:"ログイン期限が切れました。再ログインしてください"},401);
  if (!env.GEMINI_API_KEY) return json({error:"Gemini APIキーが設定されていません"},503);
  if (!env.DB) return json({error:"利用回数管理用データベースが未設定です"},503);
  let body; try { body=await readJson(request, 45000); } catch { return json({error:"入力文が大きすぎるか、形式が不正です"},400); }
  const prompt = String(body.prompt||"").trim();
  if (!prompt) return json({error:"分析する商品情報を入力してください"},400);
  if (prompt.length > 35000) return json({error:"入力が長すぎます。仕様の要点に絞ってください"},413);
  const cacheKey=await sha256(prompt);
  try {
    const cached=await env.DB.prepare("SELECT response_text FROM ai_cache WHERE cache_key=?").bind(cacheKey).first();
    if(cached?.response_text) return json({text:cached.response_text,cached:true,remaining:null});
  } catch(e) { return json({error:"AI結果キャッシュの設定を確認してください"},503); }
  const limit=Math.max(1,Math.min(500,Number(env.DAILY_AI_LIMIT||40)));
  const day=dayTokyo();
  await env.DB.prepare("INSERT OR IGNORE INTO ai_daily_usage (day,request_count) VALUES (?,0)").bind(day).run();
  const usage=await env.DB.prepare("UPDATE ai_daily_usage SET request_count=request_count+1 WHERE day=? AND request_count < ? RETURNING request_count").bind(day,limit).first();
  if(!usage) return json({error:`本日の店舗AI利用上限（${limit}回）に達しました。翌日に再利用してください。`},429);
  const instruction = `あなたは家電量販店スタッフ専用の商品確認AIです。入力に含まれる公開済みメーカー情報だけを根拠に回答してください。メーカー情報と一般知識を混同しないでください。商品型番、JAN、カラー、発売日、価格、機能、付属品を推測で作らないでください。資料に記載されない項目は「資料で確認できず」と明記してください。公式情報と断定できるのは入力資料が公式メーカー情報と特定できる場合だけです。旧型新型・上位下位の関係は明記された根拠がなければ断定しません。比較では共通点、Aのみ、Bのみ、違いが不明な項目を分けてください。接客案内は誇張せず、最後に確認すべき事項を書いてください。個人情報を要求しないでください。\n\n【依頼内容】\n${prompt}`;
  let response;
  try {
    response=await fetch("https://generativelanguage.googleapis.com/v1beta/interactions",{
      method:"POST",
      headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},
      body:JSON.stringify({model:"gemini-3.8-flash",input:instruction,store:false,generation_config:{thinking_level:"medium"}})
    });
  } catch(e) { return json({error:"Gemini APIに接続できませんでした"},502); }
  const raw=await response.text(); let result={}; try{result=JSON.parse(raw)}catch{}
  if(!response.ok){
    const msg=result?.error?.message||`Gemini APIエラー (${response.status})`;
    return json({error:msg},response.status===429?429:502);
  }
  const text=extractText(result);
  if(!text) return json({error:"Geminiから回答を取得できませんでした"},502);
  await env.DB.prepare("INSERT OR REPLACE INTO ai_cache (cache_key,response_text,created_at) VALUES (?,?,?)").bind(cacheKey,text,new Date().toISOString()).run();
  return json({text,cached:false,remaining:Math.max(0,limit-Number(usage.request_count||0))});
}
