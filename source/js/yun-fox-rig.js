// Fox rig prototype. Original independent body and tail sprites; a nine-chain
// forward-kinematics skeleton skins each tail in a single WebGL draw call.
const W=900,H=900, rows=28, cols=10;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const rad=d=>d*Math.PI/180;
export const FOX_CHAINS=[
 {angle:0,len:405,width:142,curve:-.09,mirror:1},
 {angle:-32,len:420,width:177,curve:-.13,mirror:-1},
 {angle:34,len:432,width:181,curve:.12,mirror:1},
 {angle:-65,len:437,width:201,curve:-.18,mirror:-1},
 {angle:65,len:438,width:201,curve:.20,mirror:1},
 {angle:-94,len:402,width:207,curve:-.24,mirror:-1},
 {angle:96,len:402,width:207,curve:.24,mirror:1},
 {angle:-127,len:340,width:190,curve:-.37,mirror:-1},
 {angle:127,len:340,width:190,curve:.37,mirror:1}
];
const spritePath='/images/spirits/fox-rig/';
function makeCanvas(w=W,h=H){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function loadImage(name){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=spritePath+name+'.webp'})}
// Measure alpha bounds so imported art can include harmless transparent margin.
function sprite(img){
 const c=makeCanvas(img.naturalWidth,img.naturalHeight),x=c.getContext('2d',{willReadFrequently:true});
 x.drawImage(img,0,0);const p=x.getImageData(0,0,c.width,c.height);
 let l=c.width,r=0,t=c.height,b=0;
 for(let y=0;y<c.height;y++)for(let i=0;i<c.width;i++){
  if(p.data[(y*c.width+i)*4+3]>32){l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,y);b=Math.max(b,y)}
 }
 if(r<=l||b<=t)throw Error('empty fox sprite');
 const dst=makeCanvas(r-l+1,b-t+1);dst.getContext('2d').drawImage(c,l,t,dst.width,dst.height,0,0,dst.width,dst.height);
 return dst;
}
function shader(gl,type,code){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function makeGLRenderer(texture){
 const canvas=makeCanvas(),g=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
 if(!g)throw Error('WebGL unavailable');
 const program=g.createProgram();
 g.attachShader(program,shader(g,g.VERTEX_SHADER,'attribute vec2 pos;attribute vec2 uv;varying vec2 tex;void main(){gl_Position=vec4(pos.x/450.0-1.0,1.0-pos.y/450.0,0,1);tex=uv;}'));
 g.attachShader(program,shader(g,g.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D art;varying vec2 tex;void main(){gl_FragColor=texture2D(art,tex);}'));
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error('fox shader failure');
 g.useProgram(program);
 const tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);
 g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,texture);
 for(const [p,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,p,v);
 g.uniform1i(g.getUniformLocation(program,'art'),0);
 const buffer=g.createBuffer(),indices=g.createBuffer(),n=(rows+1)*(cols+1);
 const vertices=new Float32Array(FOX_CHAINS.length*n*4),idx=[];
 for(let k=0;k<9;k++)for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const a=k*n+y*(cols+1)+x,b=a+cols+1;
  idx.push(a,b,a+1,a+1,b,b+1);
 }
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,indices);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),g.STATIC_DRAW);
 g.bindBuffer(g.ARRAY_BUFFER,buffer);g.bufferData(g.ARRAY_BUFFER,vertices.byteLength,g.DYNAMIC_DRAW);
 const pos=g.getAttribLocation(program,'pos'),uv=g.getAttribLocation(program,'uv');
 g.enableVertexAttribArray(pos);g.enableVertexAttribArray(uv);g.vertexAttribPointer(pos,2,g.FLOAT,false,16,0);g.vertexAttribPointer(uv,2,g.FLOAT,false,16,8);
 g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.clearColor(0,0,0,0);g.viewport(0,0,W,H);
 return {canvas,draw(chains){
  g.clear(g.COLOR_BUFFER_BIT);let vi=0;
  for(let k=0;k<9;k++){
   const chain=chains[k],spec=FOX_CHAINS[k];
   for(let y=0;y<=rows;y++){
    const u=y/rows,seg=u*4,j=Math.min(3,Math.floor(seg)),f=seg-j;
    const a=chain.points[j],b=chain.points[j+1],ang=mix(chain.angles[j],chain.angles[Math.min(3,j+1)],f),cx=mix(a.x,b.x,f),cy=mix(a.y,b.y,f);
    for(let x=0;x<=cols;x++){
     const v=x/cols,offset=(v-.5)*spec.width;
     vertices[vi++]=cx+Math.cos(ang)*offset;vertices[vi++]=cy+Math.sin(ang)*offset;
     vertices[vi++]=spec.mirror<0?1-v:v;vertices[vi++]=1-u;
    }
   }
  }
  g.bufferSubData(g.ARRAY_BUFFER,0,vertices);g.drawElements(g.TRIANGLES,idx.length,g.UNSIGNED_SHORT,0);
 },dispose(){g.deleteTexture(tex);g.deleteBuffer(buffer);g.deleteBuffer(indices);g.deleteProgram(program);g.getExtension('WEBGL_lose_context')?.loseContext()}};
}
// Software skinning uses the same four-bone pose. Adjacent strips share
// their edge positions, so tails bend on devices where WebGL is disabled.
function makeCanvasRenderer(texture){
 const canvas=makeCanvas(),c=canvas.getContext('2d'),strips=18;
 function point(chain,spec,u,v){
  const seg=u*4,j=Math.min(3,Math.floor(seg)),f=seg-j;
  const a=chain.points[j],b=chain.points[j+1],ang=mix(chain.angles[j],chain.angles[Math.min(3,j+1)],f),offset=(v-.5)*spec.width;
  return {x:mix(a.x,b.x,f)+Math.cos(ang)*offset,y:mix(a.y,b.y,f)+Math.sin(ang)*offset};
 }
 // Map each source triangle affinely into the articulated strip. The
 // source texture is sampled directly, avoiding runtime asset duplication.
 function tri(sx,sy,sw,sh,a,b,d,flip,second){
  c.save();
  // Draw with a subpixel overlap to avoid hairline cracks between triangles.
  const cx=(a.x+b.x+d.x)/3,cy=(a.y+b.y+d.y)/3;
  c.beginPath();
  for(const [i,p] of [a,b,d].entries()){const vx=p.x-cx,vy=p.y-cy,l=Math.hypot(vx,vy)||1;const x=p.x+.95*vx/l,y=p.y+.95*vy/l;if(i)c.lineTo(x,y);else c.moveTo(x,y)}
  c.closePath();c.clip();
  const m11=(b.x-a.x)/sw,m12=(b.y-a.y)/sw,m21=(d.x-a.x)/sh,m22=(d.y-a.y)/sh;
  c.setTransform(m11,m12,m21,m22,a.x,a.y);
  if(flip){c.translate(sw,0);c.scale(-1,1)}
  if(second){c.translate(sw,sh);c.rotate(Math.PI)}
  const top=Math.max(0,sy-5),bottom=Math.min(texture.height,sy+sh+5);
  c.drawImage(texture,sx,top,sw,bottom-top,0,top-sy,sw,bottom-top);c.restore();
 }
 return {canvas,backend:'Canvas',draw(chains){
  c.clearRect(0,0,W,H);
  for(let k=0;k<9;k++){
   const spec=FOX_CHAINS[k],chain=chains[k],sw=texture.width,sh=texture.height/strips;
   for(let j=0;j<strips;j++){
    const v0=j/strips,v1=(j+1)/strips;
    const a=point(chain,spec,v1,0),b=point(chain,spec,v1,1),d=point(chain,spec,v0,0),e=point(chain,spec,v0,1);
    const sy=texture.height-(j+1)*sh;
    // Left and right triangles map the same source rectangle, one reversed.
    tri(0,sy,sw,sh,a,b,d,spec.mirror<0,false);
    tri(0,sy,sw,sh,e,d,b,spec.mirror<0,true);
   }
  }
 },dispose(){}};
}
function makeTailRenderer(texture){
 try{const gl=makeGLRenderer(texture);gl.backend='WebGL';return gl}
 catch(error){console.info('Fox rig WebGL fallback:',String(error));return makeCanvasRenderer(texture)}
}
// Four separately damped joints per tail, motion propagates down the chain.
export function stepFoxChains(chains,t,dt,mode,gaze,impulse){
 const calm=mode==='sleep'?.16:mode==='happy'?1.45:mode==='walk'?1.25:1;
 for(let i=0;i<9;i++){
  const spec=FOX_CHAINS[i],state=chains[i],base=rad(spec.angle);
  const rootX=450+Math.sin(base)*26,rootY=453+Math.abs(Math.sin(base))*7;
  state.points[0]={x:rootX,y:rootY};let accumulated=base;
  for(let j=0;j<4;j++){
   const joint=state.joints[j],wave=Math.sin(t*(1.45+i*.055)-j*.64+i*1.73);
   const goal=spec.curve/4+calm*(.034+j*.022)*wave+impulse*Math.sin(i*1.3+j*.91)*(.08+j*.025)+gaze*.015;
   joint.v+=(goal-joint.a)*dt*(j===0?77:51);joint.v*=Math.exp(-dt*(j===0?11:8));joint.a+=joint.v*dt;
   accumulated+=joint.a;state.angles[j]=accumulated;
   const p=state.points[j];state.points[j+1]={x:p.x+Math.sin(accumulated)*spec.len*.91/4,y:p.y-Math.cos(accumulated)*spec.len*.91/4};
  }
 }
}
export function createFoxChains(){return FOX_CHAINS.map(()=>({joints:Array.from({length:4},()=>({a:0,v:0})),points:Array.from({length:5},()=>({x:0,y:0})),angles:new Float32Array(4)}))}
function drawLid(c,x,y,w,h,angle,close,skin){
 if(close<.02)return;
 c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=close;
 c.fillStyle=skin;c.beginPath();c.ellipse(0,0,w,h*.85,0,0,Math.PI*2);c.fill();
 c.strokeStyle='#4e2b41';c.lineWidth=1.7;c.lineCap='round';c.beginPath();c.moveTo(-w*.82,0);c.quadraticCurveTo(0,h*.85,w*.82,-.5);c.stroke();
 c.restore();
}
function bodyLayers(img){
 const base=makeCanvas(600,900),ref=makeCanvas(600,900);
 ref.getContext('2d').drawImage(img,0,0,600,900);base.getContext('2d').drawImage(ref,0,0);
 // Carefully authored silhouette boundaries. Only independent ears and outer
 // locks are separated; the face and costume retain the original painted pixels.
 const parts=[
  {path:'M245 3 Q265 29 291 58 L280 83 L249 100 Q230 65 236 28 Z',x:275,y:82,k:'ear',side:-1},
  {path:'M357 3 Q337 31 314 58 L326 80 L355 92 Q372 53 363 21 Z',x:333,y:81,k:'ear',side:1},
  {path:'M209 230 Q180 250 161 280 L144 311 Q92 318 94 375 L112 429 Q136 426 148 416 L173 367 Q163 345 175 323 L195 299 L211 269 Z',x:205,y:264,k:'hair',side:-1},
  {path:'M413 215 Q440 239 455 260 L485 272 Q503 300 485 327 L465 345 L441 331 L459 303 Q452 284 425 274 L405 252 Z',x:420,y:251,k:'hair',side:1},
 ];
 for(const p of parts){
  const path=new Path2D(p.path),layer=makeCanvas(600,900),c=layer.getContext('2d');
  c.save();c.clip(path);c.drawImage(ref,0,0);c.restore();
  // Keep the attachment overlapping by a narrow region; this avoids visible
  // gaps when a strand or ear rotates around its root.
  const d=base.getContext('2d');d.save();d.globalCompositeOperation='destination-out';d.fill(path);d.restore();
  p.layer=layer;
 }
 const eyes=[{x:283,y:123,w:10.8,h:6.3,a:-.12},{x:320,y:117,w:10.8,h:6.1,a:-.17}];
 const c=ref.getContext('2d',{willReadFrequently:true});
 for(const e of eyes){
  e.patch=makeCanvas(30,23);e.patch.getContext('2d').drawImage(ref,e.x-15,e.y-11,30,23,0,0,30,23);
  const p=c.getImageData(e.x,e.y-9,1,1).data;e.skin='rgb('+p[0]+','+p[1]+','+p[2]+')';
 }
 return {base,parts,eyes};
}
function drawBody(c,body,t,state){
 const {mode,gazeX,gazeY,impulse,still}=state,asleep=mode==='sleep',walk=mode==='walk',happy=mode==='happy',talk=mode==='talk';
 const breathing=still?0:Math.sin(t*2.1)*1.1;
 const bob=walk?Math.abs(Math.sin(t*5.7))*6:0;
 c.save();c.translate(450,826-bob);c.scale(.84,.84*(1+breathing*.0016));c.translate(-300,-890);
 // Feet are pinned; no whole-character left-right sway.
 c.drawImage(body.base,0,0);
 for(let i=0;i<body.parts.length;i++){
  const p=body.parts[i],f=asleep?.2:1;
  const angle=still?0:p.k==='ear'?p.side*(.018*Math.sin(t*2+i)+.095*Math.pow(Math.max(0,Math.cos(t*1.3+i*2)),18)+impulse*.1):f*(.026*Math.sin(t*2.2+i*1.7)+gazeX*.012+impulse*.035);
  c.save();c.translate(p.x,p.y);c.rotate(angle);c.translate(-p.x,-p.y);c.drawImage(p.layer,0,0);c.restore();
 }
 const blink=asleep?1:still?0:Math.max(0,1-Math.abs((t+1.1)%4.8-2.5)/.115);
 for(const e of body.eyes){
  if(blink<.95){
   c.save();c.translate(e.x,e.y);c.rotate(e.a);
   c.beginPath();c.ellipse(0,0,e.w*.89,e.h*.83,0,0,Math.PI*2);c.clip();
   c.rotate(-e.a);c.drawImage(e.patch,-15+gazeX*2.2,-11+gazeY*1.3);c.restore();
  }
  drawLid(c,e.x,e.y,e.w,e.h,e.a,Math.max(blink,happy?impulse*.65:0),e.skin);
 }
 if(talk&&!asleep){
  const v=(1+Math.sin(t*11))*.5;c.save();c.translate(305,146);c.rotate(-.12);c.fillStyle='#883e49';c.beginPath();c.ellipse(0,0,6.2,1.6+v*2.7,0,0,Math.PI*2);c.fill();c.fillStyle='#f6c1b4';c.beginPath();c.ellipse(0,1.5,3.5,.9+v*.4,0,0,Math.PI*2);c.fill();c.restore();
 }
 c.restore();
}
const presets=new Set(['idle','happy','sleep','walk','talk']);
export const mountFoxRig=async (host,options={})=>{
 const [front,tail]=await Promise.all([loadImage('body'),loadImage('tail')]);
 const gl=makeTailRenderer(sprite(tail)), body=bodyLayers(front), canvas=makeCanvas(),ctx=canvas.getContext('2d'),chains=createFoxChains();
 canvas.className='fox-rig-canvas';canvas.setAttribute('aria-hidden','true');
 const state={mode:presets.has(options.mode)?options.mode:'idle',gazeX:0,gazeY:0,impulse:0,still:matchMedia('(prefers-reduced-motion: reduce)').matches};
 let frame=0,disposed=false,last=0,time=0,visible=true,paused=false,dirty=true,targetX=0,targetY=0,painted=0;
 host.append(canvas);
 const draw=now=>{
  frame=0;if(disposed)return;
  if(!host.isConnected){destroy();return}
  if(document.hidden||!visible){last=0;return}
  if(gl.backend==='Canvas'&&!dirty&&now-painted<40){frame=requestAnimationFrame(draw);return}
  painted=now;
  const dt=last?clamp((now-last)/1000,0,.05):1/60;last=now;
  if(!paused&&!state.still){time+=dt;state.impulse*=Math.exp(-dt*2.8);state.gazeX=mix(state.gazeX,targetX,Math.min(1,dt*10));state.gazeY=mix(state.gazeY,targetY,Math.min(1,dt*10));}
  if(!paused&&!state.still||dirty){
   stepFoxChains(chains,time,dt,state.mode,state.gazeX,state.impulse);
   gl.draw(chains);ctx.clearRect(0,0,W,H);ctx.drawImage(gl.canvas,0,0);
   drawBody(ctx,body,time,state);dirty=false;
  }
  if(!paused&&!state.still)frame=requestAnimationFrame(draw);
 };
 function redraw(){dirty=true;if(!frame&&!disposed&&!document.hidden&&visible)frame=requestAnimationFrame(draw)}
 const reset=()=>{targetX=0;targetY=0};
 const aim=e=>{const b=canvas.getBoundingClientRect(),scale=Math.min(b.width/W,b.height/H),left=b.left+(b.width-W*scale)/2,top=b.top+(b.height-H*scale)/2;targetX=clamp(((e.clientX-left)/scale-450)/300,-1,1);targetY=clamp(((e.clientY-top)/scale-190)/280,-1,1)};
 const tap=()=>{state.impulse=1;redraw()};
 const visibility=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0}else redraw()};
 const mq=matchMedia('(prefers-reduced-motion: reduce)'),reduced=()=>{state.still=mq.matches;redraw()};
 host.addEventListener('pointermove',aim,{passive:true});host.addEventListener('pointerleave',reset);host.addEventListener('pointerdown',tap,{passive:true});
 document.addEventListener('visibilitychange',visibility);mq.addEventListener?.('change',reduced);
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)redraw();else{cancelAnimationFrame(frame);frame=0;last=0}}):null;
 observer?.observe(host);
 function destroy(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer?.disconnect();host.removeEventListener('pointermove',aim);host.removeEventListener('pointerleave',reset);host.removeEventListener('pointerdown',tap);document.removeEventListener('visibilitychange',visibility);mq.removeEventListener?.('change',reduced);gl.dispose();canvas.remove()}
 redraw();
 return {canvas,backend:gl.backend,setMode(mode){if(presets.has(mode)){state.mode=mode;state.impulse=mode==='happy'?1:0;redraw()}},pause(value){paused=value;last=0;redraw()},destroy};
}
