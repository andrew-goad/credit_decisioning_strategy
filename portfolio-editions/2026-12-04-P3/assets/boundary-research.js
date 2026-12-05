'use strict';
window.CDSBoundary = (() => {
  const stages = ['all','either','requested','requested-pd','requested-pti','requested-dti','requested-loss','requested-amount','sizing','sizing-amount','sizing-pti'];
  const arms = ['either','baseline','challenger'];
  const policies = ['Baseline','Challenger'];
  const samples = window.CDS_REQUEST_BOUNDARIES;
  const number = new Intl.NumberFormat('en-US',{minimumFractionDigits:0,maximumFractionDigits:6});
  const currency = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6});
  const format = (v,unit,difference=false) => unit==='money' ? currency.format(v) : number.format(v*100)+(difference?' pp':'%');
  function options(params) {
    const stage=params.get('near')==='1' ? params.get('nearStage')||'sizing' : 'all';
    const arm=stage==='all'?'either':params.get('nearArm')||'either';
    return {stage,arm,valid:stages.includes(stage)&&arms.includes(arm)};
  }
  function historical(key,id) {
    const history=E.history[id];
    if(!history) return null;
    const sides=D.g.groups[key].pair.map(i=>history[i]);
    return {id:Number(id),product:sides[0][0],src:{request:sides[0][1]},historyOnly:true,
      sides:sides.map(side=>({decision:side[2],amount:side[3],loss:side[4]}))};
  }
  function expand(records,key,segment) {
    const present=new Set(records.map(r=>r.id));
    const extra=Object.keys(E.history).map(Number).filter(id=>!present.has(id)).map(id=>historical(key,id));
    return records.concat(extra.filter(r=>segment==='All products'||r.product===segment));
  }
  function sizing(side) { return side.sizingEvidence || []; }
  function assess(key,record,stage,arm) {
    const [requestedStage,family]=stage.split('-');
    const rows=[],notes=[];
    let measured=false;
    const indexes=arm==='baseline'?[0]:arm==='challenger'?[1]:[0,1];
    for(const i of indexes) {
      const filter=entry=>!family||entry.family===family;
      const run=D.g.runInfo[D.g.groups[key].pair[i]].id;
      if(requestedStage==='either'||requestedStage==='requested') {
        const source=samples?.get(key,record.id,i);
        if(!source) notes.push(policies[i]+' requested-profile evidence is unavailable for this application.');
        if(source && (!family || source.measuredFamilies.includes(family))) measured=true;
        for(const line of source?.matches||[]) if(filter(line)) rows.push({...line,stage:'requested',arm:arms[i+1],run});
      }
      if(requestedStage==='either'||requestedStage==='sizing') {
        if(record.historyOnly) notes.push(policies[i]+' has run history only for counteroffer sizing.');
        const tested=sizing(record.sides[i]).filter(filter);
        if(tested.length) measured=true;
        for(const line of tested) if(line.qualifies) rows.push({...line,stage:'sizing',arm:arms[i+1],run});
      }
    }
    return {rows,notes,measured};
  }
  function receipt(result) {
    const section=document.createElement('section');
    section.id='boundary-receipt';
    section.className='boundary-receipt';
    section.innerHTML='<h3>Why this borrower is near a boundary</h3><p>Signed distance is the tested value minus the cutoff. A positive distance is above it. The recorded decision appears alongside the underwriting evidence.</p>';
    const records=document.createElement('div');records.className='boundary-groups';
    for(const stage of ['requested','sizing']) {
      for(const arm of ['baseline','challenger']) {
        const lines=result.rows.filter(line=>line.stage===stage&&line.arm===arm);
        if(!lines.length) continue;
        const h=document.createElement('h4');h.textContent=(stage==='requested'?'Requested profile':'Counteroffer sizing')+' · '+(arm==='baseline'?'Baseline':'Challenger')+' '+lines[0].run;
        records.append(h);
        const table=document.createElement('table');
        table.innerHTML='<thead><tr><th scope="col">Policy threshold</th><th scope="col">Tested value</th><th scope="col">Cutoff</th><th scope="col">Signed distance</th><th scope="col">Band (±)</th></tr></thead>';
        const tbody=table.createTBody();
        for(const line of lines) {
          const row=tbody.insertRow();row.dataset.stage=stage;row.dataset.arm=arm;row.dataset.field=line.field;
          const field=document.createElement('th');field.scope='row';field.textContent=line.label;row.append(field);
          const signed=(line.gap<0?'−':line.gap>0?'+':'')+format(Math.abs(line.gap),line.unit,true);
          const values=[format(line.value,line.unit),format(line.threshold,line.unit),signed,format(line.band,line.unit,true)];
          ['Tested value','Cutoff','Signed distance','Band (±)'].forEach((label,i)=>{
            const td=row.insertCell();td.dataset.label=label;td.textContent=values[i];
          });
        }
        records.append(table);
      }
    }
    section.append(records);
    if(result.notes.length){const note=document.createElement('p');note.className='note';note.textContent=result.notes.join(' ');section.append(note);}
    return section;
  }
  return {options,expand,historical,assess,receipt};
})();
