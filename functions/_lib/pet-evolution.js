// Original deterministic genetics and timestamp-based evolution. No background jobs.
export const TRAITS=["gentle","lively","shy","proud","lazy"];
export const PALETTES=["amber","snow","lavender","mint","rose","midnight"];
export const FORMS=["beast","humanoid"];
export const LOOKS=["feminine","masculine"];
export const ROUTES=["guardian","dreamer","wanderer"];
export const GROWTH_RULES={
 mythDays:[45,0,3650],mythLevel:[15,1,1000],mythBond:[100,0,100],mythCrystals:[3,0,1000],secretCount:[10,0,100000],
 juvenileDays:[3,0,3650],matureDays:[7,0,3650],humanDays:[14,0,3650],awakeDays:[30,0,3650],
 humanLevel:[5,1,1000],awakeLevel:[10,1,1000],humanBond:[50,0,100],awakeBond:[90,0,100],
 bondCare:[3,0,100],bondTalk:[2,0,100],talkSeconds:[60,0,86400],routeActions:[5,0,100000],
 crystalCost:[1,0,1000],crystalChance:[15,0,100],mutationChance:[8,0,100],awakeningRareChance:[10,0,100],rareParentChance:[18,0,100],rareTwoParentsChance:[35,0,100],traitBonus:[1,0,100],guardianGain:[5,0,100],dreamerBond:[2,0,100],wandererCoins:[5,0,1000000]
};
const hash=(v)=>{let h=2166136261;for(const ch of String(v)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const pick=(arr,n)=>arr[n%arr.length];
const int=(v,min,max,fallback)=>Number.isSafeInteger(v)&&v>=min&&v<=max?v:fallback;
export function normalizeEvolution(p,now){
 const seed=hash(p.id||p.species||"pet");
 // Earlier versions did not store birth dates; the earliest recoverable per-pet timestamp is used.
 p.born=int(p.born,0,now,int(p.updated,0,now,now));
 p.trait=TRAITS.includes(p.trait)?p.trait:pick(TRAITS,seed);
 p.palette=PALETTES.includes(p.palette)?p.palette:pick(PALETTES,seed>>>4);
 p.look=LOOKS.includes(p.look)?p.look:pick(LOOKS,seed>>>8);
 p.bond=int(p.bond,0,100,Math.min(100,Math.floor((p.xp||0)/20)));
 p.unlocked=int(p.unlocked,0,4,0);
 p.regalia=p.unlocked>=3&&p.regalia!==false;
 p.form=p.unlocked&&FORMS.includes(p.form)?p.form:"beast";
 p.route=p.unlocked&&ROUTES.includes(p.route)?p.route:"";
 if(p.unlocked&&!p.route)p.route="guardian";
 p.generation=int(p.generation,1,1000000,1);
 p.parents=Array.isArray(p.parents)?p.parents.filter(x=>typeof x==="string"&&/^[a-f0-9-]{36}$/i.test(x)).slice(0,2):[];
 p.interactions=Object.fromEntries(["care","talk","explore"].map(k=>[k,int(p.interactions?.[k],0,1000000000,0)]));
 p.lastInteract=int(p.lastInteract,0,now,0);
 return p;
}
export function growth(p,now,r,level){
 const age=Math.max(0,Math.floor((now-p.born)/86400000));
 const ageStage=age>=r.matureDays?2:age>=r.juvenileDays?1:0;
 const stage=Math.max(ageStage,p.unlocked?2+p.unlocked:0);
 const counts={guardian:p.interactions.care,dreamer:p.interactions.talk,wanderer:p.interactions.explore};
 const routes=ROUTES.filter(k=>counts[k]>=r.routeActions);
 const canHuman=!p.unlocked&&age>=r.humanDays&&level>=r.humanLevel&&p.bond>=r.humanBond&&routes.length>0;
 const canAwake=p.unlocked===1&&age>=r.awakeDays&&level>=r.awakeLevel&&p.bond>=r.awakeBond;
 const canMyth=p.unlocked===2&&age>=r.mythDays&&level>=r.mythLevel&&p.bond>=r.mythBond;
 const canSecret=p.unlocked===3&&Object.values(counts).every(n=>n>=r.secretCount);
 return {age,stage,routes,counts,canHuman,canAwake,canMyth,canSecret,nextDay:p.unlocked>=3?null:p.unlocked===2?r.mythDays:p.unlocked===1?r.awakeDays:ageStage===2?r.humanDays:ageStage===1?r.matureDays:r.juvenileDays};
}
export function inherited(a,b,baby,random,r){
 baby.generation=Math.min(1000000,Math.max(a.generation,b.generation)+1);baby.parents=[a.id,b.id];
 baby.palette=random()<r.mutationChance/100?pick(PALETTES,Math.floor(random()*PALETTES.length)):random()<.5?a.palette:b.palette;
 baby.trait=random()<r.mutationChance/100?pick(TRAITS,Math.floor(random()*TRAITS.length)):random()<.5?a.trait:b.trait;
 // Both rare parents have higher odds, but there is no guaranteed inherited form.
 if(!baby.rare&&(a.rare||b.rare))baby.rare=random()<(a.rare&&b.rare?r.rareTwoParentsChance:r.rareParentChance)/100;
 return baby;
}
export function bondWith(p,kind,r,now){
 const fav={gentle:"talk",lively:"play",shy:"stroke",proud:"wash",lazy:"feed"};
 const social=kind==="talk"||kind==="stroke",plus=(social?r.bondTalk:r.bondCare)+(fav[p.trait]===kind?r.traitBonus:0)+(social&&p.route==="dreamer"?r.dreamerBond:0);
 p.bond=Math.min(100,p.bond+plus);
 const key=social?"talk":"care";p.interactions[key]=Math.min(1000000000,p.interactions[key]+1);
 if(social)p.lastInteract=now;
}
