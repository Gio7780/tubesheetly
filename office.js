/* Office mode: the full picture for planning, quoting and follow-up. */
function officeList(){return `<header><b class=brand>Tubesheetly</b><span class=sp></span>${modeSwitch()}<button data-a=bk class=b>Backup</button><button data-a=new class="b p">New baghouse</button></header>${warn()}<main>`+
(D.bh.map(h=>{const s=stats(h);return `<div class=card data-a=open data-id=${h.id}><b>${esc(h.name)}</b><div class=mu>${esc(h.site)}</div><div class=mu>${s.n} bags · ${s.f} faults · avg age ${av(s)}</div></div>`}).join('')||'<p class=mu>No baghouses yet. Tap New baghouse to add one.</p>')+
'<p class="mu nt">Everything is saved on this device only. Use Backup to copy it somewhere safe.</p></main>'}
function officeDetail(h){const s=stats(h),c=comp(h);
const leg=V.mode==='age'?'<span><i style="background:hsl(130,60%,38%)"></i>New</span><span><i style="background:hsl(0,60%,38%)"></i>36+ months</span><span><i style="background:var(--bd)"></i>No install date</span><span>Ring = fault status</span>':SL.map((l,i)=>`<span><i style="background:var(--s${i})"></i>${l}</span>`).join('');
return `<header><button data-a=home class=b aria-label=Back>${ic('back')}</button><b class=t>${esc(h.name)}</b><span class=sp></span>${modeSwitch()}${undoBtn(h)}<button data-a=edit class=b>Edit</button></header>${warn()}<main>
<div class=chips><span>${s.n} bags</span><span>${s.f} faults (${(100*s.f/s.n).toFixed(1)}%)</span><span>Avg age ${av(s)}</span></div>
${compTabs(h,c)}
<div class=seg><button class="b${V.mode==='st'?' on':''}" data-a=mode data-m=st>Fault status</button><button class="b${V.mode==='age'?' on':''}" data-a=mode data-m=age>Bag age</button><button class=b data-a=org>Turn map</button></div>
<div class=grid data-keep=map>${grid(h,c)}</div><div class=leg>${leg}</div>
<div class=card><b>Parts needed</b><div class=bom><div><b>${s.bags}</b><span class=mu>Bags</span></div><div><b>${s.cages}</b><span class=mu>Cages</span></div><div><b>${s.plugs}</b><span class=mu>Plugged on file</span></div></div></div>
${s.f>=2&&s.r1/s.f>0.5?`<div class=hint>Pattern hint, unverified: ${Math.round(100*s.r1/s.f)}% of faults are in Row 1. Check the inlet baffle for dust abrasion.</div>`:''}
<button class="b p" style="width:100%" data-a=repflag>${V.conf?'Tap again to confirm':'Mark flagged bags and cages as replaced'}</button>
<p class=mu>Tap a bag to set status, dates and notes. Tap a row label to update the whole row.</p></main>`}
