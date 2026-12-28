/* Office mode: the full picture for planning, quoting and follow-up. */
const lastVisit=h=>h.visits.reduce((m,v)=>!m||v.d>=m.d?v:m,null);
const kpis=a=>`<dl class=kpis>${a.map(([l,v,n])=>`<div><dt>${l}</dt><dd>${v}</dd>${n?`<dd class=mu>${n}</dd>`:''}</div>`).join('')}</dl>`;
const pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'0%';

// One table cell. On a phone each row turns into a card, l becomes the label and lo leaves the cell out.
const td=(l,v,c='')=>v===''||v==null?`<td class="na ${c}"><span class=mu>Not set</span></td>`:`<td data-l="${l}" class="${c}">${v}</td>`;
// Phones and upright tablets get a short header. Whatever does not fit is one tap away under More.
const moreBtn=()=>`<button class="b sq co" data-a=more aria-label="More actions">${ic('more')}</button>`,toField=()=>'<button class="b co" data-a=ui data-m=field>Field</button>';
function moreSheet(h){const to=theme()==='dark'?'light':'dark',b=(x,l)=>`<button class="b big wide" data-a=${x}>${l}</button>`;
  return `<div class=sh><div class=hd><b>${h?esc(h.name):'More'}</b><button data-a=close class=b>Close</button></div>
<div class=stack>${h?(visit(h)?b('fin','Finish inspection'):b('start','Start inspection'))+b('doc','Report and quote')+b('edit','Edit baghouse')+b('setup','Set up map'):b('bk','Backup and restore')+b('shop','Shop details and logo')}${b('theme',`Switch to ${to} screen`)}</div></div>`}

function officeList(){
  const all=D.bh.map(h=>({h,s:stats(h)})).sort((a,b)=>b.s.f/b.s.n-a.s.f/a.s.n),sum=f=>all.reduce((n,x)=>n+x.s[f],0);
  const rows=all.map(({h,s})=>{const v=lastVisit(h);
    return `<tr><td class=top><button class=lnk data-a=open data-id="${esc(h.id)}">${esc(h.name)}</button><div class=mu>${esc(h.site)}</div></td>${td('Bags',s.n,'num lo')}${td('Open faults',s.f,'num')}${td('Fault rate',pct(s.f,s.n),'num')}${td('Bags needed',s.bags,'num')}${td('Cages needed',s.cages,'num')}${td('Average age',mo(s.avg),'num')}${td('Last visit',v?esc(nice(v.d))+(v.end?'':' (in progress)'):'None yet')}</tr>`}).join('');
  return `<header><b class=brand>Tubesheetly</b><span class=sp></span><div class="wo tb">${themeBtn()}${modeSwitch()}<button data-a=shop class=b>Shop</button><button data-a=bk class=b>Backup</button></div>${toField()}<button data-a=new class="b p">New<span class=wt2>baghouse</span></button>${moreBtn()}</header>${warn()}
<main class=wide-main>${rows?`${D.bh.length<2?'':kpis([['Baghouses',D.bh.length],['Bags tracked',sum('n').toLocaleString(LOC)],['Open faults',sum('f'),pct(sum('f'),sum('n'))+' of all bags'],['Bags to replace',sum('bags')],['Cages to replace',sum('cages')]])}
<section class=card><h2>Baghouses, worst fault rate first</h2><div class=tw data-keep=list><table class=cards><thead><tr><th>Baghouse<th class="num lo">Bags<th class=num>Open faults<th class=num>Fault rate<th class=num>Bags needed<th class=num>Cages needed<th class=num>Average age<th>Last visit</thead><tbody>${rows}</tbody></table></div></section>`
:'<p class=nt>No baghouses yet. Tap New baghouse to add one.</p>'}
<p class="mu nt">Everything is saved on this device only. ${lastBk()}</p></main>`}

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
    return `<tr><td class=top><button class=lnk data-a=cell data-k=${k}>${h.comps>1?`Comp ${x+1}, `:''}row ${r+1}, bag ${b+1}</button></td><td class=top><span class="st s${p.st}">${ic(p.st)}${SL[p.st]}</span></td>${td('Installed',p.inst&&esc(nice(p.inst)))}${td('Age',p.inst&&mo(months(p)),'num')}${td('Media',esc(p.media),'lo')}${td('Note',esc(p.note))}</tr>`}).join('');
  // On a phone only one of these parts shows at a time. Wider screens show them all.
  const sec=V.sec,part=n=>`data-part=${n}`,lu=lastUndo(h);
  return `<header><button data-a=home class=b aria-label="Back to baghouses">${ic('back')}</button><div class=ttl><b>${esc(h.name)}</b><span class=mu>${esc(h.site)}</span></div><span class=sp></span><div class=md>${undoBtn(h)}${visit(h)?'<button data-a=fin class="b p">Finish inspection</button>':'<button data-a=start class="b p">Start inspection</button>'}</div><div class=wo><button data-a=doc class=b>Report</button><button data-a=edit class=b>Edit</button>${themeBtn()}${modeSwitch()}</div>${toField()}${moreBtn()}</header>${warn()}
<nav class=secs aria-label="Parts of this screen">${[['sum','Summary'],['map','Map'],['bags','Bags'],['vis','Visits']].map(([k,l])=>`<button data-a=sec data-m=${k} aria-pressed=${sec===k}>${l}</button>`).join('')}</nav>
<main class=wide-main data-sec=${sec}>
<div ${part('sum')}>${kpis([['Open faults',s.f,`${pct(s.f,s.n)} of ${s.n} bags`],['Average bag age',mo(s.avg),s.old==null?'Add install dates to track age':`Oldest is ${mo(s.old)}`],['Plugged',s.plugs,'Positions out of service'],['Last visit',v?esc(nice(v.d)):'None yet',v?esc(v.tech):'']])}</div>
<div class=split>
<section class=card ${part('map')}><div class=mh><h2>Tubesheet</h2><div class=msw role=group aria-label="Color the map by">${[['st','Faults'],['age','Bag age']].map(([k,l])=>`<button data-a=mode data-m=${k} aria-pressed=${V.mode===k}>${l}</button>`).join('')}</div><button class=b data-a=setup>Set up map</button></div>
${compTabs(h,c)}<div class=grid data-keep=map>${grid(h,c)}</div><div class=leg>${leg}</div>
<p class=mu>Tap a bag to set status, dates and notes. Tap a row label to update the whole row.</p></section>
<div ${part('sum')}><section class=card><h2>Flagged bags by type</h2>${typeBars(s)}</section>
<section class=card><h2>Parts needed</h2><div class=bom><div><b>${s.bags}</b><span class=mu>Bags</span></div><div><b>${s.cages}</b><span class=mu>Cages</span></div></div>
<button class="b wide" data-a=repflag ${s.f?'':'disabled'}>${V.conf?'Tap again to confirm':'Mark all as replaced'}</button></section></div>
</div>
<div ${part('sum')}>${patternCard(h)}</div>
<div class=pair ${part('bags')}>
<section class=card><h2>Open faults by row${h.comps>1?', all compartments':''}</h2>
${cols(s.row.map((n,i)=>[i+1,n,'Row '+(i+1)]),'Row','Open faults')}</section>
<section class=card><h2>Bags by age</h2>${cols([...BANDS.map((b,i)=>[['&lt;1 yr','1–2 yr','2–3 yr','3+ yr'][i],s.ages[i],b[1]]),['No date',s.ages[4],'No install date']],'Age','Bags')}</section>
</div>
<section class=card ${part('bags')}><h2>Flagged bags</h2>${flagged?`<div class="tw tall" data-keep=flag><table class="cards pos"><thead><tr><th>Position<th>Status<th>Installed<th class=num>Age<th>Media and part number<th>Note</thead><tbody>${flagged}</tbody></table></div>`:'<p class=mu>Nothing flagged. Every bag is OK.</p>'}</section>
<div ${part('vis')}>${visitsCard(h)}</div></main>${lu?`<div class=ubar>${undoBtn(h)}</div>`:''}`}

// The tech who made a change, for the history lines.
const who=(h,e)=>{const v=e.vi&&h.visits.find(x=>x.id===e.vi);return v&&v.tech?' · '+esc(v.tech):''};

function visitsCard(h){
  const loose=Object.values(h.pos).reduce((n,p)=>n+p.ev.filter(e=>!e.vi).length,0);
  const rows=h.visits.slice().sort((a,b)=>a.d<b.d?1:-1).map(v=>{const s=visitSum(h,v);
    return `<tr><td class=top><button class=lnk data-a=visit data-id="${esc(v.id)}">${esc(nice(v.d))}</button></td><td class=top><button class=b data-a=doc data-id="${esc(v.id)}">Report</button></td>${td('Tech',esc(v.tech))}${td('Customer',esc(v.cust))}${td('Found',s.found||'No faults')}${td('Work done',s.done||'Nothing')}${td('Status',v.end?'Finished':'In progress')}</tr>`}).join('');
  return `<section class=card><h2>Visits</h2>${rows?`<div class=tw><table class="cards pos"><thead><tr><th>Date<th>Documents<th>Tech<th>Customer<th>Found<th>Work done<th>Status</thead><tbody>${rows}</tbody></table></div>`:'<p class=mu>No inspections yet. Start one and every change you make is grouped under it.</p><button class=b data-a=doc>Report on today</button>'}
${loose?`<p class=mu>${loose} change${loose>1?'s were':' was'} made outside a visit.</p>`:''}</section>`}

function visitSheet(h){
  const v=h.visits.find(x=>x.id===S.id),s=visitSum(h,v);
  return `<div class=sh><div class=hd><b>Visit on ${esc(nice(v.d))}</b><button data-a=close class=b>Close</button></div>
<p>Found: ${s.found||'no faults'}.<br>Work done: ${s.done||'nothing'}.</p>${visitFields(v)}
<button class="b p wide" style="margin-bottom:8px" data-a=doc data-id="${esc(v.id)}">Report and quote</button><button class="b d wide" data-a=delvisit>${S.cd?'Tap again to delete. Bag changes are kept.':'Delete visit'}</button></div>`}
