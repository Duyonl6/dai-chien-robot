import {buildStage1Layout, MATERIALS} from '/Users/taducduy/Documents/DaiChienRobot/demo/public/city-map.js';
const {layers} = buildStage1Layout(); const P = layers.props; const e = 0.02;
for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
  const a = P[i], b = P[j];
  if (a.minX + e < b.maxX && b.minX + e < a.maxX && a.minY + e < b.maxY && b.minY + e < a.maxY) console.log('chồng', a.id, b.id, [a.minX,a.maxX,a.minY,a.maxY].map(v=>v.toFixed(2)).join(','), '|', [b.minX,b.maxX,b.minY,b.maxY].map(v=>v.toFixed(2)).join(','));
}
for (const b of P.filter(p => p.kind === 'building')) for (let y = Math.floor(b.minY + .15); y <= Math.floor(b.maxY - .15); y++) for (let x = Math.floor(b.minX + .15); x <= Math.floor(b.maxX - .15); x++) if (layers.ground[y]?.[x]?.material === MATERIALS.ASPHALT) { console.log('tràn nhựa', b.id, x, y); break; }
