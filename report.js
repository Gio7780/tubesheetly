/* Visit report and quote. One page of plain HTML is the preview, the printout and the saved file, so they can not differ.
   Office mode only. Nothing here needs a signal. */

// How things stood at the end of a visit, replayed from each bag's history. Later work must not change an old report.
// st: fault still open, found: fault marked on this visit, fix: fault taken care of on this visit, bag, cage: new parts,
// ok: an older fault set back to OK.
function atVisit(h,v){
  const nr=new Map(h.visits.map((x,i)=>[x.id,i])),me=nr.get(v.id),end=!v.end?'9999':v.bk?v.d:v.end,out={};
  for(const k of keys(h)){
    const p=h.pos[k];if(!p)continue;
    const m={k,st:0,found:0,fix:0,bag:false,cage:false,ok:false,media:p.media||'',note:p.note||''};let before=0;
    if(p.st&&!p.ev.some(e=>e.t==='status'))m.st=before=p.st;
    p.ev.map((e,i)=>({e,i})).filter(({e})=>e.vi===v.id||e.d<end||(e.d===end&&!(nr.get(e.vi)>me)))
      .sort((a,b)=>a.e.d<b.e.d?-1:a.e.d>b.e.d?1:a.i-b.i).forEach(({e})=>{
        const mine=e.vi===v.id;
        if(e.t==='status'){m.st=e.st;if(mine){m.found=e.st;m.fix=0;m.ok=!e.st&&before>0}}
        else{const cures=e.t==='bag'?m.st===1||m.st===2:m.st===3;
          if(mine){m[e.t]=true;if(cures)m.fix=m.st}
          if(cures)m.st=0}
        if(!mine)before=m.st});
    if(m.st||m.found||m.fix||m.bag||m.cage||m.ok)out[k]=m}
  const all=Object.values(out),pick=f=>all.filter(f).map(m=>m.k),parts={};
  all.filter(m=>m.st===1||m.st===2).forEach(m=>parts[m.media]=(parts[m.media]||0)+1);
  return{marks:out,all,pick,parts,cages:pick(m=>m.st===3).length,plugs:pick(m=>m.st===4).length,open:pick(m=>m.st>0&&m.st<4).length}}

// "Comp 1: row 1, bags 2 to 5, 7; row 4, bag 10"
function where(h,ks){
  const g={};ks.forEach(k=>{const[c,r,b]=k.split('.').map(Number);((g[c]=g[c]||{})[r]=g[c][r]||[]).push(b+1)});
  const runs=a=>{const o=[];a.sort((x,y)=>x-y).forEach(n=>{const l=o[o.length-1];if(l&&n===l[1]+1)l[1]=n;else o.push([n,n])});
    return o.map(([x,y])=>x===y?x:y===x+1?`${x}, ${y}`:`${x} to ${y}`).join(', ')};
  return Object.keys(g).map(c=>(h.comps>1?`Comp ${+c+1}: `:'')+Object.keys(g[c]).map(r=>{const a=g[c][r];
    return `row ${+r+1}, ${a.length===h.cols?'all bags':(a.length>1?'bags ':'bag ')+runs(a)}`}).join('; ')).join('<br>')}

// Money. A line without a price stays out of the total and says so.
const cents=n=>Math.round(n*100)/100;
const money=n=>{const c=D.shop.cur==null?'$':D.shop.cur;return esc(c)+(/[a-z]$/i.test(c)?' ':'')+n.toLocaleString(LOC,{minimumFractionDigits:2,maximumFractionDigits:2})};
const amount=l=>l.p===''?null:cents(l.q*l.p);
function sums(q){const sub=cents(q.lines.reduce((n,l)=>n+(amount(l)||0),0)),tax=cents(sub*(+q.tax||0)/100);return{sub,tax,total:cents(sub+tax),open:q.lines.some(l=>l.p===''),none:q.lines.every(l=>l.p==='')}}
// With no price at all, a total of 0.00 would read as free.
const TBC='To be confirmed',total=q=>{const t=sums(q);return t.none?TBC:money(t.total)};
const plusDays=(d,n)=>{const x=new Date(d+'T12:00');x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
// full: every bag in the baghouse, for when the set is worn out. Otherwise only what is needed.
function newQuote(h,v,full){
  const A=atVisit(h,v),pr=D.shop.prices||{},line=(n,q)=>({n,q,p:pr[n]==null?'':pr[n]});let bags=A.parts;
  if(full){bags={};keys(h).forEach(k=>{const m=P(h,k).media||'';bags[m]=(bags[m]||0)+1})}
  return{no:'Q-'+today().slice(2).replace(/-/g,'')+'-'+v.id.slice(0,3).toUpperCase(),d:today(),until:plusDays(today(),30),tax:D.shop.tax||0,terms:D.shop.terms||'',full:!!full,
    lines:[...Object.entries(bags).map(([m,n])=>line('Filter bag'+(m?', '+m:''),n)),...(A.cages?[line('Cage',A.cages)]:[]),line('Labor',1)]}}
// The quote follows the parts needed until someone edits it. From then on it is saved with the visit.
const quote=(h,v)=>v.q||newQuote(h,v);

// Tubesheet map as a drawing. Number and icon in every marked bag, so it still reads on a black and white printer.
function repMap(h,c,A){
  const L=layout(h),l=h.rot?.15:1.35,t=h.rot?1:.15,ico=(n,x,y,s)=>`<svg x=${x-s/2} y=${y-s/2} width=${s} height=${s} viewBox="0 0 24 24" class=ri>${IC[n]}</svg>`;
  const cell=({r,b,x,y})=>{const m=A.marks[`${c}.${r}.${b}`],n=m&&(m.st||m.fix),i=n||(m&&(m.bag||m.cage)?'add':null);
    return i==null?`<circle cx=${x} cy=${y} r=.42 class=o /><text x=${x} y=${y} class=n>${b+1}</text>`
      :`<circle cx=${x} cy=${y} r=.43 class="${m.st?'x':'d'} c${i}"/><text x=${x} y=${y-.18} class="n k">${b+1}</text>${ico(i,x,y+.17,.36)}`};
  const label=L.dots.filter(d=>!d.it).map(d=>`<text x=${h.rot?d.x:-.3} y=${h.rot?-.35:d.y} class="rl2${h.rot?' m':''}">R${d.r+1}</text>`).join('');
  return `<figure style="max-width:${Math.round((L.w+l)*11)}mm">${h.comps>1?`<figcaption>Compartment ${c+1}</figcaption>`:''}<svg class=map viewBox="${-l} ${-t} ${L.w+l+.15} ${L.t+t+1.1}" role=img aria-label="Tubesheet map, compartment ${c+1}">
${L.strips.map(s=>`<rect x=${s.x} y=${s.y} width=${s.w} height=${s.h} class=w />`).join('')}${label}${L.dots.map(cell).join('')}
<rect x=0 y=${L.t+.2} width=${L.w} height=.1 class=dr /><text x=${L.w/2} y=${L.t+.7} class=dt>Access door</text></svg></figure>`}

const VERB={d:'fixed on this visit',x:'still open'};
function legend(h,A){
  const it=[];[1,2,3,4].forEach(s=>{for(const[t,f]of[['x',m=>m.st===s],['d',m=>!m.st&&m.fix===s]])if(A.all.some(f))it.push([t,s,`${SL[s]}, ${s===4&&t==='x'?'out of service':VERB[t]}`])});
  if(A.all.some(m=>!m.st&&!m.fix&&(m.bag||m.cage)))it.push(['d','add','New part, no fault marked']);
  const w=h.walk.length?'<span><svg viewBox="0 0 1 1"><rect y=.25 width=1 height=.5 class=w /></svg>Walkway</span>':'';
  return it.length||w?`<p class=lg>${it.map(([t,s,l])=>`<span><svg viewBox="-.5 -.5 1 1"><circle r=.43 class="${t} c${s}"/><svg x=-.25 y=-.25 width=.5 height=.5 viewBox="0 0 24 24" class=ri>${IC[s]}</svg></svg>${l}</span>`).join('')}${w}</p>`:''}

const NAMES=['','UV leak','Torn bag','Damaged cage','Plugged, out of service'];
const docDate=(k,h,v)=>k==='quote'?quote(h,v).d:v.d;
const docName=(k,h,v)=>`${k==='quote'?'Quote':'Report'} ${h.name} ${docDate(k,h,v)}`.replace(/[\\/:*?"<>|\s]+/g,' ').trim();

function paper(h,v,k){
  const s=D.shop,A=atVisit(h,v),n=h.comps*h.rows*h.cols,q=k==='quote'?quote(h,v):null;
  const logo=/^data:image\//.test(s.logo||'')?`<img src="${esc(s.logo)}" alt="">`:'';
  const info=[['Customer',v.cust||h.site],['Baghouse',h.name],['Site',v.cust&&v.cust!==h.site?h.site:''],
    ...(q?[['Quote number',q.no],['Valid until',q.until&&nice(q.until)]]:[['Technician',v.tech]]),
    ['Size',`${h.comps>1?h.comps+' compartments, ':''}${h.rows} rows of ${h.cols}, ${n.toLocaleString(LOC)} bags`]].filter(x=>x[1]);
  const top=`<div class=ph><div class=ps>${logo}<div>${s.name?`<b>${esc(s.name)}</b>`:''}${s.info?`<span>${esc(s.info)}</span>`:''}</div></div><div class=pt><h1>${q?'Quote':'Inspection report'}</h1><p>${esc(nice(q?q.d:v.d))}</p></div></div>
<dl class=pi>${info.map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
  return `<article class=paper>${top}${q?quoteBody(h,v,q):reportBody(h,v,A,n)}</article>`}

function reportBody(h,v,A,n){
  const row=(name,ks,ico)=>ks.length?`<tr><td class=st2>${ico==null?'':`<svg viewBox="0 0 24 24" class="ri c${ico}">${IC[ico]}</svg>`}${name}</td><td class=q>${ks.length}</td><td>${where(h,ks)}</td></tr>`:'';
  const table=(head,rows)=>rows?`<table><thead><tr><th>${head}<th class=q>Count<th>Where</thead><tbody>${rows}</tbody></table>`:'';
  const by=f=>[1,2,3,4].map(i=>row(NAMES[i],A.pick(m=>f(m)===i),i)).join('');
  const found=by(m=>m.found),old=by(m=>m.found?0:m.st),bags=A.pick(m=>m.bag),cages=A.pick(m=>m.cage),ok=A.pick(m=>m.ok);
  const done=row('New bag',bags)+row('New cage',cages)+row('Checked and set to OK',ok);
  const nf=A.pick(m=>m.found).length,work=[bags.length&&plural(bags.length,'new bag'),cages.length&&plural(cages.length,'new cage'),ok.length&&`${ok.length} set to OK`].filter(Boolean);
  const sum=[nf?`${plural(nf,'new finding')} on this visit.`:'No new faults found on this visit.',work.length?`Work done: ${work.join(', ')}.`:'',
    A.open?`${plural(A.open,'fault')} still open, ${pct(A.open,n)} of ${n.toLocaleString(LOC)} bags.`:'No faults left open.',A.plugs?`${plural(A.plugs,'position')} plugged and out of service.`:''].filter(Boolean).join(' ');
  const hot=[...new Set(A.all.map(m=>+m.k.split('.')[0]))].sort((a,b)=>a-b),show=hot.length?hot:order(h.comps,false),rest=order(h.comps,false).filter(c=>!show.includes(c)).map(c=>c+1);
  const need=[...Object.entries(A.parts).map(([m,c])=>['Filter bag',m,c]),...(A.cages?[['Cage','',A.cages]]:[])];
  const notes=v.notes?A.all.filter(m=>m.note):[],why=v.why&&lastVisit(h)===v?patterns(h).out:[];
  return `<h2>Summary</h2><p>${sum}</p>${v.note?`<h2>Remarks</h2><p class=pre>${esc(v.note)}</p>`:''}
${found||old?`<h2>Findings</h2>${table('Found on this visit',found)}${table('Open from before',old)}`:''}
${done?`<h2>Work done</h2>${table('Work',done)}`:''}
<div class=wy><h2>Parts needed</h2>${need.length?`<table><thead><tr><th>Part<th>Media and part number<th class=q>Quantity</thead><tbody>${need.map(([a,m,c])=>`<tr><td>${a}</td><td>${esc(m)||'Not recorded'}</td><td class=q>${c}</td></tr>`).join('')}</tbody></table>`:'<p>No parts needed.</p>'}</div>
<h2>Tubesheet map</h2><div class="maps${layout(h).w>14?' one':''}">${show.map(c=>repMap(h,c,A)).join('')}</div>${legend(h,A)}
${rest.length?`<p class=sm>Nothing to report in compartment${rest.length>1?'s':''} ${rest.join(', ')}.</p>`:''}
${notes.length?`<h2>Bag notes</h2><table><tbody>${notes.map(m=>`<tr><td>${where(h,[m.k])}</td><td>${esc(m.note)}</td></tr>`).join('')}</tbody></table>`:''}
${why.length?`<h2>Where to look for the cause</h2>${why.map(p=>`<div class=wy><h3>${esc(p.title)}</h3><p>${esc(p.fact)} ${esc(p.mean)}</p><p><b>Check:</b> ${esc(p.check)}</p></div>`).join('')}<p class=sm>Based on where bags failed in the last ${RECENT} months. It shows where to look first and does not prove a cause.</p>`:''}`}

function quoteBody(h,v,q){
  const t=sums(q),tax=+q.tax||0;
  return `<p class=in>For the baghouse inspected on ${esc(nice(v.d))}.</p>
<table class=ql><thead><tr><th>Item<th class=q>Quantity<th class=q>Unit price<th class=q>Amount</thead><tbody>${q.lines.map(l=>{const a=amount(l);
    return `<tr><td>${esc(l.n)||'Item'}</td><td class=q>${(+l.q).toLocaleString(LOC)}</td><td class=q>${a==null?'':money(+l.p)}</td><td class=q>${a==null?TBC:money(a)}</td></tr>`}).join('')}</tbody></table>
<div class=tot>${tax?`<p><span>Subtotal</span><span>${t.none?TBC:money(t.sub)}</span></p><p><span>Tax ${tax}%</span><span>${t.none?TBC:money(t.tax)}</span></p>`:''}<p class=big><span>Total</span><span>${total(q)}</span></p>${t.open&&!t.none?'<p class=sm>Without the items to be confirmed.</p>':''}</div>
${q.terms?`<h2>Terms</h2><p class=pre>${esc(q.terms)}</p>`:''}
<div class=sign><div>Accepted by</div><div>Date</div></div>`}

// Goes into the page and into the saved file. The paper is always light, whatever the app looks like.
const REPCSS=`
.paper{--s1:#bccd00;--s2:#e0535d;--s3:#f08c00;--s4:#5b9bf0;--ac:#0f766e;max-width:210mm;margin:0 auto;padding:12mm;background:#fff;color:#14191b;color-scheme:light;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 1px 6px rgba(0,0,0,.25)}
.paper *{box-sizing:border-box}
.paper h1{font-size:26px;line-height:1.15;margin:0}.paper h2{font-size:17px;margin:22px 0 6px;break-after:avoid}.paper h3{font-size:15px;margin:10px 0 2px}.paper p{margin:0 0 6px}
.paper .pre,.paper .ps span{white-space:pre-line;overflow-wrap:anywhere}.paper .in{margin:18px 0 10px}.paper .sm{font-size:13px;color:#4f5b60}
.paper .ph{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding-bottom:14px;border-bottom:3px solid var(--ac)}
.paper .ps{display:flex;align-items:center;gap:14px;min-width:0}.paper .ps img{max-width:52mm;max-height:24mm;object-fit:contain}.paper .ps b{display:block;font-size:19px;line-height:1.2}.paper .ps span{display:block;font-size:13px;color:#4f5b60}
.paper .pt{text-align:right}.paper .pt p{margin:4px 0 0}
.paper .pi{display:grid;grid-template-columns:repeat(3,1fr);gap:10px 20px;margin:14px 0 0}.paper .pi dt{font-size:13px;color:#4f5b60}.paper .pi dd{margin:0;font-weight:600;overflow-wrap:anywhere}
.paper table{width:100%;border-collapse:collapse;font-size:14px;margin:0 0 12px;font-variant-numeric:tabular-nums}
.paper th,.paper td{text-align:left;vertical-align:top;padding:6px 12px 6px 0;border-bottom:1px solid #d5dbdd;color:inherit}.paper th{font-size:13px;font-weight:600;color:#4f5b60;white-space:nowrap}
.paper .q{text-align:right;white-space:nowrap}.paper .st2{white-space:nowrap}.paper tr{break-inside:avoid}.paper td.q+td,.paper th.q+th{padding-left:12px}.paper tr>.q:last-child{padding-right:0}
.paper .st2 .ri{width:20px;height:20px;padding:3px;border-radius:50%;margin-right:8px;vertical-align:-5px;print-color-adjust:exact;-webkit-print-color-adjust:exact}.paper .st2 .c1{background:var(--s1)}.paper .st2 .c2{background:var(--s2)}.paper .st2 .c3{background:var(--s3)}.paper .st2 .c4{background:var(--s4)}
.paper .ri{fill:none;stroke:#0a0c0d;color:#0a0c0d;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.paper .maps{display:grid;grid-template-columns:1fr 1fr;gap:14px 20px;align-items:start}.paper .maps.one,.paper .maps figure:only-child{grid-template-columns:1fr;grid-column:1/-1}
.paper figure{margin:0;width:100%;break-inside:avoid}.paper figcaption{font-weight:600;font-size:14px;margin-bottom:2px}
.paper .map{display:block;width:100%;max-height:215mm}.paper .map text{font-family:inherit;text-anchor:middle;dominant-baseline:central;fill:#4f5b60}
.paper .map .n{font-size:.32px}.paper .map .k{fill:#0a0c0d;font-weight:700;font-size:.3px}.paper .map .rl2{font-size:.42px;font-weight:600;text-anchor:end}.paper .map .rl2.m{text-anchor:middle}.paper .map .dt{font-size:.45px}
.paper .map .o{fill:none;stroke:#a9b4b8;stroke-width:.04}.paper .w{fill:#dbe1e4}.paper .map .dr{fill:#7d8a8f}
.paper .x{stroke:#0a0c0d;stroke-width:.03}.paper .x.c1{fill:var(--s1)}.paper .x.c2{fill:var(--s2)}.paper .x.c3{fill:var(--s3)}.paper .x.c4{fill:var(--s4)}
.paper .d{fill:#fff;stroke:var(--ac);stroke-width:.08;stroke-dasharray:.16 .09}
.paper .lg{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:13px}.paper .lg{margin:10px 0 6px}.paper .lg span{display:inline-flex;align-items:center;gap:6px}.paper .lg span>svg{width:22px;height:22px;flex:none}
.paper .tot{margin:0 0 0 auto;width:min(100%,300px);break-inside:avoid}.paper .tot p{display:flex;justify-content:space-between;gap:20px}.paper .tot .big{font-size:19px;font-weight:700;padding-top:6px;border-top:2px solid #14191b}
.paper .sign{display:grid;grid-template-columns:2fr 1fr;gap:24px;margin-top:64px;break-inside:avoid}.paper .sign div{border-top:1px solid #14191b;padding-top:4px;font-size:13px;color:#4f5b60}.paper .wy{break-inside:avoid}
@media screen and (max-width:640px){.paper{padding:16px}.paper .ph{flex-direction:column;gap:12px}.paper .pt{text-align:left}.paper .pi{grid-template-columns:1fr 1fr}.paper .maps{grid-template-columns:1fr}.paper .st2{white-space:normal}.paper th,.paper .ql td.q{white-space:normal}.paper th,.paper td{padding-right:8px}}
@page{margin:12mm}
@media print{.paper{max-width:none;padding:0;box-shadow:none;font-size:11pt}.paper table{font-size:10pt}}`;
document.head.appendChild(document.createElement('style')).textContent=REPCSS;

const docFile=(h,v,k)=>mkFile(docName(k,h,v)+'.html',`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(docName(k,h,v))}</title><style>body{margin:0;background:#e6eaeb}@media print{body{background:#fff}}${REPCSS}</style></head><body>${paper(h,v,k)}</body></html>`,'text/html');
// The page title becomes the suggested name of the PDF.
function printDoc(h,v,k){const t=document.title;document.title=docName(k,h,v);addEventListener('afterprint',()=>{document.title=t},{once:true});print()}

function docScreen(h,v){
  const k=V.doc.k,b=(a,l,c='')=>`<button class="b ${c}" data-a=${a}>${l}</button>`;
  return `<header><button data-a=docback class=b aria-label="Back to baghouse">${ic('back')}</button><div class=ttl><b>${esc(h.name)}</b><span class=mu>Visit on ${esc(nice(v.d))}</span></div><span class=sp></span><div class=msw role=group aria-label="Document">${[['report','Report'],['quote','Quote']].map(([x,l])=>`<button data-a=dock data-m=${x} aria-pressed=${k===x}>${l}</button>`).join('')}</div></header>${warn()}
<main class=docm><div class=rtools>${b('print','Print or save as PDF','p')}${b('docedit',k==='quote'?'Edit quote':'Edit report')}${canShare(docFile(h,v,k))?b('docshare','Send file'):''}${b('docdl','Save file')}</div>
${v.end?'':'<p class="mu rnote">This inspection is still in progress, so the report can still change.</p>'}${D.shop.name||D.shop.logo?'':`<p class="mu rnote">Your shop name and logo go at the top. <button class=lnk data-a=shop>Add shop details</button></p>`}
${paper(h,v,k)}</main>`}

function docSheet(h){
  const v=h.visits.find(x=>x.id===V.doc.id);if(V.doc.k==='quote')return quoteSheet(h,v);
  const ck=(f,l)=>`<label class=ck><input type=checkbox data-v=${f} ${v[f]?'checked':''}> ${l}</label>`;
  return `<div class=sh><div class=hd><b>Edit report</b><button data-a=close class=b>Done</button></div>${visitFields(v)}
<label>Remarks for the customer<textarea data-v=note rows=4 placeholder="What you saw, and what you recommend">${esc(v.note)}</textarea></label>
${ck('notes','Show bag notes')}${lastVisit(h)===v?ck('why','Show what the failure pattern may mean'):''}
<button class="b wide" data-a=shop>Shop details and logo</button></div>`}

function quoteSheet(h,v){
  const q=quote(h,v),n=h.comps*h.rows*h.cols,f=(i,k)=>`data-q=${k} data-i=${i}`,num='type=number inputmode=decimal min=0 step=any';
  const row=(l,i)=>`<fieldset class=qline><label class=qn>Item<input ${f(i,'n')} value="${esc(l.n)}"></label><button class="b sq" data-a=qdel data-i=${i} aria-label="Remove ${esc(l.n)||'item'}">${ic(4)}</button>
<label>Quantity<input ${num} ${f(i,'q')} value="${esc(l.q)}"></label><label>Unit price<input ${num} ${f(i,'p')} value="${esc(l.p)}" placeholder="Not set"></label></fieldset>`;
  return `<div class="sh qsh"><div class=hd><b>Edit quote</b><button data-a=close class=b>Done</button></div>
<p class=ask>Bags to quote</p><div class=two><button class="b${q.full?'':' on'}" data-a=qfill data-n=0 aria-pressed=${!q.full}>Only what is needed</button><button class="b${q.full?' on':''}" data-a=qfill data-n=1 aria-pressed=${!!q.full}>Full set, ${n.toLocaleString(LOC)}</button></div>
${q.lines.map(row).join('')}<button class="b wide" data-a=qadd>${ic('add')}Add item</button>
<p class=qt>Total <b id=qt>${total(q)}</b></p>
<div class=two><label>Tax %<input ${num} data-q=tax value="${esc(q.tax||'')}"></label><label>Quote number<input data-q=no value="${esc(q.no)}"></label></div>
<div class=two><label>Date<input type=date data-q=d value="${esc(q.d)}"></label><label>Valid until<input type=date data-q=until value="${esc(q.until)}"></label></div>
<label>Terms<textarea data-q=terms rows=3 placeholder="Payment, delivery time, freight">${esc(q.terms)}</textarea></label>
<button class="b wide" data-a=shop>Shop details and logo</button></div>`}

// Shop details are used on every report and quote, and are part of the backup.
function shopSheet(){const s=D.shop,has=/^data:image\//.test(s.logo||'');
  return `<div class=sh><div class=hd><b>Shop details</b><button data-a=shopok class=b>Done</button></div>
<p class=mu>Shown at the top of every report and quote. All of it is optional.</p>
<label>Shop name<input data-s=name value="${esc(s.name)}" autocomplete=organization></label>
<label>Address, phone, email<textarea data-s=info rows=3>${esc(s.info)}</textarea></label>
${has?`<div class=logo><img src="${esc(s.logo)}" alt="Your logo"><button class="b d" data-a=logodel>Remove logo</button></div>`:''}<label class="b wide fl">${has?'Change logo':'Add logo'}<input type=file id=logof accept="image/*"></label><div class=msg id=msg role=alert></div>
<h2>For quotes</h2><div class=two><label>Currency sign<input data-s=cur value="${esc(s.cur==null?'$':s.cur)}" maxlength=5></label><label>Usual tax %<input type=number inputmode=decimal min=0 step=any data-s=tax value="${esc(s.tax||'')}"></label></div>
<label>Usual terms<textarea data-s=terms rows=3>${esc(s.terms)}</textarea></label></div>`}
// Logos are shrunk before saving, because storage on the device is small.
async function setLogo(file){
  const u=URL.createObjectURL(file),im=new Image();im.src=u;
  try{await im.decode()}catch(e){const m=$('#msg');if(m)m.textContent='This picture could not be read. Try a PNG or JPG.';return}
  finally{URL.revokeObjectURL(u)}
  const w=im.naturalWidth||300,h=im.naturalHeight||150,z=Math.min(1,600/w,300/h),c=document.createElement('canvas'),x=c.getContext('2d');
  c.width=Math.max(1,Math.round(w*z));c.height=Math.max(1,Math.round(h*z));x.drawImage(im,0,0,c.width,c.height);let d=c.toDataURL('image/png');
  if(d.length>2e5){x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);d=c.toDataURL('image/jpeg',.85)}
  D.shop.logo=d;save();render()}

const noVisitSheet=h=>`<div class=sh><div class=hd><b>Report on today</b><button data-a=close class=b>Cancel</button></div>
<p>This baghouse has no visits yet. This adds one dated today and makes a report of how the baghouse stands now.</p>
${visitFields({d:today(),tech:U.tech,cust:h.site},1)}<button class="b p big wide" data-a=docnew>Make report</button></div>`;
const openDoc=(id,k='report')=>{V.doc={id,k};S=null;scrollTo(0,0)};

document.addEventListener('change',e=>{const f=e.target.dataset.s;if(e.target.id==='logof'&&e.target.files[0]){setLogo(e.target.files[0]);return}
  if(!f)return;const x=e.target.value.trim();D.shop[f]=f==='tax'?Math.max(0,+x||0):x;save();rApp()});
document.addEventListener('change',e=>{const{q:f,i}=e.target.dataset;if(!f||!V.doc)return;
  const h=H(),v=h.visits.find(x=>x.id===V.doc.id),q=structuredClone(quote(h,v)),x=e.target.value.trim(),n=Math.max(0,+x||0);
  if(i!=null){const l=q.lines[i];l[f]=f==='n'?x:f==='p'&&x===''?'':n;
    // The last price for an item is filled in on the next quote.
    if(l.n&&l.p!==''&&f!=='q')D.shop.prices={...D.shop.prices,[l.n]:l.p}}
  else q[f]=f==='tax'?n:x;
  change(h,[],'edited quote',()=>{v.q=q});save();rApp();const t=$('#qt');if(t)t.textContent=total(q).replace(/&amp;/g,'&')});
function editLines(h,fn){const v=h.visits.find(x=>x.id===V.doc.id),q=structuredClone(quote(h,v));change(h,[],'edited quote',()=>{v.q=fn(q)||q})}
