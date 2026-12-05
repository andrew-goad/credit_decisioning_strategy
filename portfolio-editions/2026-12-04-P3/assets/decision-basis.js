'use strict';
/* Display-only explanation of retained decisions. Never assigns routes or prices. */
window.CDSDecisionBasis = (() => {
  const names=['Baseline','Challenger'];
  const finite=v=>typeof v==='number'&&Number.isFinite(v);
  const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const money=v=>finite(v)?v.toLocaleString('en-US',{style:'currency',currency:'USD'}):'Not retained';
  const ratio=v=>finite(v)?(v*100).toLocaleString('en-US',{maximumFractionDigits:6})+'%':'Not retained';
  const human=v=>String(v).toLowerCase().replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
  const app=id=>'APP-'+String(id).padStart(8,'0');
  function decimalParts(value) {
    if(!finite(value)) return null;
    const text=String(value), match=/^(-?)(\d+)(?:\.(\d+))?$/.exec(text);
    if(!match) return null;
    return {value:BigInt((match[1]||'')+match[2]+(match[3]||'')),places:(match[3]||'').length};
  }
  function capRelation(request,cap,band) {
    const values=[request,cap,band].map(decimalParts);
    if(values.some(v=>v===null)) return {gap:null,within:null};
    const places=Math.max(...values.map(v=>v.places));
    const [r,c,b]=values.map(v=>v.value*10n**BigInt(places-v.places));
    const gap=r-c,abs=gap<0n?-gap:gap;
    return {gap:Number(gap)/10**places,within:abs<=b};
  }
  function model(key,record,primaryReasons=[]) {
    const group=D.g.groups[key], context=window.CDS_DECISION_POLICY_CONTEXT;
    if(!group||!record||!Array.isArray(record.sides)) return null;
    const sides=group.pair.map((runIndex,i)=>{
      const runInfo=D.g.runInfo[runIndex], historical=E.history[record.id]?.[runIndex];
      const policy=context?.runs?.[runInfo.id], product=policy?.products?.[record.product];
      const side=record.sides[i],request=historical?.[0]===record.product&&finite(historical[1])?historical[1]:null;
      const relation=product?capRelation(request,product.cap,product.capBand):{gap:null,within:null};
      return {arm:i===0?'baseline':'challenger',name:names[i],run:runInfo.id,policyName:runInfo.name,
        product:record.product,request,minimum:product?.minimum??null,cap:product?.cap??null,
        buffer:policy?.buffer??null,capBand:product?.capBand??null,...relation,
        decision:side.decision,route:D.g.routes[side.decision]??'Not retained',
        offer:side.decision===2?'Unresolved — manual review':side.decision===3?'No offer — declined':money(side.amount),
        reason:primaryReasons[i]||(side.reason?human(side.reason):'Not retained in this summary')};
    });
    return {key,id:record.id,product:record.product,sourceRequest:finite(record.src?.request)?record.src.request:null,sides,
      assessment:window.CDSBoundary.assess(key,record,'either','either')};
  }
  function primaryReasons(target) {
    const row=Array.from(target.querySelectorAll('tr')).find(row=>row.cells[0]?.textContent.trim()==='Primary reason');
    return row?Array.from(row.cells).slice(1).map(cell=>cell.textContent.trim()):[];
  }
  function cellRow(field,label,sides,get) {
    return '<tr data-basis-field="'+field+'"><th scope="row">'+label+'</th>'+sides.map(s=>
      '<td data-arm="'+s.arm+'" data-label="'+esc(s.name+' · '+s.run)+'">'+esc(get(s))+'</td>').join('')+'</tr>';
  }
  function distance(s) {
    return !finite(s.gap)?'Not retained':s.gap===0?'At the cap':money(Math.abs(s.gap))+(s.gap<0?' below the cap':' above the cap');
  }
  function observationValue(value,unit,difference=false) {
    if(!finite(value)) return 'Not retained';
    return unit==='money'?value.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6}):(value*100).toLocaleString('en-US',{maximumFractionDigits:6})+(difference?' percentage points':'%');
  }
  function observations(result,paper=false) {
    let body='';
    for(const stage of ['requested','sizing']) for(const arm of ['baseline','challenger']) {
      const lines=result.rows.filter(line=>line.stage===stage&&line.arm===arm);
      if(!lines.length) continue;
      const requested=stage==='requested',band=requested?'Policy proximity band (±)':'Research search window (±)';
      body+='<div class="basis-observation"><h4>'+(requested?'Requested profile':'Counteroffer sizing')+' · '+(arm==='baseline'?'Baseline':'Challenger')+' '+esc(lines[0].run)+'</h4>'+
        '<table><thead><tr><th scope="col">Policy threshold</th><th scope="col">Tested value</th><th scope="col">Cutoff</th><th scope="col">Signed distance</th><th scope="col">'+band+'</th></tr></thead><tbody>'+
        lines.map(line=>{
          const values=[observationValue(line.value,line.unit),observationValue(line.threshold,line.unit),
            (line.gap<0?'−':line.gap>0?'+':'')+observationValue(Math.abs(line.gap),line.unit,true),observationValue(line.band,line.unit,true)];
          return '<tr data-stage="'+stage+'" data-arm="'+arm+'" data-field="'+esc(line.field)+'"><th scope="row">'+esc(line.label)+'</th>'+values.map((v,i)=>'<td data-label="'+['Tested value','Cutoff','Signed distance',band][i]+'">'+esc(v)+'</td>').join('')+'</tr>';
        }).join('')+'</tbody></table></div>';
    }
    if(!body) return '<p class="basis-unavailable">No matching near-cutoff observation is retained for this selection. This does not establish that every policy test passed or explain a missing decision reason.</p>';
    const sizing=result.rows.some(line=>line.stage==='sizing');
    return '<section id="'+(paper?'boundary-receipt-paper':'boundary-receipt')+'" class="boundary-receipt"><h3>Retained threshold observations</h3><p>Signed distance is tested value minus cutoff. Requested-profile proximity uses an inclusive absolute-distance test.'+
      (sizing?' Counteroffer sizing windows select research examples; they are not additional policy review bands.':'')+'</p><div class="boundary-groups">'+body+'</div></section>';
  }
  function html(data,paper=false) {
    const s=data.sides;
    let rows=cellRow('policy','Recorded policy',s,x=>x.run+' · '+x.policyName)
      +cellRow('requested','Requested principal',s,x=>finite(x.request)?money(x.request):'Not retained for this policy arm')
      +cellRow('offered','Recorded offered principal',s,x=>x.offer)
      +cellRow('minimum','Product minimum',s,x=>money(x.minimum))
      +cellRow('cap','Product cap',s,x=>money(x.cap))
      +cellRow('cap-band','Cap-proximity band (±)',s,x=>finite(x.capBand)?money(x.capBand)+' · '+ratio(x.buffer)+' of this cap':'Not retained')
      +cellRow('cap-distance','Distance from this cap',s,distance)
      +cellRow('cap-inside','Inside this cap’s inclusive proximity band?',s,x=>x.within===null?'Not established':x.within?'Yes':'No')
      +cellRow('route','Recorded final route',s,x=>x.route)
      +cellRow('reason','Recorded primary reason',s,x=>x.reason);
    return '<div class="basis-heading"><h3>Decision basis</h3>'+(!paper?'<button type="button" data-print-decision-basis>Print this decision basis</button>':'')+'</div>'+
      '<p class="basis-context">'+esc(data.key)+' · '+esc(data.product)+'. Recorded underwriting evidence; editable earnings assumptions do not change these decisions.</p>'+
      (s.some(x=>!finite(x.request))&&finite(data.sourceRequest)?'<p class="note">The application receipt records '+money(data.sourceRequest)+' requested. Its request for an unjoined policy arm is not established here.</p>':'')+
      '<table class="basis-comparison"><thead><tr><th scope="col">Decision evidence</th><th scope="col">Baseline</th><th scope="col">Challenger</th></tr></thead><tbody>'+rows+'</tbody></table>'+
      '<p class="note">Proximity is one diagnostic. Other checks and their priority determine the recorded final route; being inside the band does not automatically mean manual review.</p>'+
      observations(data.assessment,paper)+(data.assessment.notes.length?'<p class="note">'+esc(data.assessment.notes.join(' '))+'</p>':'');
  }
  function openPaper(data) {
    let dialog=document.getElementById('decision-basis-paper');
    if(!dialog){
      dialog=document.createElement('dialog');dialog.id='decision-basis-paper';dialog.setAttribute('aria-labelledby','decision-basis-paper-title');
      dialog.addEventListener('close',()=>{delete document.body.dataset.cdsCasePaper;});document.body.append(dialog);
    }
    dialog.innerHTML='<div class="basis-paper-controls"><button type="button" data-case-paper-print>Print or save PDF</button><button type="button" data-case-paper-close>Return to case</button></div>'+
      '<article><p>Andrew R. Goad · Credit Decisioning Strategy Simulator</p><h1 id="decision-basis-paper-title">'+app(data.id)+' · '+esc(data.product)+'</h1>'+
      '<section class="decision-basis" data-decision-basis-print="cds">'+html(data,true)+'</section><p class="note">Sources: retained case receipts and the exact recorded policy snapshots. Unresolved and not retained remain distinct from zero. This is a decision explanation, not a new underwriting run.</p></article>';
    dialog.querySelector('[data-case-paper-print]').addEventListener('click',()=>window.print());
    dialog.querySelector('[data-case-paper-close]').addEventListener('click',()=>dialog.close());
    document.body.dataset.cdsCasePaper='true';dialog.showModal();
  }
  function insert(key,record,target) {
    target.querySelector('[data-decision-basis="cds"]')?.remove();
    const data=model(key,record,primaryReasons(target));if(!data)return;
    const section=document.createElement('section');section.id='decision-basis';section.className='decision-basis';section.dataset.decisionBasis='cds';
    section.innerHTML=html(data);section.querySelector('[data-print-decision-basis]').addEventListener('click',()=>openPaper(data));
    (target.querySelector('.decision-lead')||target.querySelector('h2')).after(section);
  }
  return {model,html,insert,capRelation,openPaper};
})();
