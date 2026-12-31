import {mountRig} from "./yun-rig.js?v=2";
// Independent art layer. Existing SVG stays mounted for lightweight mode and loading errors.
const colors={fox:'#d9adff',cat:'#c6a4ff',dog:'#ffcd79',rabbit:'#ffb6cd',penguin:'#8ce5ff',dragon:'#77ffdc'};
const words={zh:['高清关节动画','放大','关闭'],en:['HD portrait','Enlarge','Close'],vi:['Ảnh HD','Phóng to','Đóng'],th:['ภาพ HD','ขยาย','ปิด'],ms:['Potret HD','Besarkan','Tutup']};
const label=i=>(words[document.documentElement.lang.split('-')[0]]||words.en)[i];
function zoom(src,title,color,key,p){
 const d=document.createElement('dialog'),img=new Image(),b=document.createElement('button');
 d.className='spirit-viewer';d.style.setProperty('--glow',color);d.setAttribute('aria-label',title);
 d.dataset.secret=String(p.unlocked===4);
 img.onload=()=>mountRig(img,key,p);img.src=src;img.alt=title;b.type='button';b.textContent='×';b.setAttribute('aria-label',label(2));
 d.append(img,b);document.body.append(d);
 d.onclick=e=>{if(e.target===b||e.target===d)d.close()};d.onclose=()=>d.remove();d.showModal();
}
export function illustrate(container,frame,kind,title,p){
 const key=kind+(p.unlocked>=3&&p.regalia!==false?'-myth':'');
 if(!Object.hasOwn(colors,kind)||container.classList.contains('mini-pet'))return;
 const gallery=container.classList.contains('gallery-portrait'),room=container.classList.contains('room-pet');
 if(!gallery&&!room&&container.id!=='hero-pet')return;
 const art=document.createElement('div'),img=new Image(),color=colors[kind];
 art.className='spirit-hd';art.style.setProperty('--glow',color);
 art.setAttribute('aria-hidden','true');img.alt='';img.decoding='async';img.draggable=false;
 if(gallery)img.loading='lazy';
 const orbit=document.createElement('div');orbit.className='spirit-orbit';art.append(orbit,img);
 for(let i=0;i<8;i++){
  const star=document.createElement('i'),a=i*Math.PI/4+.23;
  star.style.cssText='left:'+(49+41*Math.cos(a))+'%;top:'+(50+39*Math.sin(a))+'%;animation-delay:-'+i*.41+'s';
  art.append(star);
 }
 frame.append(art);
 img.onload=()=>{
  if(!frame.isConnected)return;
  frame.classList.add('has-illustration');
  mountRig(img,key,p);
  if(gallery||room){
   const b=document.createElement('button');b.type='button';b.className='spirit-expand';
   b.textContent='⤢';b.setAttribute('aria-label',label(1)+' · '+title);b.title=label(1);
   b.onclick=e=>{e.stopPropagation();zoom(img.src,title,color,key,p)};
   b.onkeydown=e=>e.stopPropagation();
   if(gallery){b.classList.add('whole-card');container.append(b);}
   else container.append(b);
  }
  if(container.id==='active-pet')displayLabel();
 };
 img.onerror=()=>art.remove();
 img.src='/images/spirits/'+key+'.webp';
}
export function displayLabel(){
 const root=document.getElementById('room-scene'),status=document.getElementById('pet-render-status');
 if(root.dataset.motion==='on'&&root.dataset.chibi!=='true'&&!root.classList.contains('using-live')&&!root.classList.contains('using-fox-rig')&&root.querySelector('.has-illustration')&&document.getElementById('pet-render').value!=='live')status.textContent=label(0);
}
