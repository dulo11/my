(()=>{'use strict';
const $=id=>document.getElementById(id),c=$('sky'),ctx=c.getContext('2d'),box=c.parentElement;
let w=0,h=0,stars=[],meteors=[],wishes=[],page=1,more=true,galaxy=false,t=0,selected=null,loading=false,version=null,detailRequest=0;
let commentPage=1,commentRevision=null;let config={wishEnabled:true,commentEnabled:true,likeEnabled:true,wishMax:100,commentMax:200};
const CACHE='yun-public-wishes-v2',reduced=matchMedia('(prefers-reduced-motion: reduce)');
const status=s=>$('wish-status').textContent=s;
async function call(action,method='GET',data){
 const url='/api/stars?action='+action+(method==='GET'&&data?'&'+new URLSearchParams(data):'');
 const r=await fetch(url,{method,headers:method==='POST'?{'content-type':'application/json'}:{},body:method==='POST'?JSON.stringify(data):undefined,cache:'no-store'});
 let j;try{j=await r.json()}catch{throw Error('接口返回异常，请检查部署')}
 if(!r.ok)throw Error(j.error||'请求失败');return j;
}
// Cache the landscape and dust. Only bright stars and meteors animate.
const backdrop=document.createElement('canvas');
function landscape(){
 backdrop.width=c.width;backdrop.height=c.height;
 const b=backdrop.getContext('2d');b.scale(c.width/w,c.height/h);
 let seed=8421;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const bg=b.createLinearGradient(0,0,0,h);
 ['#050929','#122354','#343b84','#9866ac','#ffb89a'].forEach((color,i)=>bg.addColorStop([0,.36,.65,.84,1][i],color));
 b.fillStyle=bg;b.fillRect(0,0,w,h);
 function haze(x,y,r,color){
  const g=b.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');b.fillStyle=g;b.fillRect(x-r,y-r,2*r,2*r);
 }
 b.globalCompositeOperation='lighter';
 const scale=Math.min(w,h);
 for(let i=0;i<440;i++){
  const u=rand(),x=u*w,y=h*(.78-.72*u+.054*Math.sin(u*6))+(rand()+rand()-1)*scale*.28;
  haze(x,y,scale*(.016+.145*rand()),['#477cff0c','#b45aff0b','#42bcff09','#f298ff09'][i%4]);
 }
 for(let i=0;i<(galaxy?10500:3200);i++){
  const u=rand(),x=u*w,band=rand()<(galaxy?.84:.55);
  const y=band?h*(.78-.72*u+.054*Math.sin(u*6))+(rand()+rand()-1)*scale*.24:rand()*h;
  const r=.2+rand()**5*.8;b.fillStyle='rgba(199,224,255,'+(.09+rand()*.52)+')';b.fillRect(x,y,r,r);
 }
 const mx=w*.21,my=h*.18,mr=Math.min(22,scale*.047);
 haze(mx,my,mr*5,'#8dbbff50');haze(mx,my,mr*2,'#ffe6ab55');
 b.globalCompositeOperation='source-over';b.fillStyle='#fff5dc';
 b.save();b.translate(mx,my);b.rotate(-.55);b.beginPath();b.arc(0,0,mr,-Math.PI/2,Math.PI/2,true);b.bezierCurveTo(-mr*.67,mr*.58,-mr*.67,-mr*.58,0,-mr);b.fill();b.restore();
 for(let j=0;j<3;j++){
  b.fillStyle=['#48437c','#252953','#0b1233'][j];b.beginPath();b.moveTo(0,h);
  for(let x=0;x<=w;x++){
   const u=x/w,y=h*(.85+j*.051+.055*Math.sin(u*3.14)+.023*Math.sin(u*13+j*3)+.014*Math.cos(u*24+j)+.006*Math.sin(u*82)+rand()*.006);
   b.lineTo(x,y);
   if(j===2&&rand()<.27){const a=scale*(.008+.049*rand())*(.4+Math.abs(u-.5)*2);b.lineTo(x+a*.14,y-a);b.lineTo(x+a*.28,y)}
  }
  b.lineTo(w,h);b.fill();
 }
}
const litStars=[];
function resize(){
 const width=Math.max(1,box.clientWidth),height=Math.max(1,box.clientHeight);
 const d=Math.min(devicePixelRatio||1,2);
 if(w===width&&h===height&&c.width===Math.round(w*d)&&c.height===Math.round(h*d))return;
 w=width;h=height;
 c.width=Math.round(w*d);c.height=Math.round(h*d);ctx.setTransform(c.width/w,0,0,c.height/h,0,0);
 if(!stars.length)stars=Array.from({length:w<768?76:145},()=>({x:Math.random(),y:Math.random()*.81,r:Math.random()**3*1.55+.45,p:Math.random()*7}));
 landscape();paint()
}
function shoot(n){
 if(reduced.matches||document.body.dataset.yunPowerSave==='true')return;
 for(let i=0;i<n&&meteors.length<45;i++)meteors.push({x:Math.random()*w*.7,y:Math.random()*h*.52,v:5+Math.random()*5,delay:i*4});
}
function sparkle(x,y,r,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r*.64,0,7);ctx.fill();
 if(r<1.55)return;
 ctx.save();ctx.translate(x,y);ctx.beginPath();
 for(let k=0;k<4;k++){ctx.lineTo(0,-r*2.6);ctx.lineTo(r*.32,-r*.32);ctx.rotate(Math.PI/2)}
 ctx.closePath();ctx.fill();ctx.restore()
}
function paint(){
 ctx.drawImage(backdrop,0,0,w,h);
 for(const s of stars){ctx.globalAlpha=.48+.5*Math.abs(Math.sin(t*.022+s.p));sparkle(s.x*w,s.y*h,s.r,'#f0f7ff')}
 ctx.globalAlpha=1;
 for(const s of litStars)sparkle(s.x*w,s.y*h,3,'#fff9da');
 for(const m of meteors){
  if(m.delay-- > 0)continue;
  const trail=ctx.createLinearGradient(m.x-86,m.y-43,m.x,m.y);
  trail.addColorStop(0,'#98eaff00');trail.addColorStop(1,'#fff');
  ctx.strokeStyle=trail;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.x-86,m.y-43);ctx.stroke();
  sparkle(m.x,m.y,1.65,'white');m.x+=m.v;m.y+=m.v*.5
 }
 meteors=meteors.filter(m=>m.x<w+90&&m.y<h+45);
 ctx.shadowColor='#ffb637';ctx.shadowBlur=12;
 for(const a of wishes)sparkle(a.x*w,a.y*h,4.2,'#ffe498');
 ctx.shadowBlur=0;
}
let frameId=null;
function frame(){frameId=null;if(document.hidden)return;t++;paint();schedule()}
function schedule(){if(frameId===null&&!document.hidden&&!reduced.matches&&document.body.dataset.yunPowerSave!=='true')frameId=requestAnimationFrame(frame)}
function resume(){if(frameId!==null){cancelAnimationFrame(frameId);frameId=null}paint();schedule()}
document.addEventListener('visibilitychange',resume);document.addEventListener('yun:effect',resume);reduced.addEventListener('change',resume);addEventListener('resize',resize);resize();schedule();
function remember(){try{localStorage.setItem(CACHE,JSON.stringify({items:wishes.slice(0,200),time:Date.now()}))}catch{}}
function renderList(){const list=$('wish-list');list.replaceChildren();for(const wish of wishes){const button=document.createElement('button');button.textContent=(wish.pinned?'📌 ':'')+wish.nickname+'：'+wish.content;button.onclick=()=>openStar(wish);list.append(button)}paint()}
async function load(reset=false){
 if(loading||(!reset&&!more))return;loading=true;$('reload').disabled=$('more').disabled=true;
 try{
  let nextPage=reset?1:page,j=await call('list','GET',{page:nextPage,size:50});
  if(!reset&&version!==null&&j.revision!==version){nextPage=1;reset=true;j=await call('list','GET',{page:1,size:50})}
  if(reset)wishes=[];
  const ids=new Set(wishes.map(x=>x.id));for(const item of j.items)if(!ids.has(item.id)){wishes.push(item);ids.add(item.id)}
  more=j.hasMore;page=nextPage+1;version=j.revision;
  if(selected&&reset){selected=null;detailRequest++;$('star-detail').hidden=true}
  remember();renderList();status('已同步 '+wishes.length+' 颗公开许愿星'+(more?'，可继续查看更多':'（已显示当前列表全部内容）'));
 }catch(e){status('同步失败：'+e.message+'；保留已加载内容')}
 finally{loading=false;$('reload').disabled=false;$('more').disabled=!more}
}
try{const cached=JSON.parse(localStorage.getItem(CACHE)||'null');if(Array.isArray(cached?.items)&&Date.now()-cached.time<172800000){wishes=cached.items;renderList();status('正在显示本地缓存，等待同步…')}}catch{}
function line(text,parent){const p=document.createElement('p');p.textContent=text;parent.append(p)}
async function openStar(a){
 selected=a;const ticket=++detailRequest;$('star-detail').hidden=false;$('star-name').textContent='⭐ '+a.nickname;$('star-text').textContent=a.content;$('star-reply').hidden=!a.admin_reply;$('star-reply').textContent=a.admin_reply?'管理员回复：'+a.admin_reply:'';$('star-time').textContent=new Date(a.created_at).toLocaleString()+' · ❤️ '+(a.likes||0);$('star-comments').replaceChildren();commentPage=1;commentRevision=null;$('comments-more').hidden=true;
 $('star-detail').scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'start'});
 await loadComments(a,ticket);
}
async function loadComments(a,ticket){
 const btn=$('comments-more');btn.disabled=true;
 try{const j=await call('comments','GET',{wish:a.id,page:commentPage});if(ticket!==detailRequest)return;
 if(commentPage>1&&commentRevision!==j.revision){await openStar(a);return;}
 commentRevision=j.revision;
 if(!j.items.length&&commentPage===1)line('暂无留言',$('star-comments'));for(const x of j.items){line((x.pinned?'📌 ':'')+x.nickname+'：'+x.content,$('star-comments'));if(x.admin_reply)line('管理员回复：'+x.admin_reply,$('star-comments'));}
 commentPage++;btn.hidden=!j.hasMore;
 }catch(e){if(ticket===detailRequest)line('加载留言失败：'+e.message,$('star-comments'))}finally{btn.disabled=false;}
}
$('comments-more').onclick=()=>{if(selected)loadComments(selected,detailRequest);};
// A native click excludes a finger drag used for scrolling.
c.addEventListener('click',e=>{
 const r=c.getBoundingClientRect();
 if(!r.width||!r.height)return;
 const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
 const a=wishes.map(v=>({v,d:Math.hypot((v.x-x)*r.width,(v.y-y)*r.height)})).sort((a,b)=>a.d-b.d)[0];
 if(a&&a.d<24)return openStar(a.v);
 litStars.push({x,y});
 if(litStars.length>300)litStars.shift();
 paint();
});
$('meteor').onclick=()=>shoot(25);$('galaxy').onclick=()=>{galaxy=!galaxy;$('galaxy').setAttribute('aria-pressed',String(galaxy));landscape();paint()};$('reload').onclick=()=>load(true);$('more').onclick=()=>load();
$('send').onclick=async()=>{const content=$('wish').value.trim(),nickname=$('nickname').value.trim();if(content.length<1)return status('请至少输入一个字');$('send').disabled=true;try{const j=await call('wish','POST',{content,nickname});wishes.unshift(j.item);remember();renderList();$('wish').value='';shoot(18);status('许愿成功！已保存到共享数据库')}catch(e){status(e.message)}finally{$('send').disabled=!config.wishEnabled}};
$('star-like').onclick=async()=>{if(!selected)return;const target=selected;$('star-like').disabled=true;try{const j=await call('like','POST',{wishId:target.id});target.likes=j.likes;remember();if(selected?.id===target.id)$('star-time').textContent=new Date(target.created_at).toLocaleString()+' · ❤️ '+j.likes}catch(e){status(e.message)}finally{$('star-like').disabled=!config.likeEnabled}};
$('comment-send').onclick=async()=>{if(!selected)return;const target=selected,content=$('comment-text').value.trim();if(content.length<1)return status('留言请至少输入一个字');$('comment-send').disabled=true;try{await call('comment','POST',{wishId:target.id,content,nickname:$('nickname').value});if(selected?.id===target.id){$('comment-text').value='';await openStar(target)}status('留言成功')}catch(e){status(e.message)}finally{$('comment-send').disabled=!config.commentEnabled}};
$('save').onclick=()=>{paint();const a=document.createElement('a');a.download='yun-stars.png';a.href=c.toDataURL('image/png');a.click()};
async function configure(){try{const r=await call('config');config=r.settings;$('announcement').hidden=!config.announcement;$('announcement').textContent=config.announcement;$('nickname').maxLength=config.nicknameMax;$('wish').maxLength=config.wishMax;$('comment-text').maxLength=config.commentMax;for(const [id,key] of [['send','wishEnabled'],['star-like','likeEnabled'],['comment-send','commentEnabled']]){$(id).disabled=!config[key];$(id).title=config[key]?'':'管理员已暂停此功能'}}catch(e){status('设置加载失败：'+e.message)}}
configure();load(true);
})();

