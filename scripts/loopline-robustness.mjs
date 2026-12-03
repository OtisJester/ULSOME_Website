// 迴線容錯測試：對每關參考解加入起點偏移、整體旋轉、抖動，統計通關率
// node scripts/loopline-robustness.mjs        → 各種誤差的通關率
// node scripts/loopline-robustness.mjs why    → 失敗原因分布
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const b = pathToFileURL(path.resolve('public/play/loopline/js')).href;
const { simulate } = await import(b+'/sim.js');
const { buildLevels } = await import(b+'/levels.js');
// 模擬徒手：起點偏移、整體旋轉、長度方向的平滑抖動
function rng(seed){return()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296;}}
function perturb(pts, r, off, ang, jit){
  const R=rng(r); const dx=(R()*2-1)*off, dy=(R()*2-1)*off, a=(R()*2-1)*ang*Math.PI/180;
  const p0=pts[0]; const c=Math.cos(a), s=Math.sin(a);
  // densify
  const dense=[]; for(let i=0;i<pts.length-1;i++){for(let t=0;t<10;t++){const f=t/10;dense.push({x:pts[i].x+(pts[i+1].x-pts[i].x)*f,y:pts[i].y+(pts[i+1].y-pts[i].y)*f});}} dense.push(pts.at(-1));
  // extend end to make sure ink runs out
  const e=dense.at(-1), e2=dense.at(-2); for(let t=1;t<=15;t++) dense.push({x:e.x+(e.x-e2.x)*t,y:e.y+(e.y-e2.y)*t});
  const ph=R()*6, fr=1+R()*2;
  return dense.map((p,i)=>{const x=p.x-p0.x,y=p.y-p0.y; const n=jit*Math.sin(i/dense.length*fr*6.28+ph); return {x:p0.x+dx+c*x-s*y+n, y:p0.y+dy+s*x+c*y+n*0.7};});
}
const lv=buildLevels();
if(process.argv[2]){for(const L of lv){const c={};for(let i=0;i<60;i++){const r=simulate(L,perturb(L.solution,i+1,10,5,3),20000);const k=r.status+(r.status!=="won"&&r.collected!=null?":"+r.collected:"");c[k]=(c[k]||0)+1;}console.log(L.id,L.name,JSON.stringify(c));}process.exit(0);}
const cases=[['off6',6,0,0],['ang3',0,3,0],['ang6',0,6,0],['jit3',0,0,3],['mix',6,3,2],['mix2',10,5,3]];
console.log('lvl', cases.map(c=>c[0]).join(' '));
for(const L of lv){
  const row=cases.map(([n,off,ang,jit])=>{let w=0;for(let i=0;i<60;i++){if(simulate(L,perturb(L.solution,i+1,off,ang,jit),20000).status==='won')w++;}return Math.round(w/60*100)+'%';});
  console.log(L.id, L.name.padEnd(4), row.join(' '));
}
