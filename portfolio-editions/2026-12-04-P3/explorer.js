'use strict';
const $=id=>document.getElementById(id);
const cd=Boolean(D.g.groups);
const groups=cd?D.g.groups:D.g;
const routes=cd?D.g.routes:D.g.local750.routes;
const arms=['Baseline',cd?'Challenger':'Recession Energy'];
const studies={all:'All five studies',local750:'Local DBeaver · 750',take4:'Local GUI · 750',aws750:'AWS GUI · 750',aws2500:'AWS PowerShell · 2,500',aws25000:'AWS GUI · 25,000'};
const state={key:null,seg:null,cell:null,sel:null,page:0,per:8,rows:[],cohort:null};
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const NA='Unavailable';
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=(v,d=0)=>finite(v)?v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}):NA;
const usd=v=>finite(v)?Number(v.toFixed(8)).toLocaleString('en-US',{style:'currency',currency:'USD'}):NA;
const pct=(v,d=2)=>finite(v)?fmt(v*100,d)+'%':NA;
const rat=(v,d=2)=>finite(v)?fmt(v,d)+'×':NA;
const dayCount=v=>finite(v)?fmt(v,Number.isInteger(v)?0:2)+' days':NA;
const signed=(v,f)=>!finite(v)?NA:v>0?'+'+f(v):v<0?'−'+f(-v):f(0);
const compact=v=>!finite(v)?NA:Math.abs(v)>=1e9?'$'+fmt(v/1e9,2)+'B':Math.abs(v)>=1e6?'$'+fmt(v/1e6,2)+'M':usd(v);
const safeDiv=(n,d)=>finite(n)&&finite(d)&&d!==0?n/d:null;
const human=v=>v==null||v===''?NA:String(v).toLowerCase().replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
const hyphen=v=>v==null?'—':v;
const raw=v=>v==null?NA:esc(v);
const pairName=(r,i)=>routes[cd?r.sides[i].decision:r.sides[i].route];
const segName=r=>r.product;
const keyOf=r=>cd?String(r.id):r.study+':'+r.id;
const applicant=id=>cd?'APP-'+String(id).padStart(8,'0'):'M'+String(id).padStart(6,'0');
const section=(h,body)=>'<section><h3>'+h+'</h3>'+body+'</section>';
const more=(h,body)=>'<details><summary>'+h+'</summary>'+body+'</details>';
const para=s=>'<p>'+s+'</p>';
const note=s=>'<p class="note">'+s+'</p>';
const stat=(v,l)=>'<div class="stat"><strong>'+v+'</strong><span>'+l+'</span></div>';
const table=(heads,rows,cls='')=>'<div class="scroll"><table class="'+cls+'"><thead><tr>'+heads.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
const tr=(label,items,cls='')=>'<tr'+(cls?' class="'+cls+'"':'')+'><th scope="row">'+label+'</th>'+items.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
const comparison=(rows,first='Recorded measure')=>table([first,...arms],rows,'evidence-table');
const showOpts=(el,opts)=>el.replaceChildren(...opts.map(([id,n])=>new Option(n,id)));
const sum=(items,func)=>items.reduce((t,x)=>t+func(x),0);
const sortedFreq=f=>Object.entries(f).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
function merge(into,from){
 for(const [k,v] of Object.entries(from)){
  if(typeof v==='number')into[k]=(into[k]??0)+v;
  else if(v!=null){into[k]??=Array.isArray(v)?[]:{};merge(into[k],v)}
 }
 return into;
}
const scopeParam = cd ? 'comparison' : 'study';
const segmentParam = cd ? 'product' : 'industry';
const allSegments = cd ? 'All products' : 'All';
const defaultScope = cd ? 'CG18' : 'all';
const idsInRoute = cd ? /^(?:APP-)?(\d{1,8})$/i : /^(?:M)?(\d{1,6})$/i;
const fullSearchId = cd ? /^(?:APP-)?\d{8}$/i : /^(?:M)?\d{6}$/i;
function readId(text) {
  const match = idsInRoute.exec(text ?? '');
  return match && Number(match[1]) > 0 ? Number(match[1]) : null;
}
function readView(){return window.CDSPolicyRoute.read();}
function explorerParams(){
  const params=new URLSearchParams({[scopeParam]:state.key});
  if (state.seg !== allSegments) params.set(segmentParam,state.seg);
  if (!cd && state.source !== 'All') params.set('source',state.source);
  if (state.cell) params.set('cell',state.cell);
  if ($('boundary-stage').value!=='all') {
    params.set('near','1');
    params.set('nearStage',$('boundary-stage').value);
    params.set('nearArm',$('boundary-arm').value);
  }
  const search = $('search').value.trim();
  if (search || state.active) params.set('q',search);
  if (state.active) {
    params.set('app',applicant(state.active.id));
    if (!cd && state.key==='all') params.set('caseStudy',state.active.study);
    if (!cd && $('scrub')) params.set('day',$('scrub').value);
    if (cd && state.linkDay) params.set('day',String(state.linkDay));
  } else if (state.explicit) {
    params.set('app',state.explicit.raw);
    if (!cd && state.key==='all' && state.explicit.study) params.set('caseStudy',state.explicit.study);
  }
  const field=document.getElementById('assumption-takeup');
  if(cd && field) params.set('budget',window.CDSBudget.budgetString());
  return params;
}
function writeView(anchor='',push=false){
  if(!state.key) return;
  window.CDSPolicyRoute.write(explorerParams(),anchor,push);
  window.CDSBudget?.syncLinks();
}
function resetAccounts() {
  state.sel=null;state.active=null;state.explicit=null;state.cell=null;state.page=0;state.linkDay=null;
  $('search').value='';$('boundary-stage').value='all';$('boundary-arm').value='either';$('boundary-controls').hidden=true;
}
function prepareGroup(key) {
  const options=cd?Object.keys(groups[key].segments):Object.keys(D.g.local750.industry);
  state.key=key;$('pair').value=key;
  showOpts($('seg'),options.map(s=>[s,s==='All'?'All industries':s]));
  if (!cd) {
    const ledgers=Object.entries(window.MSBF_PORTFOLIO?.studies||{}).filter(([k])=>key==='all'||k===key);
    const sources=[...new Set(ledgers.flatMap(([,v])=>v.sources))].sort();
    showOpts($('source'),[['All','All acquisition sources'],...sources.map(s=>[s,s])]);
  }
  $('seg').disabled=false;
  if(!cd) $('source').disabled=false;
  $('route-message').hidden=true;
  for(const area of document.querySelectorAll('[data-scope-content]')) area.hidden=false;
}
function loadPortfolio() {
  state.seg=$('seg').value;
  state.source=cd?'All':$('source').value;
  const study=state.key;
  const records=cd?E.cases[study]:E.cases;
  state.rows=records.filter(r=>(cd||study==='all'||r.study===study)
    && (state.seg===allSegments||r.product===state.seg)
    && (cd||state.source==='All'||window.MSBF_PORTFOLIO.studies[r.study].caseSources[r.id]===state.source));
  let cells={};
  if (!cd && state.source!=='All') {
    for (const [id,ledger] of Object.entries(window.MSBF_PORTFOLIO.studies)) {
      if (study!=='all' && id!==study) continue;
      for (const row of ledger.cells) {
        if (row.source!==state.source || (state.seg!==allSegments && row.industry!==state.seg)) continue;
        const key=row.from+','+row.to;
        merge(cells[key]??={}, {n:row.n,side:row.sides});
      }
    }
  } else {
    const keys=!cd && study==='all'?Object.keys(E.segments):[study];
    for(const id of keys) for(const [segment,parts] of Object.entries(E.segments[id])) {
      if(state.seg!==allSegments && segment!==state.seg) continue;
      for(const [key,part] of Object.entries(parts)) merge(cells[key]??={},part);
    }
  }
  state.cells=cells;state.cohort=Object.values(cells).reduce(merge,{n:0});
  if (cd || state.source==='All') drawPortfolio();
  else drawChannelPortfolio();
}
function bindGroup() {
  resetAccounts();prepareGroup($('pair').value);loadPortfolio();paintMatrix();paintAccounts();writeView('',true);
}
function bindSegment() {
  const key=$('pair').value,seg=$('seg').value,src=cd?'All':$('source').value;
  resetAccounts();prepareGroup(key);if(seg) $('seg').value=seg;if(!cd && src) $('source').value=src;
  loadPortfolio();paintMatrix();paintAccounts();writeView('',true);
}
function scopeError(message, invalidKey) {
  if (invalidKey) state.key=null;
  state.active=null;state.sel=null;
  if (invalidKey) {
    const label=cd?'Choose a recorded comparison':'Choose a recorded study';
    $('pair').add(new Option(label,'',false,true),0);
    $('seg').disabled=true;
    if(!cd) $('source').disabled=true;
  }
  for(const area of document.querySelectorAll('[data-scope-content]')) area.hidden=true;
  $('route-message').textContent=message;
  $('route-message').hidden=false;
  $('detail').innerHTML='<h2>Requested record unavailable</h2>'+para(esc(message));
}
function highestMove(){return Object.entries(state.cells).filter(([k,v])=>k[0]!==k[2]&&v.n>0).sort((a,b)=>b[1].n-a[1].n)[0]}
function paintMatrix(){
 if(cd && window.CDSBudget) window.CDSBudget.show(state.cell,state.cells[state.cell]);
 const max=Math.max(...Object.values(state.cells).map(x=>x.n),1), oth=cd?'Challenger':'Recession Energy';
 $('chart').innerHTML=table(['Baseline ↓ / '+oth+' →',...routes],routes.map((label,i)=>tr(label,routes.map((to,j)=>{
   const k=i+','+j, n=state.cells[k]?.n||0;return '<button type="button" data-cell="'+k+'" '+(n?'':'disabled ')+'aria-label="'+esc(label+' to '+to+', '+fmt(n)+' accounts')+'" aria-pressed="'+(k===state.cell)+'" style="background:rgba(18,116,95,'+(.045+.41*Math.sqrt(n/max))+')">'+fmt(n)+'</button>';
 }))));
 drawTransition();$('reset').disabled=!state.cell&&!$('search').value&&$('boundary-stage').value==='all';
}
function drawTransition(){
 const pick=state.cell?[state.cell,state.cells[state.cell]]:highestMove();
 if(!pick){$('transition').innerHTML='<h3>Every account kept its decision route</h3>'+para('Select an occupied cell to inspect the amounts and risk behind that route.');return}
 const [k,obj]=pick,[a,b]=k.split(',').map(Number);
 const rowN=sum(Object.entries(state.cells),([key,v])=>key[0]===k[0]?v.n:0);
 $('transition').innerHTML='<h3>'+(state.cell?'Selected transition':'Largest change in decision route')+' · '+routes[a]+' → '+routes[b]+'</h3>'+
 para('<strong>'+fmt(obj.n)+' accounts</strong> · '+pct(obj.n/state.cohort.n,1)+' of this portfolio and '+pct(obj.n/rowN,1)+' of the Baseline '+routes[a].toLowerCase()+' row.')+explainCell(obj,a,b)+
 (state.cell?'':'<button type="button" data-jump="'+k+'">Inspect this transition</button>');
}
function historyCase(id) {
  return window.CDSBoundary.historical(state.key,id);
}
function drawHistory(r) {
  const runs=groups[state.key].pair.map(v=>D.g.runInfo[v].id);
  $('detail').innerHTML='<div class="kicker">'+esc(state.key)+' · '+runs.join(' / ')+'</div><h2>'+applicant(r.id)+' · '+esc(r.product)+'</h2>'
    +para('The retained run history records a '+usd(r.src.request)+' request in this matched comparison. A detailed underwriting receipt for this borrower is unavailable in this sample.')
    +comparison([tr('Policy run',runs),tr('Recorded decision',r.sides.map(s=>routes[s.decision])),
      tr('Offer issued',r.sides.map(s=>s.decision<2?usd(s.amount):'No offer')),tr('Modeled loss on offer',r.sides.map(s=>s.decision<2?usd(s.loss):'—'))]);
}
function describeMissing(wanted) {
  const scope=cd?state.key:studies[state.key];
  if(wanted?.invalid) return {heading:'Account ID unavailable',text:'“'+wanted.raw+'” is not a valid '+(cd?'applicant':'merchant')+' ID. Enter '+(cd?'APP-00040465':'M000749')+' or select a listed account.'};
  if(wanted?.ambiguous) return {heading:'Choose a study for '+applicant(wanted.id),text:'The numerical merchant ID can repeat across studies. Select a study or a study-qualified row to inspect a single merchant.'};
  if(wanted?.id) {
    if(!cd && state.source==='All' && state.seg===allSegments && !state.cell && $('boundary-stage').value==='all'){
      const key=state.explicit?.study||state.key,links=originalJourneyLinks(key,wanted.id);
      if(links) return {heading:applicant(wanted.id)+' · Original Power BI journey',text:studies[key]+'. This merchant has original Power BI evidence. Its detailed interactive receipt is outside the retained case sample.',links};
    }
    return {heading:applicant(wanted.id)+' · Record unavailable',text:'The selected scope ('+scope+', '+state.seg+(!cd && state.source!=='All'?', '+state.source:'')+') contains no matching example for this ID and the active filters.'};
  }
  if(wanted?.missing) return {heading:'Account ID required',text:'This case link did not identify an account. Enter an ID or select a listed example.'};
  return {heading:'No matching example',text:'Clear the account or boundary filter to inspect the retained cases in this selection.'};
}
function describeBoundary(stage,arm) {
  const select=$('boundary-stage'),policy=$('boundary-arm'),description=$('boundary-description');
  const active=stage!=='all';
  select.parentElement.classList.toggle('has-description',active);
  description.hidden=!active;
  if(!active) {
    description.textContent='';
    select.removeAttribute('aria-describedby');
    policy.removeAttribute('aria-describedby');
    return;
  }
  const side={either:' under either policy.',baseline:' under the Baseline policy.',challenger:' under the Challenger policy.'};
  const text=select.selectedOptions[0].dataset.explanation+side[arm];
  if(description.textContent!==text) description.textContent=text;
  select.setAttribute('aria-describedby',description.id);
  policy.setAttribute('aria-describedby',description.id);
}
function paintAccounts(forcePage=false) {
  const search=$('search').value.trim();
  const explicit=state.explicit;
  const complete=fullSearchId.test(search);
  const exact=complete?readId(search):null;
  const partialMatch=r=>String(r.id).includes(search)||applicant(r.id).toLowerCase().includes(search.toLowerCase());
  const id=explicit?.id??exact;
  const stage=$('boundary-stage').value,arm=$('boundary-arm').value,filtered=stage!=='all';
  $('boundary-controls').hidden=!filtered;
  describeBoundary(stage,arm);
  const pool=window.CDSBoundary.expand(state.rows,state.key,state.seg);
  if(cd && id && !pool.some(r=>r.id===id)){
    const row=historyCase(id);
    if(row && (state.seg===allSegments || state.seg===row.product)) pool.push(row);
  }
  const searchPool=pool.filter(r=>(!state.cell||r.sides.map(s=>s.decision).join(',')===state.cell)
    &&(!search||(complete?r.id===exact:partialMatch(r))));
  const results=new Map();
  let available=searchPool;
  if(filtered) {
    for(const r of searchPool) results.set(r.id,window.CDSBoundary.assess(state.key,r,stage,arm));
    available=searchPool.filter(r=>results.get(r.id).rows.length);
  }
  const target=cd?40465:({all:462,local750:749,take4:462,aws750:225,aws2500:2191,aws25000:9886})[state.key];
  const preferred=r=>r.id===target&&(cd||state.key!=='all'||r.study==='take4');
  available.sort((a,b)=>Number(preferred(b))-Number(preferred(a))||a.id-b.id||keyOf(a).localeCompare(keyOf(b)));
  state.page=Math.min(state.page,Math.max(0,Math.ceil(available.length/state.per)-1));
  let missing=null,current=null;
  if(explicit) {
    if(explicit.raw==='') missing={missing:true};
    else if(!explicit.id) missing={invalid:true,raw:explicit.raw};
    else if(!cd && state.key==='all' && !explicit.study) missing={ambiguous:true,id:explicit.id};
    else {
      current=available.find(r=>r.id===explicit.id && (cd||!explicit.study||r.study===explicit.study));
      if(!current) missing={id:explicit.id};
    }
  } else if (!cd && state.key==='all' && exact && available.length>1 && !state.sel) {
    missing={ambiguous:true,id:exact};
  } else {
    current=forcePage?null:available.find(r=>keyOf(r)===state.sel);
    current??=available[state.page*state.per];
    if(!current && exact) missing={id:exact};
  }
  state.sel=current?keyOf(current):null;state.active=current||null;
  if(current) state.page=Math.floor(available.indexOf(current)/state.per);
  const start=state.page*state.per,items=available.slice(start,start+state.per),pop=state.cell?state.cells[state.cell].n:state.cohort.n;
  const searchType=search?(complete?' Exact ID match.':' Partial text match.'):'';
  const selection=state.cell?'selected transition':'selected portfolio';
  const nDetailed=searchPool.filter(r=>!r.historyOnly).length;
  $('caption').textContent=filtered?
    fmt(available.length)+' matching applicant'+(available.length===1?'':'s')+' among '+fmt(searchPool.length)+' retained record'+(searchPool.length===1?'':'s')+' in this selection.'+searchType+
    (stage.startsWith('sizing')?' The selection includes '+fmt(nDetailed)+' detailed underwriting receipt'+(nDetailed===1?'':'s')+'. A sizing match requires a recorded or reconstructed candidate.':
     stage==='either'?' Requested-profile checks cover retained run histories. The selection includes '+fmt(nDetailed)+' detailed underwriting receipt'+(nDetailed===1?'':'s')+' for sizing evidence.':
     ' Requested-profile checks use the archived policy thresholds.')+
    ' Each applicant counts once. The chart and pricing ledger cover all '+fmt(pop)+' matched applications in the '+selection+'.'+
    (!stage.startsWith('sizing')&&!window.CDS_REQUEST_BOUNDARIES?' Requested-profile evidence could not be loaded.':''):
    fmt(available.length)+' retained applicant'+(available.length===1?'':'s')+' in this selection, including '+fmt(nDetailed)+' with detailed underwriting receipts.'+searchType+' The chart and pricing ledger cover all '+fmt(pop)+' matched applications.';
  $('accounts').innerHTML=table([cd?'Application':'Merchant',cd?'Product':'Study / industry','Requested',...arms],items.map(r=>tr('<button type="button" data-id="'+r.id+'" data-key="'+keyOf(r)+'" aria-pressed="'+(keyOf(r)===state.sel)+'">'+applicant(r.id)+'</button>',[cd?esc(r.product)+(r.historyOnly?' · run history':''):studies[r.study]+'<br>'+esc(r.product),usd(cd?r.src.request:r.request),pairName(r,0),pairName(r,1)],keyOf(r)===state.sel?'chosen':'')));
  const n=available.length;
  $('pager').innerHTML=n>state.per?'<button data-step="-1" '+(state.page===0?'disabled':'')+'>Previous</button><span>'+fmt(start+1)+'–'+fmt(start+items.length)+' of '+fmt(n)+'</span><button data-step="1" '+(start+items.length>=n?'disabled':'')+'>Next</button>':'';
  const hasAccountFilters=Boolean(search||filtered||explicit);
  $('reset').disabled=!state.cell&&!hasAccountFilters;$('reset').hidden=$('reset').disabled;
  $('reset').textContent=state.cell?(hasAccountFilters?'Clear transition and account filters':'Show all transitions'):'Clear account filters';
  if(current) { if(current.historyOnly) drawHistory(current); else drawAccount(current);
    const section=document.createElement('section');section.id='borrower-pricing';section.className='ledger receipt-pricing';
    section.innerHTML=window.CDSBudget.accountPricing(current);
    const lead=$('detail').querySelector('.decision-lead, h2 + p');
    (lead||$('detail').querySelector('h2')).after(section);
    window.CDSDecisionBasis.insert(state.key,current,$('detail'));
  }
  else {
    const info=describeMissing(missing);
    const assessment=results.get(missing?.id);
    if(assessment) {
      const selection=$('boundary-stage').selectedOptions[0].textContent+' · '+$('boundary-arm').selectedOptions[0].textContent;
      const ruledOut=assessment.measured && !assessment.notes.length;
      info.heading=applicant(missing.id)+' · '+(ruledOut?'Outside the selected boundary':'Boundary evidence unavailable');
      info.text=ruledOut
        ?'This applicant is in the selected population. The recorded tests fall outside the window for “'+selection+'”.'
        :'This applicant is in the selected population. The retained evidence does not establish a match for “'+selection+'”.';
    }
    $('detail').innerHTML='<section'+(info.links?' id="monitor"':'')+'><h2>'+esc(info.heading)+'</h2>'+para(esc(info.text))+(info.links?'<div class="report-links">'+info.links+'</div>':'')+'</section>';
  }
}
function chooseCell(cell) {
  state.cell=cell;state.sel=null;state.explicit=null;state.page=0;state.linkDay=null;
  paintMatrix();paintAccounts();writeView('matrix-title',true);
}
function boot() {
  const scopeOptions=cd?Object.entries(groups).map(([id,g])=>[id,id+' · '+g.name]):Object.entries(studies);
  showOpts($('pair'),scopeOptions);
  $('pair').onchange=bindGroup;$('seg').onchange=bindSegment;
  if(!cd) $('source').onchange=bindSegment;
  $('chart').onclick=e=>{const button=e.target.closest('[data-cell]');if(button) chooseCell(state.cell===button.dataset.cell?null:button.dataset.cell);};
  $('transition').onclick=e=>{const button=e.target.closest('[data-jump]');if(button) chooseCell(button.dataset.jump);};
  $('accounts').onclick=e=>{
    const button=e.target.closest('[data-key]');if(!button)return;
    state.explicit=null;state.linkDay=null;state.sel=button.dataset.key;paintAccounts();writeView('detail',true);
  };
  $('pager').onclick=e=>{const button=e.target.closest('[data-step]');if(!button)return;state.explicit=null;state.linkDay=null;state.page+=Number(button.dataset.step);paintAccounts(true);writeView('accounts-heading');};
  $('search').oninput=()=>{state.explicit=null;state.sel=null;state.linkDay=null;state.page=0;paintAccounts();writeView('accounts-heading');};
  const changeBoundary=()=>{
    if($('boundary-stage').value==='all') $('boundary-arm').value='either';
    state.explicit=null;state.sel=null;state.linkDay=null;state.page=0;
    paintAccounts();writeView('accounts-heading',true);
  };
  $('boundary-stage').onchange=changeBoundary;$('boundary-arm').onchange=changeBoundary;
  $('reset').onclick=()=>{resetAccounts();paintMatrix();paintAccounts();writeView('matrix-title',true);};
  const {params,anchor}=readView();
  const requestProblem=window.CDSPolicyRoute.filterProblem(params,false);
  if(requestProblem) { scopeError(requestProblem+' Choose a recorded comparison to continue.',true);return; }
  const rawKey=params.get(scopeParam);
  const caseLink=params.has('app')||['detail','monitor','paired-case','decision-studio'].includes(anchor);
  if ((rawKey!==null && !scopeOptions.some(([k])=>k===rawKey)) || (caseLink && !rawKey)) {
    scopeError(rawKey?'The '+(cd?'comparison':'study')+' “'+rawKey+'” is unavailable in this Explorer.':'This case link needs an explicit '+(cd?'comparison':'study')+'.',true);
    return;
  }
  prepareGroup(rawKey??defaultScope);
  if (params.has(segmentParam)) $('seg').value=params.get(segmentParam);
  if (!cd && params.has('source')) $('source').value=params.get('source');
  if (!$('seg').value||(!cd&&!$('source').value)) {scopeError('This view names an unavailable portfolio filter. Choose a recorded selection to continue.',false);return;}
  loadPortfolio();
  const cell=params.get('cell');
  if(cell && !state.cells[cell]) {scopeError('The requested transition has no matched records in this selection.',false);return;}
  state.cell=cell;state.page=0;state.sel=null;
  const modes=window.CDSBoundary.options(params);
  if(!modes.valid){scopeError('This link names an unavailable decision-boundary or policy filter.',false);return;}
  $('boundary-stage').value=modes.stage;$('boundary-arm').value=modes.arm;
  const raw=params.get('app')??'', id=readId(raw),study=cd?null:params.get('caseStudy')||(state.key!=='all'?state.key:null);
  if (!cd && params.has('caseStudy') && (!Object.hasOwn(E.segments,study)||(state.key!=='all'&&study!==state.key))) {scopeError('The requested merchant study conflicts with the selected portfolio.',false);return;}
  state.explicit=caseLink?{raw,id,study}:null;
  $('search').value=params.get('q')??(id?applicant(id):raw);
  const d=params.get('day');
  state.linkDay=d && /^\d+$/.test(d) && +d>=1 && +d<=120 ? +d : null;
  if (d!==null && state.linkDay===null) {scopeError('The requested servicing day is unavailable. Choose a day from 1 through 120.',false);return;}
  paintMatrix();paintAccounts();
  window.CDSBudget?.syncLinks();
  const target=anchor|| (caseLink?'detail':cd&&params.has('comparison')?'comparison-results':'');
  if(target)requestAnimationFrame(()=>($(target)||(caseLink?$('detail'):null))?.scrollIntoView());
}
