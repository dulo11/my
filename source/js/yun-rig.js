// Art coordinates use a 600-unit-wide rest pose. Each eye has its own lid joint.
// [left eye x,y, right eye x,y, half width, chin offset, ear tip x,y pairs]
const landmarks={
 cat:[282,114,320,104,11,45,223,23,362,11],
 'cat-myth':[282,114,320,104,11,45,223,23,362,11],
 dog:[299,135,337,126,11,44,246,149,389,135],
 fox:[289,81,314,78,7,31,261,5,339,5],
 'fox-myth':[289,83,314,79,7,31,263,9,338,9],
 dragon:[292,81,317,76,7,27],
 rabbit:[291,125,314,121,7,25,231,4,371,4],
 'rabbit-myth':[291,126,314,122,7,25,224,4,376,4],
 'penguin-myth':[279,108,316,99,11,44],
 penguin:[279,108,316,99,11,44],
 'dog-myth':[300,135,337,126,11,44,244,149,392,135],
 'dragon-myth':[293,81,318,76,7,27],
};
const {sin,cos,PI}=Math;
function surface(w,h){
 const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c;
}
// Rigid sprite bones with a feathered attachment at the parent joint.
// Cut once during setup so there is no second, stationary copy of a moving tip.
function cut(parent,x,y,rx,ry,px,py,angle=0){
 const r=Math.ceil(Math.max(rx,ry)),left=Math.floor(x-r),top=Math.floor(y-r);
 const layer=surface(2*r,2*r),c=layer.getContext('2d');
 c.drawImage(parent,-left,-top);
 c.globalCompositeOperation='destination-in';
 c.translate(x-left,y-top);c.rotate(angle);c.scale(rx,ry);
 const m=c.createRadialGradient(0,0,.66,0,0,1);
 m.addColorStop(0,'#fff');m.addColorStop(1,'#fff0');c.fillStyle=m;
 c.fillRect(-4,-4,8,8);
 const ctx=parent.getContext('2d');ctx.save();ctx.globalCompositeOperation='destination-out';
 ctx.translate(x,y);ctx.rotate(angle);ctx.scale(rx,ry);
 const inner=ctx.createRadialGradient(0,0,.46,0,0,.68);
 inner.addColorStop(0,'#fff');inner.addColorStop(1,'#fff0');ctx.fillStyle=inner;ctx.fillRect(-1,-1,2,2);ctx.restore();
 return (out,a,depth=1)=>{out.save();out.translate(px,py);out.rotate(a);out.scale(depth,1);out.drawImage(layer,left-px,top-py);out.restore()};
}
function eyelid(c,x,y,w,angle,close){
 if(!close)return;
 c.save();c.translate(x,y);c.rotate(angle);c.scale(w,w);
 const skin=c.createRadialGradient(0,0,.65,0,0,1.36);skin.addColorStop(0,'#ffe4d0');skin.addColorStop(.78,'#ffdcc6');skin.addColorStop(1,'#ffd5be00');
 c.globalAlpha=close;c.fillStyle=skin;c.beginPath();c.ellipse(0,0,1.36,1.12,0,0,2*PI);c.fill();
 c.strokeStyle='#572d3e';c.lineWidth=.17;c.lineCap='round';c.beginPath();c.moveTo(-.88,-.12);c.quadraticCurveTo(0,.55,.88,-.12);c.stroke();c.restore();
}
function skeleton(img,key,kind){
 const h=Math.round(600*img.naturalHeight/img.naturalWidth),body=surface(600,h);
 body.getContext('2d').drawImage(img,0,0,600,h);
 const [lx,ly,rx,ry,w,chin,ax,ay,bx,by]=landmarks[key],cx=(lx+rx)/2,cy=(ly+ry)/2;
 const pupils=[[lx,ly],[rx,ry]].map(([x,y])=>{
  const iris=surface(w*2,w*2);
  iris.getContext('2d').drawImage(body,w-x,w-y);
  return iris;
 });
 const tails=[],wings=[],locks=[],ears=[];
 for(const side of [-1,1]){
  const X=v=>side<0?v:600-v;
  if(kind==='fox'){
   for(const [x,y,u,v,baseX,baseY] of [[173,90,66,68,190,145],[92,198,71,64,125,235],[49,323,76,56,105,330],[86,439,78,67,144,417]]){
    tails.push(cut(body,X(x),y,u,v,X(baseX),baseY));
   }
  }
  if(kind==='dragon')wings.push(cut(body,X(63),211,106,184,X(191),158,side*.49));
  if(kind==='cat'&&side===1)tails.push(cut(body,523,307,76,89,538,376));
  if(kind==='dog'&&side===1)tails.push(cut(body,505,483,92,79,442,503));
  if(kind==='dragon'&&side===1)tails.push(cut(body,499,466,72,107,503,389));
  const dist={cat:73,dog:123,fox:99,rabbit:102,dragon:141,penguin:65}[kind];
  const dy={cat:31,dog:130,fox:118,rabbit:118,dragon:159,penguin:22}[kind];
  if(kind!=='dog'||side===-1)locks.push(cut(body,cx+side*dist,cy+dy,w*3.6,w*4.8,cx+side*(dist-13),cy+dy-w*3.8));
 }
 // Neck is parent of ears, lids and eyes. Draw the head in its own rest coordinate space.
 const head=cut(body,cx,cy-w*3,8.5*w,9.5*w,cx,cy+chin);
 const skull=surface(600,Math.ceil(cy+8*w));head(skull.getContext('2d'),0);
 if(ax)for(const [x,y] of [[ax,ay],[bx,by]]){
  const floppy=kind==='dog',long=kind==='rabbit';
  ears.push(cut(skull,x,y+(floppy?-12:13),w*3.6,long?65:w*4.5,x+(cx-x)*.33,floppy?cy-28:y+(long?72:36)));
 }
 return {h,draw(c,t,sleep,walk,gaze=0){
  const strength=sleep?.2:1,step=walk?sin(6*t):0;
  c.save();c.translate(300+step*6,h*.51+sin(t*1.9)*3-Math.abs(step)*9);
  c.rotate(step*.035);c.scale(.951,.95+.006*sin(t*2));c.translate(-300,-h*.51);
  if(kind==='fox'){
   c.save();c.translate(300,280);c.rotate(.165+.045*strength*sin(t*1.46));
   c.translate(-391,-322);tails[4](c,.09*strength*sin(t*1.81));c.restore();
  }
  tails.forEach((bone,i)=>bone(c,strength*.092*sin(t*(1.36+i*.061)+i*1.7)));
  wings.forEach((bone,i)=>bone(c,(i?1:-1)*strength*.088*sin(t*2.45),1-.095*strength*(1+cos(t*2.45))));
  c.drawImage(body,0,0);
  locks.forEach((bone,i)=>bone(c,.068*strength*sin(t*2.4+i)));
  c.translate(cx,cy+chin);c.rotate(sleep?-.084:.048*sin(t*1.23)+step*.032);c.translate(-cx,-cy-chin);
  c.drawImage(skull,0,0);
  ears.forEach((bone,i)=>bone(c,(i?1:-1)*strength*(.034*sin(t*2+i)+.16*Math.pow(Math.max(0,cos(1.5*t+i*.45)),42))));
  for(const [i,[x,y]] of [[lx,ly],[rx,ry]].entries()){
   if(!sleep){
    c.save();c.beginPath();c.ellipse(x,y,w*.68,w*.55,-.2,0,2*PI);c.clip();
    c.drawImage(pupils[i],x-w+w*(.065*sin(t*1.28)+gaze*.1),y-w+.46*sin(t*1.1));
    c.restore();
   }
   const blink=sleep?1:Math.min(1,Math.max(0,1.75-Math.abs(t%4.1-2)*13));
   eyelid(c,x,y,w,Math.atan2(ry-ly,rx-lx),blink);
  }
  c.restore();c.restore();
 }};
}
// One observer and scheduler for all mounts. Detached cards are discarded on rerender.
const activeRigs=new Map(),reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let frameId=0,watch;
function animate(now){
 frameId=0;
 for(const [canvas,r] of activeRigs){
  if(!canvas.isConnected){watch?.unobserve(canvas);activeRigs.delete(canvas);continue}
  if(!r.visible||now-r.last<r.delay)continue;
  if(!canvas.clientWidth||canvas.closest('.using-live'))continue;
  r.last=now;
  const still=reducedMotion.matches;
  if(still&&r.still)continue;
  r.still=still;
  const c=r.ctx;
  c.clearRect(0,0,600,r.rig.h);
  r.rig.draw(c,still?0:now*.001+r.phase,r.sleep,!still&&r.walk,still?0:r.gaze);
 }
 if(activeRigs.size)frameId=requestAnimationFrame(animate);
}
export function mountRig(img,key,p){
 if(!landmarks[key]||!img.isConnected||!globalThis.requestAnimationFrame)return;
 const canvas=surface(600,600),rig=skeleton(img,key,p.species);
 canvas.height=rig.h;canvas.className='joint-art';
 const ctx=canvas.getContext('2d'),type=p.activity?.type;
 const sleep=type==='sleep',walk=type==='explore'||type==='work';
 rig.draw(ctx,0,sleep,walk);
 canvas.setAttribute('aria-hidden','true');img.after(canvas);img.hidden=true;
 const small=!!canvas.closest('.gallery-portrait,#hero-pet');
 activeRigs.set(canvas,{rig,ctx,gaze:0,sleep,walk,visible:true,delay:small?80:33,phase:Math.random()*4,last:0});
 if(globalThis.IntersectionObserver){
  watch??=new IntersectionObserver(entries=>{for(const e of entries){const r=activeRigs.get(e.target);if(r)r.visible=e.isIntersecting}});
  watch.observe(canvas);
 }
 const host=canvas.closest('.room-pet,dialog,.gallery-portrait');
 if(host){
  host.onpointermove=e=>{const b=canvas.getBoundingClientRect(),r=activeRigs.get(canvas);if(r)r.gaze=Math.max(-1,Math.min(1,2*(e.clientX-b.left)/b.width-1))};
  host.onpointerleave=()=>{const r=activeRigs.get(canvas);if(r)r.gaze=0};
 }
 if(!frameId)frameId=requestAnimationFrame(animate);
}
