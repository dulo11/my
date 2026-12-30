import {translate,locales} from "./yun-pets-i18n.js";
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
const species=["cat","dog","rabbit","fox","penguin","dragon"];
const items={food:[5,3,"🍖"],soap:[6,3,"🧼"],toy:[8,3,"🧸"],medicine:[12,2,"💊"],bow:[35,0,"🎀"],crown:[100,0,"👑"],scarf:[45,0,"🧣"],plant:[25,0,"🪴"],lamp:[40,0,"🪔"],rug:[60,0,"🧶"],moon:[80,0,"🌙"],lantern:[50,0,"🏮",[1,2,9,10]],snow:[40,0,"❄️",[12,1,2]]};
const outfits=["bow","crown","scarf","snow"],decor=["plant","lamp","rug","moon","lantern"];
const ach={first_pet:10,level5:30,care50:40,explore5:30,work5:30,collector:50,breeder:50,visitor:30,streak7:50};
const actions={feed:"🍖",wash:"🫧",play:"🎾",heal:"💊",sleep:"💤",work:"🧺",explore:"🧭"};
const meterColors={food:"#e6a978",happy:"#d68fb9",clean:"#79becf",energy:"#e6ca74",health:"#83c6a9"};
let lang=localStorage.getItem("yun-pet-language")||navigator.language.toLowerCase().split("-")[0];if(!locales.includes(lang))lang="en";
let data={enabled:true,state:null,user:null,shared:null,admin:false},tab="home",selectedSpecies="cat",visiting=null,rank=[],adminRows=[],pending=false;
const t=k=>translate(lang,k),level=x=>1+Math.floor(Math.sqrt(Math.max(0,x||0)/30)),stage=x=>level(x)>=10?"evolved":level(x)>=5?"adult":"baby";
const pet=()=>data.state?.pets.find(p=>p.id===data.state.active);
const name=p=>p?.name||t(p?.species||"fox");
const el=(tag,cls,content)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=content;return n;};
const button=(label,fn,disabled=false,cls="")=>{const b=el("button",cls,label);b.type="button";b.disabled=disabled;b.onclick=fn;return b;};
function paint(container,p){
 container.replaceChildren();if(!p)return;
 const kind=species.includes(p.species)?p.species:"fox";
 const a=el("div","pet "+kind+(p.rare?" rare":"")+(p.activity?.type==="sleep"?" sleep":""));a.setAttribute("aria-label",name(p));a.setAttribute("role","img");
 for(const c of ["tail","ear","ear right","pet-body"])a.append(el("div",c));
 const h=el("div","pet-head");for(const c of ["eye","eye right","muzzle","cheek","cheek right"])h.append(el("div",c));a.append(h,el("div","paw"),el("div","paw right"));
 if(outfits.includes(p.outfit))a.append(el("span","pet-accessory",items[p.outfit][2]));
 if(p.rare||level(p.xp)>=10)a.append(el("span","pet-level",p.rare?"✨":"⭐"));
 container.append(a);
}
function info(container,p,extra=""){
 container.replaceChildren();if(!p){container.append(el("span","muted",t("empty")));return;}
 container.append(el("span","",name(p)+(p.rare?" ✨":"")),el("small","",t("level")+" "+level(p.xp)+" · "+t(stage(p.xp))+(extra?" · "+extra:"")));
}
function bars(container,p,keys=Object.keys(meterColors)){
 container.replaceChildren();if(!p)return;
 for(const k of keys){const row=el("div","meter"),meter=el("progress");meter.max=100;meter.value=p[k];meter.style.setProperty("--meter",meterColors[k]);meter.setAttribute("aria-label",t(k));row.append(el("span","",t(k)),meter,el("span","",p[k]+"%"));container.append(row);}
}
function drawRoom(id,decorId,petId,state,p){$(id).className="room "+(["garden","moon","cozy"].includes(state?.room)?state.room:"garden");$(decorId).replaceChildren(...(state?.decor||[]).filter(k=>decor.includes(k)).map(k=>el("span","",items[k][2])));paint($(petId),p);}
function message(k,error=false){const txt=t(k);$("notice").textContent=txt;$("notice").classList.toggle("error",error);const d=document.querySelector("dialog[open]");if(d){let p=d.querySelector(".dialog-status");if(!p){p=el("p","dialog-status");d.querySelector("form").append(p);}p.textContent=error?txt:"";}}
function open(id){const d=$(id);d.querySelector(".dialog-status")?.remove();if(!d.open)d.showModal();}
async function api(action,body,extra=""){const res=await fetch("/api/pets?action="+encodeURIComponent(action)+extra,{credentials:"same-origin",cache:"no-store",...(body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})});let j;try{j=await res.json();}catch{throw Error("unavailable");}if(!res.ok)throw Error(j.error||"unavailable");return j;}
async function run(fn){if(pending)return;pending=true;try{await fn();}catch(e){message(e.message||"unavailable",true);}finally{pending=false;}}
async function refresh(){data=await api("state");render();if(!data.enabled)message("disabled",true);}
function requireLogin(){if(!data.user){open("auth-dialog");return false;}return true;}
function act(kind,more={},after){if(!requireLogin())return;return run(async()=>{const j=await api("act",{kind,requestId:crypto.randomUUID(),petId:data.state?.active,...more});data.state=j.state;render();if(after)after();message("success");});}
function adoption(){if(!requireLogin())return;selectedSpecies="cat";$("pet-name").value="";drawSpecies();open("adopt-dialog");}
function drawSpecies(){$("species-list").replaceChildren();for(const k of species){const b=button("",()=>{selectedSpecies=k;drawSpecies();},false,k===selectedSpecies?"selected":"");const mini=el("div","mini-pet");paint(mini,{species:k});b.append(mini,el("span","",t(k)));$("species-list").append(b);}}
function activity(){const p=pet(),node=$("activity");node.replaceChildren();if(!p?.activity)return;const secs=Math.max(0,Math.ceil((p.activity.ends-Date.now())/1000));node.append(el("span","",t(p.activity.type)+" · "+Math.floor(secs/60)+":"+String(secs%60).padStart(2,"0")+" "),button(t("claim"),()=>act("claim"),secs>0));}
function drawHome(){
 const s=data.state,p=pet();drawRoom("room-scene","room-decor","active-pet",s,p);
 $("pet-state").textContent=p?t(stage(p.xp)):t("first");$("rename").disabled=!p;
 info($("pet-info"),p);bars($("bars"),p);$("care-actions").replaceChildren();for(const [k,v] of Object.entries(actions)){const b=button("",()=>act(k),!p||!!p.activity);b.append(el("span","",v),document.createTextNode(t(k)));$("care-actions").append(b);}activity();
 $("pet-list").replaceChildren();for(const p of s?.pets||[]){const row=el("div","pet-list-item"),mini=el("div","mini-pet");paint(mini,p);const n=el("div");n.append(el("b","",name(p)),el("div","muted",t("level")+" "+level(p.xp)));row.append(mini,n,button(p.id===s.active?"✓":t("select"),()=>act("select",{petId:p.id}),p.id===s.active));$("pet-list").append(row);}
 $("breed").disabled=(s?.pets.length||0)<2;
 $("inventory").replaceChildren(...Object.entries(s?.items||{}).map(([k,v])=>el("span","",(items[k]?.[2]||"")+" "+t(k==="food"?"item_food":k)+" ×"+v)));
 $("themes").replaceChildren(...["garden","cozy","moon"].map(k=>button((s?.room===k?"✓ ":"")+t(k==="moon"?"moonroom":k),()=>act("room",{room:k}),!s)));
 $("decorations").replaceChildren(...decor.filter(k=>s?.owned.includes(k)).map(k=>button((s.decor.includes(k)?"✓ ":"")+items[k][2]+" "+t(k),()=>act("decorate",{item:k}))));
 $("outfits").replaceChildren(...["",...outfits.filter(k=>s?.owned.includes(k))].map(k=>button((p?.outfit===k?"✓ ":"")+(k?items[k][2]+" "+t(k):t("none")),()=>act("equip",{item:k}),!p)));
}
function drawShop(){const s=data.state,m=new Date(Date.now()+8*3600000).getUTCMonth()+1;const list=$("shop-list");list.replaceChildren();for(const [k,[price,qty,ico,months]] of Object.entries(items)){const owned=s?.owned.includes(k),off=months&&!months.includes(m);const c=el("article");c.append(el("span","ico",ico),el("b","",t(k==="food"?"item_food":k)),el("small","muted",price+" "+t("coins")+(qty?" · ×"+qty:"")+(months?" · "+t("seasonal"):"")),button(t(owned?"owned":off?"seasonal":"buy"),()=>act("buy",{item:k}),owned||off||!s));list.append(c);}}
function drawShared(){const p=data.shared;paint($("shared-pet"),p);info($("shared-info"),p,p?t("cares")+" "+p.cares:"");bars($("shared-bars"),p,["food","happy","clean","energy"]);$("shared-actions").replaceChildren();for(const k of ["feed","wash","play","sleep"]){const b=button("",()=>{if(requireLogin())run(async()=>{data.shared=(await api("shared",{kind:k})).shared;drawShared();message("success");});},!p||!data.enabled);b.append(el("span","",actions[k]),document.createTextNode(t(k)));$("shared-actions").append(b);}}
function drawRank(){$("ranking").replaceChildren();for(const [i,p] of rank.entries()){const r=el("div","rank-row");r.append(el("span","",String(i+1)),el("b","",p.name),el("small","",p.score+" "+t("score")),button(t("visit"),()=>run(async()=>{visiting=await api("visit",null,"&id="+encodeURIComponent(p.id));drawRank();})));$("ranking").append(r);}if(!rank.length)$("ranking").append(el("p","muted",t("empty")));$("public").checked=!!data.state?.public;$("public").disabled=!data.state;
 const v=visiting,p=v?.pets.find(p=>p.id===v.active);drawRoom("visit-room","visit-decor","visit-pet",v,p);info($("visit-info"),p,v?.name);$("visit-reward").disabled=!v||!data.state||data.user?.id===v.id||data.state.daily.visits.includes(v.id)||data.state.daily.visits.length>=5;}
async function loadRank(){rank=(await api("rank")).items;drawRank();}
function drawAchievements(){$("achievement-list").replaceChildren();for(const [k,val] of Object.entries(ach)){const a=el("article"),earned=data.state?.achievements.includes(k);a.append(el("span","ico",earned?"🏆":"🔒"),el("b","",t(k)),el("span","muted",t(earned?"unlocked":"locked")+" · +"+val+" "+t("coins")));$("achievement-list").append(a);}}
function drawAdmin(){$("game-enabled").checked=data.enabled;$("admin-list").replaceChildren();for(const p of adminRows){const r=el("div","rank-row");r.append(el("b","",p.display_name),el("small","",String(p.score)),button(t(p.hidden?"show":"hide"),()=>run(async()=>{await api("admin",{kind:"hide",id:p.user_id,hidden:!p.hidden});await loadAdmin();})));$("admin-list").append(r);}}
async function loadAdmin(){const a=await api("admin");adminRows=a.items;data.enabled=a.enabled;drawAdmin();}
function render(){
 document.documentElement.lang=lang==="zh"?"zh-CN":lang;all("[data-i]").forEach(n=>n.textContent=t(n.dataset.i));$("language").value=lang;
 $("account").textContent=data.user?data.user.name+" · "+t("logout"):t("login");$("coins").textContent=data.state?.coins??"—";$("pet-count").textContent=(data.state?.pets.length??0)+"/6";$("streak").textContent=data.state?.stats.streak??"—";$("admin-tab").hidden=!data.admin;
 paint($("hero-pet"),pet()||{species:"fox"});drawHome();drawShop();drawShared();drawRank();drawAchievements();drawAdmin();drawSpecies();
}
function selectTab(k){tab=k;all("[data-pane]").forEach(n=>n.hidden=n.dataset.pane!==k);all("[data-tab]").forEach(n=>n.classList.toggle("selected",n.dataset.tab===k));if(k==="social")run(loadRank);if(k==="admin")run(loadAdmin);}
async function auth(kind){const form=$("auth-form");if(kind!=="logout"&&!form.reportValidity())return;await run(async()=>{const r=await fetch("/api/hobby-account?action="+kind,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify(kind==="logout"?{}:{username:$("username").value,password:$("password").value})});const j=await r.json();if(!r.ok||j.error)throw Error("auth_error");$("password").value="";$("auth-dialog").close();visiting=null;await refresh();message("success");});}
$("language").onchange=e=>{lang=e.target.value;localStorage.setItem("yun-pet-language",lang);render();};
$("account").onclick=()=>data.user?auth("logout"):open("auth-dialog");$("auth-form").onsubmit=e=>{e.preventDefault();auth("login");};$("register").onclick=()=>auth("register");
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
setInterval(()=>{if(!document.hidden&&pet()?.activity)activity();},1000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)run(refresh);});
render();run(refresh);
