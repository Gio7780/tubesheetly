
const SC=['#22c55e','#eab308','#ef4444','#f97316','#38bdf8'],SL=['OK','UV leak','Torn bag','Damaged cage','Plugged'],MO=2.63e9;
const $=s=>document.querySelector(s),today=()=>new Date().toISOString().slice(0,10),uid=()=>Math.random().toString(36).slice(2,9);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let D={bh:[]},V={id:null,comp:0,mode:'st'},S=null,fail=false;
const save=()=>Data.save(D).then(ok=>{if(fail===ok){fail=!ok;rApp()}});
const H=()=>D.bh.find(x=>x.id===V.id);
const P=(h,k)=>h.pos[k]||{st:0,ev:[]},E=(h,k)=>h.pos[k]||(h.pos[k]={st:0,ev:[]});
const keys=h=>{const a=[];for(let c=0;c<h.comps;c++)for(let r=0;r<h.rows;r++)for(let b=0;b<h.cols;b++)a.push(c+'.'+r+'.'+b);return a};
function demo(){const h={id:uid(),name:'Demo baghouse (sample data)',site:'Sample cement plant',comps:2,rows:6,cols:10,stag:true,pos:{}};
const F={'0.0.1':1,'0.0.2':2,'0.0.3':2,'0.0.4':1,'0.0.6':1,'0.0.8':2,'0.3.9':1,'1.4.6':3,'1.5.9':4};
keys(h).forEach(k=>{const[c,r,b]=k.split('.').map(Number),m=(r===0?30:6)+((c*7+r*3+b*5)%14),st=F[k]||0;
h.pos[k]={st,inst:new Date(Date.now()-m*MO).toISOString().slice(0,10),media:'PTFE felt 16 oz',ev:st?[{d:today(),t:'status',st}]:[]}});return h}
function stats(h){const s={n:0,f:0,bags:0,cages:0,plugs:0,r1:0,age:0,an:0};
for(const k of keys(h)){const p=P(h,k);s.n++;if(p.st>0&&p.st<4){s.f++;if(k.split('.')[1]==='0')s.r1++}
if(p.st===1||p.st===2)s.bags++;if(p.st===3)s.cages++;if(p.st===4)s.plugs++;
if(p.inst&&p.st!==4){s.age+=(Date.now()-new Date(p.inst))/MO;s.an++}}
s.avg=s.an?s.age/s.an:null;return s}
const av=s=>s.avg==null?'n/a':s.avg.toFixed(0)+' mo';
function setSt(h,ks,st){ks.forEach(k=>{const p=E(h,k);if(p.st!==st){p.st=st;p.ev.push({d:today(),t:'status',st})}})}
function repl(h,ks,t){ks.forEach(k=>{const p=E(h,k);if(p.st===4)return;
if(t==='cage'){if(p.st===3)p.st=0;p.ev.push({d:today(),t:'cage'})}
else{p.inst=today();if(p.st===1||p.st===2)p.st=0;p.ev.push({d:today(),t:'bag'})}})}
function cs(p){let bg='var(--cd)',fg='var(--tx)';
if(V.mode==='age'){if(p.inst){const m=(Date.now()-new Date(p.inst))/MO;bg='hsl('+(130-130*Math.min(m/36,1))+',60%,38%)';fg='#fff'}else bg='var(--bd)'}
else if(p.st){bg=SC[p.st];fg='#0b1220'}
return 'background:'+bg+';color:'+fg+';border-color:'+SC[p.st]}
function list(){return `<header><b>Tubesheetly</b>${fail?'<span class=w>Not saving. Use Backup.</span>':''}<span class=sp></span><button data-a=bk class=b>Backup</button><button data-a=new class="b p">New baghouse</button></header><main>`+
(D.bh.map(h=>{const s=stats(h);return `<div class=card data-a=open data-id=${h.id}><b>${esc(h.name)}</b><div class=mu>${esc(h.site)}</div><div class=mu>${s.n} bags · ${s.f} faults · avg age ${av(s)}</div></div>`}).join('')||'<p class=mu>No baghouses yet. Tap New baghouse to add one.</p>')+
'<p class="mu nt">Everything is saved on this device only. Use Backup to copy it somewhere safe.</p></main>'}
function detail(h){const s=stats(h),c=V.comp<h.comps?V.comp:0;let g='';
for(let r=0;r<h.rows;r++){g+=`<div class=row><button class=rl data-a=row data-c=${c} data-r=${r}>R${r+1}</button><div class=cells style="${h.stag&&r%2?'margin-left:19px':''}">`;
for(let b=0;b<h.cols;b++){const k=c+'.'+r+'.'+b;g+=`<button class=cell data-a=cell data-k=${k} style="${cs(P(h,k))}">${b+1}</button>`}g+='</div></div>'}
const tabs=Array.from({length:h.comps},(_,i)=>`<button class="b${i===c?' on':''}" data-a=tab data-c=${i}>Comp ${i+1}</button>`).join('');
const leg=V.mode==='age'?'<span><i style="background:hsl(130,60%,38%)"></i>New</span><span><i style="background:hsl(0,60%,38%)"></i>36+ months</span><span><i style="background:var(--bd)"></i>No install date</span><span>Ring = fault status</span>':SL.map((l,i)=>`<span><i style="background:${SC[i]}"></i>${l}</span>`).join('');
return `<header><button data-a=home class=b aria-label=Back>‹</button><b class=t>${esc(h.name)}</b><span class=sp></span><button data-a=edit class=b>Edit</button></header><main>
<div class=chips><span>${s.n} bags</span><span>${s.f} faults (${(100*s.f/s.n).toFixed(1)}%)</span><span>Avg age ${av(s)}</span></div>
<div class=seg>${tabs}</div>
<div class=seg><button class="b${V.mode==='st'?' on':''}" data-a=mode data-m=st>Fault status</button><button class="b${V.mode==='age'?' on':''}" data-a=mode data-m=age>Bag age</button></div>
<div class=grid>${g}</div><div class=leg>${leg}</div>
<div class=card><b>Parts needed</b><div class=bom><div><b>${s.bags}</b><span class=mu>Bags</span></div><div><b>${s.cages}</b><span class=mu>Cages</span></div><div><b>${s.plugs}</b><span class=mu>Plugged on file</span></div></div></div>
${s.f>=2&&s.r1/s.f>0.5?`<div class=hint>Pattern hint, unverified: ${Math.round(100*s.r1/s.f)}% of faults are in Row 1. Check the inlet baffle for dust abrasion.</div>`:''}
<button class="b p" style="width:100%" data-a=repflag>${V.conf?'Tap again to confirm':'Mark flagged bags and cages as replaced'}</button>
<p class=mu>Tap a bag to set status, dates and notes. Tap a row label to update the whole row.</p></main>`}
function sheet(){const h=H();
if(S.t==='pos'){const ks=S.ks,one=ks.length===1,p=P(h,ks[0]);
const hist=one?'<b>History</b>'+(p.ev.slice(-8).reverse().map(e=>`<div class=mu>${e.d} · ${e.t==='status'?SL[e.st]:e.t==='bag'?'Bag replaced':'Cage replaced'}</div>`).join('')||'<div class=mu>No events yet</div>'):'';
return `<div class=sh><div class=hd><b>${esc(S.title)}</b><button data-a=close class=b>Close</button></div>
<div class=sts>${SL.map((l,i)=>`<button data-a=st data-n=${i} class="b${one&&p.st===i?' on':''}" style="border-color:${SC[i]}">${l}</button>`).join('')}</div>
<div class=two><button class=b data-a=rep data-t=bag>Bag replaced today</button><button class=b data-a=rep data-t=cage>Cage replaced today</button></div>
<label>Installed<input type=date data-f=inst value="${one?esc(p.inst):''}"></label>
<label>Media and part number<input data-f=media value="${one?esc(p.media):''}" placeholder="e.g. PTFE felt 16 oz"></label>
${one?`<label>Note<textarea data-f=note rows=2>${esc(p.note)}</textarea></label>${hist}`:''}</div>`}
if(S.t==='bh'){const x=S.id?H():{name:'',site:'',comps:2,rows:8,cols:12,stag:false};
return `<div class=sh><div class=hd><b>${S.id?'Edit baghouse':'New baghouse'}</b><button data-a=close class=b>Cancel</button></div>
<label>Name<input id=f_name value="${esc(x.name)}"></label><label>Site or customer<input id=f_site value="${esc(x.site)}"></label>
<div class=three><label>Compartments<input id=f_comps type=number min=1 max=12 value=${x.comps}></label><label>Rows<input id=f_rows type=number min=1 max=30 value=${x.rows}></label><label>Bags per row<input id=f_cols type=number min=1 max=30 value=${x.cols}></label></div>
<label class=ck><input id=f_stag type=checkbox ${x.stag?'checked':''}> Staggered pattern</label>
<div id=pv style="margin:6px 0 8px"></div>
${S.id?'':'<label>Install date for all bags (optional)<input id=f_inst type=date></label><label>Media and part number (optional)<input id=f_media></label>'}
<button class="b p" style="width:100%;margin-bottom:8px" data-a=savebh>Save baghouse</button>${S.id?`<button class="b d" style="width:100%" data-a=delbh>${S.cd?'Tap again to delete for good':'Delete baghouse'}</button>`:''}</div>`}
return `<div class=sh><div class=hd><b>Backup and restore</b><button data-a=close class=b>Close</button></div>
<p class=mu>Copy this text and keep it safe. To restore, paste a backup over it and tap Import. Import replaces everything on this device.</p>
<textarea id=bk rows=8>${esc(Data.exportText(D))}</textarea><div class=two style="margin-top:8px"><button class=b data-a=cp>Copy all</button><button class="b p" data-a=imp>Import</button></div><div class=mu id=msg></div></div>`}
function pv(){const el=$('#pv');if(!el)return;const n=i=>$('#f_'+i),cl=v=>Math.max(1,Math.min(30,parseInt(v)||1));
const rows=cl(n('rows').value),cols=cl(n('cols').value),st=n('stag').checked;let g='';
for(let r=0;r<rows;r++)g+=`<div style="display:flex;gap:2px;width:max-content;margin-bottom:2px${st&&r%2?';margin-left:5px':''}">`+'<i style="display:block;width:8px;height:8px;border-radius:50%;background:var(--ac);flex:none"></i>'.repeat(cols)+'</div>';
el.innerHTML=`<div style="overflow-x:auto;padding:2px 0">${g}</div><div class=mu>${rows*cols} bags</div>`}
const rApp=()=>{const h=V.id&&H();$('#app').innerHTML=h?detail(h):list()};
const rSheet=()=>{$('#sheet').innerHTML=S?sheet():'';$('#sheet').className=S?'on':'';pv()};
const render=()=>{rApp();rSheet()};
document.addEventListener('click',e=>{
if(e.target.id==='sheet'){S=null;rSheet();return}
const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a,d=t.dataset,h=V.id&&H(),wc=V.conf;
if(a!=='repflag')V.conf=0;
if(a==='open'){V.id=d.id;V.comp=0}
else if(a==='home')V.id=null;
else if(a==='tab')V.comp=+d.c;
else if(a==='mode')V.mode=d.m;
else if(a==='cell'){const[c,r,b]=d.k.split('.').map(Number);S={t:'pos',ks:[d.k],title:'Comp '+(c+1)+' · Row '+(r+1)+' · Bag '+(b+1)}}
else if(a==='row')S={t:'pos',ks:Array.from({length:h.cols},(_,b)=>d.c+'.'+d.r+'.'+b),title:'Comp '+(+d.c+1)+' · Row '+(+d.r+1)+' (all '+h.cols+' bags)'};
else if(a==='st'){setSt(h,S.ks,+d.n);S=null}
else if(a==='rep'){repl(h,S.ks,d.t);S=null}
else if(a==='repflag'){if(wc){const ks=keys(h);repl(h,ks.filter(k=>[1,2].includes(P(h,k).st)),'bag');repl(h,ks.filter(k=>P(h,k).st===3),'cage');V.conf=0}else V.conf=1}
else if(a==='new')S={t:'bh'};
else if(a==='edit')S={t:'bh',id:h.id};
else if(a==='bk')S={t:'bk'};
else if(a==='close')S=null;
else if(a==='cp'){const x=$('#bk');x.select();try{document.execCommand('copy')}catch(_){}$('#msg').textContent='Copied, or selected for you to copy.';return}
else if(a==='imp'){try{D=Data.importText($('#bk').value);V.id=null;S=null}catch(x){$('#msg').textContent=x.message;return}}
else if(a==='savebh'){const n=i=>$('#f_'+i),cl=v=>Math.max(1,Math.min(30,parseInt(v)||1));
const o={name:n('name').value.trim()||'Untitled baghouse',site:n('site').value.trim(),comps:Math.min(cl(n('comps').value),12),rows:cl(n('rows').value),cols:cl(n('cols').value),stag:n('stag').checked};
if(S.id)Object.assign(h,o);else{const x={id:uid(),pos:{},...o},i=n('inst').value,m=n('media').value.trim();
if(i||m)keys(x).forEach(k=>{x.pos[k]={st:0,inst:i,media:m,ev:[]}});D.bh.push(x);V.id=x.id;V.comp=0}S=null}
else if(a==='delbh'){if(S.cd){D.bh=D.bh.filter(x=>x.id!==V.id);V.id=null;S=null}else S.cd=1}
save();render()});
document.addEventListener('change',e=>{const f=e.target.dataset.f;if(!f||!S||S.t!=='pos')return;const h=H(),v=e.target.value;
S.ks.forEach(k=>{if(S.ks.length>1&&!v)return;E(h,k)[f]=v});save();rApp()});
['input','change'].forEach(t=>document.addEventListener(t,e=>{if(/^f_(rows|cols|stag)$/.test(e.target.id))pv()}));
Data.load().then(s=>{D=s;if(!D.seeded){D.seeded=1;D.bh.push(demo());save()}render()});
