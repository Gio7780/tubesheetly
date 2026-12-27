/* Office mode: the full picture for planning, quoting and follow-up. */
function officeList(){return `<header><b class=brand>Tubesheetly</b><span class=sp></span>${modeSwitch()}<button data-a=bk class=b>Backup</button><button data-a=new class="b p">New baghouse</button></header>${warn()}<main>`+
(D.bh.map(h=>{const s=stats(h);return `<div class=card data-a=open data-id=${h.id}><b>${esc(h.name)}</b><div class=mu>${esc(h.site)}</div><div class=mu>${s.n} bags · ${s.f} faults · avg age ${av(s)}</div></div>`}).join('')||'<p class=mu>No baghouses yet. Tap New baghouse to add one.</p>')+
'<p class="mu nt">Everything is saved on this device only. Use Backup to copy it somewhere safe.</p></main>'}
function officeDetail(h){const s=stats(h),c=comp(h);
const leg=V.mode==='age'?'<span><i style="background:hsl(130,60%,38%)"></i>New</span><span><i style="background:hsl(0,60%,38%)"></i>36+ months</span><span><i style="background:var(--bd)"></i>No install date</span><span>Ring = fault status</span>':SL.map((l,i)=>`<span><i style="background:var(--s${i})"></i>${l}</span>`).join('');
return `<header><button data-a=home class=b aria-label=Back>${ic('back')}</button><b class=t>${esc(h.name)}</b><span class=sp></span>${modeSwitch()}${undoBtn(h)}${visit(h)?'<button data-a=fin class=b>Finish inspection</button>':'<button data-a=start class=b>Start inspection</button>'}<button data-a=edit class=b>Edit</button></header>${warn()}<main>
<div class=chips><span>${s.n} bags</span><span>${s.f} faults (${(100*s.f/s.n).toFixed(1)}%)</span><span>Avg age ${av(s)}</span></div>
${compTabs(h,c)}
<div class=seg><button class="b${V.mode==='st'?' on':''}" data-a=mode data-m=st>Fault status</button><button class="b${V.mode==='age'?' on':''}" data-a=mode data-m=age>Bag age</button><button class=b data-a=org>Turn map</button></div>
<div class=grid data-keep=map>${grid(h,c)}</div><div class=leg>${leg}</div>
${visitsCard(h)}
<div class=card><b>Parts needed</b><div class=bom><div><b>${s.bags}</b><span class=mu>Bags</span></div><div><b>${s.cages}</b><span class=mu>Cages</span></div><div><b>${s.plugs}</b><span class=mu>Plugged on file</span></div></div></div>
${s.f>=2&&s.r1/s.f>0.5?`<div class=hint>Pattern hint, unverified: ${Math.round(100*s.r1/s.f)}% of faults are in Row 1. Check the inlet baffle for dust abrasion.</div>`:''}
<button class="b p" style="width:100%" data-a=repflag>${V.conf?'Tap again to confirm':'Mark flagged bags and cages as replaced'}</button>
<p class=mu>Tap a bag to set status, dates and notes. Tap a row label to update the whole row.</p></main>`}

// The tech who made a change, for the history lines.
const who=(h,e)=>{const v=e.vi&&h.visits.find(x=>x.id===e.vi);return v&&v.tech?' · '+esc(v.tech):''};

function visitsCard(h){
  const loose=Object.values(h.pos).reduce((n,p)=>n+p.ev.filter(e=>!e.vi).length,0);
  const rows=h.visits.slice().sort((a,b)=>a.d<b.d?1:-1).map(v=>{const s=visitSum(h,v);
    return `<tr><td><button class=lnk data-a=visit data-id="${esc(v.id)}">${esc(nice(v.d))}</button></td><td>${esc(v.tech)||'<span class=mu>Not set</span>'}</td><td>${esc(v.cust)||'<span class=mu>Not set</span>'}</td><td>${s.found||'No faults'}</td><td>${s.done||'Nothing'}</td><td>${v.end?'Finished':'In progress'}</td></tr>`}).join('');
  return `<section class=card><h2>Visits</h2>${rows?`<div class=tw><table><thead><tr><th>Date<th>Tech<th>Customer<th>Found<th>Work done<th>Status</thead><tbody>${rows}</tbody></table></div>`:'<p class=mu>No inspections yet. Start one and every change you make is grouped under it.</p>'}
${loose?`<p class=mu>${loose} change${loose>1?'s were':' was'} made outside a visit.</p>`:''}</section>`}

function visitSheet(h){
  const v=h.visits.find(x=>x.id===S.id),s=visitSum(h,v);
  return `<div class=sh><div class=hd><b>Visit on ${esc(nice(v.d))}</b><button data-a=close class=b>Close</button></div>
<p>Found: ${s.found||'no faults'}.<br>Work done: ${s.done||'nothing'}.</p>${visitFields(v)}
<button class="b d wide" data-a=delvisit>${S.cd?'Tap again to delete. Bag changes are kept.':'Delete visit'}</button></div>`}
