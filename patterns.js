/* Pattern checks: does WHERE the bags failed point at a cause?
   Used by office mode only. Every rule names its source, and a rule only speaks up when the grouping is unlikely to
   be chance. A pattern says where to look. It never proves a cause.
   blk, cag and age were only read as search excerpts, not in full. Read them before building more on them. */
const SRC={
  epa:['EPA fabric filter O&M manual, 1986','https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=20008R0P.TXT'],
  neu:['Neundorfer baghouse training, lesson 6','https://www.neundorfer.com/wp-content/uploads/2024/08/Baghouse-KnowledgeBase-06-Fabric-Filter-Maintenance-and-Operation.pdf'],
  act:['ACT Group, baghouse maintenance','https://groupact.com/baghouse-differential-pressure/'],
  blk:['Bulk Solids Handling, bag filter failures','https://www.bulk-online.com/en/node/98526'],
  cag:['Baghouse.com, causes of filter failure','https://baghouse.com/?p=10953'],
  age:['Cement Equipment, bag filter guidebook','https://www.cementequipment.org/cement-technical-package/package-books/326590939-1456129044-guidebook-of-bag-filter/'],
  own:['Our own reasoning, not from a published source','']};

// Chance of k or more hits in a zone of K bags, when f failures land at random among N bags (hypergeometric).
const lf=(()=>{const c=[0,0];return n=>{for(let i=c.length;i<=n;i++)c[i]=c[i-1]+Math.log(i);return c[n]}})();
const lc=(n,k)=>k<0||k>n?-Infinity:lf(n)-lf(k)-lf(n-k);
const tail=(k,K,f,N)=>{let p=0;for(let i=k;i<=Math.min(K,f);i++)p+=Math.exp(lc(K,i)+lc(N-K,f-i)-lc(N,f));return Math.min(1,p)};

const RECENT=12; // months
const xy=k=>k.split('.').map(Number);
// Dates on which a bag was marked bad. A mark set back to OK the same day without new parts was a slip, so it is left out.
function failDates(p){
  const days={};
  p.ev.forEach(e=>{const d=days[e.d]||(days[e.d]={});if(e.t==='status'){if(e.st){d.bad=true;d.st=e.st}else if(!d.part)d.bad=false}else d.part=true});
  return Object.keys(days).filter(d=>days[d].bad).sort()}
// Bags that are bad now, or were marked bad in the last year. Replacing a bag must not erase the pattern.
function failures(h){
  const since=Date.now()-RECENT*MO;
  return keys(h).filter(k=>{const p=P(h,k);return p.st>0||failDates(p).some(d=>+new Date(d)>=since)})}

function patterns(h){
  const F=failures(h),out=[],N=h.comps*h.rows*h.cols,f=F.length,inl=h.inlet;
  const add=(title,fact,mean,check,src)=>out.push({title,fact,mean,check,src});
  if(f<4)return{f,out};
  // Is a zone hit clearly more than chance? tries: how many like zones were looked at, so many looks do not make a find.
  const hot=(set,K,list,n,tries,min)=>{const k=list.filter(set).length,exp=list.length*K/n;
    return k>=min&&k>=2*exp&&tail(k,K,list.length,n)*tries<.01?{k,exp}:null};
  const near=x=>x<1?'less than 1':'about '+Math.round(x),cN=h.comps>1?c=>`Comp ${c+1}, `:()=>'';

  // One compartment
  let oneComp=null;
  if(h.comps>1)for(let c=0;c<h.comps;c++){const z=hot(k=>xy(k)[0]===c,h.rows*h.cols,F,N,h.comps,4);
    if(z){oneComp=c;add(`Compartment ${c+1} fails more than the rest`,`${z.k} of ${f} failed bags are in it. Chance alone would put ${near(z.exp)} there.`,
      'That compartment may be getting more gas or dust than its share, or its cleaning may be weak.',
      'Compare pressure drop between compartments. Check its inlet and outlet dampers and its pulse valves.',['own'])}}

  // One row or one bag position, inside each compartment
  const lines=[];
  for(let c=0;c<h.comps;c++){const L=F.filter(k=>xy(k)[0]===c),n=h.rows*h.cols;if(L.length<4)continue;
    const row=[],col=[];
    if(h.rows>2)for(let r=0;r<h.rows;r++){const z=hot(k=>xy(k)[1]===r,h.cols,L,n,h.rows*h.comps,4);if(z)row.push([r,z])}
    if(h.cols>2)for(let b=0;b<h.cols;b++){const z=hot(k=>xy(k)[2]===b,h.rows,L,n,h.cols*h.comps,4);if(z)col.push([b,z])}
    row.forEach(([r,z])=>{lines.push([c,1,r]);add(`${cN(c)}${cN(c)?'row':'Row'} ${r+1} stands out`,`${z.k} of the ${L.length} failed bags in this compartment are in one row. Chance alone would put ${near(z.exp)} there.`,
      'On most pulse-jet units one pulse pipe and one valve clean one row. A loose or crooked pipe can blow holes in the bags, and a dead valve leaves the row uncleaned.',
      'Check that the pulse pipe over this row is tight and lined up with the bag openings. Listen to its valve: a good one gives a crisp thud. Look for holes near the top of the bags.',['epa','neu','act'])});
    col.forEach(([b,z])=>{lines.push([c,2,b]);add(`${cN(c)}${cN(c)?'bag':'Bag'} ${b+1} fails in row after row`,`${z.k} of the ${L.length} failed bags in this compartment are at bag ${b+1}. Chance alone would put ${near(z.exp)} there.`,
      'If the pulse pipes on this unit run in this direction, it points to one pipe or valve, the same as a bad row would.',
      'See which way the pulse pipes run. If they follow this line, check that pipe and its valve.',['epa','own'])})}

  // The end where gas comes in and the end across from it: the outer quarter of the tubesheet
  const ends={r1:'row 1',rn:`row ${h.rows}`,b1:'bag 1',bn:`bag ${h.cols}`},opp={r1:'rn',rn:'r1',b1:'bn',bn:'b1'};
  const depth=e=>Math.max(1,Math.floor((e[0]==='r'?h.rows:h.cols)/4));
  const inEnd=e=>k=>{const v=xy(k)[e[0]==='r'?1:2],n=e[0]==='r'?h.rows:h.cols;return e[1]==='1'?v<depth(e):v>=n-depth(e)};
  const endHot=(e,tries)=>(e[0]==='r'?h.rows:h.cols)<4?null:hot(inEnd(e),depth(e)*(e[0]==='r'?h.cols:h.rows)*h.comps,F,N,tries,4);
  let edge=false;
  if(inl){
    const a=endHot(inl,2),b=endHot(opp[inl],2);
    if(a){edge=true;add('Failures bunch up at the gas inlet',`${a.k} of ${f} failed bags are at the ${ends[inl]} end, where gas comes in. Chance alone would put ${near(a.exp)} there.`,
      'Fast, dusty gas may be hitting these bags as it enters and wearing them through.',
      'Look for wear low on the bags, on the side that faces the inlet. Check the inlet baffle or diffuser for holes and missing plates.',['act','epa'])}
    if(b){edge=true;add('Failures bunch up across from the gas inlet',`${b.k} of ${f} failed bags are at the ${ends[opp[inl]]} end, across from the inlet. Chance alone would put ${near(b.exp)} there.`,
      'Heavy dust can shoot straight across and hit the far bags near the bottom.',
      'If the holes are within about 18 inches of the bottom, check that the blast plate or diffuser is there and in one piece.',['epa','neu'])}
  }else{
    const e=Object.keys(ends).map(x=>[x,endHot(x,4)]).filter(x=>x[1]).sort((x,y)=>y[1].k/y[1].exp-x[1].k/x[1].exp)[0];
    if(e){edge=true;add(`Failures bunch up at the ${ends[e[0]]} end`,`${e[1].k} of ${f} failed bags are there. Chance alone would put ${near(e[1].exp)} there.`,
      'Dust wear is common both where gas comes in and straight across from it, so it matters which end this is.',
      'Tap Set up map, then Gas inlet, and mark where the gas comes in. This check can then tell the two apart.',['epa','act'])}
  }

  // Along the walls. Left out when one end or line already explains it.
  const onWall=k=>{const[,r,b]=xy(k);return!r||!b||r===h.rows-1||b===h.cols-1},K=(h.rows*h.cols-Math.max(0,h.rows-2)*Math.max(0,h.cols-2))*h.comps;
  if(!edge&&!lines.length&&h.rows>4&&h.cols>4){const k=F.filter(onWall).length,exp=f*K/N;
    if(k>=5&&k>=1.4*exp&&tail(k,K,f,N)<.01)add('Failures follow the walls',`${k} of ${f} failed bags are in the outside rows. Chance alone would put ${near(exp)} there.`,
      'Walls run cold when insulation is poor, and moisture there attacks bags and cages. Outside bags can also rub on the wall.',
      'Look for rust, wet dust and damaged insulation along the wall. Check for rub marks and bent cages.',['blk','epa'])}

  // Neighbors in a clump, not in a line
  const set=new Set(F),seen=new Set(),clumps=[];
  for(const s of F){if(seen.has(s))continue;const q=[s],g=[];seen.add(s);
    while(q.length){const k=q.pop(),[c,r,b]=xy(k);g.push(k);
      for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const m=`${c}.${r+i}.${b+j}`;if(set.has(m)&&!seen.has(m)){seen.add(m);q.push(m)}}}
    const rs=new Set(g.map(k=>xy(k)[1])).size,cs=new Set(g.map(k=>xy(k)[2])).size;if(g.length>=4&&rs>1&&cs>1)clumps.push(g)}
  // Touching pairs against what chance would give, so a crowded tubesheet does not count as a clump
  const pairs=F.reduce((n,k)=>{const[c,r,b]=xy(k);return n+[[0,1],[1,0],[1,1],[1,-1]].filter(([i,j])=>set.has(`${c}.${r+i}.${b+j}`)).length},0);
  const all=h.comps*(h.rows*(h.cols-1)+(h.rows-1)*h.cols+2*(h.rows-1)*(h.cols-1)),lam=all*f*(f-1)/(N*(N-1));
  let below=0;for(let i=0,t=Math.exp(-lam);i<pairs;i++){below+=t;t*=lam/(i+1)}
  if(clumps.length&&!lines.length&&!edge&&oneComp==null&&1-below<.01){const g=clumps.sort((a,b)=>b.length-a.length)[0],[c,r,b]=xy(g[0]);
    add('Failed bags sit next to each other',`${g.length} of ${f} failed bags touch each other, around ${cN(c).toLowerCase()}row ${r+1}, bag ${b+1}.`,
      'Bags that hang crooked rub on each other, mostly near the bottom. Bent cages and a warped tubesheet both cause it. On reverse-air and shaker units, one leak can also blast holes in the bags beside it.',
      'Look for matching rub marks near the bottom. Check that the cages are straight and hang plumb before putting new bags in.',['epa','neu'])}

  const spread=!out.length;

  // Cages
  const cg=F.filter(k=>P(h,k).st===3||P(h,k).ev.some(e=>e.t==='status'&&e.st===3&&+new Date(e.d)>=Date.now()-RECENT*MO)).length;
  if(cg>=3&&cg/f>=.3)add('Many damaged cages',`${cg} of ${f} failures are cages.`,
    'Rusty or bent cages wear through new bags early. Rust points to moisture. Bends mostly come from handling.',
    'Do not put a new bag on a bad cage. Look for rust, and find out where the moisture gets in.',['cag','blk']);

  // The same hole again: bad, replaced, then bad once more
  const again=keys(h).filter(k=>{const e=P(h,k).ev,i=e.findIndex(x=>x.t==='status'&&x.st>0);if(i<0)return false;
    const j=e.findIndex((x,n)=>n>i&&x.t!=='status');return j>0&&e.some((x,n)=>n>j&&x.t==='status'&&x.st>0&&x.d>e[j].d)});
  if(again.length)add(again.length>1?`${again.length} positions failed again after new parts`:'One position failed again after new parts',
    again.slice(0,4).map(k=>{const[c,r,b]=xy(k);return`${cN(c)}row ${r+1}, bag ${b+1}`}).join('; ')+(again.length>4?` and ${again.length-4} more`:'')+'.',
    'When the same spot fails twice, the bag is often not the problem.',
    'Check the cage, the edge of the tubesheet hole, how the bag seats, and the pulse nozzle over it.',['own']);

  // Age. Only bags that are bad now still have the install date of the bag that failed.
  const ages=F.filter(k=>{const s=P(h,k).st;return(s===1||s===2)&&P(h,k).inst}).map(k=>months(P(h,k))).sort((a,b)=>a-b),young=ages.filter(m=>m<12).length;
  if(young>=3&&young>=ages.length/2)add('Bags are failing young',`${young} of the ${ages.length} bad bags with an install date are under a year old.`,
    'Felt bags often last 2 to 4 years. Failing this early points to a cause other than age, such as bag fit, a bad cage, heat, moisture or the wrong material.',
    'Send a failed bag to the supplier for a lab check before ordering more of the same.',['age','blk']);
  else if(spread&&f>=5&&ages.length>=5&&ages[Math.floor(ages.length/2)]>=24)add('Old bags failing all over',`The failures are spread out, and half of the bad bags are over ${Math.floor(ages[Math.floor(ages.length/2)])} months old.`,
    'Failures with no pattern on old bags usually mean the set is worn out. A few new bags among old ones also take more than their share of dust and wear faster.',
    'Price a full set instead of replacing bags one at a time.',['act','neu']);
  return{f,out,spread}}

function patternCard(h){
  const{f,out}=patterns(h);
  const body=f<4?`<p class=mu>Not enough failures to look for a pattern. This needs at least 4 in the last ${RECENT} months, and there ${f===1?'is':'are'} ${f}.</p>`
    :out.length?`<div class=pts>${out.map(p=>`<article><h3>${esc(p.title)}</h3><p>${esc(p.fact)}</p><p><b>May mean:</b> ${esc(p.mean)}</p><p><b>Check:</b> ${esc(p.check)}</p><p class=mu>Source: ${p.src.map(s=>SRC[s][1]?`<a href="${SRC[s][1]}" target=_blank rel="noopener noreferrer">${SRC[s][0]}</a>`:SRC[s][0]).join('; ')}</p></article>`).join('')}</div>`
    :`<p>No clear pattern. The ${f} failures are spread about the way chance would spread them.</p>`;
  return `<section class=card><h2>What the pattern may mean</h2>${body}
${f>=4?`<p class=mu>Uses every bag marked bad in the last ${RECENT} months, including ones already replaced. A pattern tells you where to look first. It does not prove the cause, so look at where the hole is on the bag too.</p>`:''}</section>`}
