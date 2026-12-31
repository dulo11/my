// Independent pet administrator sessions. The credential is a Cloudflare runtime secret.
// Store only keyed digests of random session tokens. Changing/removing the secret invalidates sessions.
import {randomHex,hex,sha,equal} from "./hobby-auth.js";
const encoder=new TextEncoder(), lifetime=30*86400;
const ddl=[
 "CREATE TABLE IF NOT EXISTS pet_root_sessions (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL)",
 "CREATE INDEX IF NOT EXISTS pet_root_expiry ON pet_root_sessions(expires_at)",
 "CREATE TABLE IF NOT EXISTS pet_root_attempts (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL)"
];
const ready=new WeakMap();
async function ensure(db){
 if(!ready.has(db))ready.set(db,db.batch(ddl.map(q=>db.prepare(q))).catch(e=>{ready.delete(db);throw e}));
 await ready.get(db);
}
export const rootConfigured=env=>typeof env.PET_ROOT_PASSWORD==="string"&&env.PET_ROOT_PASSWORD.length>=12&&env.PET_ROOT_PASSWORD.length<=512;
const cookie=(token,age)=>"__Host-pet_root="+token+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age="+age;
const tokenOf=req=>(req.headers.get("cookie")||"").split(";").map(s=>s.trim()).find(s=>s.startsWith("__Host-pet_root="))?.slice("__Host-pet_root=".length);
async function digest(env,token){
 const key=await crypto.subtle.importKey("raw",encoder.encode(env.PET_ROOT_PASSWORD),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return hex(new Uint8Array(await crypto.subtle.sign("HMAC",key,encoder.encode("pet-root-session-v1:"+token))));
}
export async function rootValid(req,env){
 const token=tokenOf(req);
 if(!rootConfigured(env)||!token||!/^[0-9a-f]{64}$/.test(token))return false;
 const db=env.WISH_DB;await ensure(db);
 return !!await db.prepare("SELECT token_hash FROM pet_root_sessions WHERE token_hash=? AND expires_at>?").bind(await digest(env,token),Date.now()).first();
}
export async function rootLogin(req,env,input){
 if(!rootConfigured(env))return {error:"root_unconfigured",status:503};
 const db=env.WISH_DB;await ensure(db);
 const now=Date.now(),bucket=await sha(req.headers.get("CF-Connecting-IP")||"unknown");
 // Atomic reservation before checking credentials. At most 8 attempts per 15 minutes per IP.
 const reserve=await db.prepare("INSERT INTO pet_root_attempts(bucket,count,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=CASE WHEN expires_at<=? THEN 1 ELSE count+1 END,expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END WHERE expires_at<=? OR count<8").bind(bucket,now+900000,now,now,now).run();
 if(!reserve.meta?.changes)return {error:"root_rate",status:429};
 if(typeof input.password!=="string"||input.password.length>512||!equal(await sha(input.password),await sha(env.PET_ROOT_PASSWORD)))return {error:"root_bad_password",status:403};
 const token=randomHex(),old=tokenOf(req),queries=[
  db.prepare("DELETE FROM pet_root_attempts WHERE expires_at<=? OR bucket=?").bind(now,bucket),
  db.prepare("DELETE FROM pet_root_sessions WHERE expires_at<=?").bind(now),
  db.prepare("INSERT INTO pet_root_sessions(token_hash,expires_at) VALUES(?,?)").bind(await digest(env,token),now+lifetime*1000)
 ];
 if(old&&/^[0-9a-f]{64}$/.test(old))queries.push(db.prepare("DELETE FROM pet_root_sessions WHERE token_hash=?").bind(await digest(env,old)));
 await db.batch(queries);
 return {cookie:cookie(token,lifetime),status:200};
}
export async function rootLogout(req,env){
 const token=tokenOf(req);
 if(rootConfigured(env)&&token&&/^[0-9a-f]{64}$/.test(token)){
  const db=env.WISH_DB;await ensure(db);
  await db.prepare("DELETE FROM pet_root_sessions WHERE token_hash=?").bind(await digest(env,token)).run();
 }
 return cookie("",0);
}
