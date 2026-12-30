import {GROWTH_RULES,normalizeEvolution,growth,inherited,bondWith,ROUTES,FORMS,LOOKS} from "./pet-evolution.js";
// Original pet simulation. Server authority; no client-supplied balances or rewards.
export const SPECIES=["cat","dog","rabbit","fox","penguin","dragon"];
export const CATALOG={
 food:{price:5,kind:"consumable",amount:3},
 soap:{price:6,kind:"consumable",amount:3},
 toy:{price:8,kind:"consumable",amount:3},
 medicine:{price:12,kind:"consumable",amount:2}, crystal:{price:120,kind:"consumable",amount:1},
 bow:{price:35,kind:"outfit"}, crown:{price:100,kind:"outfit"}, scarf:{price:45,kind:"outfit"},
 plant:{price:25,kind:"decor"}, lamp:{price:40,kind:"decor"}, rug:{price:60,kind:"decor"},
 moon:{price:80,kind:"decor"}, lantern:{price:50,kind:"decor",months:[1,2,9,10]}, snow:{price:40,kind:"outfit",months:[12,1,2]}
};
export const ACHIEVEMENTS={first_pet:10,level5:30,care50:40,explore5:30,work5:30,collector:50,breeder:50,visitor:30,streak7:50};
// All business rules are server validated. Zero disables optional daily/cooldown limits.
export const RULE_FIELDS={
 ...GROWTH_RULES,
 maxPets:[6,1,100],maxCoins:[100000,1,1000000000],maxXp:[1000000,1,1000000000],maxItems:[999,1,1000000],
 dailyActions:[100,0,1000000],actionMs:[1200,0,86400000],careSeconds:[20,0,86400],visitsDaily:[5,0,1000],
 adoptCost:[80,0,1000000],breedCost:[100,0,1000000],startCoins:[100,0,1000000000],
 dailyCoins:[30,0,1000000],streakBonus:[2,0,1000000],streakBonusMax:[20,0,1000000],dailyFood:[2,0,1000000],
 careXp:[8,0,1000000],sleepMinutes:[5,0,1440],workMinutes:[10,0,1440],exploreMinutes:[15,0,1440],
 workCoins:[16,0,1000000],workLevelBonus:[14,0,1000000],workXp:[14,0,1000000],exploreCoins:[12,0,1000000],exploreBonus:[23,0,1000000],exploreXp:[20,0,1000000],
 exploreFoodChance:[45,0,100],exploreFood:[2,0,1000000],visitCoins:[3,0,1000000],rareChance:[12,0,100],
 sharedDaily:[1,0,1000],sharedXp:[5,0,1000000],rankSize:[30,1,200],breedLevel:[5,1,1000],breedHealth:[60,0,100],breedEnergy:[35,0,100],
 breedEnergyCost:[30,0,100],feedGain:[30,0,100],washGain:[35,0,100],playGain:[30,0,100],healGain:[35,0,100],sleepGain:[55,0,100],sleepHealth:[8,0,100],
};
export const DEFAULT_RULES={...Object.fromEntries(Object.entries(RULE_FIELDS).map(([k,v])=>[k,v[0]])),prices:Object.fromEntries(Object.entries(CATALOG).map(([k,v])=>[k,v.price])),rewards:{...ACHIEVEMENTS}};
export function validateRules(raw={},base=DEFAULT_RULES){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new GameError("format");
 const result={...base,prices:{...base.prices},rewards:{...base.rewards}};
 for(const [k,[,min,max]] of Object.entries(RULE_FIELDS))if(Object.hasOwn(raw,k)){
  if(!Number.isSafeInteger(raw[k])||raw[k]<min||raw[k]>max)throw new GameError("bad_rule");result[k]=raw[k];
 }
 for(const field of ["prices","rewards"])if(Object.hasOwn(raw,field)){
  if(!raw[field]||typeof raw[field]!=="object"||Array.isArray(raw[field]))throw new GameError("bad_rule");
  for(const k of Object.keys(result[field]))if(Object.hasOwn(raw[field],k)){
   const n=raw[field][k];if(!Number.isSafeInteger(n)||n<0||n>1000000)throw new GameError("bad_rule");result[field][k]=n;
  }
 }
 if(result.juvenileDays>result.matureDays||result.matureDays>result.humanDays||result.humanDays>result.awakeDays||result.humanBond>result.awakeBond||result.humanLevel>result.awakeLevel)throw new GameError("bad_rule");
 return result;
}
const clamp=(n,min=0,max=100)=>Math.max(min,Math.min(max,n));
export const day=now=>new Date(now+8*3600000).toISOString().slice(0,10);
export const month=now=>Number(day(now).slice(5,7));
export const level=xp=>1+Math.floor(Math.sqrt(Math.max(0,xp)/30));
export const stage=xp=>level(xp)>=10?"evolved":level(xp)>=5?"adult":"baby";
export class GameError extends Error{constructor(code,status=400){super(code);this.code=code;this.status=status;}}
const fail=(code,status)=>{throw new GameError(code,status);};
export function makePet(species,name,now,id=crypto.randomUUID(),rare=false){
 if(!SPECIES.includes(species))fail("bad_species");
 const n=String(name||"").normalize("NFKC").trim();
 if(n&&!/^[\p{L}\p{M}\p{N} _-]{1,20}$/u.test(n))fail("bad_name");
 return normalizeEvolution({id,species,name:n,xp:0,food:85,happy:80,clean:85,energy:85,health:100,updated:now,born:now,lastCare:0,activity:null,outfit:"",rare},now);
}
export function initState(now,r=DEFAULT_RULES){
 return {version:2,coins:Math.min(r.startCoins,r.maxCoins),items:{food:8,soap:4,toy:4,medicine:1,crystal:0},owned:[],decor:[],room:"garden",pets:[],active:"",public:false,
  stats:{care:0,explore:0,work:0,breed:0,visits:0,streak:0},achievements:[],daily:{date:day(now),actions:0,visits:[]},lastDaily:"",lastAction:0,lastRequest:""};
}
export function tickPet(p,now){
 const elapsed=Math.max(0,now-p.updated),ticks=Math.floor(elapsed/900000);
 if(ticks){
   const n=Math.min(ticks,1000);
   p.food=clamp(p.food-n*2);p.happy=clamp(p.happy-n);p.clean=clamp(p.clean-n);
   p.energy=clamp(p.energy-(p.activity?.type==="sleep"?0:n));
   p.health=clamp(p.health-(p.food<10||p.clean<10?Math.ceil(n/8):0),20);
   p.updated+=ticks*900000;
 }
 return p;
}
export function advance(s,now){
 if(s.daily.date!==day(now))s.daily={date:day(now),actions:0,visits:[]};
 s.version=2;s.items.crystal??=0;s.pets.forEach(p=>{normalizeEvolution(p,now);tickPet(p,now);});
 return s;
}
function active(s,id){const p=s.pets.find(p=>p.id===(id||s.active));if(!p)fail("no_pet");return p;}
function spend(s,n){if(s.coins<n)fail("no_coins");s.coins-=n;}
function consume(s,key){if(!(s.items[key]>0))fail("no_item");s.items[key]--;}
function addCoins(s,n,r){s.coins=clamp(s.coins+n,0,Math.max(r.maxCoins,s.coins));}
const xp=(p,x,r)=>{p.xp=clamp(p.xp+x,0,Math.max(r.maxXp,p.xp));};
function award(s,r){
 const conditions={first_pet:s.pets.length>0,level5:s.pets.some(p=>level(p.xp)>=5),care50:s.stats.care>=50,explore5:s.stats.explore>=5,
  work5:s.stats.work>=5,collector:s.pets.length>=3,breeder:s.stats.breed>=1,visitor:s.stats.visits>=10,streak7:s.stats.streak>=7};
 for(const [key,earned] of Object.entries(conditions))if(earned&&!s.achievements.includes(key)){s.achievements.push(key);addCoins(s,r.rewards[key],r);}
}
export function act(source,action,input,now,random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296,r=DEFAULT_RULES){
 const s=advance(structuredClone(source),now);
 if(r.dailyActions&&s.daily.actions>=r.dailyActions)fail("daily_limit",429);
 if(s.lastAction&&now-s.lastAction<r.actionMs)fail("slow",429);
 const pid=input.petId||s.active;
 let p,result=action;
 switch(action){
  case "adopt":{
   if(s.pets.length>=r.maxPets)fail("pet_limit");
   if(s.pets.length)spend(s,r.adoptCost);
   p=makePet(input.species,input.name,now);s.pets.push(p);s.active=p.id;break;
  }
  case "select":s.active=active(s,pid).id;break;
  case "rename":{
   p=active(s,pid);const name=String(input.name||"").normalize("NFKC").trim();
   if(!/^[\p{L}\p{M}\p{N} _-]{1,20}$/u.test(name))fail("bad_name");p.name=name;break;
  }
  case "daily":{
   const today=day(now);if(s.lastDaily===today)fail("already_daily");
   s.stats.streak=s.lastDaily===day(now-86400000)?s.stats.streak+1:1;s.lastDaily=today;
   addCoins(s,r.dailyCoins+Math.min(r.streakBonusMax,s.stats.streak*r.streakBonus),r);s.items.food=Math.min(Math.max(r.maxItems,s.items.food||0),(s.items.food||0)+r.dailyFood);
   break;
  }
  case "feed":case "wash":case "play":case "heal":{
   p=active(s,pid);if(p.activity)fail("busy");if(now-p.lastCare<r.careSeconds*1000)fail("care_wait");
   if(action==="feed"){if(p.food>=96)fail("full");consume(s,"food");p.food=clamp(p.food+r.feedGain+(p.route==="guardian"?r.guardianGain:0));}
   if(action==="wash"){if(p.clean>=96)fail("full");consume(s,"soap");p.clean=clamp(p.clean+r.washGain+(p.route==="guardian"?r.guardianGain:0));}
   if(action==="play"){if(p.energy<10)fail("low_energy");if(p.happy>=96)fail("full");consume(s,"toy");p.happy=clamp(p.happy+r.playGain+(p.route==="guardian"?r.guardianGain:0));p.energy=clamp(p.energy-8);}
   if(action==="heal"){if(p.health>=96)fail("full");consume(s,"medicine");p.health=clamp(p.health+r.healGain+(p.route==="guardian"?r.guardianGain:0));}
   p.lastCare=now;bondWith(p,action,r,now);s.stats.care++;xp(p,r.careXp,r);break;
  }
  case "talk":case "stroke":{
   p=active(s,pid);if(p.activity)fail("busy");if(p.lastInteract&&now-p.lastInteract<r.talkSeconds*1000)fail("talk_wait");
   bondWith(p,action,r,now);p.happy=clamp(p.happy+2);break;
  }
  case "evolve":{
   p=active(s,pid);if(p.activity)fail("busy");
   const g=growth(p,now,r,level(p.xp));
   if(!p.unlocked){if(!g.canHuman||!ROUTES.includes(input.route)||!g.routes.includes(input.route))fail("evolve_locked");p.unlocked=1;p.route=input.route;p.form="humanoid";}
   else if(p.unlocked===1){if(!g.canAwake||(s.items.crystal||0)<r.crystalCost)fail("awake_locked");s.items.crystal-=r.crystalCost;p.unlocked=2;if(random()<r.awakeningRareChance/100)p.rare=true;p.form="humanoid";}
   else if(g.canMyth&&(s.items.crystal||0)>=r.mythCrystals){
    s.items.crystal=(s.items.crystal||0)-r.mythCrystals;p.unlocked=3;p.regalia=true;p.form="humanoid";
   }else if(g.canSecret){p.unlocked=4;p.rare=true;p.regalia=true;p.form="humanoid";}
   else fail("evolve_locked");break;
  }
  case "regalia":{
   p=active(s,pid);if(p.unlocked<3||typeof input.enabled!=="boolean")fail("evolve_locked");
   p.regalia=input.enabled;break;
  }
  case "form":{
   p=active(s,pid);if(!p.unlocked||!FORMS.includes(input.form))fail("evolve_locked");p.form=input.form;break;
  }
  case "look":{
   p=active(s,pid);if(!p.unlocked||!LOOKS.includes(input.look))fail("evolve_locked");p.look=input.look;break;
  }
  case "sleep":case "work":case "explore":{
   p=active(s,pid);if(p.activity)fail("busy");
   if(action==="sleep"){p.activity={type:action,ends:now+r.sleepMinutes*60000};}
   else {
    if(p.energy<25||p.food<20||p.health<30)fail("low_energy");
    p.energy=clamp(p.energy-22);p.food=clamp(p.food-10);
    p.activity={type:action,ends:now+(action==="work"?r.workMinutes:r.exploreMinutes)*60000};
   }break;
  }
  case "claim":{
   p=active(s,pid);if(!p.activity||p.activity.ends>now)fail("not_ready");
   const type=p.activity.type;p.activity=null;
   if(type==="sleep"){p.energy=clamp(p.energy+r.sleepGain);p.health=clamp(p.health+r.sleepHealth);}
   if(type==="work"){s.stats.work++;addCoins(s,r.workCoins+Math.min(r.workLevelBonus,level(p.xp)),r);xp(p,r.workXp,r);}
   if(type==="explore"){p.interactions.explore=Math.min(1000000000,p.interactions.explore+1);s.stats.explore++;addCoins(s,r.exploreCoins+Math.floor(random()*(r.exploreBonus+1))+(p.route==="wanderer"?r.wandererCoins:0),r);xp(p,r.exploreXp,r);if(random()<r.exploreFoodChance/100)s.items.food=Math.min(Math.max(r.maxItems,s.items.food||0),(s.items.food||0)+r.exploreFood);if(random()<r.crystalChance/100)s.items.crystal=Math.min(Math.max(r.maxItems,s.items.crystal||0),(s.items.crystal||0)+1);}
   result="claim_"+type;break;
  }
  case "buy":{
   const key=input.item,item=CATALOG[key];if(!Object.hasOwn(CATALOG,key)||!item)fail("bad_item");
   if(item.months&&!item.months.includes(month(now)))fail("seasonal");
   if(item.kind!=="consumable"&&s.owned.includes(key))fail("owned");
   if(item.kind==="consumable"&&(s.items[key]||0)+item.amount>r.maxItems)fail("inventory_full");
   spend(s,r.prices[key]);
   if(item.kind==="consumable")s.items[key]=(s.items[key]||0)+item.amount;
   else s.owned.push(key);
   break;
  }
  case "equip":{
   p=active(s,pid);const key=input.item||"";
   if(key&&(!s.owned.includes(key)||CATALOG[key]?.kind!=="outfit"))fail("bad_item");
   p.outfit=key;break;
  }
  case "decorate":{
   const key=input.item;if(!s.owned.includes(key)||CATALOG[key]?.kind!=="decor")fail("bad_item");
   if(s.decor.includes(key))s.decor=s.decor.filter(x=>x!==key);else s.decor.push(key);break;
  }
  case "room":{
   if(!["garden","moon","cozy"].includes(input.room))fail("bad_room");s.room=input.room;break;
  }
  case "breed":{
   const a=active(s,pid),b=active(s,input.second);
   if(a.id===b.id||a.activity||b.activity||level(a.xp)<r.breedLevel||level(b.xp)<r.breedLevel||a.health<r.breedHealth||b.health<r.breedHealth||a.energy<Math.max(r.breedEnergy,r.breedEnergyCost)||b.energy<Math.max(r.breedEnergy,r.breedEnergyCost))fail("breed_rules");
   if(s.pets.length>=r.maxPets)fail("pet_limit");
   spend(s,r.breedCost);a.energy-=r.breedEnergyCost;b.energy-=r.breedEnergyCost;
   const baby=makePet(random()<.5?a.species:b.species,"",now,crypto.randomUUID(),random()<r.rareChance/100);
   inherited(a,b,baby,random,r);s.pets.push(baby);s.active=baby.id;s.stats.breed++;break;
  }
  case "public":s.public=input.enabled===true;break;
  case "visit":{
   // API checks target exists and has voluntarily enabled public visits.
   const target=input.target;
   if(typeof target!=="string"||s.daily.visits.includes(target)||s.daily.visits.length>=10000||(r.visitsDaily&&s.daily.visits.length>=r.visitsDaily))fail("visit_limit");
   s.daily.visits.push(target);s.stats.visits++;addCoins(s,r.visitCoins,r);break;
  }
  default:fail("bad_action");
 }
 s.lastAction=now;s.daily.actions++;award(s,r);return {state:s,result};
}
export function score(s){return s.pets.reduce((total,p)=>total+p.xp,0)+s.achievements.length*30;}
export function safeState(s,now,r=DEFAULT_RULES){const copy=advance(structuredClone(s),now);delete copy.lastRequest;delete copy.lastAction;for(const p of copy.pets)p.growth=growth(p,now,r,level(p.xp));return copy;}
export function publicState(s,now,r=DEFAULT_RULES){const p=advance(structuredClone(s),now);return {pets:p.pets.map(({id,species,name,xp,rare,outfit,trait,palette,look,form,route,unlocked,regalia,generation,born,interactions,bond})=>({id,species,name,xp,rare,outfit,trait,palette,look,form,route,unlocked,regalia,generation,growth:{stage:growth({born,unlocked,interactions,bond},now,r,level(xp)).stage}})),active:p.active,room:p.room,decor:p.decor,score:score(p)};}
