import {normalizeEvolution,TRAITS,PALETTES,LOOKS,FORMS,ROUTES} from "./pet-evolution.js";
import {SPECIES,CATALOG,ACHIEVEMENTS,GameError,initState,makePet,day} from "./pet-game.js";
const err=()=>{throw new GameError("bad_data");};
export const integer=(v,lo,hi)=>{if(!Number.isSafeInteger(v)||v<lo||v>hi)err();return v;};
const uuid=v=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const bool=v=>{if(typeof v!=="boolean")err();return v;};
const own=(o,k)=>Object.hasOwn(o,k);
const list=(x,max,valid)=>{if(!Array.isArray(x)||x.length>max||x.some(v=>!valid(v))||new Set(x).size!==x.length)err();return [...x];};
export function validateProfile(input,old,now){
 if(!input||typeof input!=="object"||!Array.isArray(input.pets)||input.pets.length>100)err();
 const s=initState(now);s.coins=integer(input.coins,0,1000000000);s.public=bool(input.public);
 s.items=Object.fromEntries(["food","soap","toy","medicine","crystal"].map(k=>[k,integer(input.items?.[k]??(k==="crystal"?0:undefined),0,1000000)]));
 s.owned=list(input.owned,32,k=>typeof k==="string"&&own(CATALOG,k)&&CATALOG[k].kind!=="consumable");
 s.decor=list(input.decor,32,k=>s.owned.includes(k)&&CATALOG[k].kind==="decor");
 if(!["garden","cozy","moon"].includes(input.room))err();s.room=input.room;
 const ids=new Set();
 for(const p of input.pets){
  if(!p||!uuid(p.id)||ids.has(p.id)||!SPECIES.includes(p.species)||typeof p.name!=="string")err();ids.add(p.id);
  const q=makePet(p.species,p.name,now,p.id,bool(p.rare));
  q.xp=integer(p.xp,0,1000000000);for(const k of ["food","happy","clean","energy","health"])q[k]=integer(p[k],0,100);
  if(p.outfit!==""&&(!s.owned.includes(p.outfit)||CATALOG[p.outfit]?.kind!=="outfit"))err();q.outfit=p.outfit;
  const prev=old.pets.find(v=>v.id===p.id);
  // Existing v1 backups are accepted; new fields are either validated or inherited.
  const base=normalizeEvolution({...prev,...(!prev?{id:p.id,updated:now}:{} )},now);
  q.born=Math.min(now,integer(p.born??base.born,0,now+300000));q.bond=integer(p.bond??base.bond,0,100);
  for(const [k,arr] of [["trait",TRAITS],["palette",PALETTES],["look",LOOKS],["form",FORMS]]){
   const v=p[k]??base[k];if(!arr.includes(v))err();q[k]=v;
  }
  q.unlocked=integer(p.unlocked??base.unlocked,0,4);q.regalia=q.unlocked>=3&&(p.regalia??(base.unlocked>=3?base.regalia:true))!==false;q.route=p.route??base.route;
  if(q.unlocked&&!ROUTES.includes(q.route))err();if(!q.unlocked){q.route="";q.form="beast";}
  q.generation=integer(p.generation??base.generation,1,1000000);
  q.parents=list(p.parents??base.parents,2,uuid);
  q.interactions=Object.fromEntries(["care","talk","explore"].map(k=>[k,integer(p.interactions?.[k]??base.interactions[k],0,1000000000)]));
  q.lastInteract=base.lastInteract;

  // Preserve existing activity unless administrator explicitly clears it.
  if(p.activity!==null){if(!prev?.activity||p.activity.type!==prev.activity.type||p.activity.ends!==prev.activity.ends)err();q.activity=prev.activity;}
  q.lastCare=prev?.lastCare||0;s.pets.push(q);
 }
 if(input.active!==""&&!ids.has(input.active))err();s.active=input.active||s.pets[0]?.id||"";
 for(const k of Object.keys(s.stats))s.stats[k]=integer(input.stats?.[k],0,1000000000);
 s.achievements=list(input.achievements,32,k=>typeof k==="string"&&own(ACHIEVEMENTS,k));
 // Preserve login-independent anti-abuse metadata, which is never imported from a backup.
 s.daily=old.daily;s.lastDaily=old.lastDaily;s.lastAction=old.lastAction;s.lastRequest=old.lastRequest;
 return s;
}
export function validateShared(v){if(!v||typeof v!=="object")err();return Object.fromEntries(["food","happy","clean","energy","xp","cares"].map(k=>[k,integer(v[k],0,["xp","cares"].includes(k)?1000000000:100)]));}
