import {renderMotion} from "./yun-pet-motion.js?v=13";
import {translate,locales} from "./yun-pets-i18n.js?v=8";
import {paintForm,localDaylight} from "./yun-pet-forms.js?v=8";
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
const species=["cat","dog","rabbit","fox","penguin","dragon"];
const items={food:[5,3,"🍖"],soap:[6,3,"🧼"],toy:[8,3,"🧸"],medicine:[12,2,"💊"],crystal:[120,1,"💎"],bow:[35,0,"🎀"],crown:[100,0,"👑"],scarf:[45,0,"🧣"],plant:[25,0,"🪴"],lamp:[40,0,"🪔"],rug:[60,0,"🧶"],moon:[80,0,"🌙"],lantern:[50,0,"🏮",[1,2,9,10]],snow:[40,0,"❄️",[12,1,2]]};
const outfits=["bow","crown","scarf","snow"],decor=["plant","lamp","rug","moon","lantern"];
const ach={first_pet:10,level5:30,care50:40,explore5:30,work5:30,collector:50,breeder:50,visitor:30,streak7:50};
const actions={feed:"🍖",wash:"🫧",play:"🎾",heal:"💊",talk:"💬",stroke:"🖐️",sleep:"💤",work:"🧺",explore:"🧭"};
const meterColors={food:"#e6a978",happy:"#d68fb9",clean:"#79becf",energy:"#e6ca74",health:"#83c6a9"};
let lang=localStorage.getItem("yun-pet-language")||navigator.language.toLowerCase().split("-")[0];if(!locales.includes(lang))lang="en";
let ruleFields={},adminPage=1,adminMore=false,adminProfile=null;
let data={enabled:true,state:null,user:null,shared:null,admin:false},tab="home",selectedSpecies="cat",visiting=null,rank=[],adminRows=[],pending=false,stateReady=false;
const t=k=>translate(lang,k),level=x=>1+Math.floor(Math.sqrt(Math.max(0,x||0)/30)),stage=x=>level(x)>=10?"evolved":level(x)>=5?"adult":"baby";
const rules=()=>data.rules||{maxPets:6,visitsDaily:5,adoptCost:80,breedCost:100,breedLevel:5,breedHealth:60,breedEnergy:35,sharedDaily:1,prices:{},rewards:{}};
const pet=()=>data.state?.pets.find(p=>p.id===data.state.active);
const name=p=>p?.name||t(p?.species||"fox");
const el=(tag,cls,content)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=content;return n;};
const button=(label,fn,disabled=false,cls="")=>{const b=el("button",cls,label);b.type="button";b.disabled=disabled;b.onclick=fn;return b;};
function paint(container,p){paintForm(container,p,t,items);}
function displayStage(p){return t("g"+(p?.growth?.stage??0));}
function formName(p){return p?.unlocked>=3?t(p.species)+" · "+displayStage(p):p?.unlocked===2?t(p.species+"_awake"):p?.unlocked?t(p.species+"_"+p.look):t(p.species);}
function drawEvolution(p){
 $("evolution-panel").hidden=!p;if(!p)return;const g=p.growth||{age:0,stage:0,routes:[],counts:{}},r=rules();
 $("growth-track").replaceChildren(...Array.from({length:7},(_,i)=>el("span",(i<=g.stage?"done ":"")+(i===g.stage?"here":""),t("g"+i))));
 $("growth-info").textContent=t("age_days")+" "+g.age+" · "+t("bond")+" "+p.bond+"/100 · "+t("personality")+" "+t(p.trait)+" · "+t("generation")+" "+p.generation+" · "+formName(p)+(p.route?" · "+t(p.route):"");
 $("pet-dialogue").textContent=t("dialog_"+p.trait);
 const a=$("evolution-actions"),desc=$("evolution-requirements");a.replaceChildren();
 if(!p.unlocked){
  const routes=["guardian","dreamer","wanderer"];
  for(const k of routes)a.append(button(t(k)+" · "+(g.counts?.[k]||0)+"/"+r.routeActions,()=>act("evolve",{route:k}),!g.canHuman||!g.routes.includes(k)||!!p.activity));
  desc.textContent=t("requirements")+": "+t("age_days")+" ≥"+r.humanDays+" · "+t("level")+" ≥"+r.humanLevel+" · "+t("bond")+" ≥"+r.humanBond+" · "+routes.map(k=>t(k+"_desc")).join(" / ");
 }else{
  for(const k of ["beast","humanoid"])a.append(button((p.form===k?"✓ ":"")+t(k),()=>act("form",{form:k}),p.form===k));
  for(const k of ["feminine","masculine"])a.append(button((p.look===k?"✓ ":"")+t(k),()=>act("look",{look:k}),p.look===k));
  if(p.unlocked===1){const count=data.state?.items.crystal||0;a.append(button("✨ "+t("awaken"),()=>act("evolve"),!g.canAwake||count<r.crystalCost||!!p.activity));desc.textContent=t("requirements")+": "+t("age_days")+" ≥"+r.awakeDays+" · "+t("level")+" ≥"+r.awakeLevel+" · "+t("bond")+" ≥"+r.awakeBond+" · "+t("crystal")+" "+count+"/"+r.crystalCost;}
  else if(p.unlocked===2){
   const count=data.state?.items.crystal||0;
   a.append(button("✧ "+t("g5"),()=>act("evolve"),!g.canMyth||count<r.mythCrystals||!!p.activity));
   desc.textContent=[t("age_days")+" ≥"+r.mythDays,t("level")+" ≥"+r.mythLevel,t("bond")+" ≥"+r.mythBond,t("crystal")+" "+count+"/"+r.mythCrystals].join(" · ");
  }else{
   a.append(button(t(p.regalia?"ordinary":"regalia"),()=>act("regalia",{enabled:!p.regalia})));
   if(p.unlocked===3){
    desc.textContent=["guardian","dreamer","wanderer"].map(k=>t(k+"_desc")+" "+g.counts[k]+"/"+r.secretCount).join(" · ");
    a.append(button("✦ "+t("g6"),()=>act("evolve"),!g.canSecret||!!p.activity));
   }else desc.textContent=formName(p);
  }
  desc.textContent+=" · "+t(p.route+"_passive")+" +"+({guardian:r.guardianGain,dreamer:r.dreamerBond,wanderer:r.wandererCoins}[p.route]||0);
 }
}
function info(container,p,extra=""){
 container.replaceChildren();if(!p){container.append(el("span","muted",t("empty")));return;}
 container.append(el("span","",name(p)+(p.rare?" ✨":"")),el("small","",t("level")+" "+level(p.xp)+" · "+displayStage(p)+(extra?" · "+extra:"")));
}
function bars(container,p,keys=Object.keys(meterColors)){
 container.replaceChildren();if(!p)return;
 for(const k of keys){const row=el("div","meter"),meter=el("progress");meter.max=100;meter.value=p[k];meter.style.setProperty("--meter",meterColors[k]);meter.setAttribute("aria-label",t(k));row.append(el("span","",t(k)),meter,el("span","",p[k]+"%"));container.append(row);}
}
function drawRoom(id,decorId,petId,state,p){$(id).className="room "+(["garden","moon","cozy"].includes(state?.room)?state.room:"garden")+" daylight-"+localDaylight();$(decorId).replaceChildren(...(state?.decor||[]).filter(k=>decor.includes(k)).map(k=>el("span","",items[k][2])));paint($(petId),p);}
function message(k,error=false){const txt=t(k)+(["pet_limit","care_wait","visit_limit","daily_limit","shared_daily"].includes(k)?" ("+({pet_limit:rules().maxPets,care_wait:rules().careSeconds,visit_limit:rules().visitsDaily,daily_limit:rules().dailyActions,shared_daily:rules().sharedDaily}[k]??"")+")":"");$("notice").textContent=txt;$("notice").classList.toggle("error",error);const d=document.querySelector("dialog[open]");if(d){let p=d.querySelector(".dialog-status");if(!p){p=el("p","dialog-status");d.querySelector("form").append(p);}p.textContent=error?txt:"";}}
function open(id){const d=$(id);d.querySelector(".dialog-status")?.remove();if(!d.open)d.showModal();}
async function api(action,body,extra=""){const res=await fetch("/api/pets?action="+encodeURIComponent(action)+extra,{credentials:"same-origin",cache:"no-store",...(body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})});let j;try{j=await res.json();}catch{throw Error("unavailable");}if(!res.ok)throw Error(j.error||"unavailable");return j;}
let queuedAuth=null;
async function run(fn,authRequest=false){
 if(pending){if(authRequest&&!queuedAuth)queuedAuth=fn;return}
 pending=true;try{await fn();}catch(e){message(e.message||"unavailable",true);}finally{
  pending=false;
  if(queuedAuth){const next=queuedAuth;queuedAuth=null;await run(next)}
 }}
async function refresh(){data=await api("state");stateReady=true;if(data.user&&$("auth-dialog").open)$("auth-dialog").close();render();if(!data.enabled)message("disabled",true);}
function requireLogin(){if(!stateReady){run(refresh);return false;}if(!data.user){open("auth-dialog");return false;}return true;}
function act(kind,more={},after){if(!requireLogin())return;return run(async()=>{const j=await api("act",{kind,requestId:crypto.randomUUID(),petId:data.state?.active,...more});data.state=j.state;render();if(after)after();message("success");});}
function adoption(){if(!requireLogin())return;selectedSpecies="cat";$("pet-name").value="";drawSpecies();open("adopt-dialog");}
function drawSpecies(){$("species-list").replaceChildren();for(const k of species){const b=button("",()=>{selectedSpecies=k;drawSpecies();},false,k===selectedSpecies?"selected":"");const mini=el("div","mini-pet");paint(mini,{species:k});b.append(mini,el("span","",t(k)));$("species-list").append(b);}}
function activity(){const p=pet(),node=$("activity");node.replaceChildren();if(!p?.activity)return;const secs=Math.max(0,Math.ceil((p.activity.ends-Date.now())/1000));node.append(el("span","",t(p.activity.type)+" · "+Math.floor(secs/60)+":"+String(secs%60).padStart(2,"0")+" "),button(t("claim"),()=>act("claim"),secs>0));}
function drawHome(){
 const s=data.state,p=pet();drawRoom("room-scene","room-decor","active-pet",s,p);renderMotion(p,lang);
 $("pet-state").textContent=p?displayStage(p):t("first");$("rename").disabled=!p;
 info($("pet-info"),p);bars($("bars"),p);drawEvolution(p);$("care-actions").replaceChildren();for(const [k,v] of Object.entries(actions)){const b=button("",()=>act(k),!p||!!p.activity);b.append(el("span","",v),document.createTextNode(t(k)));$("care-actions").append(b);}activity();
 $("pet-list").replaceChildren();for(const p of s?.pets||[]){const row=el("div","pet-list-item"),mini=el("div","mini-pet");paint(mini,p);const n=el("div");n.append(el("b","",name(p)),el("div","muted",t("level")+" "+level(p.xp)+" · "+displayStage(p)));row.append(mini,n,button(p.id===s.active?"✓":t("select"),()=>act("select",{petId:p.id}),p.id===s.active));$("pet-list").append(row);}
 $("breed").disabled=(s?.pets.length||0)<2;
 $("inventory").replaceChildren(...Object.entries(s?.items||{}).map(([k,v])=>el("span","",(items[k]?.[2]||"")+" "+t(k==="food"?"item_food":k)+" ×"+v)));
 $("themes").replaceChildren(...["garden","cozy","moon"].map(k=>button((s?.room===k?"✓ ":"")+t(k==="moon"?"moonroom":k),()=>act("room",{room:k}),!s)));
 $("decorations").replaceChildren(...decor.filter(k=>s?.owned.includes(k)).map(k=>button((s.decor.includes(k)?"✓ ":"")+items[k][2]+" "+t(k),()=>act("decorate",{item:k}))));
 $("outfits").replaceChildren(...["",...outfits.filter(k=>s?.owned.includes(k))].map(k=>button((p?.outfit===k?"✓ ":"")+(k?items[k][2]+" "+t(k):t("none")),()=>act("equip",{item:k}),!p)));
}
function drawShop(){const s=data.state,m=new Date(Date.now()+8*3600000).getUTCMonth()+1;const list=$("shop-list");list.replaceChildren();for(const [k,[price,qty,ico,months]] of Object.entries(items)){const owned=s?.owned.includes(k),off=months&&!months.includes(m);const c=el("article");c.append(el("span","ico",ico),el("b","",t(k==="food"?"item_food":k)),el("small","muted",(rules().prices?.[k]??price)+" "+t("coins")+(qty?" · ×"+qty:"")+(months?" · "+t("seasonal"):"")),button(t(owned?"owned":off?"seasonal":"buy"),()=>act("buy",{item:k}),owned||off||!s));list.append(c);}}
function drawShared(){const p=data.shared;paint($("shared-pet"),p);info($("shared-info"),p,p?t("cares")+" "+p.cares+" · "+t("age_days")+" "+(p.growth?.age??0):"");bars($("shared-bars"),p,["food","happy","clean","energy"]);$("shared-actions").replaceChildren();for(const k of ["feed","wash","play","sleep"]){const b=button("",()=>{if(requireLogin())run(async()=>{data.shared=(await api("shared",{kind:k})).shared;drawShared();message("success");});},!p||!data.enabled);b.append(el("span","",actions[k]),document.createTextNode(t(k)));$("shared-actions").append(b);}}
function drawRank(){$("ranking").replaceChildren();for(const [i,p] of rank.entries()){const r=el("div","rank-row");r.append(el("span","",String(i+1)),el("b","",p.name),el("small","",p.score+" "+t("score")),button(t("visit"),()=>run(async()=>{visiting=await api("visit",null,"&id="+encodeURIComponent(p.id));drawRank();})));$("ranking").append(r);}if(!rank.length)$("ranking").append(el("p","muted",t("empty")));$("public").checked=!!data.state?.public;$("public").disabled=!data.state;
 const v=visiting,p=v?.pets.find(p=>p.id===v.active);drawRoom("visit-room","visit-decor","visit-pet",v,p);info($("visit-info"),p,v?.name);$("visit-reward").disabled=!v||!data.state||data.user?.id===v.id||data.state.daily.visits.includes(v.id)||(rules().visitsDaily>0&&data.state.daily.visits.length>=rules().visitsDaily);}
async function loadRank(){rank=(await api("rank")).items;drawRank();}
function drawGallery(){const stage=Number($("gallery-stage").value),look=$("gallery-look").value,list=$("gallery-list");list.replaceChildren();for(const [i,k] of species.entries()){const p={species:k,palette:["lavender","amber","snow","rose","midnight","mint"][i],look,form:stage>=3?"humanoid":"beast",unlocked:stage>=3?stage-2:0,route:["dreamer","guardian","wanderer"][i%3],growth:{stage},xp:0,rare:stage>=4};const card=el("article"),scene=el("div","gallery-portrait");paint(scene,p);card.append(scene,el("b","",formName(p)),el("span","muted",displayStage(p)));list.append(card);}}
$("gallery-stage").onchange=$("gallery-look").onchange=drawGallery;
function drawAchievements(){$("achievement-list").replaceChildren();for(const [k,val] of Object.entries(ach)){const a=el("article"),earned=data.state?.achievements.includes(k);a.append(el("span","ico",earned?"🏆":"🔒"),el("b","",t(k)),el("span","muted",t(earned?"unlocked":"locked")+" · +"+(rules().rewards?.[k]??val)+" "+t("coins")));$("achievement-list").append(a);}}
const ruleLabels={mythDays:"神话天数",mythLevel:"神话等级",mythBond:"神话亲密度",mythCrystals:"神话消耗结晶",secretCount:"隐藏形态各路线次数",juvenileDays:"成长期天数",matureDays:"成熟期天数",humanDays:"化形天数",awakeDays:"觉醒天数",humanLevel:"化形等级",awakeLevel:"觉醒等级",humanBond:"化形亲密度",awakeBond:"觉醒亲密度",bondCare:"照顾增加亲密度",bondTalk:"互动增加亲密度",talkSeconds:"互动冷却（秒）",routeActions:"进化路线互动次数",crystalCost:"觉醒消耗结晶",crystalChance:"探险结晶概率%",mutationChance:"后代变异概率%",awakeningRareChance:"觉醒稀有概率%",rareParentChance:"单稀有亲本继承概率%",rareTwoParentsChance:"双稀有亲本继承概率%",traitBonus:"性格偏好亲密度加成",guardianGain:"守护系照顾恢复加成",dreamerBond:"星梦系互动亲密度加成",wandererCoins:"旅者系探险金币加成",maxPets:"宠物数量上限",maxCoins:"金币上限",maxXp:"经验上限",maxItems:"单种库存上限",dailyActions:"每日操作（0不限）",actionMs:"操作间隔（毫秒）",careSeconds:"照顾间隔（秒）",visitsDaily:"每日拜访（0不限）",adoptCost:"再次领养价格",breedCost:"繁育价格",startCoins:"新人金币",dailyCoins:"签到金币",streakBonus:"连续签到每日加成",streakBonusMax:"签到加成上限",dailyFood:"签到粮食",careXp:"照顾经验",sleepMinutes:"睡觉分钟",workMinutes:"打工分钟",exploreMinutes:"探险分钟",workCoins:"打工基础金币",workLevelBonus:"打工等级加成上限",workXp:"打工经验",exploreCoins:"探险基础金币",exploreBonus:"探险随机金币上限",exploreXp:"探险经验",exploreFoodChance:"探险食物概率%",exploreFood:"探险食物数量",visitCoins:"拜访金币",rareChance:"稀有概率%",sharedDaily:"共同照顾次数（0不限）",sharedXp:"共同照顾经验",rankSize:"排行榜数量",breedLevel:"繁育等级",breedHealth:"繁育健康",breedEnergy:"繁育体力",breedEnergyCost:"繁育体力消耗",feedGain:"喂食恢复",washGain:"洗澡恢复",playGain:"玩耍恢复",healGain:"治疗恢复",sleepGain:"睡觉体力恢复",sleepHealth:"睡觉健康恢复"};
function numeric(parent,key,label,value,min,max){const l=el("label","",label);const n=el("input");n.type="number";n.min=min;n.max=max;n.step=1;n.required=true;n.value=value;n.dataset.key=key;l.append(n);parent.append(l);return n;}
function drawRules(){const holder=$("pet-rule-fields");holder.replaceChildren();for(const [k,[v,min,max]] of Object.entries(ruleFields))numeric(holder,k,ruleLabels[k]||k,rules()[k]??v,min,max);for(const field of ["prices","rewards"]){const group=el("div","rule-group");group.append(el("h3","",field==="prices"?"商店价格":"成就奖励"));for(const [k,v] of Object.entries(rules()[field]||{}))numeric(group,field+"."+k,t(k==="food"?"item_food":k),v,0,1000000);holder.append(group);}}
function drawAdmin(){$("game-enabled").checked=data.enabled;$("admin-list").replaceChildren();for(const p of adminRows){const r=el("div","rank-row");r.append(el("b","",p.display_name),el("small","",String(p.score)),button("编辑",()=>run(()=>loadProfile(p.user_id))),button(t(p.hidden?"show":"hide"),()=>run(async()=>{await api("admin",{kind:"hide",id:p.user_id,hidden:!p.hidden});await loadAdmin();})));$("admin-list").append(r);} $("admin-prev").disabled=adminPage===1;$("admin-next").disabled=!adminMore;$("admin-page").textContent=adminPage; }
async function loadAdmin(){const a=await api("admin",null,"&page="+adminPage+"&q="+encodeURIComponent($("admin-search").value));adminRows=a.items;adminMore=a.hasMore;data.enabled=a.enabled;data.rules=a.rules;data.shared=a.shared;ruleFields=a.ruleFields;drawAdmin();drawRules();const holder=$("shared-fields");holder.replaceChildren();for(const k of ["food","happy","clean","energy","xp","cares"])numeric(holder,k,t(k),a.shared[k],0,["xp","cares"].includes(k)?1000000000:100);}
async function loadProfile(id){adminProfile=await api("admin-profile",null,"&id="+encodeURIComponent(id));showProfile(adminProfile.state);open("admin-profile-dialog");}
function profileInput(group,key,label,value,options){const l=el("label","",label);const n=el(options?"select":"input");if(options){for(const [k,caption] of options){const o=el("option","",caption);o.value=k;n.append(o);}}else{n.type=typeof value==="boolean"?"checkbox":"text";if(n.type==="checkbox")n.checked=value;else n.maxLength=20;}n.value=typeof value==="boolean"?"1":value;n.dataset.key=key;l.append(n);group.append(l);}
function showProfile(s){$("admin-profile-json").value=JSON.stringify(s,null,2);const fields=$("profile-fields");fields.replaceChildren();numeric(fields,"coins","金币",s.coins,0,1000000000);for(const [key,value] of Object.entries(s.items))numeric(fields,"items."+key,t(key==="food"?"item_food":key),value,0,1000000);
 for(const [i,p] of s.pets.entries()){const group=el("fieldset");group.append(el("legend","",name(p)));profileInput(group,"pets."+i+".name","名称",p.name);profileInput(group,"pets."+i+".species","品种",p.species,species.map(k=>[k,t(k)]));profileInput(group,"pets."+i+".rare","稀有",p.rare);profileInput(group,"pets."+i+".regalia","神话礼装",p.unlocked<3||p.regalia!==false);
 numeric(group,"pets."+i+".born","出生时间戳（毫秒）",p.born??Date.now(),0,Date.now());numeric(group,"pets."+i+".bond","亲密度",p.bond??0,0,100);numeric(group,"pets."+i+".unlocked","进化（0 未解锁 / 1 化形 / 2 觉醒 / 3 神话 / 4 隐藏）",p.unlocked??0,0,4);
 profileInput(group,"pets."+i+".trait","性格",p.trait||"gentle",["gentle","lively","shy","proud","lazy"].map(k=>[k,t(k)]));profileInput(group,"pets."+i+".palette","毛色",p.palette||"amber",["amber","snow","lavender","mint","rose","midnight"].map((k,i)=>[k,["琥珀","雪白","薰衣草","薄荷","玫瑰","午夜"][i]]));profileInput(group,"pets."+i+".look","化形外观",p.look||"feminine",["feminine","masculine"].map(k=>[k,t(k)]));profileInput(group,"pets."+i+".route","进化路线",p.route||"",[["","未解锁"],...["guardian","dreamer","wanderer"].map(k=>[k,t(k)])]);profileInput(group,"pets."+i+".form","当前形态",p.form||"beast",["beast","humanoid"].map(k=>[k,t(k)]));profileInput(group,"pets."+i+".outfit","服饰",p.outfit,[["",t("none")],...outfits.filter(k=>s.owned.includes(k)).map(k=>[k,t(k)])]);group.append(button("移除宠物",()=>{if(!confirm("移除此宠物？保存后生效。"))return;const v=applyProfileFields();v.pets.splice(i,1);if(v.active===p.id)v.active=v.pets[0]?.id||"";showProfile(v);}));for(const k of ["xp","food","happy","clean","energy","health"])numeric(group,"pets."+i+"."+k,k==="xp"?"经验":t(k),p[k],0,k==="xp"?1000000000:100);fields.append(group);}
 const grants=el("fieldset");grants.append(el("legend","","服装与装饰"));for(const k of [...outfits,...decor]){const l=el("label","",t(k));const n=el("input");n.type="checkbox";n.checked=s.owned.includes(k);n.dataset.owned=k;l.append(n);grants.append(l);}fields.append(grants);
}
function applyProfileFields(){const s=JSON.parse($("admin-profile-json").value);for(const e of $("profile-fields").querySelectorAll("[data-key]")){const parts=e.dataset.key.split(".");let obj=s;for(const k of parts.slice(0,-1)){if(!obj?.[k]){obj=null;break;}obj=obj[k];}if(obj)obj[parts.at(-1)]=e.type==="checkbox"?e.checked:e.type==="number"?Number(e.value):e.value;}s.owned=[...$("profile-fields").querySelectorAll("[data-owned]:checked")].map(n=>n.dataset.owned);s.decor=s.decor.filter(k=>s.owned.includes(k));for(const p of s.pets)if(p.outfit&&!s.owned.includes(p.outfit))p.outfit="";return s;}
function downloadJson(value,filename){const u=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function render(){
 document.documentElement.lang=lang==="zh"?"zh-CN":lang;all("[data-i]").forEach(n=>n.textContent=t(n.dataset.i));$("language").value=lang;
 const r=rules(); for(const e of all('[data-i="adoptRule"]'))e.textContent=t("adopt")+" · "+t("coins")+" "+r.adoptCost+" · "+t("pets")+" "+r.maxPets;for(const e of all('[data-i="breedRule"]'))e.textContent=t("breed")+" · "+t("level")+" ≥"+r.breedLevel+" · "+t("health")+" ≥"+r.breedHealth+" · "+t("energy")+" ≥"+r.breedEnergy+" · "+r.breedCost+" "+t("coins");for(const e of all('[data-i="visitRule"]'))e.textContent=t("visitReward")+" / "+(r.visitsDaily||"∞");for(const e of all('[data-i="sharedTip"]'))e.textContent=t("shared")+" · "+(r.sharedDaily||"∞")+" / "+t("daily");
 $("admin-login").textContent=data.admin?t("admin"):t("adminLogin");$("admin-signout").hidden=!data.admin;$("root-submit").disabled=!data.rootConfigured;$("root-status").textContent=t(data.rootConfigured?"rootReady":"root_unconfigured");$("account").textContent=data.user?.adminOwner?(data.adminAuth==="root"?"Root":t("admin")):data.user?data.user.name+" · "+t("logout"):t("login");$("coins").textContent=data.state?.coins??"—";$("pet-count").textContent=(data.state?.pets.length??0)+"/"+rules().maxPets;$("streak").textContent=data.state?.stats.streak??"—";$("admin-tab").hidden=!data.admin;if(!data.admin){adminRows=[];adminProfile=null;$("audit-list").replaceChildren();$("pet-backup-status").textContent="";if($("admin-profile-dialog").open)$("admin-profile-dialog").close();$("admin-profile-json").value="";$("profile-fields").replaceChildren();if(tab==="admin")selectTab("home");}
 paint($("hero-pet"),pet()||{species:"fox"});drawHome();drawShop();drawShared();drawRank();drawAchievements();drawGallery();drawAdmin();drawSpecies();
}
function selectTab(k){if(k==="admin"&&!data.admin)k="home";tab=k;all("[data-pane]").forEach(n=>n.hidden=n.dataset.pane!==k);all("[data-tab]").forEach(n=>n.classList.toggle("selected",n.dataset.tab===k));if(k==="social")run(loadRank);if(k==="admin")run(loadAdmin);}
async function auth(kind){const form=$("auth-form");if(kind!=="logout"&&!form.reportValidity())return;await run(async()=>{if(kind!=="logout"&&!$("auth-dialog").open)return;const r=await fetch("/api/hobby-account?action="+kind,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify(kind==="logout"?{}:{username:$("username").value,password:$("password").value})});const j=await r.json();if(!r.ok||j.error)throw Error("auth_error");$("password").value="";$("auth-dialog").close();visiting=null;await refresh();message("success");},true);}
async function starAuth(kind,password){
 const r=await fetch("/api/star-admin?action="+kind,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify(kind==="login"?{password}:{})});
 if(!r.ok)throw Error(r.status===429?"root_rate":"root_bad_password");
}
async function adminAuth(kind){
 const f=$("admin-login-form");
 if(kind!=="logout"&&!f.reportValidity())return;
 await run(async()=>{
  if(kind!=="logout"&&!$("admin-login-dialog").open)return;
  const input=$("admin-password"),password=input.value;input.value="";
  if(kind==="root")await api("root-login",{password});
  else if(kind==="star")await starAuth("login",password);
  else{
   await api("root-logout",{});
   // If both administrator cookies exist, clear both so logout really leaves management.
   if(data.admin) {
    const state=await api("state");
    if(state.adminAuth==="star")await starAuth("logout");
   }
  }
  visiting=null;rank=[];await refresh();$("admin-login-dialog").close();
  if(kind!=="logout"&&!data.admin)throw Error("root_session_missing");
  if(kind==="logout")selectTab("home");
  message("success");
 },true);
}
$("admin-login").onclick=()=>open("admin-login-dialog");
$("admin-login-form").onsubmit=e=>{e.preventDefault();adminAuth("root");};
$("star-submit").onclick=()=>adminAuth("star");
$("admin-signout").onclick=()=>adminAuth("logout");
$("language").onchange=e=>{lang=e.target.value;localStorage.setItem("yun-pet-language",lang);render();};
$("account").onclick=()=>{if(!stateReady)return run(refresh);if(data.user?.adminOwner){open("admin-login-dialog");return;}return data.user?auth("logout"):open("auth-dialog");};$("auth-form").onsubmit=e=>{e.preventDefault();auth("login");};$("register").onclick=()=>auth("register");
all("[data-close]").forEach(b=>b.onclick=()=>$(b.dataset.close).close());all("[data-tab]").forEach(b=>b.onclick=()=>selectTab(b.dataset.tab));
$("adopt-hero").onclick=$("adopt-more").onclick=adoption;$("daily-hero").onclick=()=>act("daily");
$("adopt-form").onsubmit=e=>{e.preventDefault();act("adopt",{species:selectedSpecies,name:$("pet-name").value},()=>$("adopt-dialog").close());};
$("rename").onclick=()=>{if(pet()){$("rename-name").value=pet().name||name(pet());open("rename-dialog");}};
$("rename-form").onsubmit=e=>{e.preventDefault();act("rename",{name:$("rename-name").value},()=>$("rename-dialog").close());};
$("breed").onclick=()=>{const opts=data.state.pets.filter(p=>p.id!==data.state.active).map(p=>{const n=el("option","",name(p)+" · "+t("level")+" "+level(p.xp));n.value=p.id;return n;});$("breed-partner").replaceChildren(...opts);open("breed-dialog");};
$("breed-form").onsubmit=e=>{e.preventDefault();act("breed",{second:$("breed-partner").value},()=>$("breed-dialog").close());};
$("public").onchange=e=>{const enabled=e.target.checked;act("public",{enabled});e.target.checked=!!data.state?.public;};
$("refresh-rank").onclick=()=>run(loadRank);$("refresh-shared").onclick=()=>run(refresh);$("visit-reward").onclick=()=>act("visit",{target:visiting?.id});$("admin-refresh").onclick=()=>run(loadAdmin);
$("game-enabled").onchange=e=>{const enabled=e.target.checked;run(async()=>{await api("admin",{kind:"enabled",enabled});await refresh();await loadAdmin();});};
$("admin-search-run").onclick=()=>{adminPage=1;run(loadAdmin);};$("admin-prev").onclick=()=>{if(adminPage>1){adminPage--;run(loadAdmin);}};$("admin-next").onclick=()=>{if(adminMore){adminPage++;run(loadAdmin);}};
$("pet-rules-form").onsubmit=e=>{e.preventDefault();run(async()=>{const r={prices:{},rewards:{}};for(const n of $("pet-rule-fields").querySelectorAll("input[data-key]")){const [k,sub]=n.dataset.key.split(".");if(sub)r[k][sub]=Number(n.value);else r[k]=Number(n.value);}await api("admin",{kind:"rules",rules:r});await refresh();await loadAdmin();message("success");});};
$("shared-form").onsubmit=e=>{e.preventDefault();run(async()=>{const shared=Object.fromEntries([...$("shared-fields").querySelectorAll("input[data-key]")].map(n=>[n.dataset.key,Number(n.value)]));await api("admin",{kind:"shared",shared});await refresh();await loadAdmin();message("success");});};
$("admin-profile-form").onsubmit=e=>{e.preventDefault();run(async()=>{if(!adminProfile)return;const state=applyProfileFields();const result=await api("admin",{kind:"profile",id:adminProfile.id,rev:adminProfile.rev,state});adminProfile.rev=result.rev;adminProfile.state=result.state;showProfile(result.state);$("admin-profile-dialog").close();await refresh();await loadAdmin();message("success");});};
$("profile-json-apply").onclick=()=>{try{showProfile(JSON.parse($("admin-profile-json").value));}catch{message("format",true);}};
$("profile-add").onclick=()=>{try{const s=applyProfileFields(),species=$("profile-species").value;s.pets.push({id:crypto.randomUUID(),species,name:"",xp:0,food:85,happy:80,clean:85,energy:85,health:100,rare:false,activity:null,outfit:"",born:Date.now(),bond:0,unlocked:0,trait:"gentle",palette:"amber",look:"feminine",route:"",form:"beast",generation:1,parents:[],interactions:{care:0,talk:0,explore:0}});if(!s.active)s.active=s.pets.at(-1).id;showProfile(s);}catch{message("format",true);}};
$("profile-backup").onclick=()=>{if(adminProfile)downloadJson({format:"yun-pet-profile-v1",id:adminProfile.id,state:applyProfileFields()},"pet-"+adminProfile.id+".json");};
$("profile-import").onchange=async e=>{try{const f=e.target.files[0];if(!f||f.size>786432)throw Error();const j=JSON.parse(await f.text());if(j.format!=="yun-pet-profile-v1"||j.id!==adminProfile?.id)throw Error();showProfile(j.state);}catch{message("bad_data",true);}finally{e.target.value="";}};
$("pet-settings-backup").onclick=()=>downloadJson({format:"yun-pet-config-v1",rules:rules(),shared:data.shared},"pet-config.json");
$("pet-settings-import").onchange=e=>{const f=e.target.files[0];e.target.value="";if(!f)return;run(async()=>{if(f.size>100000)throw Error("bad_data");const j=JSON.parse(await f.text());if(j.format!=="yun-pet-config-v1"||!j.rules||!j.shared)throw Error("bad_data");if(!confirm("恢复玩法规则与共同宠物数据？"))return;await api("admin",{kind:"restore-config",rules:j.rules,shared:j.shared});await refresh();await loadAdmin();message("success");});};
$("pet-all-backup").onclick=()=>run(async()=>{const status=$("pet-backup-status"),players=[];let after="",more=true;while(more){const j=await api("admin-export",null,"&after="+encodeURIComponent(after));players.push(...j.items);after=j.next;more=j.hasMore;status.textContent="已导出 "+players.length+" 位玩家";}downloadJson({format:"yun-pet-park-v2",rules:rules(),shared:data.shared,players},"pet-park-backup.json");status.textContent="备份完成（不含账号密码）";});
$("pet-all-import").onchange=e=>{const f=e.target.files[0];e.target.value="";if(!f)return;run(async()=>{const status=$("pet-backup-status");if(f.size>100*1024*1024)throw Error("bad_data");const j=JSON.parse(await f.text());if(j.format!=="yun-pet-park-v2"||!Array.isArray(j.players)||!j.rules||!j.shared||new Set(j.players.map(p=>p.id)).size!==j.players.length)throw Error("bad_data");if(!confirm("恢复 "+j.players.length+" 位已有玩家数据和玩法配置？登录凭据与签到限流记录不会替换。"))return;await api("admin",{kind:"restore-config",rules:j.rules,shared:j.shared});let ok=0,failed=[];for(const p of j.players){try{const current=await api("admin-profile",null,"&id="+encodeURIComponent(p.id));const state=p.state;for(const pet of state.pets)pet.activity=null;await api("admin",{kind:"profile",id:p.id,rev:current.rev,state});if(typeof p.hidden==="boolean")await api("admin",{kind:"hide",id:p.id,hidden:p.hidden});ok++;}catch{failed.push(p.id);}status.textContent="已恢复 "+ok+"，失败 "+failed.length;}status.textContent="恢复 "+ok+" 位，失败 "+failed.length+(failed.length?"： "+failed.join(", "):"");await refresh();await loadAdmin();});};
$("audit-reload").onclick=()=>run(async()=>{const j=await api("admin-audit");$("audit-list").replaceChildren(...j.items.map(x=>el("p","",new Date(x.created_at).toLocaleString()+" · "+x.kind+" · "+x.target)));});
setInterval(()=>{if(!document.hidden&&pet()?.activity)activity();},1000);setInterval(()=>{if(!document.hidden)for(const room of all(".room")){for(const k of ["day","night","dusk","dawn"])room.classList.remove("daylight-"+k);room.classList.add("daylight-"+localDaylight());}},60000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)run(refresh);});
window.addEventListener("pageshow",e=>{if(e.persisted)run(refresh)});
render();run(refresh);
