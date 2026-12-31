import {ensureHobbyAuthSchema,hobbyUserFromRequest} from "../_lib/hobby-auth.js";
import {rootConfigured,rootValid,rootLogin,rootLogout} from "../_lib/pet-root.js";
import {sessionValid} from "./star-admin.js";
import {initState,makePet,act,day,score,safeState,publicState,CATALOG,GameError,DEFAULT_RULES,level,RULE_FIELDS,validateRules} from "../_lib/pet-game.js";

import {normalizeEvolution,growth} from "../_lib/pet-evolution.js";
import {validateProfile,validateShared} from "../_lib/pet-admin.js";
const ready=new WeakMap();
const DDL=[
 "CREATE TABLE IF NOT EXISTS pet_profiles (user_id TEXT PRIMARY KEY, state TEXT NOT NULL, public INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, score INTEGER NOT NULL DEFAULT 0, rev INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL)",
 "CREATE INDEX IF NOT EXISTS pet_public_rank ON pet_profiles(public,hidden,score DESC,user_id)",
 "CREATE TABLE IF NOT EXISTS pet_shared (id INTEGER PRIMARY KEY, food INTEGER NOT NULL, happy INTEGER NOT NULL, clean INTEGER NOT NULL, energy INTEGER NOT NULL, xp INTEGER NOT NULL, cares INTEGER NOT NULL, updated_at INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS pet_shared_care (user_id TEXT PRIMARY KEY, day TEXT NOT NULL, token TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS pet_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS pet_admin_audit (id TEXT PRIMARY KEY, kind TEXT NOT NULL, target TEXT NOT NULL, detail TEXT NOT NULL, created_at INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS pet_shared_daily_v2 (user_id TEXT PRIMARY KEY, day TEXT NOT NULL, count INTEGER NOT NULL, token TEXT NOT NULL)"
];
const response=(data,status=200,extra={})=>Response.json(data,{status,headers:{"cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer",...extra}});
const fail=(code,status=400)=>{throw new GameError(code,status);};
const uuid=x=>typeof x==="string"&&/^[0-9a-f-]{36}$/i.test(x);
async function ensure(db){
 if(!ready.has(db))ready.set(db,(async()=>{
   await db.batch([...DDL.map(q=>db.prepare(q)),db.prepare("INSERT OR IGNORE INTO pet_shared VALUES(1,85,80,85,85,0,0,?)").bind(Date.now()),db.prepare("INSERT OR IGNORE INTO pet_settings(key,value) SELECT 'shared_born',CAST(updated_at AS TEXT) FROM pet_shared WHERE id=1")]);
 })().catch(e=>{ready.delete(db);throw e;}));
 await ready.get(db);
}
async function readBody(req,limit=2048){
 if(req.headers.get("Origin")!==new URL(req.url).origin)fail("origin",403);
 if(!/^application\/json/i.test(req.headers.get("content-type")||""))fail("format",415);
 if(Number(req.headers.get("content-length")||0)>limit)fail("too_big",413);
 const reader=req.body?.getReader();if(!reader)fail("format");
 let chunks=[],size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();fail("too_big",413);}chunks.push(value);}
 let buf=new Uint8Array(size),offset=0;for(const c of chunks){buf.set(c,offset);offset+=c.length;}
 let data;try{data=JSON.parse(new TextDecoder().decode(buf));}catch{fail("format");}
 if(!data||typeof data!=="object"||Array.isArray(data))fail("format");return data;
}
// The site administrator has a persistent game identity, not a hobby login.
async function adminOwner(db){
 let row=await db.prepare("SELECT value FROM pet_settings WHERE key='admin_owner_id'").first();
 if(!row){
  await db.prepare("INSERT OR IGNORE INTO pet_settings(key,value) VALUES('admin_owner_id',?)").bind(crypto.randomUUID()).run();
  row=await db.prepare("SELECT value FROM pet_settings WHERE key='admin_owner_id'").first();
 }
 if(!uuid(row?.value))fail("unavailable",503);
 return {id:row.value,display_name:"管理员",adminOwner:true};
}
const profile=(db,id)=>db.prepare("SELECT * FROM pet_profiles WHERE user_id=?").bind(id).first();
async function getShared(db,now,rules=DEFAULT_RULES){
 const p=await db.prepare("SELECT * FROM pet_shared WHERE id=1").first();
 if(!p)return null;
 const ticks=Math.max(0,Math.floor((now-p.updated_at)/900000));
 const bornRow=await db.prepare("SELECT value FROM pet_settings WHERE key='shared_born'").first();
 const born=Math.min(now,Number(bornRow?.value)||p.updated_at),bond=Math.min(100,p.cares);
 const fox=normalizeEvolution({id:"community-fox",species:"fox",name:"",born,updated:p.updated_at,bond,trait:"gentle",palette:"rose",look:"feminine",xp:p.xp,food:Math.max(0,p.food-2*ticks),happy:Math.max(0,p.happy-ticks),clean:Math.max(0,p.clean-ticks),energy:Math.max(0,p.energy-ticks),cares:p.cares,interactions:{care:p.cares,talk:0,explore:0}},now);
 const age=Math.floor((now-born)/86400000);if(age>=rules.humanDays&&level(fox.xp)>=rules.humanLevel&&bond>=rules.humanBond){fox.unlocked=1;fox.route="guardian";fox.form="humanoid";}if(fox.unlocked&&age>=rules.awakeDays&&level(fox.xp)>=rules.awakeLevel&&bond>=rules.awakeBond){fox.unlocked=2;fox.rare=true;}if(fox.unlocked===2&&age>=rules.mythDays&&level(fox.xp)>=rules.mythLevel&&bond>=rules.mythBond){fox.unlocked=3;fox.regalia=true;}fox.growth=growth(fox,now,rules,level(fox.xp));return fox;
}
async function sharedCare(db,userId,type,now,rules){
 const increments={feed:[30,0,0,0],play:[0,30,0,0],wash:[0,0,35,0],sleep:[0,0,0,50]};
 if(!Object.hasOwn(increments,type))fail("bad_action");
 const token=crypto.randomUUID(),date=day(now),[f,h,c,e]=increments[type];
 // Atomic daily deduplication + single row update; no player wallet mutation.
 const queries=[
 db.prepare("INSERT INTO pet_shared_daily_v2(user_id,day,count,token) SELECT ?,?,1+COALESCE((SELECT 1 FROM pet_shared_care WHERE user_id=? AND day=?),0),? WHERE NOT EXISTS (SELECT 1 FROM pet_shared_care WHERE user_id=? AND day=? AND ?=1) ON CONFLICT(user_id) DO UPDATE SET day=excluded.day,count=CASE WHEN pet_shared_daily_v2.day=excluded.day THEN pet_shared_daily_v2.count+1 ELSE 1 END,token=excluded.token WHERE pet_shared_daily_v2.day<>excluded.day OR ?=0 OR pet_shared_daily_v2.count<?").bind(userId,date,userId,date,token,userId,date,rules.sharedDaily,rules.sharedDaily,rules.sharedDaily),
 db.prepare(`UPDATE pet_shared SET food=MIN(100,MAX(0,food-2*CAST(MAX(0,?-updated_at)/900000 AS INTEGER))+?),
 happy=MIN(100,MAX(0,happy-CAST(MAX(0,?-updated_at)/900000 AS INTEGER))+?),
 clean=MIN(100,MAX(0,clean-CAST(MAX(0,?-updated_at)/900000 AS INTEGER))+?),
 energy=MIN(100,MAX(0,energy-CAST(MAX(0,?-updated_at)/900000 AS INTEGER))+?),
 xp=MIN(MAX(xp,?),xp+?),cares=cares+1,updated_at=? WHERE id=1 AND EXISTS(SELECT 1 FROM pet_shared_daily_v2 WHERE user_id=? AND token=?)`)
 .bind(now,f,now,h,now,c,now,e,rules.maxXp,rules.sharedXp,now,userId,token)];
 const res=await db.batch(queries);if(!res[0].meta?.changes)fail("shared_daily",409);
 return getShared(db,now,rules);
}
export async function onRequest({request,env}){
 try{
  if(!env.WISH_DB)fail("unavailable",503);
  const db=env.WISH_DB,url=new URL(request.url),action=url.searchParams.get("action")||"state",now=Date.now();
  await ensure(db);await ensureHobbyAuthSchema(db);
  if(request.method==="POST"&&(action==="root-login"||action==="root-logout")){
   const input=await readBody(request);
   if(action==="root-logout")return response({ok:true},200,{"set-cookie":await rootLogout(request,env)});
   const result=await rootLogin(request,env,input);
   if(result.error)return response({error:result.error},result.status);
   return response({ok:true},200,{"set-cookie":result.cookie});
  }
  const rootAdmin=await rootValid(request,env),starAdmin=!rootAdmin&&await sessionValid(request,db);
  const admin=rootAdmin||starAdmin;
  // An authenticated administrator always sees the existing administrator's pet profile.
  const user=admin?await adminOwner(db):await hobbyUserFromRequest(request,db);
  const setting=await db.prepare("SELECT value FROM pet_settings WHERE key='enabled'").first();
  const enabled=setting?.value!=="0";
  const rawRules=await db.prepare("SELECT value FROM pet_settings WHERE key='rules'").first();
  const rules=validateRules(rawRules?JSON.parse(rawRules.value):{});
  const audit=(kind,target,detail)=>db.prepare("INSERT INTO pet_admin_audit(id,kind,target,detail,created_at) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),kind,target,JSON.stringify(detail),now);
  if(request.method==="GET"){
   if(action==="state"){
    const row=user?await profile(db,user.id):null;
    return response({enabled,rules,user:user?{id:user.id,name:user.display_name,adminOwner:!!user.adminOwner}:null,state:row?safeState(JSON.parse(row.state),now,rules):null,hidden:!!row?.hidden,
      shared:await getShared(db,now,rules),admin,adminAuth:rootAdmin?"root":starAdmin?"star":null,rootConfigured:rootConfigured(env)});
   }
   if(action==="rank"){
    if(!enabled)fail("disabled",503);
    const rows=(await db.prepare("SELECT p.user_id,p.score,COALESCE(u.display_name,'管理员') AS display_name FROM pet_profiles p LEFT JOIN hobby_users u ON u.id=p.user_id WHERE (u.id IS NOT NULL OR p.user_id=(SELECT value FROM pet_settings WHERE key='admin_owner_id')) AND p.public=1 AND p.hidden=0 ORDER BY p.score DESC,p.user_id LIMIT ?").bind(rules.rankSize).all()).results||[];
    return response({items:rows.map(x=>({id:x.user_id,name:x.display_name,score:x.score}))});
   }
   if(action==="visit"){
    if(!enabled)fail("disabled",503);
    const id=url.searchParams.get("id");if(!uuid(id))fail("bad_target");
    const row=await db.prepare("SELECT p.state,COALESCE(u.display_name,'管理员') AS display_name FROM pet_profiles p LEFT JOIN hobby_users u ON u.id=p.user_id WHERE (u.id IS NOT NULL OR p.user_id=(SELECT value FROM pet_settings WHERE key='admin_owner_id')) AND p.user_id=? AND p.public=1 AND p.hidden=0").bind(id).first();
    if(!row)fail("private",404);return response({id,name:row.display_name,...publicState(JSON.parse(row.state),now,rules)});
   }
   if(action==="admin"||action==="admin-profile"||action==="admin-audit"||action==="admin-export"){
    if(!admin)fail("forbidden",403);
    if(action==="admin-profile"){
     const id=url.searchParams.get("id");if(!uuid(id))fail("bad_target");const row=await profile(db,id);if(!row)fail("no_pet",404);
     return response({id,rev:row.rev,state:safeState(JSON.parse(row.state),now,rules),hidden:!!row.hidden});
    }
    const page=Math.max(1,Math.min(1000000,parseInt(url.searchParams.get("page")||"1",10)||1));
    if(action==="admin-export"){
     const after=url.searchParams.get("after")||"";if(after&&!uuid(after))fail("bad_target");
     const rows=(await db.prepare("SELECT user_id,state,hidden,rev FROM pet_profiles WHERE user_id>? ORDER BY user_id LIMIT 11").bind(after).all()).results||[];
     return response({items:rows.slice(0,10).map(row=>({id:row.user_id,state:safeState(JSON.parse(row.state),now,rules),hidden:!!row.hidden,rev:row.rev})),hasMore:rows.length>10,next:rows.slice(0,10).at(-1)?.user_id||""});
    }
    if(action==="admin-audit"){
     const rows=(await db.prepare("SELECT id,kind,target,created_at FROM pet_admin_audit ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET ?").bind((page-1)*50).all()).results||[];
     return response({items:rows.slice(0,50),hasMore:rows.length>50});
    }
    const q=(url.searchParams.get("q")||"").trim().slice(0,200);
    const rows=(await db.prepare("SELECT p.user_id,p.public,p.hidden,p.score,COALESCE(u.display_name,'管理员') AS display_name FROM pet_profiles p LEFT JOIN hobby_users u ON u.id=p.user_id WHERE (u.id IS NOT NULL OR p.user_id=(SELECT value FROM pet_settings WHERE key='admin_owner_id')) AND (?='' OR instr(lower(COALESCE(u.display_name,'管理员')),lower(?))>0 OR p.user_id=?) ORDER BY p.updated_at DESC,p.user_id LIMIT 51 OFFSET ?").bind(q,q,q,(page-1)*50).all()).results||[];
    return response({enabled,rules,ruleFields:RULE_FIELDS,shared:await getShared(db,now,rules),items:rows.slice(0,50),hasMore:rows.length>50});
   }
   fail("bad_action",404);
  }
  if(request.method!=="POST")fail("method",405);
  if(action==="admin"&&!admin)fail("forbidden",403);
  const input=await readBody(request,action==="admin"?786432:2048);
  if(action==="admin"){
    if(!admin)fail("forbidden",403);
    if(input.kind==="enabled"&&typeof input.enabled==="boolean"){
      await db.batch([db.prepare("INSERT INTO pet_settings(key,value) VALUES('enabled',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(input.enabled?"1":"0"),audit("enabled","park",{enabled:input.enabled})]);return response({ok:true});
    }
    if(input.kind==="hide"&&uuid(input.id)&&typeof input.hidden==="boolean"){
      await db.batch([db.prepare("UPDATE pet_profiles SET hidden=?,rev=rev+1 WHERE user_id=?").bind(input.hidden?1:0,input.id),audit("hide",input.id,{hidden:input.hidden})]);return response({ok:true});
    }
    if(input.kind==="restore-config"){
     const next=validateRules(input.rules,rules),shared=validateShared(input.shared);
     await db.batch([db.prepare("INSERT INTO pet_settings(key,value) VALUES('rules',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(next)),db.prepare("UPDATE pet_shared SET food=?,happy=?,clean=?,energy=?,xp=?,cares=?,updated_at=? WHERE id=1").bind(shared.food,shared.happy,shared.clean,shared.energy,shared.xp,shared.cares,now),audit("restore-config","park",{rules:next,shared})]);return response({ok:true});
    }
    if(input.kind==="rules"){
     const next=validateRules(input.rules,rules);await db.batch([db.prepare("INSERT INTO pet_settings(key,value) VALUES('rules',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(next)),audit("rules","park",{before:rules,after:next})]);return response({ok:true,rules:next});
    }
    if(input.kind==="shared"){
     const next=validateShared(input.shared);await db.batch([db.prepare("UPDATE pet_shared SET food=?,happy=?,clean=?,energy=?,xp=?,cares=?,updated_at=? WHERE id=1").bind(next.food,next.happy,next.clean,next.energy,next.xp,next.cares,now),audit("shared","fox",next)]);return response({ok:true});
    }
    if(input.kind==="profile"&&uuid(input.id)&&Number.isSafeInteger(input.rev)){
     const row=await profile(db,input.id);if(!row)fail("no_pet",404);if(row.rev!==input.rev)fail("conflict",409);
     const old=JSON.parse(row.state),next=validateProfile(input.state,old,now);
     const log=JSON.stringify({coinsBefore:old.coins,coinsAfter:next.coins,petCountBefore:old.pets.length,petCountAfter:next.pets.length});
     const res=await db.batch([db.prepare("INSERT INTO pet_admin_audit(id,kind,target,detail,created_at) SELECT ?,'profile',?,?,? WHERE EXISTS(SELECT 1 FROM pet_profiles WHERE user_id=? AND rev=?)").bind(crypto.randomUUID(),input.id,log,now,input.id,row.rev),db.prepare("UPDATE pet_profiles SET state=?,public=?,score=?,rev=rev+1,updated_at=? WHERE user_id=? AND rev=?").bind(JSON.stringify(next),next.public?1:0,score(next),now,input.id,row.rev)]);
     if(!res[1].meta?.changes)fail("conflict",409);return response({ok:true,rev:row.rev+1,state:safeState(next,now,rules)});
    }
    fail("bad_action");
  }
  if(!enabled)fail("disabled",503);
  if(!user)fail("login",401);
  if(action==="shared"){
    const row=await profile(db,user.id);if(row?.hidden)fail("forbidden",403);
    if(!row||!JSON.parse(row.state).pets.length)fail("no_pet");
    return response({shared:await sharedCare(db,user.id,input.kind,now,rules)});
  }
  if(action!=="act"||!uuid(input.requestId))fail("format");
  // Initialization is idempotent. Use optimistic CAS to avoid double spending from concurrent tabs.
  let row=await profile(db,user.id);
  if(!row){
    if(input.kind!=="adopt")fail("no_pet");
    await db.prepare("INSERT OR IGNORE INTO pet_profiles(user_id,state,updated_at) VALUES(?,?,?)").bind(user.id,JSON.stringify(initState(now,rules)),now).run();
    row=await profile(db,user.id);
  }
  if(row.hidden)fail("forbidden",403);
  const s=JSON.parse(row.state);
  if(s.lastRequest===input.requestId)return response({state:safeState(s,now,rules),result:input.kind});
  if(input.kind==="visit"){
   if(!uuid(input.target)||input.target===user.id)fail("bad_target");
   const target=await db.prepare("SELECT user_id FROM pet_profiles WHERE user_id=? AND public=1 AND hidden=0").bind(input.target).first();if(!target)fail("private",404);
  }
  const next=act(s,String(input.kind),input,now,undefined,rules);next.state.lastRequest=input.requestId;
  const updated=await db.prepare("UPDATE pet_profiles SET state=?,public=?,score=?,rev=rev+1,updated_at=? WHERE user_id=? AND rev=? AND hidden=0").bind(JSON.stringify(next.state),next.state.public?1:0,score(next.state),now,user.id,row.rev).run();
  if(!updated.meta?.changes)fail("conflict",409);
  return response({state:safeState(next.state,now,rules),result:next.result});
 }catch(e){if(e instanceof GameError)return response({error:e.code},e.status);console.error("pet API",String(e));return response({error:"unavailable"},503);}
}
