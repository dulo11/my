import test from 'node:test';
import assert from 'node:assert/strict';
import {poseBody,createTailState,stepTails,TAILS} from '../source/js/yun-fox-seamless.js';
const state=()=>({t:0,gx:0,gy:0,energy:0,mode:'idle',tail:'expand',amp:1,speed:1,motion:true,spread:1,alpha:1});
test('continuous mesh remains non-folding and pinned at feet even at maximum motion',()=>{
 for(const mode of ['idle','happy','sleep','walk','touch'])for(const t of [0,.3,1.4,3.7]){let s={...state(),mode,t,gx:1,gy:-1,energy:1};for(let y=0;y<1-.025;y+=.025)for(let x=0;x<1-.025;x+=.025){let a=poseBody(x,y,s),b=poseBody(x+.025,y,s),c=poseBody(x,y+.025,s);assert.ok((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0)}assert.deepEqual(poseBody(.5,1,s),[480,900])}
});
test('all nine independent four-segment tails hide completely and expand again',()=>{let s=state(),c=createTailState();for(let i=0;i<120;i++){s.t+=1/60;stepTails(c,s,1/60)}assert.equal(c.length,9);assert.equal(new Set(c.map(x=>x.points[4][0].toFixed(1))).size,9);s.tail='hidden';for(let i=0;i<180;i++)stepTails(c,s,1/60);assert.equal(s.alpha,0);s.tail='gather';for(let i=0;i<180;i++)stepTails(c,s,1/60);assert.equal(s.alpha,1);assert.ok(Math.abs(s.spread-.43)<.001);s.tail='expand';for(let i=0;i<180;i++)stepTails(c,s,1/60);assert.ok(Math.abs(s.spread-1)<.001);for(let i=0;i<9;i++)for(let j=0;j<4;j++){let a=c[i].points[j],b=c[i].points[j+1];assert.ok(Math.abs(Math.hypot(b[0]-a[0],b[1]-a[1])-TAILS[i][1]/4)<.001)}});
test('disabled tails ignore touch impulses, reduced motion snaps to the current activity',()=>{
 const s=state(),chains=createTailState();
 stepTails(chains,s,.02);s.motion=false;
 const before=chains.map(c=>c.points);
 s.energy=1;s.t=2;stepTails(chains,s,.03);
 assert.deepEqual(chains.map(c=>c.points),before);
 s.mode='sleep';s.tail='auto';stepTails(chains,s,.01,true);assert.equal(s.spread,.43);
 s.mode='idle';stepTails(chains,s,.01,true);assert.equal(s.spread,1);
});
