/* Office mode: the full picture for planning, quoting and follow-up. */
const lastVisit=h=>h.visits.reduce((m,v)=>!m||v.d>m.d?v:m,null);
const kpis=a=>`<dl class=kpis>${a.map(([l,v,n])=>`<div><dt>${l}</dt><dd>${v}</dd>${n?`<dd class=mu>${n}</dd>`:''}</div>`).join('')}</dl>`;
const pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'0%';

function officeList(){
  const all=D.bh.map(h=>({h,s:stats(h)})).sort((a,b)=>b.s.f/b.s.n-a.s.f/a.s.n),sum=f=>all.reduce((n,x)=>n+x.s[f],0);
  const rows=all.map(({h,s})=>{const v=lastVisit(h);
    return `<tr><td><button class=lnk data-a=open data-id="${esc(h.id)}">${esc(h.name)}</button><div class=mu>${esc(h.site)}</div></td><td class=num>${s.n}</td><td class=num>${s.f}</td><td class=num>${pct(s.f,s.n)}</td><td class=num>${s.bags}</td><td class=num>${s.cages}</td><td class=num>${mo(s.avg)}</td><td>${v?esc(nice(v.d))+(v.end?'':' (in progress)'):'<span class=mu>None yet</span>'}</td></tr>`}).join('');
  return `<header><b class=brand>Tubesheetly</b><span class=sp></span>${themeBtn()}${modeSwitch()}<button data-a=bk class=b>Backup</button><button data-a=new class="b p">New baghouse</button></header>${warn()}
<main class=wide-main>${rows?`${kpis([['Baghouses',D.bh.length],['Bags tracked',sum('n').toLocaleString()],['Open faults',sum('f'),pct(sum('f'),sum('n'))+' of all bags'],['Bags to replace',sum('bags')],['Cages to replace',sum('cages')]])}
<section class=card><h2>Baghouses, worst fault rate first</h2><div class=tw data-keep=list><table><thead><tr><th>Baghouse<th class=num>Bags<th class=num>Open faults<th class=num>Fault rate<th class=num>Bags needed<th class=num>Cages needed<th class=num>Average age<th>Last visit</thead><tbody>${rows}</tbody></table></div></section>`
:'<p class=nt>No baghouses yet. Tap New baghouse to add one.</p>'}
<p class="mu nt">Everything is saved on this device only. Use Backup to copy it somewhere safe.</p></main>`}

// Charts are plain HTML bars. Every number is also on the chart itself or in the table under it.
const typeBars=s=>{const max=Math.max(1,...s.type.slice(1));
  return [1,2,3,4].map(i=>`<div class=hb tabindex=0 data-tip="${s.type[i]}|${SL[i]}, ${pct(s.type[i],s.n)} of bags"><span class="st s${i}">${ic(i)}${SL[i]}</span><div class=tr><i style="width:${84*s.type[i]/max}%;background:var(--s${i})"></i><b>${s.type[i]}</b></div></div>`).join('')};
// d: [label, value, tooltip text]. Few columns get a number each, many columns get one on the tallest only.
function cols(d,name,unit){const max=Math.max(1,...d.map(x=>x[1])),few=d.length<=8,top=d.findIndex(x=>x[1]===max),nth=Math.ceil(d.length/15);
  return `<div class=cols style="--n:${d.length}">${d.map(([l,v,t],i)=>`<div class=col tabindex=0 data-tip="${v}|${t}"><div class=pl>${few||i===top?`<b>${v}</b>`:''}<i style="height:${v?Math.max(2,82*v/max):0}%"></i></div><span>${i%nth?'':l}</span></div>`).join('')}</div>
<details><summary>Show as table</summary><table><thead><tr><th>${name}<th class=num>${unit}</thead><tbody>${d.map(x=>`<tr><td>${x[2]}</td><td class=num>${x[1]}</td></tr>`).join('')}</tbody></table></details>`}

function officeDetail(h){
  const s=stats(h),c=comp(h),v=lastVisit(h),age=V.mode==='age';
  const leg=age?BANDS.map((b,i)=>`<span><i class=a${i}></i>${b[1]}</span>`).join('')+'<span><i class=an></i>No install date</span><span>Colored ring: fault</span>'
    :SL.map((l,i)=>i?`<span><i style="background:var(--s${i})"></i>${l}</span>`:'<span><i class=ok></i>OK</span>').join('');
  const flagged=s.flag.map(k=>{const p=P(h,k),[x,r,b]=k.split('.').map(Number);
    return `<tr><td><button class=lnk data-a=cell data-k=${k}>${h.comps>1?`Comp ${x+1}, `:''}row ${r+1}, bag ${b+1}</button></td><td><span class="st s${p.st}">${ic(p.st)}${SL[p.st]}</span></td><td>${p.inst?esc(nice(p.inst)):'<span class=mu>Not set</span>'}</td><td class=num>${mo(months(p))}</td><td>${esc(p.media)||'<span class=mu>Not set</span>'}</td><td>${esc(p.note)}</td></tr>`}).join('');
  return `<header><button data-a=home class=b aria-label="Back to baghouses">${ic('back')}</button><div class=ttl><b>${esc(h.name)}</b><span class=mu>${esc(h.site)}</span></div><span class=sp></span>${undoBtn(h)}${visit(h)?'<button data-a=fin class="b p">Finish inspection</button>':'<button data-a=start class="b p">Start inspection</button>'}<button data-a=edit class=b>Edit</button>${themeBtn()}${modeSwitch()}</header>${warn()}
<main class=wide-main>
${kpis([['Open faults',s.f,`${pct(s.f,s.n)} of ${s.n} bags`],['Average bag age',mo(s.avg),s.old==null?'Add install dates to track age':`Oldest is ${mo(s.old)}`],['Plugged',s.plugs,'Positions out of service'],['Last visit',v?esc(nice(v.d)):'None yet',v?esc(v.tech):'']])}
<div class=split>
<section class=card><div class=mh><h2>Tubesheet</h2><div class=msw role=group aria-label="Color the map by">${[['st','Faults'],['age','Bag age']].map(([k,l])=>`<button data-a=mode data-m=${k} aria-pressed=${V.mode===k}>${l}</button>`).join('')}</div><button class=b data-a=setup>Set up map</button></div>
${compTabs(h,c)}<div class=grid data-keep=map>${grid(h,c)}</div><div class=leg>${leg}</div>
<p class=mu>Tap a bag to set status, dates and notes. Tap a row label to update the whole row.</p></section>
<div><section class=card><h2>Flagged bags by type</h2>${typeBars(s)}</section>
<section class=card><h2>Parts needed</h2><div class=bom><div><b>${s.bags}</b><span class=mu>Bags</span></div><div><b>${s.cages}</b><span class=mu>Cages</span></div></div>
<button class="b wide" data-a=repflag ${s.f?'':'disabled'}>${V.conf?'Tap again to confirm':'Mark all as replaced'}</button></section></div>
</div>
<div class=pair>
<section class=card><h2>Open faults by row${h.comps>1?', all compartments':''}</h2>${s.f>=2&&s.r1/s.f>0.5?`<p class=hint>${Math.round(100*s.r1/s.f)}% of faults are in row 1. That can mean dust abrasion at the inlet baffle. Worth a check.</p>`:''}
${cols(s.row.map((n,i)=>[i+1,n,'Row '+(i+1)]),'Row','Open faults')}</section>
<section class=card><h2>Bags by age</h2>${cols([...BANDS.map((b,i)=>[['&lt;1 yr','1–2 yr','2–3 yr','3+ yr'][i],s.ages[i],b[1]]),['No date',s.ages[4],'No install date']],'Age','Bags')}</section>
</div>
<section class=card><h2>Flagged bags</h2>${flagged?`<div class="tw tall" data-keep=flag><table><thead><tr><th>Position<th>Status<th>Installed<th class=num>Age<th>Media and part number<th>Note</thead><tbody>${flagged}</tbody></table></div>`:'<p class=mu>Nothing flagged. Every bag is OK.</p>'}</section>
${visitsCard(h)}</main>`}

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
