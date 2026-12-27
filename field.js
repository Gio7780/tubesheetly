/* Field mode: what a tech with gloves sees inside a dark baghouse.
   One job per screen, giant targets, no stats and no history. Those live in office.js. */

function fieldList(){
  const cards=D.bh.map(h=>`<button class=fcard data-a=open data-id=${h.id}><b>${esc(h.name)}</b>${h.site?`<span>${esc(h.site)}</span>`:''}</button>`).join('');
  return `<header><b class=brand>Tubesheetly</b><span class=sp></span>${modeSwitch()}</header>${warn()}
<main class=flist><h1>Pick a baghouse</h1>${cards||'<p class="mu nt">No baghouses on this device yet.</p>'}
<button class="b big" data-a=new>${ic('add')}New baghouse</button></main>`}

function fieldDetail(h){
  const c=comp(h);
  return `<header><button data-a=home class="b sq" aria-label="Back to baghouses">${ic('back')}</button><b class=t>${esc(h.name)}</b></header>${warn()}
${compTabs(h,c)}
<main class=fmain><div class=grid data-keep=map>${grid(h,c)}</div></main>
<footer class=bar>${undoBtn(h)}</footer>`}

// Sheet for one bag, or one whole row. Same actions as office, without dates, media, notes or history.
function fieldPos(){
  const h=H(),one=S.ks.length===1,p=P(h,S.ks[0]);
  return `<div class=sh><div class=hd><b class=ft>${esc(S.title)}</b><button data-a=close class="b sq" aria-label=Close>${ic(4)}</button></div>
<div class="sts fsts">${[1,2,3,4,0].map(i=>`<button data-a=st data-n=${i} class="b st s${i}${one&&p.st===i?' cur':''}">${ic(i)}${SL[i]}</button>`).join('')}</div>
<div class=two><button class="b big" data-a=rep data-t=bag>New bag</button><button class="b big" data-a=rep data-t=cage>New cage</button></div></div>`}
