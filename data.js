/* Storage layer. The UI must only talk to Data, never to localStorage directly.
   To move to IndexedDB or a cloud backend later, change only this file. */
const Data=(()=>{
const KEY='bhm.v1',PREFS='bhm.prefs';
// MIG[i] upgrades schema version i to i+1. Never edit old entries, only append.
const MIG=[d=>{d.v=1;return d},
// 2: org is the corner of row 1, bag 1 as seen from the access door: t(op) or b(ottom), then l(eft) or r(ight).
d=>{d.bh.forEach(h=>{h.org='tl'});d.v=2;return d},
// 3: visits group changes. Older events carry no visit id, and none is made up for them.
d=>{d.bh.forEach(h=>{h.visits=[]});d.v=3;return d},
// 4: rot is 0 when rows run side to side as seen from the door, 1 when they run away from it.
d=>{d.bh.forEach(h=>{h.rot=0});d.v=4;return d},
// 5: walk lists the walkways. "r3" lies between rows 3 and 4, "b5" cuts through every row after bag 5.
d=>{d.bh.forEach(h=>{h.walk=[]});d.v=5;return d},
// 6: inlet is the end where dirty gas comes in: r1, rn, b1 or bn (first or last row, first or last bag). Empty means not known.
d=>{d.bh.forEach(h=>{h.inlet=''});d.v=6;return d},
// 7: shop holds the name, contact, logo and usual prices for reports and quotes.
d=>{d.shop={};d.v=7;return d}];
const empty=()=>({v:MIG.length,bh:[],shop:{}});
const BAD='This is not a Tubesheetly backup.';
// Text can be valid JSON and still miss parts that every screen needs.
const whole=h=>h&&h.pos&&Array.isArray(h.visits)&&Array.isArray(h.walk)&&Object.values(h.pos).every(p=>p&&Array.isArray(p.ev));
const migrate=d=>{
  if(!d||!Array.isArray(d.bh))throw new Error(BAD);
  d.v=d.v||0;
  if(d.v>MIG.length)throw Object.assign(new Error('This backup is from a newer version of the app. Update the app first.'),{newer:true});
  while(d.v<MIG.length)d=MIG[d.v](d);
  if(!d.shop||!d.bh.every(whole))throw new Error(BAD);
  return d};
const read=t=>{let d;try{d=JSON.parse(t)}catch(e){throw new Error(BAD)}return migrate(d)};
// Set when the saved data can't be read. Until it is cleared, save() refuses to write, so the original stays where it is.
// why: 'broken', 'newer' (saved by a newer app) or 'blocked' (the browser gives no access, so there is no text).
// kept: a second copy is safe under .corrupt. filed: the user saved it as a file, set by the app.
let bad=null;
// Never writes over an earlier copy. A different one goes to .corrupt.2, then .corrupt.3 and so on.
const keep=t=>{try{for(let i=1;;i++){const k=KEY+'.corrupt'+(i>1?'.'+i:''),x=localStorage.getItem(k);
  if(x===t)return true;
  if(x===null){localStorage.setItem(k,t);return localStorage.getItem(k)===t}}}catch(e){return false}};
// Only a restore or a fresh start the user asked for may replace unreadable data, and only when a copy of it exists.
const release=()=>{if(!bad.text||!(keep(bad.text)||bad.filed))throw new Error('Save the unreadable copy as a file first.');bad=null};
return{
  async load(){let t;bad=null;
    try{t=localStorage.getItem(KEY)}catch(e){bad={why:'blocked'};return empty()}
    try{return t?migrate(JSON.parse(t)):empty()}
    catch(e){bad={why:e.newer?'newer':'broken',text:t,kept:!e.newer&&keep(t)};return empty()}},
  bad:()=>bad,
  // An empty start after unreadable data. Marked as seeded, so the demo stays out.
  fresh(){release();return{...empty(),seeded:1}},
  async save(d){if(bad)return false;try{localStorage.setItem(KEY,JSON.stringify(d));return true}catch(e){return false}},
  // Preferences belong to this device (field tablet or office PC), so they stay out of backups.
  async loadPrefs(){try{return JSON.parse(localStorage.getItem(PREFS))||{}}catch(e){return{}}},
  async savePrefs(p){try{localStorage.setItem(PREFS,JSON.stringify(p));return true}catch(e){return false}},
  exportText:d=>JSON.stringify(d),
  // Reads a backup without changing anything, so the app can show what is in it first.
  checkText:read,
  importText(t){const d=read(t);
    if(bad)release();
    // The backup before this one is still good, so unreadable data never takes its place.
    else try{const p=localStorage.getItem(KEY);if(p)localStorage.setItem(KEY+'.prev',p)}catch(e){}
    return d}
}})();
