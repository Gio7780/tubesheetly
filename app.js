
/* App core: state, shared pieces and every action. Screens are in field.js and office.js. */
const SL=['OK','UV leak','Torn bag','Damaged cage','Plugged'],MO=2.63e9;
const $=s=>document.querySelector(s),today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)},uid=()=>Math.random().toString(36).slice(2,9);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// D: saved data. U: this device's preferences. V: what is on screen. S: the open sheet.
let D={bh:[],shop:{}},U={},V={id:null,comp:0,mode:'st',sec:'sum',row:null,br:null},S=null,fail=false;
// Icons, so a status never depends on color alone: colors wash out in dust and headlamp light.
const IC={0:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',1:'<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="currentColor"/>',2:'<path d="M15 2L8 10l8 4-7 8"/>',3:'<path d="M6 3v18M12 3v18M18 3v18M4 8h16M4 16h16"/>',4:'<path d="M5 5l14 14M19 5L5 19"/>',
add:'<path d="M12 4v16M4 12h16"/>',undo:'<path d="M9 5L4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3"/>',fwd:'<path d="M9 4l8 8-8 8"/>',sun:'<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>',moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor"/>',map:'<circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><circle cx="12" cy="12" r="2"/>',pen:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>',you:'<circle cx="12" cy="6" r="3.5" fill="currentColor"/><path d="M5 21c0-5 3-8 7-8s7 3 7 8" fill="currentColor"/>',lr:'<path d="M3 12h18M7 7l-4 5 4 5M17 7l4 5-4 5"/>',ud:'<path d="M12 3v18M7 7l5-4 5 4M7 17l5 4 5-4"/>',more:'<path d="M5 12h.01M12 12h.01M19 12h.01"/>',up:'<path d="M4 15l8-8 8 8"/>',down:'<path d="M4 9l8 8 8-8"/>',back:'<path d="M15 4l-8 8 8 8"/>'};
const ic=n=>`<svg class=ic viewBox="0 0 24 24" aria-hidden=true>${IC[n]}</svg>`;
const save=()=>Data.bad()||Data.save(D).then(ok=>{if(fail===ok){fail=!ok;rApp()}});
const H=()=>D.bh.find(x=>x.id===V.id);
const P=(h,k)=>h.pos[k]||{st:0,ev:[]},E=(h,k)=>h.pos[k]||(h.pos[k]={st:0,ev:[]});
const keys=h=>{const a=[];for(let c=0;c<h.comps;c++)for(let r=0;r<h.rows;r++)for(let b=0;b<h.cols;b++)a.push(c+'.'+r+'.'+b);return a};
function demo(){const h={id:uid(),name:'Demo baghouse (sample data)',site:'Sample cement plant',comps:2,rows:6,cols:10,stag:true,org:'tl',rot:0,walk:[],inlet:'',visits:[],pos:{}};
const F={'0.0.1':1,'0.0.2':2,'0.0.3':2,'0.0.4':1,'0.0.6':1,'0.0.8':2,'0.3.9':1,'1.4.6':3,'1.5.9':4};
keys(h).forEach(k=>{const[c,r,b]=k.split('.').map(Number),m=(r===0?30:6)+((c*7+r*3+b*5)%14),st=F[k]||0;
h.pos[k]={st,inst:new Date(Date.now()-m*MO).toISOString().slice(0,10),media:'PTFE felt 16 oz',ev:st?[{d:today(),t:'status',st}]:[]}});return h}
// Age bands in months for the map, the chart and the legend.
const BANDS=[[12,'Under 1 year'],[24,'1 to 2 years'],[36,'2 to 3 years'],[Infinity,'Over 3 years']];
const months=p=>p.inst?Math.max(0,(Date.now()-new Date(p.inst))/MO):null,band=m=>BANDS.findIndex(b=>m<b[0]);
// n: bags, f: open faults (leak, torn, cage), type: count per status, row: faults per row, ages: bags per band plus no date.
function stats(h){const s={n:0,f:0,type:[0,0,0,0,0],row:Array(h.rows).fill(0),ages:[0,0,0,0,0],flag:[],age:0,an:0,old:null};
for(const k of keys(h)){const p=P(h,k),m=months(p);s.n++;s.type[p.st]++;if(p.st)s.flag.push(k);if(p.st>0&&p.st<4){s.f++;s.row[+k.split('.')[1]]++}
if(p.st!==4){if(m==null)s.ages[4]++;else{s.age+=m;s.an++;s.ages[band(m)]++;if(s.old==null||m>s.old)s.old=m}}}
s.bags=s.type[1]+s.type[2];s.cages=s.type[3];s.plugs=s.type[4];s.avg=s.an?s.age/s.an:null;return s}
const mo=m=>m==null?'No dates':m.toFixed(0)+' mo';
// Visits. The open visit is the one without an end date, and every change made while it is open belongs to it.
// A visit entered later from paper notes (bk) puts its own date on the changes. Otherwise a change is dated today.
const visit=h=>h.visits.find(v=>!v.end),day=h=>{const v=visit(h);return v&&v.bk?v.d:today()};
const ev=(h,e)=>{const v=visit(h);return v?{d:day(h),...e,vi:v.id}:{d:day(h),...e}};
// What one visit did. A bag marked twice in a visit counts once, with its last status.
function visitSum(h,v){const s={st:[0,0,0,0,0],bag:0,cage:0};
for(const k in h.pos){const e=h.pos[k].ev.filter(x=>x.vi===v.id),l=e.findLast(x=>x.t==='status');
if(l)s.st[l.st]++;if(e.some(x=>x.t==='bag'))s.bag++;if(e.some(x=>x.t==='cage'))s.cage++}
s.found=[1,2,3,4].filter(i=>s.st[i]).map(i=>s.st[i]+' '+['','UV leak','torn bag','damaged cage','plugged'][i]+(s.st[i]>1&&i<4?'s':'')).join(', ');
s.done=[s.bag&&s.bag+' new bag'+(s.bag>1?'s':''),s.cage&&s.cage+' new cage'+(s.cage>1?'s':''),s.st[0]&&s.st[0]+' set to OK'].filter(Boolean).join(', ');return s}
// Everything shown is in English, so dates and numbers are too, whatever language the device uses.
const LOC='en-GB';
const nice=d=>{const x=new Date(d+'T12:00');return isNaN(x)?'No date':x.toLocaleDateString(LOC,{year:'numeric',month:'short',day:'numeric'})};
function setSt(h,ks,st){ks.forEach(k=>{const p=E(h,k);if(p.st!==st){p.st=st;p.ev.push(ev(h,{t:'status',st}))}})}
function repl(h,ks,t){ks.forEach(k=>{const p=E(h,k);if(p.st===4)return;
if(t==='cage'){if(p.st===3)p.st=0;p.ev.push(ev(h,{t:'cage'}))}
else{p.inst=day(h);if(p.st===1||p.st===2)p.st=0;p.ev.push(ev(h,{t:'bag'}))}})}
// Undo. Every change to bags, visits or the baghouse itself goes through change(), which keeps a copy of what was there before.
// The list lives in memory only: it covers slips, not old visits.
let UN=[];
const shape=h=>{const{pos,...m}=h;return JSON.stringify(m)};
function change(h,ks,label,fn){const meta=shape(h),was=ks.map(k=>[k,JSON.stringify(h.pos[k])]);fn();
if(meta===shape(h)&&was.every(([k,j])=>JSON.stringify(h.pos[k])===j))return false;
UN.push({id:h.id,was,meta,label});if(UN.length>100)UN.shift();return true}
const lastUndo=h=>UN.findLast(u=>u.id===h.id);
function undo(h){const u=lastUndo(h);if(!u)return;UN.splice(UN.indexOf(u),1);
u.was.forEach(([k,j])=>{if(j)h.pos[k]=JSON.parse(j);else delete h.pos[k]});Object.assign(h,JSON.parse(u.meta));if(!u.was.length)return;const[c,r]=u.was[0][0].split('.');V.comp=+c;if(V.row!=null)V.row=+r}
const at=(h,ks)=>{const[,r,b]=ks[0].split('.').map(Number);return ks.length===1?`Row ${r+1} bag ${b+1}`:ks.length===h.cols?'Row '+(r+1):ks.length+' bags'};
const undoBtn=h=>{const u=lastUndo(h);return `<button data-a=undo class="b big undo" ${u?'':'disabled'}>${ic('undo')}<span>Undo${u?`<small>${esc(u.label)}</small>`:''}</span></button>`};
// Paint: V.br is the picked brush, a status number or 'bag' for a new bag. One tap on a bag applies it.
// Tapping a bag that already has it does nothing, because gloves often tap twice.
// Only the tapped bag is redrawn, so fast taps on neighbors never land on a button that was just replaced.
function paint(h,k,el){const p=P(h,k),t=V.br==='bag'?'new bag':SL[V.br],[,r,b]=k.split('.').map(Number);
const did=!(V.br==='bag'&&newToday(p))&&change(h,[k],at(h,[k])+': '+t,()=>V.br==='bag'?repl(h,[k],'bag'):setSt(h,[k],V.br));
if(!did)return;
const q=P(h,k);el.className=cellCls(q)+' hit';el.innerHTML=cellIn(q,b);el.setAttribute('aria-label',cellLbl(q,r,b));
const u=$('.undo');if(u)u.outerHTML=undoBtn(h);
if(navigator.vibrate)navigator.vibrate(25);save()}
// Walk mode picks up where it was left. The place is kept with the device preferences, so it survives a reload.
const walkAt=h=>{const w=U.walk&&U.walk[h.id];if(!w)return null;const[c,r]=w;return c<h.comps&&r<h.rows&&(c||r)?{c,r}:null};
function setWalk(h,at){const w={...U.walk};if(at)w[h.id]=at;else delete w[h.id];U.walk=w;Data.savePrefs(U)}
const comp=h=>V.comp<h.comps?V.comp:0;
const warn=()=>fail?'<div class=warn role=alert>Not saving on this device. <button class=b data-a=bk>Back up now</button></div>':'';
const modeSwitch=()=>`<div class=msw role=group aria-label="App mode">${[['field','Field'],['office','Office']].map(([k,l])=>`<button data-a=ui data-m=${k} aria-pressed=${U.ui===k}>${l}</button>`).join('')}</div>`;
const compTabs=(h,c)=>h.comps<2?'':`<div class="seg comps" data-keep=comps>${Array.from({length:h.comps},(_,i)=>`<button class="b${i===c?' on':''}" aria-pressed=${i===c} data-a=tab data-c=${i}>Comp ${i+1}</button>`).join('')}</div>`;
// Tubesheet positions. cellCls, cellSty and cellIn are separate so one bag can be redrawn in place.
const newToday=p=>{const e=p.ev[p.ev.length-1];return !p.st&&e&&e.t==='bag'&&e.d===day(H())};
const ageView=()=>V.mode==='age'&&U.ui==='office';
const cellCls=p=>'cell '+(ageView()?'age a'+(p.inst?band(months(p)):'n'):'s'+p.st+(newToday(p)?' new':''));
const cellSty=p=>ageView()&&p.st?'border-color:var(--s'+p.st+')':'';
const cellIn=(p,b)=>`<b>${b+1}</b>${p.st?ic(p.st):newToday(p)?ic('add'):''}`;
const cellLbl=(p,r,b)=>`Row ${r+1}, bag ${b+1}: ${SL[p.st]}${newToday(p)?', new bag today':''}`;
const cellBtn=(h,c,r,b)=>{const k=c+'.'+r+'.'+b,p=P(h,k);return `<button class="${cellCls(p)}" style="${cellSty(p)}" data-a=cell data-k=${k} aria-label="${cellLbl(p,r,b)}"${U.ui==='office'?` data-tip="${SL[p.st]}|Row ${r+1}, bag ${b+1}${p.inst?', '+mo(months(p))+' old':', no install date'}"`:''}>${cellIn(p,b)}</button>`};
// Orientation only changes the order things are drawn in. Saved keys stay comp.row.bag, whatever the view.
// org is the corner of bag 1 and rot says whether rows run away from the door, so rot swaps which half of org flips what.
const flipR=h=>h.rot?h.org[1]==='r':h.org[0]==='b',flipC=h=>h.rot?h.org[0]==='b':h.org[1]==='r';
// Walkways of one kind ('r' or 'b') as positions in drawing order: 2 means before the third line drawn.
const decks=(h,t)=>{const n=t==='r'?h.rows:h.cols,f=t==='r'?flipR(h):flipC(h);
return h.walk.filter(w=>w[0]===t&&+w.slice(1)<=n).map(w=>f?n-w.slice(1):+w.slice(1)).sort((a,b)=>a-b)};
const isOff=(h,r)=>h.stag&&(r%2===1)!==flipC(h);
const order=(n,flip)=>Array.from({length:n},(_,i)=>flip?n-1-i:i);
function grid(h,c){let g='';const dr=decks(h,'r'),db=decks(h,'b'),dk='<div class=dk><span>Walkway</span></div>',rs=order(h.rows,flipR(h)),bs=order(h.cols,flipC(h));
rs.forEach((r,i)=>{if(dr.includes(i))g+=dk;
g+=`<div class=row><button class=rl data-a=row data-c=${c} data-r=${r} aria-label="Row ${r+1}">R${r+1}</button><div class="cells${isOff(h,r)?' off':''}">`;
bs.forEach((b,j)=>{if(db.includes(j))g+='<i class=dkb></i>';g+=cellBtn(h,c,r,b)});
if(db.includes(h.cols))g+='<i class=dkb></i>';g+='</div></div>'});
if(dr.includes(h.rows))g+=dk;
const across=h.rot?h.rows+dr.length*.6:h.cols+db.length*.6;
return `<div class="ts${h.rot?' v':''}" style="--cols:${across}">${g}</div>`}
// Number box with big minus and plus buttons, so nobody has to type with gloves on.
const step=(l,f,v,max)=>`<div class=stp><label for=f_${f}>${l}</label><button class=b data-a=step data-f=${f} data-n=-1 aria-label="Fewer: ${l}">−</button><input id=f_${f} type=number inputmode=numeric min=1 max=${max} value=${v}><button class=b data-a=step data-f=${f} data-n=1 aria-label="More: ${l}">+</button></div>`;
const visitFields=(v,noDate)=>`${noDate?'':`<label>Date<input type=date data-v=d id=v_d value="${esc(v.d)}"></label>`}<label>Tech name<input data-v=tech id=v_tech value="${esc(v.tech)}" autocomplete=name></label><label>Customer<input data-v=cust id=v_cust value="${esc(v.cust)}"></label>`;
function startSheet(h){const l=h.visits[h.visits.length-1];
return `<div class=sh><div class=hd><b class=ft>Start inspection</b><button data-a=close class="b sq" aria-label=Close>${ic(4)}</button></div>
${visitFields({d:today(),tech:U.tech,cust:l&&l.cust||h.site})}<button class="b p big wide" data-a=begin>Start</button></div>`}
function finSheet(h){const s=visitSum(h,visit(h));
return `<div class=sh><div class=hd><b class=ft>Finish inspection?</b><button data-a=close class="b sq" aria-label=Close>${ic(4)}</button></div>
<p class=sum>${s.found?`Found: <b>${s.found}</b>.`:'No faults marked in this inspection.'}${s.done?`<br>Done: <b>${s.done}</b>.`:''}</p>
<div class=stack><button class="b p big wide" data-a=finish>Finish inspection</button><button class="b big wide" data-a=close>Keep going</button></div></div>`}
// Files. Everything is made on the device, so this works with no signal.
const mkFile=(name,text,type)=>new File([text],name,{type});
const canShare=f=>!!(navigator.canShare&&navigator.canShare({files:[f]}));
function download(f){const l=document.createElement('a');l.href=URL.createObjectURL(f);l.download=f.name;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),6e4)}
const share=f=>navigator.share({files:[f],title:f.name});
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
// Some browsers refuse to share a .json file. Then the shared copy is the same text named .txt. Restore reads both.
// Shown in place of the whole app when the saved data can't be read. Nothing can be recorded here, because it could not be saved.
function badScreen(){const b=Data.bad(),safe=b.kept||b.filed,B=(x,l,c='')=>`<button class="b big wide${c}" data-a=${x}>${l}</button>`;
const[title,text]={broken:["Your saved data can't be read",'The app found your data on this device but can\'t open it. <b>Nothing was deleted or changed.</b> Save a copy as a file first, because it may still be possible to repair it.'],
newer:['Your data needs a newer app','It was saved by a newer version of Tubesheetly. <b>Nothing was deleted or changed.</b> Go online and tap Try again. It can take two tries for the update to arrive.'],
blocked:["This browser won't open the app's storage",'The app can\'t see your saved data, so it can\'t show or save anything. <b>Nothing was deleted or changed.</b> Turn off private browsing or allow site data, then try again.']}[b.why];
return `<header><b class=brand>Tubesheetly</b><span class=sp></span>${themeBtn()}</header>
<main class=bad><div role=alert><h1>${title}</h1><p>${text}</p></div>
<div class=stack>${b.why==='broken'?'':B('retry','Try again',' p')}${b.text?B('badcopy','Save unreadable copy',b.why==='broken'?' p':''):''}
${b.filed?`<p class=mu role=status>Look for ${badName()} in your downloads.</p>`:''}
${b.why!=='broken'?'':safe?B('bk','Restore a backup')+B('fresh',V.conf?'Tap again to start empty':'Start with an empty app',V.conf?' d':''):''}</div>
${b.why!=='broken'?'':`<p class=mu>${b.kept?'If you restore a backup or start empty, the unreadable copy also stays on this device.':safe?'The file is the only other copy. Check that you have it before you go on.':'There is no room on this device for a second copy. Save the file, and then you can restore a backup or start empty.'}</p>`}</main>`}
const badName=()=>'tubesheetly-unreadable-'+today()+'.txt';
const bkFile=x=>mkFile('tubesheetly-backup-'+today()+'.'+x,Data.exportText(D),x==='txt'?'text/plain':'application/json');
const bkShare=()=>['json','txt'].map(bkFile).find(canShare);
const lastBk=()=>U.bk?'Last backup file: '+nice(U.bk)+'.':'No backup file made on this device yet.';
const inBk=d=>plural(d.bh.length,'baghouse')+' and '+plural(d.bh.reduce((n,h)=>n+h.visits.length,0),'visit');
function bkSheet(){
if(S.imp){const n=S.imp.d.bh.map(h=>esc(h.name));
return `<div class=sh><div class=hd><b>Restore this backup?</b></div>
<p>The backup has ${inBk(S.imp.d)}${n.length?': '+n.slice(0,5).join(', ')+(n.length>5?` and ${n.length-5} more`:''):''}.</p>
<p>${Data.bad()?`<b>It takes the place of the unreadable data.</b> ${Data.bad().kept?'A copy of that stays on this device.':'The file you saved is then the only copy of that.'}`:`<b>It replaces everything on this device</b>, which now has ${inBk(D)}. This can not be undone.`}</p>
<div class=stack><button class="b d big wide" data-a=impok>Replace everything</button><button class="b big wide" data-a=impno>Cancel</button></div></div>`}
if(Data.bad())return `<div class=sh><div class=hd><b>Restore a backup</b><button data-a=close class=b>Close</button></div>
<div class=stack><label class="b p big wide fl">Open a backup file<input type=file id=bkf></label></div>
<div class=msg id=msg role=alert></div>
<label>Or paste a copied backup<textarea id=bk rows=6></textarea></label><button class="b big wide" data-a=imp>Restore from text</button></div>`;
return `<div class=sh><div class=hd><b>Backup and restore</b><button data-a=close class=b>Close</button></div>
<p>A backup file holds every baghouse, bag and visit on this device. Keep a copy somewhere else, in case the device is lost or broken.</p>
<div class=stack><button class="b p big wide" data-a=bkdl>Save backup file</button>${bkShare()?'<button class="b big wide" data-a=bkshare>Send backup file</button>':''}</div>
<p class=mu>${lastBk()}</p>
<h2>Restore</h2><label class="b big wide fl">Open a backup file<input type=file id=bkf></label>
<div class=msg id=msg role=alert>${esc(S.msg)}</div>
<details><summary>Copy and paste instead</summary><p class=mu>Copy this text to keep it. To restore, paste a backup over it.</p>
<textarea id=bk rows=6>${esc(Data.exportText(D))}</textarea><div class=two><button class=b data-a=cp>Copy all</button><button class=b data-a=imp>Restore from text</button></div></details></div>`}
// Look inside a backup first. Nothing changes until the user confirms.
function checkBk(t){try{S={t:'bk',imp:{t,d:Data.checkText(t)}};rSheet()}catch(x){$('#msg').textContent=x.message}}
function sheet(){const h=V.id&&H();if(S.t==='more')return moreSheet(h);if(S.t==='shop')return shopSheet();if(S.t==='doc')return docSheet(h);if(S.t==='nodoc')return noVisitSheet(h);if(S.t==='start')return startSheet(h);if(S.t==='fin')return finSheet(h);if(S.t==='visit')return visitSheet(h);if(S.t==='map')return mapSheet(h);
if(S.t==='pos'&&U.ui==='field')return fieldPos();
if(S.t==='pos'){const ks=S.ks,one=ks.length===1,p=P(h,ks[0]);
const hist=one?'<b>History</b>'+(p.ev.slice(-8).reverse().map(e=>`<div class=mu>${nice(e.d)} · ${e.t==='status'?SL[e.st]:e.t==='bag'?'Bag replaced':'Cage replaced'}${who(h,e)}</div>`).join('')||'<div class=mu>No events yet</div>'):'';
return `<div class=sh><div class=hd><b>${esc(S.title)}</b><button data-a=close class=b>Close</button></div>
<div class=sts>${SL.map((l,i)=>`<button data-a=st data-n=${i} class="b st s${i}${one&&p.st===i?' cur':''}">${ic(i)}${l}</button>`).join('')}</div>
<div class=two><button class=b data-a=rep data-t=bag>Bag replaced${day(h)===today()?' today':''}</button><button class=b data-a=rep data-t=cage>Cage replaced${day(h)===today()?' today':''}</button></div>
<label>Installed<input type=date data-f=inst value="${one?esc(p.inst):''}"></label>
<label>Media and part number<input data-f=media value="${one?esc(p.media):''}" placeholder="e.g. PTFE felt 16 oz"></label>
${one?`<label>Note<textarea data-f=note rows=2>${esc(p.note)}</textarea></label>${hist}`:''}</div>`}
if(S.t==='bh'){const x=S.id?H():{name:'',site:'',comps:2,rows:8,cols:12,stag:false};
return `<div class=sh><div class=hd><b>${S.id?'Edit baghouse':'New baghouse'}</b><button data-a=close class=b>Cancel</button></div>
<label>Name<input id=f_name value="${esc(x.name)}"></label><label>Site or customer<input id=f_site value="${esc(x.site)}"></label>
<div class=three>${step('Compartments','comps',x.comps,12)}${step('Rows','rows',x.rows,30)}${step('Bags per row','cols',x.cols,30)}</div>
<label class=ck><input id=f_stag type=checkbox ${x.stag?'checked':''}> Staggered pattern</label>
<div id=pv style="margin:6px 0 8px"></div>
${S.id||U.ui==='field'?'':'<label>Install date for all bags (optional)<input id=f_inst type=date></label><label>Media and part number (optional)<input id=f_media></label>'}
<button class="b p" style="width:100%;margin-bottom:8px" data-a=savebh>Save baghouse</button>${S.id&&U.ui!=='field'?`<button class="b d" style="width:100%" data-a=delbh>${S.cd?'Tap again to delete for good':'Delete baghouse'}</button>`:''}</div>`}
return bkSheet()}
function pv(){const el=$('#pv');if(!el)return;const n=i=>$('#f_'+i),cl=v=>Math.max(1,Math.min(30,parseInt(v)||1));
const rows=cl(n('rows').value),cols=cl(n('cols').value),st=n('stag').checked;let g='';
for(let r=0;r<rows;r++)g+=`<div style="display:flex;gap:2px;width:max-content;margin-bottom:2px${st&&r%2?';margin-left:5px':''}">`+'<i style="display:block;width:8px;height:8px;border-radius:50%;background:var(--ac);flex:none"></i>'.repeat(cols)+'</div>';
el.innerHTML=`<div style="overflow-x:auto;padding:2px 0">${g}</div><div class=mu>${rows*cols} bags</div>`}
// Redraw, but keep scroll positions and keyboard focus. Losing your place on the map means marking the wrong bag.
const rApp=()=>{if(Data.bad()){$('#app').innerHTML=badScreen();return}
const h=V.id&&H(),f=U.ui==='field',dv=h&&!f&&V.doc&&h.visits.find(v=>v.id===V.doc.id);if(!dv)V.doc=null;const el=$('#app'),keep={},act=document.activeElement;
const at=el.contains(act)&&act.dataset.a?Object.entries(act.dataset).map(([k,v])=>`[data-${k}="${v}"]`).join(''):'';
el.querySelectorAll('[data-keep]').forEach(x=>keep[x.dataset.keep]=[x.scrollLeft,x.scrollTop]);
el.innerHTML=h?(f?fieldDetail(h):dv?docScreen(h,dv):officeDetail(h)):(f?fieldList():officeList());
el.querySelectorAll('[data-keep]').forEach(x=>{const p=keep[x.dataset.keep];if(p)[x.scrollLeft,x.scrollTop]=p});
// A fresh or turned map starts on the side where bag 1 is.
const m=el.querySelector('[data-keep=map]');if(m&&(!keep.map||V.turned))m.scrollLeft=h.org[1]==='r'?m.scrollWidth:0;V.turned=false;
const n=at&&el.querySelector(at);if(n)n.focus({preventScroll:true})};
// Keep the screen on in field mode. The browser drops the lock when the app is hidden and may refuse it on low
// battery, so ask again when the app comes back and on every tap. Old browsers without this feature just dim as usual.
let WL=null,wlBusy=false;
async function awake(){
if(!navigator.wakeLock||wlBusy)return;
const want=()=>U.ui==='field'&&document.visibilityState==='visible';
if(!want()){if(WL)WL.release().catch(()=>{});WL=null;return}
if(WL&&!WL.released)return;
wlBusy=true;try{WL=await navigator.wakeLock.request('screen')}catch(e){WL=null}wlBusy=false;
if(WL&&!want()){WL.release().catch(()=>{});WL=null}}
document.addEventListener('visibilitychange',awake);
document.addEventListener('click',awake);
// Light or dark is picked per mode: a tech may want field dark and the office PC light.
// Until someone picks, field is dark and office follows the computer. Picking what the default is anyway clears the choice.
const sysDark=matchMedia('(prefers-color-scheme:dark)');
const themeDef=()=>U.ui==='field'||sysDark.matches?'dark':'light',theme=()=>U.theme&&U.theme[U.ui]||themeDef();
function setTheme(){document.documentElement.dataset.theme=theme();$('meta[name=theme-color]').content=theme()==='dark'?'#171b1d':U.ui==='field'?'#eef2f3':'#ffffff'}
const themeBtn=()=>{const to=theme()==='dark'?'light':'dark';return `<button class="b sq" data-a=theme aria-label="Switch to ${to} screen" title="Switch to ${to} screen">${ic(to==='light'?'sun':'moon')}</button>`};
sysDark.addEventListener('change',()=>{setTheme();rApp()});
function setUI(m){U.ui=m;awake();document.documentElement.dataset.ui=m;setTheme();Data.savePrefs(U)}
const rSheet=()=>{const el=$('#sheet'),o=el.firstElementChild,was=S&&o&&el.dataset.t===S.t?o.scrollTop:0;
el.innerHTML=S?sheet():'';el.className=S?'on'+(was||el.dataset.t===S.t?' still':''):'';el.dataset.t=S?S.t:'';if(was)el.firstElementChild.scrollTop=was;pv()};
const render=()=>{rApp();rSheet()};
document.addEventListener('click',e=>{
// Map setup opens by itself after Save baghouse. The second tap of a double tap must not save or close it.
if(S&&S.fresh&&Date.now()-S.fresh<450)return;
if(e.target.id==='sheet'){S=null;rSheet();return}
const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a,d=t.dataset,h=V.id&&H(),wc=V.conf;
if(a!=='repflag')V.conf=0;
if(a==='cell'&&V.br!=null&&U.ui==='field'){paint(h,d.k,t);return}
if(a==='step'){const i=$('#f_'+d.f);i.value=Math.max(1,Math.min(+i.max,(parseInt(i.value)||1)+ +d.n));pv();return}
if(a==='ui'){setUI(d.m);S=null}
else if(a==='theme'){const to=theme()==='dark'?'light':'dark';U.theme={...U.theme,[U.ui]:to===themeDef()?undefined:to};setTheme();Data.savePrefs(U);S=null}
else if(a==='open'){V.id=d.id;V.comp=0;V.sec='sum';V.br=V.row=null;scrollTo(0,0)}
else if(a==='brush'){const n=d.n==='bag'?'bag':+d.n;V.br=V.br===n?null:n}
else if(a==='home'){V.id=null;V.br=V.row=null;scrollTo(0,0)}
else if(a==='tab')V.comp=+d.c;
else if(a==='mode')V.mode=d.m;
else if(a==='sec'){V.sec=d.m;scrollTo(0,0)}
else if(a==='more')S={t:'more'};
else if(a==='cell'){const[c,r,b]=d.k.split('.').map(Number);S={t:'pos',ks:[d.k],title:'Comp '+(c+1)+' · Row '+(r+1)+' · Bag '+(b+1)}}
else if(a==='row'&&U.ui==='field'){V.comp=+d.c;V.row=+d.r;setWalk(h,[V.comp,V.row])}
else if(a==='walk'){const w=walkAt(h)||{c:0,r:0};V.comp=w.c;V.row=w.r}
else if(a==='map')V.row=null;
else if(a==='next'||a==='prev'){
// Gloves tap twice, and a double tap here would skip a row.
if(Date.now()-(V.moved||0)<450)return;V.moved=Date.now();
const s=stepRow(h,a==='next'?1:-1);if(s){V.comp=s.c;V.row=s.r;setWalk(h,[s.c,s.r])}else{V.row=null;setWalk(h);if(visit(h))S={t:'fin'}}scrollTo(0,0)}
else if(a==='row')S={t:'pos',ks:Array.from({length:h.cols},(_,b)=>d.c+'.'+d.r+'.'+b),title:'Comp '+(+d.c+1)+' · Row '+(+d.r+1)+' (all '+h.cols+' bags)'};
else if(a==='st'){change(h,S.ks,at(h,S.ks)+': '+SL[d.n],()=>setSt(h,S.ks,+d.n));S=null}
else if(a==='rep'){change(h,S.ks,at(h,S.ks)+': new '+d.t,()=>repl(h,S.ks,d.t));S=null}
else if(a==='undo')undo(h);
else if(a==='repflag'){if(wc){const ks=keys(h).filter(k=>[1,2,3].includes(P(h,k).st));if(ks.length)change(h,ks,'Replaced '+ks.length+' flagged',()=>ks.forEach(k=>repl(h,[k],P(h,k).st===3?'cage':'bag')));V.conf=0}else V.conf=1}
else if(a==='new')S={t:'bh'};
else if(a==='edit')S={t:'bh',id:h.id};
else if(a==='bk')S={t:'bk'};
else if(a==='setup')S=openSetup(h);
else if(a==='mset'){S.d[d.f]=d.f==='rot'?+d.v:d.v;rSheet();return}
else if(a==='mtab'){S.tab=d.v;rSheet();return}
else if(a==='deck'){editDeck({...h,...S.d},d);rSheet();return}
else if(a==='savemap'){change(h,[],'map setup',()=>Object.assign(h,S.d));V.turned=true;S=null}
else if(a==='start')S={t:'start'};
else if(a==='begin'){const g=i=>$('#v_'+i).value.trim(),v={id:uid(),d:g('d')||today(),tech:g('tech'),cust:g('cust')};if(v.d!==today())v.bk=1;
change(h,[],'started inspection',()=>h.visits.push(v));U.tech=v.tech;Data.savePrefs(U);S=null}
else if(a==='fin')S={t:'fin'};
else if(a==='finish'){change(h,[],'finished inspection',()=>{visit(h).end=today()});V.br=V.row=null;setWalk(h);S=null}
else if(a==='visit')S={t:'visit',id:d.id};
else if(a==='doc'){const v=d.id?h.visits.find(x=>x.id===d.id):lastVisit(h);if(v)openDoc(v.id);else S={t:'nodoc'}}
else if(a==='docnew'){const v={id:uid(),d:today(),tech:$('#v_tech').value.trim(),cust:$('#v_cust').value.trim(),end:today()};change(h,[],'added visit',()=>h.visits.push(v));U.tech=v.tech;Data.savePrefs(U);openDoc(v.id)}
else if(a==='docback'){V.doc=null;V.sec='vis';scrollTo(0,0)}
else if(a==='dock'){V.doc.k=d.m;scrollTo(0,0)}
else if(a==='docedit')S={t:'doc'};
else if(a==='print'||a==='docdl'||a==='docshare'){const v=h.visits.find(x=>x.id===V.doc.id),k=V.doc.k;if(a==='print')printDoc(h,v,k);else if(a==='docdl')download(docFile(h,v,k));else share(docFile(h,v,k)).catch(()=>{});return}
else if(a==='qfill')editLines(h,()=>{const v=h.visits.find(x=>x.id===V.doc.id),o=quote(h,v),n=newQuote(h,v,+d.n);return{...o,full:n.full,lines:[...n.lines.filter(l=>l.n!=='Labor'),...o.lines.filter(l=>!/^(Filter bag|Cage)\b/.test(l.n))]}});
else if(a==='qadd')editLines(h,q=>{q.lines.push({n:'',q:1,p:''})});
else if(a==='qdel')editLines(h,q=>{q.lines.splice(+d.i,1)});
else if(a==='shop')S={t:'shop',back:S&&S.t==='doc'};
else if(a==='shopok')S=S.back?{t:'doc'}:null;
else if(a==='logodel')delete D.shop.logo;
else if(a==='delvisit'){if(!S.cd)S.cd=1;else{const id=S.id;change(h,Object.keys(h.pos).filter(k=>h.pos[k].ev.some(e=>e.vi===id)),'deleted visit',()=>{h.visits=h.visits.filter(v=>v.id!==id);for(const k in h.pos)h.pos[k].ev.forEach(e=>{if(e.vi===id)delete e.vi})});S=null}}
else if(a==='close')S=null;
else if(a==='cp'){const x=$('#bk');x.select();try{document.execCommand('copy')}catch(_){}$('#msg').textContent='Copied, or selected for you to copy.';return}
else if(a==='bkdl'||a==='bkshare'){const done=()=>{U.bk=today();Data.savePrefs(U);render()};if(a==='bkdl'){download(bkFile('json'));done()}else share(bkShare()).then(done,()=>{});return}
else if(a==='imp'){checkBk($('#bk').value);return}
else if(a==='impok'){D=Data.importText(S.imp.t);UN=[];V.id=null;S=null}
else if(a==='retry'){location.reload();return}
else if(a==='badcopy'){download(mkFile(badName(),Data.bad().text,'text/plain'));Data.bad().filed=true}
else if(a==='fresh'){if(wc){D=Data.fresh();UN=[];V.id=null}else V.conf=1}
else if(a==='impno')S={t:'bk'};
else if(a==='savebh'){const n=i=>$('#f_'+i),cl=v=>Math.max(1,Math.min(30,parseInt(v)||1));
const o={name:n('name').value.trim()||'Untitled baghouse',site:n('site').value.trim(),comps:Math.min(cl(n('comps').value),12),rows:cl(n('rows').value),cols:cl(n('cols').value),stag:n('stag').checked};
if(S.id){change(h,[],'edited baghouse',()=>Object.assign(h,o));S=null}else{const x={id:uid(),org:'tl',rot:0,walk:[],inlet:'',visits:[],pos:{},...o},g=f=>n(f)?n(f).value.trim():'',i=g('inst'),m=g('media');
// Field mode does not ask for the date and media.

if(i||m)keys(x).forEach(k=>{x.pos[k]={st:0,inst:i,media:m,ev:[]}});D.bh.push(x);V.id=x.id;V.comp=0;S={...openSetup(x),fresh:Date.now()}}}
else if(a==='delbh'){if(S.cd){D.bh=D.bh.filter(x=>x.id!==V.id);setWalk(h);V.id=null;S=null}else S.cd=1}
save();render()});
document.addEventListener('change',e=>{const f=e.target.dataset.v;if(!f||!S||(S.t!=='visit'&&S.t!=='doc'))return;const h=H(),x=h.visits.find(v=>v.id===(S.t==='doc'?V.doc.id:S.id)),val=e.target.type==='checkbox'?e.target.checked:e.target.value.trim();
if(f==='d'&&!val){e.target.value=x.d;return}
change(h,[],'edited visit',()=>{x[f]=val});save();rApp()});
document.addEventListener('change',e=>{const f=e.target.dataset.f;if(!f||!S||S.t!=='pos')return;const h=H(),v=e.target.value;
change(h,S.ks,at(h,S.ks)+': '+{inst:'install date',media:'media',note:'note'}[f],()=>S.ks.forEach(k=>{if(S.ks.length>1&&!v)return;E(h,k)[f]=v}));save();rApp()});
document.addEventListener('change',e=>{if(e.target.id!=='bkf'||!e.target.files[0])return;e.target.files[0].text().then(checkBk);e.target.value=''});
['input','change'].forEach(t=>document.addEventListener(t,e=>{if(/^f_(rows|cols|stag)$/.test(e.target.id))pv()}));
// One tooltip for every mark that has data-tip="value|label". Works on hover and on keyboard focus.
const tip=document.body.appendChild(Object.assign(document.createElement('div'),{id:'tip',hidden:true}));
function showTip(e){const t=e.target.closest&&e.target.closest('[data-tip]');tip.hidden=!t;if(!t)return;
const[v,l]=t.dataset.tip.split('|'),b=document.createElement('b');b.textContent=v;tip.replaceChildren(b,l);
const r=t.getBoundingClientRect(),w=tip.offsetWidth,y=r.top-tip.offsetHeight-8;
tip.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';tip.style.top=(y<8?r.bottom+8:y)+'px'}
['pointerover','focusin'].forEach(t=>document.addEventListener(t,showTip));
document.addEventListener('scroll',()=>{tip.hidden=true},true);
// A tap ends with a click. On a chart bar the label stays up, on a button the tap did something else.
document.addEventListener('click',e=>{const t=e.target.closest('[data-tip]');if(t&&!t.dataset.a)showTip(e);else tip.hidden=true},true);
addEventListener('resize',()=>{if(V.row!=null&&!S)rApp()});
Promise.all([Data.load(),Data.loadPrefs()]).then(([s,u])=>{D=s;U=u;
// First run: touch devices start in field mode, a PC with a mouse starts in office mode.
setUI(U.ui||(matchMedia('(pointer:coarse)').matches?'field':'office'));
if(!Data.bad()&&!D.seeded){D.seeded=1;D.bh.push(demo());save()}render()});
