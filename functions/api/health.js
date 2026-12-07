import { json } from "../_lib.js";
export async function onRequestGet({ env }) {
  return json({ ready: !!(env.GEMINI_API_KEY && env.STORE_PASSCODE && env.SESSION_SECRET && env.DB), model: "gemini-3.8-flash" });
}
