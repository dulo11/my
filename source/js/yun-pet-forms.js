// Original layered CSS character artwork. All character data is allowlisted.
const species=["cat","dog","rabbit","fox","penguin","dragon"],palettes=["amber","snow","lavender","mint","rose","midnight"],looks=["feminine","masculine"],routes=["guardian","dreamer","wanderer"];
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
export function paintForm(container,p,t,items){
 container.replaceChildren();if(!p)return;
 const kind=species.includes(p.species)?p.species:"fox",stage=Math.max(0,Math.min(4,Number(p.growth?.stage)||0)),human=p.unlocked&&p.form==="humanoid",color=palettes.includes(p.palette)?p.palette:"amber",look=looks.includes(p.look)?p.look:"feminine",route=routes.includes(p.route)?p.route:"guardian",sleep=p.activity?.type==="sleep",walk=["work","explore"].includes(p.activity?.type);
 const frame=node("div","form-frame stage-"+stage+(human?" human":" beast")+(sleep?" dozing":walk?" walking":""));frame.dataset.palette=color;
 frame.setAttribute("role","img");frame.setAttribute("aria-label",p.name||t(kind));
 if(!human){
  const a=node("div","pet "+kind+(p.rare?" rare":"")+(sleep?" sleep":""));for(const c of ["tail","ear","ear right","pet-body"])a.append(node("div",c));
  const h=node("div","pet-head");for(const c of ["eye","eye right","muzzle","cheek","cheek right"])h.append(node("div",c));a.append(h,node("div","paw"),node("div","paw right"));
  if(stage===4)a.append(node("div","beast-aura"));if(p.rare||stage===4)a.append(node("span","pet-level",p.rare?"✨":"⭐"));
  if(p.outfit&&items[p.outfit])a.append(node("span","pet-accessory",items[p.outfit][2]));frame.append(a);
 }else{
  const a=node("div","spirit "+kind+" "+look+" "+route+(stage===4?" awakened":"")+(p.rare?" rare":""));
  const tails=node("div","spirit-tails");for(let i=0;i<(kind==="fox"&&stage===4?9:kind==="fox"?3:1);i++){const e=node("span","spirit-tail");e.style.setProperty("--i",i);e.style.setProperty("--n",kind==="fox"&&stage===4?9:kind==="fox"?3:1);tails.append(e);}a.append(tails);
  if(stage===4||kind==="dragon"){a.append(node("div","spirit-wing left"),node("div","spirit-wing right"));}
  if(stage===4)a.append(node("div","spirit-halo"),node("div","spirit-glow"),node("span","spirit-spark one","✦"),node("span","spirit-spark two","✧"));
  a.append(node("div","spirit-hair-back"),node("div","spirit-leg left"),node("div","spirit-leg right"),node("div","spirit-arm left"),node("div","spirit-arm right"),node("div","spirit-robe"),node("div","spirit-collar"),node("div","spirit-belt"),node("div","spirit-neck"));
  a.append(node("div","spirit-ear left"),node("div","spirit-ear right"));
  const face=node("div","spirit-face");for(const c of ["spirit-eye left","spirit-eye right","spirit-blush left","spirit-blush right","spirit-mouth"])face.append(node("span",c));a.append(face,node("div","spirit-fringe"),node("div","spirit-lock left"),node("div","spirit-lock right"));
  if(p.outfit&&items[p.outfit])a.append(node("span","spirit-accessory",items[p.outfit][2]));
  frame.append(a);
 }
 container.append(frame);
}
export function localDaylight(now=new Date()){
 const h=now.getHours();return h<6||h>=19?"night":h>=17?"dusk":h<9?"dawn":"day";
}
