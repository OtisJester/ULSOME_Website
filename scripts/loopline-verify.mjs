// 驗證迴線每一關的參考解都能通關：node scripts/loopline-verify.mjs
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const base = pathToFileURL(path.resolve('public/play/loopline/js')).href;
const { simulate } = await import(base + '/sim.js');
const { buildLevels } = await import(base + '/levels.js');
let bad = 0;
for (const lv of buildLevels()) {
  const r = simulate(lv, lv.solution, 20000);
  const ok = r.status === 'won' && lv.targets.length > 0;
  if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'NG '} ${lv.id}. ${lv.name} [${lv.rule.type}] ink=${lv.ink} targets=${lv.targets.length} -> ${r.status}, copies=${r.copies}`);
}
process.exit(bad ? 1 : 0);
