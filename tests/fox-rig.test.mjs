import test from 'node:test';
import assert from 'node:assert/strict';
import {createFoxChains,stepFoxChains,FOX_CHAINS} from '../source/js/yun-fox-rig.js';
test('nine independent tails have four fixed length segments, with stable anchors and different animated tips',()=>{
 const c=createFoxChains();for(let i=0;i<120;i++)stepFoxChains(c,i/60,1/60,'idle',0,0);
 const roots=c.map(s=>({...s.points[0]})),tips=c.map(s=>({...s.points[4]}));
 assert.equal(c.length,9);assert.equal(new Set(tips.map(p=>p.x.toFixed(1))).size,9);
 for(let i=120;i<240;i++)stepFoxChains(c,i/60,1/60,'happy',.8,.5);
 for(let i=0;i<9;i++){
  assert.deepEqual(c[i].points[0],roots[i]);
  assert.ok(Math.hypot(c[i].points[4].x-tips[i].x,c[i].points[4].y-tips[i].y)>1);
  for(let j=0;j<4;j++){
   const a=c[i].points[j],b=c[i].points[j+1];
   assert.ok(Math.abs(Math.hypot(b.x-a.x,b.y-a.y)-FOX_CHAINS[i].len*.91/4)<.0001);
  }
 }
});
