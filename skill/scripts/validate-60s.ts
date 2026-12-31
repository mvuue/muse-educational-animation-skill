import {BENCH2, slowFactorAt, shaftAngleAt, shaftRateRadPerFrame, timelineStateAt} from '../examples/explainer-pro-test/scene-60.ts';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{console.log(`${ok?'PASS':'FAIL'} ${n} ${d}`);ok?pass++:fail++};
check('1800 frames / 60s',BENCH2.frames===1800&&BENCH2.frames/BENCH2.fps===60);
for(let c=0;c<3;c++){const b=c*600;
 check(`chapter ${c+1} sections`,slowFactorAt(b)===1&&slowFactorAt(b+90)===16&&slowFactorAt(b+180)===128&&slowFactorAt(b+420)===16&&slowFactorAt(b+540)===1);
 check(`chapter ${c+1} explode locked zero`,[0,90,180,300,420,540,599].every(f=>timelineStateAt(b+f).explode===0));}
let maxJump=0;for(let f=0;f<1800;f++)maxJump=Math.max(maxJump,Math.abs((shaftAngleAt(f+1)-shaftAngleAt(f))-shaftRateRadPerFrame(f)));
check('no phase jump 1800 frames',maxJump<1e-9,`max ${maxJump.toExponential(2)}`);
check('total motor revolutions',Math.abs(shaftAngleAt(1800)/(2*Math.PI)-3300)<1e-9,`${shaftAngleAt(1800)/(2*Math.PI)}`);
console.log(`\n${pass}/${pass+fail} checks passed (1800-frame timeline).`);
if(fail)process.exit(1);
// Mounting-position validation: world-space positions, not just explode value.
import {gearMountPositions} from '../examples/explainer-pro-test/scene-60.ts';
{
  const names = ['stage1Sun','stage1Ring','stage2SunFrontGear','stage2Ring','stage2Carrier','chuck'] as const;
  const base = gearMountPositions(0);
  let maxDev = 0;
  for (let f = 0; f < 1800; f++) {
    const pos = gearMountPositions(f);
    for (const n of names) for (let i = 0; i < 3; i++) maxDev = Math.max(maxDev, Math.abs(pos[n][i] - base[n][i]));
    if (pos.axis[0] !== 1 || pos.axis[1] !== 0 || pos.axis[2] !== 0) maxDev = Infinity;
  }
  console.log(`front gear world position: [${base.stage2SunFrontGear}] axis [${base.axis}]`);
  console.log(`max positional deviation over 1800 frames: ${maxDev} world units`);
  if (maxDev > 1e-9) { console.log('FAIL mounting position constant'); process.exit(1); }
  console.log('PASS mounting position constant (REAL/16X/128X transitions included)');
}
