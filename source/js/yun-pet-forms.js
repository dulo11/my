import {illustrate} from "./yun-illustrations.js?v=8";
import {spiritArt} from "./yun-spirit-art.js?v=8";
// Original layered CSS character artwork. All character data is allowlisted.
const species=["cat","dog","rabbit","fox","penguin","dragon"],palettes=["amber","snow","lavender","mint","rose","midnight"],looks=["feminine","masculine"],routes=["guardian","dreamer","wanderer"];
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
export function paintForm(container,p,t,items){
 container.replaceChildren();if(!p)return;
 const kind=species.includes(p.species)?p.species:"fox",stage=Math.max(0,Math.min(6,Number(p.growth?.stage)||0)),human=p.unlocked&&p.form==="humanoid",color=palettes.includes(p.palette)?p.palette:"amber",look=looks.includes(p.look)?p.look:"feminine",route=routes.includes(p.route)?p.route:"guardian",sleep=p.activity?.type==="sleep",walk=["work","explore"].includes(p.activity?.type);
 const frame=node("div","form-frame stage-"+stage+(human?" human":" beast")+(sleep?" dozing":walk?" walking":""));frame.dataset.palette=color;frame.dataset.dress=String(stage>=5&&p.regalia!==false);
 frame.setAttribute("role","img");frame.setAttribute("aria-label",p.name||t(kind));
 if(!human){
  const a=node("div","pet "+kind+(p.rare?" rare":"")+(sleep?" sleep":""));for(const c of ["tail","ear","ear right","pet-body"])a.append(node("div",c));
  const h=node("div","pet-head");for(const c of ["eye","eye right","muzzle","cheek","cheek right"])h.append(node("div",c));a.append(h,node("div","paw"),node("div","paw right"));
  if(stage>=4)a.append(node("div","beast-aura"));if(p.rare||stage>=4)a.append(node("span","pet-level",p.rare?"✨":"⭐"));
  if(p.outfit&&items[p.outfit])a.append(node("span","pet-accessory",items[p.outfit][2]));frame.append(a);
 }else{
  spiritArt(frame,{kind,look,route,stage,sleep,walk,outfit:p.outfit,rare:p.rare});
 }
 container.append(frame);
 if(human&&stage>=4&&look==="feminine")illustrate(container,frame,kind,p.name||t(kind+"_awake"),p);
}
export function localDaylight(now=new Date()){
 const h=now.getHours();return h<6||h>=19?"night":h>=17?"dusk":h<9?"dawn":"day";
}
