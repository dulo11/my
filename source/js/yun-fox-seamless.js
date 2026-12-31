// Seamless fox rig: one continuous body surface; nine independently articulated tail surfaces.
// No duplicated or cut-out body parts. All dimensions in normalized source coordinates.
export const SIZE=960;
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n)), lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const bell=(x,y,cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
export const TAILS=[[-8,315,132],[-32,408,178],[32,408,178],[-61,450,193],[61,450,193],[-93,432,205],[93,432,205],[-124,370,192],[124,370,192]];
export const MODES=['idle','happy','shy','angry','sleep','walk','talk','touch'];
export const TAIL_STATES=['expand','gather','hidden','auto'];
const BODY={x:224,y:42,w:512,h:858};
const EYES=[{x:.474,y:.139,rx:.025,ry:.011},{x:.537,y:.131,rx:.024,ry:.011}];
export function poseBody(x,y,s){
 const {t,gx,gy,energy,mode}=s, sleep=mode==='sleep'?1:0, walk=mode==='walk'?1:0;
 const calm=1-sleep*.7, breath=Math.sin(t*2)*calm, wave=Math.sin(t*2.5);
 const head=smooth(.32,.09,y), upper=smooth(.83,.28,y), foot=smooth(1,.79,y);
 const earL=bell(x,y,.425,.051,.071,.064)*smooth(.11,.025,y),earR=bell(x,y,.58,.049,.067,.064)*smooth(.11,.025,y);
 const hairL=bell(x,y,.24,.34,.16,.22),hairR=bell(x,y,.76,.34,.16,.22);
 const skirt=bell(x,y,.45,.65,.30,.22),ribbon=bell(x,y,.65,.54,.11,.22);
 const armL=bell(x,y,.22,.47,.16,.15),armR=bell(x,y,.79,.43,.17,.14);
 const cheer=(mode==='happy'||mode==='touch'?1:0)*(.5+.5*wave)+energy;
 const dx=10*gx*head+2.2*breath*upper+calm*(5*Math.sin(t*2.4)*hairL+5*Math.sin(t*2.4+1.4)*hairR)+3.8*Math.sin(t*1.8+2)*skirt+5*Math.sin(t*2.8)*ribbon+8*cheer*(armR-armL)+6*earL*Math.sin(t*3.6)+6*earR*Math.sin(t*3.6+2);
 const dy=4*gy*head+1.6*breath*upper+3*calm*(hairL+hairR)*Math.sin(t*1.9)-9*cheer*(armL+armR)+walk*3*Math.abs(Math.sin(t*6))*foot+sleep*2*head;
 return [BODY.x+x*BODY.w+dx*foot,BODY.y+y*BODY.h+dy*foot];
}
export function createTailState(){return TAILS.map(()=>({a:[0,0,0,0],v:[0,0,0,0],points:[],angles:[]}))}
export function stepTails(chains,s,dt,snap=false){
 const selected=s.tail==='auto'?(s.mode==='sleep'?'gather':s.mode==='walk'?'gather':'expand'):s.tail;
 const target=selected==='hidden'?0:selected==='gather'?.43:1;
 s.spread=snap?target:lerp(s.spread,target,1-Math.exp(-dt*8));
 s.alpha=snap?(selected==='hidden'?0:1):lerp(s.alpha,selected==='hidden'?0:1,1-Math.exp(-dt*12));
 if(Math.abs(s.alpha-(selected==='hidden'?0:1))<.005)s.alpha=selected==='hidden'?0:1;
 const amp=s.motion?s.amp:0, mood=s.mode==='sleep'?.25:s.mode==='happy'?1.4:1;
 for(let i=0;i<9;i++){
  const [deg,length]=TAILS[i],c=chains[i],base=deg*Math.PI/180, angle=base*(.35+.65*s.spread)+(1-s.spread)*Math.sign(deg||1)*.65;
  c.points=[[480+Math.sin(base)*27,505+Math.abs(Math.sin(base))*8]];c.angles=[];let a=angle;
  for(let j=0;j<4;j++){
   const goal=(i%2?-.035:.035)+amp*mood*(.04+.025*j)*Math.sin(s.t*2*s.speed+i*1.55-j*.72)+s.energy*.07*Math.sin(i+j);
   if(!s.motion||snap){c.v[j]=0;if(s.motion)c.a[j]=goal}else{c.v[j]+=(goal-c.a[j])*dt*95;c.v[j]*=Math.exp(-dt*12);c.a[j]+=c.v[j]*dt;}a+=c.a[j];
   c.angles.push(a);const p=c.points[j],len=length*(.48+.52*s.spread)/4;c.points.push([p[0]+Math.sin(a)*len,p[1]-Math.cos(a)*len]);
  }
 }
}
const image=url=>new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url});
const cv=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
function eyePaint(ctx,img,close,gx,gy){
 ctx.clearRect(0,0,img.width,img.height);ctx.drawImage(img,0,0);
 for(const e of EYES){const x=e.x*img.width,y=e.y*img.height,rx=e.rx*img.width,ry=e.ry*img.height;
  if(close<.03)continue;
  // Cover the open iris using an opaque painted eyelid, not an overlay of a second face.
  ctx.save();ctx.translate(x,y);ctx.rotate(-.10);ctx.beginPath();ctx.ellipse(0,0,rx*1.15,ry*1.30,0,0,Math.PI*2);ctx.clip();
  let g=ctx.createLinearGradient(0,-ry,0,ry);g.addColorStop(0,'#e9aa95');g.addColorStop(.55,'#f8d0b4');g.addColorStop(1,'#f3b8a5');
  ctx.globalAlpha=close;ctx.fillStyle=g;ctx.fillRect(-rx*1.2,-ry*1.35,rx*2.4,ry*2.7);ctx.strokeStyle='#653b43';ctx.lineWidth=3.4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-rx,.1*ry);ctx.quadraticCurveTo(0,ry*.65,rx,-ry*.12);ctx.stroke();ctx.restore();
 }
}
function shader(g,type,src){let s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s}
function webgl(canvas,body,tail){
 const g=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!g)throw Error('no WebGL');
 const p=g.createProgram();g.attachShader(p,shader(g,g.VERTEX_SHADER,'attribute vec2 a;attribute vec2 uv;varying vec2 v;void main(){gl_Position=vec4(a.x/480.0-1.0,1.0-a.y/480.0,0,1);v=uv;}'));
 g.attachShader(p,shader(g,g.FRAGMENT_SHADER,'precision mediump float;varying vec2 v;uniform sampler2D tex;uniform float opacity;void main(){gl_FragColor=texture2D(tex,v)*opacity;}'));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
 let vb=g.createBuffer(),ib=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,vb);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);let a=g.getAttribLocation(p,'a'),uv=g.getAttribLocation(p,'uv');g.enableVertexAttribArray(a);g.enableVertexAttribArray(uv);g.vertexAttribPointer(a,2,g.FLOAT,false,16,0);g.vertexAttribPointer(uv,2,g.FLOAT,false,16,8);
 const opacity=g.getUniformLocation(p,'opacity');g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.viewport(0,0,SIZE,SIZE);g.clearColor(0,0,0,0);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 function texture(img){const tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);for(const [k,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);return tex}
 const bt=texture(body),tt=texture(tail),paint=cv(body.width,body.height),ctx=paint.getContext('2d');let lastClose=-1;
 function mesh(nx,ny){const v=new Float32Array((nx+1)*(ny+1)*4),inds=[];for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){let i=y*(nx+1)+x,j=i+nx+1;inds.push(i,j,i+1,i+1,j,j+1)}return {nx,ny,v,i:new Uint16Array(inds)}}
 let bm=mesh(40,64),tm=mesh(12,40);
 function draw(m,tex,alpha,fn){let k=0;for(let y=0;y<=m.ny;y++)for(let x=0;x<=m.nx;x++){const u=x/m.nx,v=y/m.ny,pt=fn(u,v);m.v[k++]=pt[0];m.v[k++]=pt[1];m.v[k++]=pt[2]??u;m.v[k++]=pt[3]??v}g.bindTexture(g.TEXTURE_2D,tex);g.uniform1f(opacity,alpha);g.bufferData(g.ARRAY_BUFFER,m.v,g.DYNAMIC_DRAW);g.bufferData(g.ELEMENT_ARRAY_BUFFER,m.i,g.DYNAMIC_DRAW);g.drawElements(g.TRIANGLES,m.i.length,g.UNSIGNED_SHORT,0)}
 return {backend:'WebGL 连续网格',draw(s,chains,close){g.clear(g.COLOR_BUFFER_BIT);
  if(s.alpha>.005)for(let i=0;i<9;i++){const c=chains[i],width=TAILS[i][2];draw(tm,tt,s.alpha,(u,v)=>{let q=(1-v)*4,j=Math.min(3,Math.floor(q)),f=q-j,p=c.points[j],n=c.points[j+1],ang=lerp(c.angles[j],c.angles[Math.min(j+1,3)],f),off=(u-.5)*width*(.7+.3*s.spread);return [lerp(p[0],n[0],f)+Math.cos(ang)*off,lerp(p[1],n[1],f)+Math.sin(ang)*off,i%2?1-u:u,v]})}
  if(Math.abs(close-lastClose)>.035||close===0&&lastClose!==0||close===1&&lastClose!==1){eyePaint(ctx,body,close,s.gx,s.gy);g.bindTexture(g.TEXTURE_2D,bt);g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,paint);lastClose=close}
  draw(bm,bt,1,(u,v)=>poseBody(u,v,s));
 },dispose(){g.deleteTexture(bt);g.deleteTexture(tt);g.deleteBuffer(vb);g.deleteBuffer(ib);g.deleteProgram(p)}}
}
function software(canvas,body,tail){const c=canvas.getContext('2d'),paint=cv(body.width,body.height),p=paint.getContext('2d');let old=-1;return {backend:'Canvas 完整立绘（兼容模式）',draw(s,chains,close){c.clearRect(0,0,SIZE,SIZE);if(s.alpha>.005)for(let i=0;i<9;i++){let chain=chains[i],root=chain.points[0],tip=chain.points[4],angle=Math.atan2(tip[0]-root[0],root[1]-tip[1]),l=Math.hypot(tip[0]-root[0],tip[1]-root[1]),w=TAILS[i][2];c.save();c.globalAlpha=s.alpha;c.translate(...root);c.rotate(angle);c.scale(i%2?-1:1,1);c.drawImage(tail,-w/2,-l,w,l);c.restore()}if(Math.abs(close-old)>.035||close===0&&old!==0||close===1&&old!==1){eyePaint(p,body,close,s.gx,s.gy);old=close}c.drawImage(paint,BODY.x,BODY.y,BODY.w,BODY.h)},dispose(){}}}
export const mountSeamlessFox=async(host,options={})=>{
 const [body,tail]=await Promise.all(['body','tail'].map(n=>image('/images/spirits/fox-rig/'+n+'.webp')));let canvas=cv(SIZE,SIZE),renderer;
 try{renderer=webgl(canvas,body,tail)}catch(e){console.warn('Fox fallback',e);canvas=cv(SIZE,SIZE);renderer=software(canvas,body,tail)}host.append(canvas);canvas.setAttribute('aria-label','九尾狐娘连续网格角色');
 const s={t:0,gx:0,gy:0,energy:0,mode:MODES.includes(options.mode)?options.mode:'idle',tail:TAIL_STATES.includes(options.tail)?options.tail:'expand',amp:1,speed:1,motion:true,spread:1,alpha:1};if(s.tail==='hidden')s.alpha=s.spread=0;let chains=createTailState(),last=0,frame=0,dead=false,paused=false,visible=true,tx=0,ty=0;const mq=matchMedia('(prefers-reduced-motion: reduce)');
 function fallback(){
  if(dead||!renderer.backend.startsWith('WebGL'))return;
  const next=cv(SIZE,SIZE);
  const compatible=software(next,body,tail);
  next.setAttribute('aria-label','九尾狐娘兼容动画');
  canvas.replaceWith(next);
  canvas=next;renderer=compatible;last=0;
  redraw();options.onBackendChange?.(renderer.backend);
 }
 canvas.addEventListener('webglcontextlost',fallback,{once:true});
 const redraw=()=>{if(!frame&&!dead&&!document.hidden&&visible)frame=requestAnimationFrame(draw)};
 function draw(now){frame=0;if(dead||!visible||document.hidden)return;if(last&&!paused&&!mq.matches&&now-last<1000/((renderer.backend.startsWith('Canvas')||navigator.hardwareConcurrency<=4)?30:60)-1){redraw();return}
 let dt=last?clamp((now-last)/1000,.001,.04):1/60;last=now;if(!paused&&!mq.matches){s.t+=dt;s.energy*=Math.exp(-dt*3);s.gx=lerp(s.gx,tx,dt*8);s.gy=lerp(s.gy,ty,dt*8)}else{dt=1/60;s.gx=tx;s.gy=ty}if(s.mode==='sleep')s.gx=s.gy=0;
 stepTails(chains,s,dt,paused||mq.matches);let blink=s.mode==='sleep'?1:Math.max(0,1-Math.abs((s.t+1.2)%4.3-2.15)/.135);renderer.draw(s,chains,blink);if(!paused&&!mq.matches)redraw()}
 function aim(e){if(paused||mq.matches||s.mode==="sleep")return;const r=canvas.getBoundingClientRect();tx=clamp((e.clientX-r.left)/r.width*2-1,-1,1);ty=clamp((e.clientY-r.top)/r.height*2-1,-1,1)}function leave(){tx=ty=0}function tap(){if(!paused&&!mq.matches&&s.mode!=='sleep'){s.energy=1;redraw()}}function visibility(){last=0;if(document.hidden){cancelAnimationFrame(frame);frame=0}else redraw()}
 host.addEventListener('pointermove',aim);host.addEventListener('pointerleave',leave);host.addEventListener('pointerdown',tap);document.addEventListener('visibilitychange',visibility);const obs=typeof IntersectionObserver==='function'?new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=0;if(visible)redraw()}):null;obs?.observe(host);mq.addEventListener?.('change',visibility);redraw();
 return {get canvas(){return canvas},get backend(){return renderer.backend},setMode(m){if(MODES.includes(m)){s.mode=m;if(m==='sleep')leave();s.energy=m==='happy'||m==='touch'?1:0;redraw()}},setTailState(v){if(TAIL_STATES.includes(v)){s.tail=v;if(paused||mq.matches){const k=v==='auto'?(s.mode==='sleep'||s.mode==='walk'?'gather':'expand'):v;s.spread=k==='hidden'?0:k==='gather'?.43:1;s.alpha=k==='hidden'?0:1}redraw()}},setTailMotion(v){s.motion=!!v;redraw()},setTailAmplitude(v){s.amp=clamp(Number(v)||0,0,2);redraw()},setTailSpeed(v){s.speed=clamp(Number(v)||0,0,3);redraw()},setLookAt(x,y){tx=clamp(x,-1,1);ty=clamp(y,-1,1);redraw()},pause(v){paused=!!v;last=0;redraw()},getState(){return {...s}},destroy(){dead=true;cancelAnimationFrame(frame);obs?.disconnect();mq.removeEventListener?.('change',visibility);document.removeEventListener('visibilitychange',visibility);host.removeEventListener('pointermove',aim);host.removeEventListener('pointerleave',leave);host.removeEventListener('pointerdown',tap);canvas.removeEventListener('webglcontextlost',fallback);renderer.dispose();canvas.remove()}};
}
