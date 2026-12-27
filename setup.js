/* Map setup: one live drawing of the real tubesheet, seen from the access door.
   Nothing is saved until Save is tapped. S.d is the draft, with the same fields as the baghouse. */
const SETUP=['org','rot'];
const openSetup=h=>({t:'map',d:Object.fromEntries(SETUP.map(k=>[k,structuredClone(h[k])]))});

// The drawing. Top is far from the door, bottom is where the tech stands.
function plan(h){
  const rs=order(h.rows,flipR(h)),bs=order(h.cols,flipC(h)),dots=[];let one,last;
  rs.forEach((r,li)=>bs.forEach((b,it)=>{
    const o=isOff(h,r)?.5:0,x=h.rot?li:it+o,y=h.rot?it+o:li,p=[x+.5,y+.5];
    if(!r&&!b)one=p;if(!r&&b===h.cols-1)last=p;
    dots.push(`<circle cx=${p[0]} cy=${p[1]} r=.34 class="${r?'':'r1'}"/>`)}));
  const w=(h.rot?h.rows:h.cols+(h.stag?.5:0)),t=(h.rot?h.cols+(h.stag?.5:0):h.rows),big=Math.max(.5,Math.max(w,t)*.06);
  return `<svg class=plan viewBox="${-big} ${-big} ${w+2*big} ${t+2*big}" role=img aria-label="Tubesheet seen from the door">
<path d="M${one}L${last}" class=ln />${dots.join('')}<circle cx=${one[0]} cy=${one[1]} r=${big} class=one /><text x=${one[0]} y=${one[1]} font-size=${big*1.3} class=onet>1</text></svg>`}

function mapSheet(h){
  const d={...h,...S.d};
  const corner=(o,l)=>`<button class="b cn ${o}${d.org===o?' p':''}" data-a=mset data-f=org data-v=${o} aria-pressed=${d.org===o} aria-label="Bag 1 is ${l}">${d.org===o?'Bag 1':'Here'}</button>`;
  const run=(v,l,i)=>`<button class="b big${d.rot===v?' on':''}" data-a=mset data-f=rot data-v=${v} aria-pressed=${d.rot===v}>${ic(i)}${l}</button>`;
  return `<div class="sh mapset"><div class=hd><b class=ft>Set up the map</b><button data-a=close class=b>Cancel</button></div>
<p class=ask>Stand at the access door and look in. Tap the corner where row 1, bag 1 is.</p>
<div class=plb>${corner('tl','far left')}${corner('tr','far right')}${plan(d)}${corner('bl','near left')}${corner('br','near right')}</div>
<div class=door>${ic('you')}You, at the access door</div>
<p class=ask>From the door, rows run:</p>
<div class=two>${run(0,'Side to side','lr')}${run(1,'Away from you','ud')}</div>
<button class="b p big wide" data-a=savemap>Save map</button></div>`}
