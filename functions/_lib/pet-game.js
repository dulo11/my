// Original pet simulation. Server authority; no client-supplied balances or rewards.
export const SPECIES=["cat","dog","rabbit","fox","penguin","dragon"];
export const CATALOG={
 food:{price:5,kind:"consumable",amount:3},
 soap:{price:6,kind:"consumable",amount:3},
 toy:{price:8,kind:"consumable",amount:3},
 medicine:{price:12,kind:"consumable",amount:2},
 bow:{price:35,kind:"outfit"}, crown:{price:100,kind:"outfit"}, scarf:{price:45,kind:"outfit"},
 plant:{price:25,kind:"decor"}, lamp:{price:40,kind:"decor"}, rug:{price:60,kind:"decor"},
 moon:{price:80,kind:"decor"}, lantern:{price:50,kind:"decor",months:[1,2,9,10]}, snow:{price:40,kind:"outfit",months:[12,1,2]}
};
export const ACHIEVEMENTS={first_pet:10,level5:30,care50:40,explore5:30,work5:30,collector:50,breeder:50,visitor:30,streak7:50};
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
 return {id,species,name:n,xp:0,food:85,happy:80,clean:85,energy:85,health:100,updated:now,lastCare:0,activity:null,outfit:"",rare};
}
export function initState(now){
 return {version:1,coins:100,items:{food:8,soap:4,toy:4,medicine:1},owned:[],decor:[],room:"garden",pets:[],active:"",public:false,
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
 s.pets.forEach(p=>tickPet(p,now));
 return s;
}
function active(s,id){const p=s.pets.find(p=>p.id===(id||s.active));if(!p)fail("no_pet");return p;}
function spend(s,n){if(s.coins<n)fail("no_coins");s.coins-=n;}
function consume(s,key){if(!(s.items[key]>0))fail("no_item");s.items[key]--;}
function addCoins(s,n){s.coins=clamp(s.coins+n,0,100000);}
const xp=(p,x)=>{p.xp=clamp(p.xp+x,0,1000000);};
function award(s){
 const conditions={first_pet:s.pets.length>0,level5:s.pets.some(p=>level(p.xp)>=5),care50:s.stats.care>=50,explore5:s.stats.explore>=5,
  work5:s.stats.work>=5,collector:s.pets.length>=3,breeder:s.stats.breed>=1,visitor:s.stats.visits>=10,streak7:s.stats.streak>=7};
 for(const [key,earned] of Object.entries(conditions))if(earned&&!s.achievements.includes(key)){s.achievements.push(key);addCoins(s,ACHIEVEMENTS[key]);}
}
export function act(source,action,input,now,random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296){
 const s=advance(structuredClone(source),now);
 if(s.daily.actions>=100)fail("daily_limit",429);
 if(s.lastAction&&now-s.lastAction<1200)fail("slow",429);
 const pid=input.petId||s.active;
 let p,result=action;
 switch(action){
  case "adopt":{
   if(s.pets.length>=6)fail("pet_limit");
   if(s.pets.length)spend(s,80);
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
   addCoins(s,30+Math.min(20,s.stats.streak*2));s.items.food=Math.min(999,(s.items.food||0)+2);
   break;
  }
  case "feed":case "wash":case "play":case "heal":{
   p=active(s,pid);if(p.activity)fail("busy");if(now-p.lastCare<20000)fail("care_wait");
   if(action==="feed"){if(p.food>=96)fail("full");consume(s,"food");p.food=clamp(p.food+30);}
   if(action==="wash"){if(p.clean>=96)fail("full");consume(s,"soap");p.clean=clamp(p.clean+35);}
   if(action==="play"){if(p.energy<10)fail("low_energy");if(p.happy>=96)fail("full");consume(s,"toy");p.happy=clamp(p.happy+30);p.energy=clamp(p.energy-8);}
   if(action==="heal"){if(p.health>=96)fail("full");consume(s,"medicine");p.health=clamp(p.health+35);}
   p.lastCare=now;s.stats.care++;xp(p,8);break;
  }
  case "sleep":case "work":case "explore":{
   p=active(s,pid);if(p.activity)fail("busy");
   if(action==="sleep"){p.activity={type:action,ends:now+5*60000};}
   else {
    if(p.energy<25||p.food<20||p.health<30)fail("low_energy");
    p.energy=clamp(p.energy-22);p.food=clamp(p.food-10);
    p.activity={type:action,ends:now+(action==="work"?10:15)*60000};
   }break;
  }
  case "claim":{
   p=active(s,pid);if(!p.activity||p.activity.ends>now)fail("not_ready");
   const type=p.activity.type;p.activity=null;
   if(type==="sleep"){p.energy=clamp(p.energy+55);p.health=clamp(p.health+8);}
   if(type==="work"){s.stats.work++;addCoins(s,16+Math.min(14,level(p.xp)));xp(p,14);}
   if(type==="explore"){s.stats.explore++;addCoins(s,12+Math.floor(random()*24));xp(p,20);if(random()<.45)s.items.food=Math.min(999,(s.items.food||0)+2);}
   result="claim_"+type;break;
  }
  case "buy":{
   const key=input.item,item=CATALOG[key];if(!Object.hasOwn(CATALOG,key)||!item)fail("bad_item");
   if(item.months&&!item.months.includes(month(now)))fail("seasonal");
   if(item.kind!=="consumable"&&s.owned.includes(key))fail("owned");
   if(item.kind==="consumable"&&(s.items[key]||0)+item.amount>999)fail("inventory_full");
   spend(s,item.price);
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
   if(a.id===b.id||a.activity||b.activity||level(a.xp)<5||level(b.xp)<5||a.health<60||b.health<60||a.energy<35||b.energy<35)fail("breed_rules");
   if(s.pets.length>=6)fail("pet_limit");
   spend(s,100);a.energy-=30;b.energy-=30;
   const baby=makePet(random()<.5?a.species:b.species,"",now,crypto.randomUUID(),random()<.12);
   s.pets.push(baby);s.active=baby.id;s.stats.breed++;break;
  }
  case "public":s.public=input.enabled===true;break;
  case "visit":{
   // API checks target exists and has voluntarily enabled public visits.
   const target=input.target;
   if(typeof target!=="string"||s.daily.visits.includes(target)||s.daily.visits.length>=5)fail("visit_limit");
   s.daily.visits.push(target);s.stats.visits++;addCoins(s,3);break;
  }
  default:fail("bad_action");
 }
 s.lastAction=now;s.daily.actions++;award(s);return {state:s,result};
}
export function score(s){return s.pets.reduce((total,p)=>total+p.xp,0)+s.achievements.length*30;}
export function safeState(s,now){const copy=advance(structuredClone(s),now);delete copy.lastRequest;delete copy.lastAction;return copy;}
export function publicState(s,now){const p=advance(structuredClone(s),now);return {pets:p.pets.map(({id,species,name,xp,rare,outfit})=>({id,species,name,xp,rare,outfit})),active:p.active,room:p.room,decor:p.decor,score:score(p)};}
