/* Map setup: one live drawing of the real tubesheet, seen from the access door.
   Nothing is saved until Save is tapped. S.d is the draft, with the same fields as the baghouse. */
const SETUP=['org','rot','walk','inlet'];
const openSetup=h=>({t:'map',d:Object.fromEntries(SETUP.map(k=>[k,structuredClone(h[k])]))});

// Where everything sits, in units of one bag. Top is far from the door, bottom is where the tech stands.
// dots: every bag with its place, it is its turn in the row as drawn. strips: walkways.
function layout(h){
  const rs=order(h.rows,flipR(h)),bs=order(h.cols,flipC(h)),dr=decks(h,'r'),db=decks(h,'b'),half=h.stag?.5:0,G=1.1,B=G+half,dots=[];
  // A walkway through staggered rows needs half a bag more, or it would run over the shifted ones.
  const gap=(ds,i,g)=>ds.filter(d=>d<=i).length*g;
  rs.forEach((r,li)=>bs.forEach((b,it)=>{
    const l=li+gap(dr,li,G)+.5,t=it+gap(db,it,B)+(isOff(h,r)?.5:0)+.5;
    dots.push({r,b,it,x:h.rot?l:t,y:h.rot?t:l})}));
  const L=h.rows+dr.length*G,T=h.cols+half+db.length*B,w=h.rot?L:T,t=h.rot?T:L;
  const strip=(ds,span,alongLines)=>ds.map((d,i)=>{const at=d+(alongLines?i*G:i*B+half)+.1,th=G-.2;
    return alongLines!==!!h.rot?{x:0,y:at,w:span,h:th}:{x:at,y:0,w:th,h:span}});
  return{dots,w,t,strips:[...strip(dr,T,true),...strip(db,L,false)]}}

function plan(h){
  const{dots,w,t,strips}=layout(h),big=Math.max(.5,Math.max(w,t)*.06),one=dots.find(d=>!d.r&&!d.b),last=dots.find(d=>!d.r&&d.b===h.cols-1);
  return `<svg class=plan viewBox="${-big} ${-big} ${w+2*big} ${t+2*big}" role=img aria-label="Tubesheet seen from the door">
${strips.map(s=>`<rect class=wky x=${s.x} y=${s.y} width=${s.w} height=${s.h} />`).join('')}<path d="M${one.x},${one.y}L${last.x},${last.y}" class=ln />${dots.map(d=>`<circle cx=${d.x} cy=${d.y} r=.34 class="${d.r?'':'r1'}"/>`).join('')}<circle cx=${one.x} cy=${one.y} r=${big} class=one /><text x=${one.x} y=${one.y} font-size=${big*1.3} class=onet>1</text></svg>`}

// Walkways. The arrows move a walkway the way they point on the drawing.
function editDeck(h,d){
  const w=[...S.d.walk],has=x=>w.includes(x),max=t=>t==='r'?h.rows:h.cols;
  if(d.do==='add'){const n=max(d.t),mid=Math.floor(n/2);
    const at=order(n+1,false).sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid)).find(i=>!has(d.t+i));if(at!=null)w.push(d.t+at)}
  else{const i=+d.i,t=w[i][0];
    if(d.do==='del')w.splice(i,1);
    else{const f=t==='r'?flipR(h):flipC(h),s=(d.do==='next')!==f?1:-1;let n=+w[i].slice(1)+s;
      while(has(t+n))n+=s;if(n>=0&&n<=max(t))w[i]=t+n}}
  S.d.walk=w}
function deckName(h,w){
  const n=+w.slice(1),r=w[0]==='r',max=r?h.rows:h.cols,one=r?'row':'bag';
  return n===0?`Next to ${one} 1`:n>=max?`Next to ${one} ${max}`:`Between ${one}s ${n} and ${n+1}`}

function mapSheet(h){
  const d={...h,...S.d},tab=S.tab||'bag1';
  const corner=(o,l)=>`<button class="b cn ${o}${d.org===o?' p':''}" data-a=mset data-f=org data-v=${o} aria-pressed=${d.org===o} aria-label="Bag 1 is ${l}">${d.org===o?'Bag 1':'Here'}</button>`;
  const run=(v,l,i)=>`<button class="b big${d.rot===v?' on':''}" data-a=mset data-f=rot data-v=${v} aria-pressed=${d.rot===v}>${ic(i)}${l}</button>`;
  const door=`<div class=door>${ic('you')}You, at the access door</div>`;
  const bag1=()=>`<p class=ask>Stand at the access door and look in. Tap the corner where row 1, bag 1 is.</p>
<div class=plb>${corner('tl','far left')}${corner('tr','far right')}${plan(d)}${corner('bl','near left')}${corner('br','near right')}</div>${door}
<p class=ask>From the door, rows run:</p>
<div class=two>${run(0,'Side to side','lr')}${run(1,'Away from you','ud')}</div>`;
  const walk=()=>{
    const row=(w,i)=>{const ud=(w[0]==='r')!==!!d.rot,b=(x,icon,l)=>`<button class="b sq" data-a=deck data-do=${x} data-i=${i} aria-label="${l}">${ic(icon)}</button>`;
      return `<div class=dw><b>${deckName(d,w)}</b>${b('prev',ud?'up':'back',ud?'Move away from the door':'Move left')}${b('next',ud?'down':'fwd',ud?'Move toward the door':'Move right')}${b('del',4,'Remove walkway')}</div>`};
    return `<p class=ask>Is there a walking deck between the bags? Add it and move it into place.</p>
${plan(d)}${door}
<div class=dws>${d.walk.map(row).join('')}</div>
<div class=two><button class="b big" data-a=deck data-do=add data-t=r>${ic('add')}Between rows</button><button class="b big" data-a=deck data-do=add data-t=b>${ic('add')}Through the rows</button></div>`};
  // The inlet is saved as an end of the tubesheet, not a side of the view, so turning the map never moves it.
  const inlet=()=>{const e=(t,first)=>t+(first?'1':'n');
    const top=d.rot?e('b',!flipC(d)):e('r',!flipR(d)),left=d.rot?e('r',!flipR(d)):e('b',!flipC(d)),opp=x=>x[0]+(x[1]==='1'?'n':'1');
    const side=(v,cls,l)=>`<button class="b sd ${cls}${d.inlet===v?' p':''}" data-a=mset data-f=inlet data-v=${v} aria-pressed=${d.inlet===v}>${d.inlet===v?'Gas in':l}</button>`;
    return `<p class=ask>On which side does the dirty gas come in? Look for the big duct on the outside, under the bags or at the hopper.</p>
<div class=pli>${side(top,'t','Far side')}${side(left,'l','Left')}${plan(d)}${side(opp(left),'r','Right')}${side(opp(top),'b2','Near side')}</div>${door}
<button class="b big wide${d.inlet?'':' on'}" data-a=mset data-f=inlet data-v="" aria-pressed=${!d.inlet}>Not sure</button>
<p class="mu nt">Office mode uses this to explain why bags fail where they do.</p>`};
  return `<div class="sh mapset"><div class=hd><b class=ft>Set up the map</b><button data-a=close class=b>${S.fresh?'Skip for now':'Cancel'}</button></div>
<div class=tabs role=tablist>${[['bag1','Bag 1'],['walk','Walkways'],['inlet','Gas inlet']].map(([k,l])=>`<button class="b${tab===k?' on':''}" role=tab aria-selected=${tab===k} data-a=mtab data-v=${k}>${l}</button>`).join('')}</div>
${tab==='walk'?walk():tab==='inlet'?inlet():bag1()}
<button class="b p big wide" data-a=savemap>Save map</button></div>`}
