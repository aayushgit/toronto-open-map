/* Symbols. Storybook ones are drawn in ink; Depth and Modern share simple flat ones. Each is about 30 units wide. */
const INK = '#22202a';
const poly=(g,p,f)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();if(f){g.fillStyle=f;g.fill()}g.stroke()};
function story(g,kind,x,y,s,hot){
  g.save();g.translate(x,y);g.scale(s,s);g.lineJoin='round';g.lineCap='round';
  g.fillStyle='rgba(28,30,34,.35)';g.beginPath();g.ellipse(-3,12,16,6,0,0,7);g.fill();
  for(const pass of[0,1]){
    g.strokeStyle=pass?INK:(hot?'#ffd24a':'#fff8e6');g.lineWidth=pass?1.9:hot?9:6;
    if(kind=='fire'){poly(g,[[-13,12],[-13,-1],[13,-1],[13,12]],'#f3dfc0');poly(g,[[-16,0],[-10,-9],[10,-9],[16,0]],'#d4472a');poly(g,[[5,-8],[5,-18],[12,-18],[12,-8]],'#f3dfc0');poly(g,[[3,-17],[8.5,-25],[14,-17]],'#d4472a');
      if(pass){poly(g,[[-9,12],[-9,4],[-1,4],[-1,12]],'#8e2c18');poly(g,[[2,12],[2,4],[10,4],[10,12]],'#8e2c18')}}
    if(kind=='police'){g.beginPath();g.moveTo(0,-15);g.quadraticCurveTo(7,-9,14,-11);g.quadraticCurveTo(15,8,0,15);g.quadraticCurveTo(-15,8,-14,-11);g.quadraticCurveTo(-7,-9,0,-15);g.fillStyle='#1f3560';g.fill();g.stroke();
      if(pass){g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?3:7;g.lineTo(r*Math.cos(a),r*Math.sin(a)-1)}g.closePath();g.fillStyle='#f2c75a';g.fill()}}
    if(kind=='ems'){g.beginPath();g.arc(0,0,13.5,0,7);g.fillStyle='#fffaf0';g.fill();g.stroke();
      if(pass){g.fillStyle='#12805c';for(let i=0;i<3;i++){g.save();g.rotate(i*Math.PI/3);g.fillRect(-2.6,-9.5,5.2,19);g.restore()}}}
    if(kind=='wat'){g.beginPath();g.moveTo(0,-17);g.bezierCurveTo(3,-8,13,-2,12,6);g.bezierCurveTo(11,17,-11,17,-12,6);g.bezierCurveTo(-13,-2,-3,-8,0,-17);g.closePath();g.fillStyle='#1f8fc4';g.fill();g.stroke();if(pass){g.beginPath();g.arc(1,5,6.5,.2,1.7);g.strokeStyle='#fff';g.lineWidth=2.4;g.stroke()}}
    if(kind=='lib'){poly(g,[[0,-6],[-14,-10],[-14,8],[0,12],[14,8],[14,-10]],'#e6a532');
      if(pass){poly(g,[[0,-6],[-11,-10],[-11,5],[0,9]],'#fffaf0');poly(g,[[0,-6],[11,-10],[11,5],[0,9]],'#fffaf0')}}
    if(kind=='dc'){g.beginPath();g.moveTo(-17,7);g.quadraticCurveTo(-13,3,-11,1);g.bezierCurveTo(-11,-18,11,-18,11,1);g.quadraticCurveTo(13,3,17,7);g.quadraticCurveTo(0,13,-17,7);g.closePath();g.fillStyle='#ffffff';g.fill();g.stroke();
      if(pass){g.strokeStyle='#d9a520';g.lineWidth=2.4;for(const y of[-1.5,2.8]){g.beginPath();g.moveTo(-10.6,y);g.quadraticCurveTo(0,y+4,10.6,y);g.stroke()}g.strokeStyle=INK;g.lineWidth=1.5;poly(g,[[-3.6,-5],[0,-12],[3.6,-5],[0,-1.5]],'#d4472a')}}
    if(kind=='fp'){g.beginPath();g.moveTo(-13,-13);g.lineTo(13,-13);g.lineTo(13,1);g.quadraticCurveTo(11,11,0,16);g.quadraticCurveTo(-11,11,-13,1);g.closePath();g.fillStyle='#fffaf0';g.fill();g.stroke();
      if(pass){g.beginPath();g.moveTo(1,-11);g.bezierCurveTo(2,-5,9,-3,8,4);g.bezierCurveTo(7,12,-7,12,-8,4);g.bezierCurveTo(-8,0,-5,-2,-4,-5);g.bezierCurveTo(-2,-3,-1,-2,-1,-1);g.bezierCurveTo(1,-4,1,-7,1,-11);g.fillStyle='#e0561f';g.fill();g.lineWidth=1.5;g.stroke();g.beginPath();g.ellipse(0,6,2.8,3.4,0,0,7);g.fillStyle='#f7c548';g.fill()}}
    if(kind=='co'){g.beginPath();for(let i=0;i<4;i++){const a=i*Math.PI/2,c=Math.cos(a),z=Math.sin(a),t=(x,y)=>[x*c-y*z,x*z+y*c];i?g.lineTo(...t(3.6,-3.6)):g.moveTo(...t(3.6,-3.6));g.lineTo(...t(15,-9));g.quadraticCurveTo(...t(11.5,0),...t(15,9));g.lineTo(...t(3.6,3.6))}g.closePath();g.fillStyle='#e9b52f';g.fill();g.stroke();if(pass){g.beginPath();g.arc(0,0,5,0,7);g.fillStyle='#b5321a';g.fill();g.stroke()}}
    if(kind=='pe'){poly(g,[[-13,-4],[-4,-5],[11,-13],[11,11],[-4,4],[-13,3]],'#2c8f86');if(pass){poly(g,[[-9,4],[-7,13],[-2,13],[-4,4]],'#f6eeda');g.beginPath();g.moveTo(-4,-5);g.lineTo(-4,4);g.stroke()}}
    if(kind=='tr'){poly(g,[[-8,14],[-6,-13],[6,-13],[8,14]],'#b98d5b');if(pass){g.beginPath();for(const y of[-6,1,8]){g.moveTo(-7,y);g.lineTo(7,y)}g.moveTo(-6.5,-6);g.lineTo(7,1);g.moveTo(7,1);g.lineTo(-7.5,8);g.stroke();poly(g,[[-9,-13],[-9,-17],[9,-17],[9,-13]],'#d4472a')}}
  }
  g.restore()
}

import { KIND } from './styles.js';
const FLAT = { fire: ['#ff3b30', 'flame'], police: ['#2f5fd0', 'shield'], ems: ['#12805c', 'cross'], lib: ['#a0621c', 'book'], wat: ['#0f77bd', 'drop'] }, ROLE = { dc: ['DC', '#1c1c1e'], fp: ['FP', '#c2560c'], co: ['CMD', '#8a1f1f'], pe: ['ED', '#0b7a70'], tr: ['TR', '#6b5a2e'] };
function glyph(g, n) {
  g.beginPath();
  if (n == 'flame') { g.moveTo(1, -9); g.bezierCurveTo(2, -4, 8, -2, 7, 4); g.bezierCurveTo(6, 11, -6, 11, -7, 4); g.bezierCurveTo(-7, 1, -4, -1, -3, -4); g.bezierCurveTo(-2, -2, -1, -2, -1, -1); g.bezierCurveTo(1, -3, 1, -6, 1, -9); }
  if (n == 'shield') { g.moveTo(0, -9); g.lineTo(7, -6); g.quadraticCurveTo(8, 5, 0, 9); g.quadraticCurveTo(-8, 5, -7, -6); }
  if (n == 'cross') { g.rect(-2.6, -8, 5.2, 16); g.rect(-8, -2.6, 16, 5.2); }
  if (n == 'book') { g.moveTo(0, -5); g.lineTo(-8, -7); g.lineTo(-8, 5); g.lineTo(0, 7); g.lineTo(8, 5); g.lineTo(8, -7); }
  if (n == 'drop') { g.moveTo(0, -10); g.bezierCurveTo(3, -4, 8, 0, 7, 4); g.bezierCurveTo(6, 11, -6, 11, -7, 4); g.bezierCurveTo(-8, 0, -3, -4, 0, -10); }
  if (n == 'h') { g.rect(-7, -8, 4, 16); g.rect(3, -8, 4, 16); g.rect(-3, -2, 6, 4); }
  if (n == 'star') for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 4 : 9.5; g.lineTo(r * Math.cos(a), r * Math.sin(a)); }
  if (n == 'flag') { g.rect(-6, -9, 2.4, 18); g.moveTo(-3.6, -9); g.lineTo(8, -5); g.lineTo(-3.6, -.5); }
  if (n == 'school') { g.moveTo(0, -8); g.lineTo(10, -3); g.lineTo(0, 2); g.lineTo(-10, -3); g.closePath(); g.rect(-5, 2, 10, 5); }
  if (n == 'train') { g.roundRect(-6, -8.5, 12, 14, 3); g.moveTo(-5, 6.5); g.lineTo(-7.5, 9.5); g.lineTo(-4.5, 9.5); g.lineTo(-2.5, 6.5); g.moveTo(5, 6.5); g.lineTo(7.5, 9.5); g.lineTo(4.5, 9.5); g.lineTo(2.5, 6.5); g.rect(4, -5.5, -8, 5); }
  if (n == 'bus') { g.roundRect(-8.5, -7, 17, 12, 2.5); g.rect(6.5, -4.6, -13, 4.4); g.rect(-6.5, 5, 3.4, 3.4); g.rect(3.1, 5, 3.4, 3.4); }
  if (n == 'bin') { g.rect(-8, -7.5, 16, 2.8); g.rect(-2.8, -9.6, 5.6, 2.2); g.moveTo(-6.4, -3.4); g.lineTo(6.4, -3.4); g.lineTo(5.2, 9); g.lineTo(-5.2, 9); }
  if (n == 'wrench') { g.moveTo(-8.6, 6); g.lineTo(1, -3.6); g.arc(4, -5, 4.6, 2.7, 5.1); g.lineTo(3.4, -5.6); g.lineTo(5.2, -3.6); g.lineTo(8.8, -5.6); g.arc(4, -5, 4.6, 0, 1.6); g.lineTo(-6, 8.6); }
  if (n == 'anchor') { g.rect(-1.4, -5, 2.8, 13); g.rect(-5, -4, 10, 2.4); g.moveTo(2.2, -7.4); g.arc(0, -7.4, 2.2, 0, 7); g.moveTo(-8.6, 2); g.quadraticCurveTo(-7, 9.4, 0, 9.6); g.quadraticCurveTo(7, 9.4, 8.6, 2); g.lineTo(5.6, 3.6); g.quadraticCurveTo(4, 6.8, 0, 6.9); g.quadraticCurveTo(-4, 6.8, -5.6, 3.6); }
  if (n == 'bed') { g.rect(-9, -7, 2.6, 14); g.rect(-6.4, 1, 15.4, 3.2); g.rect(6.6, 4, 2.4, 3); g.moveTo(-1.6, -2.2); g.arc(-3.6, -2.2, 2.2, 0, 7); g.roundRect(-.6, -3.6, 9.6, 4, 1.6); }
  if (n == 'blocks') { g.rect(-8.4, .4, 7.8, 7.8); g.rect(.6, .4, 7.8, 7.8); g.rect(-3.9, -8.6, 7.8, 7.8); }
  if (n == 'people') { for (const [x, y, r] of [[0, -5, 3], [-6.4, -3, 2.3], [6.4, -3, 2.3]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.moveTo(-4.4, 8); g.quadraticCurveTo(-4.4, -.8, 0, -.8); g.quadraticCurveTo(4.4, -.8, 4.4, 8); g.closePath(); g.moveTo(-9.6, 7); g.quadraticCurveTo(-9.6, .4, -5.2, .6); g.lineTo(-5.6, 7); g.closePath(); g.moveTo(9.6, 7); g.quadraticCurveTo(9.6, .4, 5.2, .6); g.lineTo(5.6, 7); }
  if (n == 'bowl') { g.ellipse(0, 0, 9.4, 6.6, 0, 0, 7); g.closePath(); g.ellipse(0, 0, 5.4, 3.2, 0, 7, 0, true); }
  if (n == 'bag') { g.roundRect(-7.4, -3.6, 14.8, 12.2, 1.6); g.moveTo(-4.4, -3.6); g.quadraticCurveTo(-4, -9.6, 0, -9.6); g.quadraticCurveTo(4, -9.6, 4.4, -3.6); g.lineTo(2.4, -3.6); g.quadraticCurveTo(2.2, -7.4, 0, -7.4); g.quadraticCurveTo(-2.2, -7.4, -2.4, -3.6); }
  if (n == 'arch') { g.moveTo(-7.4, 8.6); g.lineTo(-7.4, -1); g.quadraticCurveTo(-6.6, -6.4, 0, -9.8); g.quadraticCurveTo(6.6, -6.4, 7.4, -1); g.lineTo(7.4, 8.6); g.lineTo(2.6, 8.6); g.lineTo(2.6, 3.4); g.quadraticCurveTo(2.4, .8, 0, -.4); g.quadraticCurveTo(-2.4, .8, -2.6, 3.4); g.lineTo(-2.6, 8.6); }
  if (n == 'dot') g.arc(0, 0, 4, 0, 7);
  g.closePath(); g.fill(['train', 'bus', 'bowl', 'bag', 'arch'].includes(n) ? 'evenodd' : 'nonzero');
}
export const SYMBOLS = { dot: 'Dot', h: 'Hospital', cross: 'Cross', school: 'School', star: 'Star', flag: 'Flag', shield: 'Shield', flame: 'Flame', drop: 'Drop' };
/* a coloured marker with a white symbol, for Depth, Modern and any layer you add */
export function marker(g, m, name, colour, x, y, s, hot) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const shape = r => { g.beginPath(); if (m.id == 'modern') g.roundRect(-r, -r, 2 * r, 2 * r, 5); else g.arc(0, 0, r, 0, 7); };
  if (m.id == 'depth') { g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 5; g.shadowOffsetY = 2; }
  shape(17); g.fillStyle = hot ? '#ffd60a' : m.id == 'story' ? '#fff8e6' : '#fff'; g.fill(); g.shadowColor = 'transparent';
  shape(14.4); g.fillStyle = colour; g.fill(); if (m.id == 'story') { g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); }
  g.fillStyle = '#fff'; g.scale(1.15, 1.15); glyph(g, name); g.restore();
}
export function icon(g, m, kind, x, y, s, hot) {
  if (KIND[kind]) return marker(g, m, KIND[kind].g, KIND[kind].c, x, y, s * .92, hot);
  if (m.id == 'story') return story(g, kind, x, y, s, hot);
  if (FLAT[kind]) return marker(g, m, FLAT[kind][1], kind == 'fire' ? m.fire : FLAT[kind][0], x, y, s, hot);
  const [t, c] = ROLE[kind]; g.save(); g.translate(x, y); g.scale(s, s); g.font = `700 14px ${m.body}`; const w = Math.max(26, g.measureText(t).width + 10);
  g.beginPath(); g.roundRect(-w / 2, -10, w, 20, m.id == 'depth' ? 10 : 4); g.fillStyle = c; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 1); g.restore();
}
export const tree = (()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),blob=(r,n,x,y,f,st)=>{g.beginPath();for(let i=0;i<n;i++){const a=i/n*6.283;g.arc(32+x+Math.cos(a)*r*.72,32+y+Math.sin(a)*r*.72,r*.36,a-1.25,a+1.25)}g.closePath();g.fillStyle=f;g.fill();if(st){g.lineWidth=2.4;g.strokeStyle=INK;g.stroke()}};
  g.fillStyle='rgba(20,40,34,.32)';g.beginPath();g.arc(27,38,24,0,7);g.fill();blob(24,10,0,0,'#4c7d57',1);blob(17,8,2,-3,'#74a350');blob(10,7,4,-5,'#9ac45f');return c})();
