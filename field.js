/* Field mode: what a tech with gloves sees inside a dark baghouse.
   One job per screen, giant targets, no stats and no history. Those live in office.js. */

function fieldList(){
  const cards=D.bh.map(h=>`<button class=fcard data-a=open data-id=${h.id}><b>${esc(h.name)}</b>${h.site?`<span>${esc(h.site)}</span>`:''}${visit(h)?'<span class=open>Inspection in progress</span>':''}</button>`).join('');
  return `<header><b class=brand>Tubesheetly</b><span class=sp></span>${themeBtn()}${modeSwitch()}</header>${warn()}
<main class=flist><h1>Pick a baghouse</h1>${cards||'<p class="mu nt">No baghouses on this device yet.</p>'}
<button class="b big" data-a=new>${ic('add')}New baghouse</button></main>`}

function fieldDetail(h){
  if(V.row!=null)return fieldWalk(h);
  const c=comp(h),w=walkAt(h);
  return `<header><button data-a=home class="b sq" aria-label="Back to baghouses">${ic('back')}</button><button data-a=edit class=nm aria-label="Edit baghouse: ${esc(h.name)}"><b>${esc(h.name)}</b>${ic('pen')}</button>${themeBtn()}<button data-a=ui data-m=office class="b tight">Office</button></header>${warn()}
${strip(h)}
${compTabs(h,c)}
<main class=fmain><div class=grid data-keep=map>${grid(h,c)}</div>
<div class=door>Access door side</div></main>
<footer class=bar>${brushes()}<div class=acts>${undoBtn(h)}<button class="b big p" data-a=walk><span>Walk the rows${w?`<small>Back to ${h.comps>1?`comp ${w.c+1}, `:''}row ${w.r+1}</small>`:''}</span></button></div></footer>`}

// Starting an inspection is optional. Bags can be marked without one.
function strip(h){const v=visit(h);
  return `<div class=strip>${v?`<div class=vis><b>Inspecting</b><span>${[v.tech,nice(v.d)].filter(Boolean).map(esc).join(', ')}</span></div><button class=b data-a=fin>Finish</button>`:'<button class="b grow" data-a=start>Start inspection</button>'}<button class=b data-a=setup>Set up map</button></div>`}

// Sheet for one bag, or one whole row. Same actions as office, without dates, media, notes or history.
function fieldPos(){
  const h=H(),one=S.ks.length===1,p=P(h,S.ks[0]);
  return `<div class=sh><div class=hd><b class=ft>${esc(S.title)}</b><button data-a=close class="b sq" aria-label=Close>${ic(4)}</button></div>
<div class="sts fsts">${[1,2,3,4,0].map(i=>`<button data-a=st data-n=${i} class="b st s${i}${one&&p.st===i?' cur':''}">${ic(i)}${SL[i]}</button>`).join('')}</div>
<div class=two><button class="b big" data-a=rep data-t=bag>New bag</button><button class="b big" data-a=rep data-t=cage>New cage</button></div></div>`}

// Pick a status once, then tap every bag that has it. Tap the status again to put it down.
function brushes(){
  const names={1:'UV leak',2:'Torn',3:'Bad cage',4:'Plugged',0:'OK',bag:'New bag'};
  const on=V.br!=null;
  return `<p class=say role=status>${on?`Now tap every bag: <b>${V.br==='bag'?'New bag':SL[V.br]}</b>`:'Pick one, then tap the bags'}</p>
<div class=brs>${[1,2,3,4,0,'bag'].map(n=>`<button data-a=brush data-n=${n} class="b st s${n}${V.br===n?' pick':''}" aria-pressed=${V.br===n}>${ic(n==='bag'?'add':n)}${names[n]}</button>`).join('')}</div>`}

// Walk mode: one row at a time, the way a tech moves through the baghouse.
// The next stop is the next row, then row 1 of the next compartment, then null at the end.
function stepRow(h,n){
  const i=comp(h)*h.rows+V.row+n;
  return i<0||i>=h.comps*h.rows?null:{c:Math.floor(i/h.rows),r:i%h.rows}}

function fieldWalk(h){
  const c=comp(h),r=V.row=Math.min(V.row,h.rows-1),nx=stepRow(h,1),pv=stepRow(h,-1);
  // Long rows wrap after 5 or 10 bags, which is easier to count than an odd number.
  const fit=Math.floor((innerWidth-14)/72),per=h.cols<=fit?h.cols:fit>=10?10:fit>=5?5:fit;
  // Walkways next to this row, named by the side they are on as seen from the door.
  const names=h.rot?['left','right']:['far','near'],i=order(h.rows,flipR(h)).indexOf(r),dr=decks(h,'r');
  const side=n=>dr.includes(i+n)?`<div class=dk><span>Walkway, ${names[n]} side</span></div>`:'';
  const cut=h.walk.filter(w=>w[0]==='b').map(w=>+w.slice(1)).filter(n=>n>0&&n<h.cols).sort((a,b)=>a-b);
  const split=cut.length?`<p class=rowtip>Walkway between bags ${cut.map(n=>`${n} and ${n+1}`).join(', ')}</p>`:'';
  const nextText=!nx?(visit(h)?'Finish':'Done'):nx.c!==c?`Next: comp ${nx.c+1}`:'Next row';
  return `<header class=wh><button data-a=map class="b exit">${ic('map')}Exit to map</button><div class=wt role=status><b>Row ${r+1} of ${h.rows}</b><span>${h.comps>1?`Comp ${c+1}, `:''}${esc(h.name)}</span></div></header>${warn()}
<div class=prog aria-hidden=true>${Array.from({length:h.rows},(_,i)=>`<i class="${i<r?'past':i===r?'now':''}"></i>`).join('')}</div>
<main class="fmain wmain">${side(0)}<div class=wrow style="--per:${per}">${(h.rot?order(h.cols,false):order(h.cols,flipC(h))).map(b=>cellBtn(h,c,r,b)).join('')}</div>${h.rot?`<p class=rowtip>Bag 1 is at the ${flipC(h)?'near':'far'} end of the row</p>`:''}${split}${side(1)}</main>
<footer class=bar>${brushes()}<div class="acts wk">${undoBtn(h)}<button class="b go sq" data-a=prev aria-label="Previous row" ${pv?'':'disabled'}>${ic('back')}</button><button class="b go p" data-a=next>${nextText}${nx?ic('fwd'):ic(0)}</button></div></footer>`}
