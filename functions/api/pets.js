import {ensureHobbyAuthSchema,hobbyUserFromRequest} from "../_lib/hobby-auth.js";
import {sessionValid} from "./star-admin.js";
import {initState,makePet,act,day,score,safeState,publicState,CATALOG,GameError} from "../_lib/pet-game.js";

const ready=new WeakMap();
const DDL=[
 "CREATE TABLE IF NOT EXISTS pet_profiles (user_id TEXT PRIMARY KEY, state TEXT NOT NULL, public INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, score INTEGER NOT NULL DEFAULT 0, rev INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL)",
 "CREATE INDEX IF NOT EXISTS pet_public_rank ON pet_profiles(public,hidden,score DESC,user_id)",
 "CREATE TABLE IF NOT EXISTS pet_shared (id INTEGER PRIMARY KEY, food INTEGER NOT NULL, happy INTEGER NOT NULL, clean INTEGER NOT NULL, energy INTEGER NOT NULL, xp INTEGER NOT NULL, cares INTEGER NOT NULL, updated_at INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS pet_shared_care (user_id TEXT PRIMARY KEY, day TEXT NOT NULL, token TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS pet_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)"
];
const response=(data,status=200)=>Response.json(data,{status,headers:{"cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer"}});
const fail=(code,status=400)=>{throw new GameError(code,status);};
const uuid=x=>typeof x==="string"&&/^[0-9a-f-]{36}$/i.test(x);
async function ensure(db){
 if(!ready.has(db))ready.set(db,(async()=>{
   try{await db.prepare("SELECT key FROM pet_settings LIMIT 1").first();}catch(e){
     if(!/no such table/i.test(String(e)))throw e;
     await db.batch([...DDL.map(q=>db.prepare(q)),db.prepare("INSERT OR IGNORE INTO pet_shared VALUES(1,85,80,85,85,0,0,?)").bind(Date.now())]);
   }
 })().catch(e=>{ready.delete(db);throw e;}));
 await ready.get(db);
}
async function readBody(req){
 if(req.headers.get("Origin")!==new URL(req.url).origin)fail("origin",403);
 if(!/^application\/json/i.test(req.headers.get("content-type")||""))fail("format",415);
 if(Number(req.headers.get("content-length")||0)>2048)fail("too_big",413);
 const reader=req.body?.getReader();if(!reader)fail("format");
 let chunks=[],size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();fail("too_big",413);}chunks.push(value);}
 let buf=new Uint8Array(size),offset=0;for(const c of chunks){buf.set(c,offset);offset+=c.length;}
 let data;try{data=JSON.parse(new TextDecoder().decode(buf));}catch{fail("format");}
 if(!data||typeof data!=="object"||Array.isArray(data))fail("format");return data;
}
const profile=(db,id)=>db.prepare("SELECT * FROM pet_profiles WHERE user_id=?").bind(id).first();
async function getShared(db,now){
 const p=await db.prepare("SELECT * FROM pet_shared WHERE id=1").first();
 if(!p)return null;
 const ticks=Math.max(0,Math.floor((now-p.updated_at)/900000));
 return {species:"fox",name:"",food:Math.max(0,p.food-2*ticks),happy:Math.max(0,p.happy-ticks),clean:Math.max(0,p.clean-ticks),energy:Math.max(0,p.energy-ticks),xp:p.xp,cares:p.cares};
}
async function sharedCare(db,userId,type,now){
 const increments={feed:[30,0,0,0],play:[0,30,0,0],wash:[0,0,35,0],sleep:[0,0,0,50]};
 if(!Object.hasOwn(increments,type))fail("bad_action");
 const token=crypto.randomUUID(),date=day(now),[f,h,c,e]=increments[type];
 // Atomic daily deduplication + single row update; no player wallet mutation.
 const queries=[
 db.prepare("INSERT INTO pet_shared_care(user_id,day,token) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET day=excluded.day,token=excluded.token WHERE day<>excluded.day").bind(userId,date,token),
 db.prepare(`UPDATE pet_shared SET food=MIN(100,MAX(0,food-2*CAST(MAX(0,?-updated_at)/900000 AS INTEGER))+?),
 happy=MIN(100,MAX(0,happy-CAST(MAX(0,?-updated_at)/900000 AS INTEGER))+?),
 clean=MIN(100,MAX(0,clean-CAST(MAX(0,?-updated_at)/900000 AS INTEGER))+?),
 energy=MIN(100,MAX(0,energy-CAST(MAX(0,?-updated_at)/900000 AS INTEGER))+?),
 xp=MIN(1000000,xp+5),cares=cares+1,updated_at=? WHERE id=1 AND EXISTS(SELECT 1 FROM pet_shared_care WHERE user_id=? AND token=?)`)
 .bind(now,f,now,h,now,c,now,e,now,userId,token)];
 const res=await db.batch(queries);if(!res[0].meta?.changes)fail("shared_daily",409);
 return getShared(db,now);
}
export async function onRequest({request,env}){
 try{
  if(!env.WISH_DB)fail("unavailable",503);
  const db=env.WISH_DB,url=new URL(request.url),action=url.searchParams.get("action")||"state",now=Date.now();
  await ensure(db);await ensureHobbyAuthSchema(db);
  const user=await hobbyUserFromRequest(request,db);
  const isAdmin=()=>sessionValid(request,db);
  const setting=await db.prepare("SELECT value FROM pet_settings WHERE key='enabled'").first();
  const enabled=setting?.value!=="0";
  if(request.method==="GET"){
   if(action==="state"){
    const row=user?await profile(db,user.id):null;
    return response({enabled,user:user?{id:user.id,name:user.display_name}:null,state:row?safeState(JSON.parse(row.state),now):null,hidden:!!row?.hidden,
      shared:await getShared(db,now),admin:await isAdmin()});
   }
   if(action==="rank"){
    if(!enabled)fail("disabled",503);
    const rows=(await db.prepare("SELECT p.user_id,p.score,u.display_name FROM pet_profiles p JOIN hobby_users u ON u.id=p.user_id WHERE p.public=1 AND p.hidden=0 ORDER BY p.score DESC,p.user_id LIMIT 30").all()).results||[];
    return response({items:rows.map(x=>({id:x.user_id,name:x.display_name,score:x.score}))});
   }
   if(action==="visit"){
    if(!enabled)fail("disabled",503);
    const id=url.searchParams.get("id");if(!uuid(id))fail("bad_target");
    const row=await db.prepare("SELECT p.state,u.display_name FROM pet_profiles p JOIN hobby_users u ON u.id=p.user_id WHERE p.user_id=? AND p.public=1 AND p.hidden=0").bind(id).first();
    if(!row)fail("private",404);return response({id,name:row.display_name,...publicState(JSON.parse(row.state),now)});
   }
   if(action==="admin"){
    if(!await isAdmin())fail("forbidden",403);
    const rows=(await db.prepare("SELECT p.user_id,p.public,p.hidden,p.score,u.display_name FROM pet_profiles p JOIN hobby_users u ON u.id=p.user_id ORDER BY p.updated_at DESC LIMIT 100").all()).results||[];
    return response({enabled,items:rows});
   }
   fail("bad_action",404);
  }
  if(request.method!=="POST")fail("method",405);
  const input=await readBody(request);
  if(action==="admin"){
    if(!await isAdmin())fail("forbidden",403);
    if(input.kind==="enabled"&&typeof input.enabled==="boolean"){
      await db.prepare("INSERT INTO pet_settings(key,value) VALUES('enabled',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(input.enabled?"1":"0").run();return response({ok:true});
    }
    if(input.kind==="hide"&&uuid(input.id)&&typeof input.hidden==="boolean"){
      await db.prepare("UPDATE pet_profiles SET hidden=? WHERE user_id=?").bind(input.hidden?1:0,input.id).run();return response({ok:true});
    }
    fail("bad_action");
  }
  if(!enabled)fail("disabled",503);
  if(!user)fail("login",401);
  if(action==="shared"){
    const row=await profile(db,user.id);if(row?.hidden)fail("forbidden",403);
    if(!row||!JSON.parse(row.state).pets.length)fail("no_pet");
    return response({shared:await sharedCare(db,user.id,input.kind,now)});
  }
  if(action!=="act"||!uuid(input.requestId))fail("format");
  // Initialization is idempotent. Use optimistic CAS to avoid double spending from concurrent tabs.
  let row=await profile(db,user.id);
  if(!row){
    if(input.kind!=="adopt")fail("no_pet");
    await db.prepare("INSERT OR IGNORE INTO pet_profiles(user_id,state,updated_at) VALUES(?,?,?)").bind(user.id,JSON.stringify(initState(now)),now).run();
    row=await profile(db,user.id);
  }
  if(row.hidden)fail("forbidden",403);
  const s=JSON.parse(row.state);
  if(s.lastRequest===input.requestId)return response({state:safeState(s,now),result:input.kind});
  if(input.kind==="visit"){
   if(!uuid(input.target)||input.target===user.id)fail("bad_target");
   const target=await db.prepare("SELECT user_id FROM pet_profiles WHERE user_id=? AND public=1 AND hidden=0").bind(input.target).first();if(!target)fail("private",404);
  }
  const next=act(s,String(input.kind),input,now);next.state.lastRequest=input.requestId;
  const updated=await db.prepare("UPDATE pet_profiles SET state=?,public=?,score=?,rev=rev+1,updated_at=? WHERE user_id=? AND rev=? AND hidden=0").bind(JSON.stringify(next.state),next.state.public?1:0,score(next.state),now,user.id,row.rev).run();
  if(!updated.meta?.changes)fail("conflict",409);
  return response({state:safeState(next.state,now),result:next.result});
 }catch(e){if(e instanceof GameError)return response({error:e.code},e.status);console.error("pet API",String(e));return response({error:"unavailable"},503);}
}
