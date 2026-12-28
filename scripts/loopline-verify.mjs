// 驗證迴線每一關的參考解都能通關：node scripts/loopline-verify.mjs
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const base = pathToFileURL(path.resolve('public/play/loopline/js')).href;
const { simulate } = await import(base + '/sim.js');
const { buildLevels } = await import(base + '/levels.js');
let bad = 0;
for (const lv of buildLevels()) {
  const r = simulate(lv, lv.solution, 20000);
  const issues = [];
  if (r.status !== 'won') issues.push(`status=${r.status}`);
  if (lv.targets.length === 0) issues.push('no-targets');
  const oob = lv.targets.filter((t) => t.x < 45 || t.x > 555 || t.y < 60 || t.y > 840);
  if (oob.length) issues.push(`oob=${oob.length}`);
  let minTT = Infinity, minTO = Infinity;
  for (let i = 0; i < lv.targets.length; i++) {
    for (let j = i + 1; j < lv.targets.length; j++) {
      minTT = Math.min(minTT, Math.hypot(lv.targets[i].x - lv.targets[j].x, lv.targets[i].y - lv.targets[j].y));
    }
    for (const o of lv.obstacles) {
      minTO = Math.min(minTO, Math.hypot(lv.targets[i].x - o.x, lv.targets[i].y - o.y) - lv.targets[i].r - o.r);
    }
  }
  if (minTT < 55) issues.push(`minTT=${Math.round(minTT)}`);
  if (minTO < 10) issues.push(`minTO=${Math.round(minTO)}`);
  const events = r.run ? r.run.events : [];
  const wallBounces = events.filter((e) => e.type === 'bounce' && !e.edge).length;
  const portalHits = events.filter((e) => e.type === 'portal').length;
  if (lv.walls.length > 0 && wallBounces < 1) issues.push('unused-wall');
  if (lv.portals.length > 0 && portalHits < 1) issues.push('unused-portal');
  const ok = issues.length === 0;
  if (!ok) bad++;
  console.log(
    `${ok ? 'OK ' : 'NG '} ${String(lv.id).padStart(2)}. Ch${lv.chapter} ${lv.name} [${lv.rule.type}${lv.rule.deg ? ':' + lv.rule.deg : ''}] edge=${lv.edgeBounce !== false ? 'on' : 'off'} ink=${lv.ink} T=${lv.targets.length} -> ${r.status}, copies=${r.copies}, w=${wallBounces}, p=${portalHits}${issues.length ? ' ISSUES:' + issues.join(',') : ''}`,
  );
}
process.exit(bad ? 1 : 0);
