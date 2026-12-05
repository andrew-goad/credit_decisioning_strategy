'use strict';
(() => {
  const groups = D.g.groups;
  const exposures = window.CDS_ECONOMICS || {groups:{},notes:{}};
  const byId = id => document.getElementById(id);
  const population = byId('ledger-population');
  const comparison = byId('ledger-comparison') || byId('pair');
  const product = byId('ledger-product') || byId('seg');
  let selectedTransition=null;
  const number = new Intl.NumberFormat('en-US');
  const {Decimal,valid,add,subtract,multiply} = window.CDSDecimal;
  const usd = value => Decimal.from(value).currency();
  const absolute = value => value instanceof Decimal ? value.absolute() : Math.abs(value);
  const displayMoney = value => {
    const amount=Decimal.from(value).absolute();
    return amount >= 1e6 ? amount.scaled(6).currency()+'M' : amount.currency();
  };
  const visibleCents = value => Decimal.from(value).roundedUnits(2);

  const fixed = n => n.toFixed(2);
  const percent = n => fixed(n) + '%';
  const pp = n => fixed(n) + ' pp';
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const signed = (value, format) => {
    const sign = format===usd ? visibleCents(value) : Number(value);
    return (sign<0?'−':sign>0?'+':'') + format(absolute(value));
  };
  const idLabel = id => 'APP-' + String(id).padStart(8,'0');
  const options = (select, choices) => select.replaceChildren(...choices.map(([value,label]) => new Option(label,value)));
  const active = () => selectedTransition?.segment || groups[comparison.value].segments[product.value];
  const percentOf = (totals, count) => totals.map(n => n * 100 / count);
  const displayNames = ['Baseline','Challenger','Change'];
  const head = '<thead><tr><th scope="col">Measure</th>' + displayNames.map(n=>'<th scope="col">'+n+'</th>').join('')+'</tr></thead>';
  const groupRow = label => '<tr class="group"><th scope="colgroup" colspan="4">'+esc(label)+'</th></tr>';

  function row(label,values,format,deltaFormat=format,emphasis=false) {
    const [a,b]=values||[];
    const formatted=[a,b].map(x=>valid(x)?format(x):'—');
    formatted.push(valid(a)&&valid(b)?signed(deltaFormat===usd?subtract(b,a):b-a,deltaFormat):'—');
    return '<tr'+(emphasis?' class="emphasis"':'')+'><th scope="row">'+esc(label)+'</th>'+formatted.map((v,i)=>
      '<td data-col="'+displayNames[i]+'"'+(i===2?' class="delta-col"':'')+'>'+esc(v)+'</td>').join('')+'</tr>';
  }

  function selectComparison(preferred) {
    const permitted = Object.entries(groups).filter(([,g])=>g.population===population.value);
    options(comparison,permitted.map(([id,g])=>[id,id+' · '+D.g.runInfo[g.pair[1]].name.replace(/ Strategy$/,'')]));
    comparison.value = permitted.some(([id])=>id===preferred) ? preferred : permitted[0][0];
  }

  function pair(data,field) {
    return data ? [data.baseline?.[field],data.challenger?.[field]] : null;
  }

  function drawLedger(segment,group,supplement) {
    const principal = segment.principalCents.map(x=>x/100);
    const baselineDecisions = segment.routes.map(route => route.reduce((sum,n)=>sum+n,0));
    const challengerDecisions = segment.routes[0].map((_,i)=>segment.routes.reduce((sum,route)=>sum+route[i],0));
    const routeRows = D.g.routes.map((name,i)=>row(name,[baselineDecisions[i],challengerDecisions[i]],n=>number.format(n)));
    const counts = n => number.format(n);
    const deltaOffers = segment.offers[1]-segment.offers[0];
    const deltaPrincipal = principal[1]-principal[0];
    const deltaRisk = segment.loss[1]-segment.loss[0];
    const describe = (n,format,up,down,flat) => n===0 ? flat : format(Math.abs(n))+' '+(n>0?up:down);
    const armIds=group.pair.map(i=>D.g.runInfo[i].id);
    byId('ledger-result').innerHTML='<h3>'+esc(comparison.value)+' · '+esc(group.population)+' · '+esc(product.value)+'</h3>'+
      '<p class="ledger-summary">Across '+counts(segment.n)+' matched applications, the challenger produced '+
      describe(deltaOffers,counts,'more offers','fewer offers','the same number of offers')+', '+
      describe(deltaPrincipal,usd,'more offered principal','less offered principal','the same offered principal')+' and '+
      describe(deltaRisk,usd,'more modeled loss','less modeled loss','the same modeled loss')+'.</p>';
    const rows=[
      groupRow('Recorded decision outcomes'),
      ...routeRows,
      row('Offers (approvals + counteroffers)',segment.offers,counts,counts,true),
      row('Offer rate · share of matched applications',percentOf(segment.offers,segment.n),percent,pp),
      groupRow('Offer-book economics'),
      row('Offered principal',principal,usd,usd,true),
      row('Expected credit loss on offers',segment.loss,usd),
      row('Expected loss per $100 offered',segment.loss.map((n,i)=>100*n/principal[i]),usd),
      groupRow('Year-one planning basis · full take-up of recorded offers'),
      row('Projected gross interest · year one',pair(supplement,'interest'),usd),
      row('Average interest-bearing balance · year one',pair(supplement,'balanceYears'),usd)
    ];
    byId('ledger-table').innerHTML='<table aria-label="Policy economics for the selected applications">'+head+'<tbody>'+rows.join('')+'</tbody></table>'+
      '<p class="formula">Baseline '+esc(armIds[0])+' and challenger '+esc(armIds[1])+'. Change is challenger minus baseline. “pp” means percentage points. Offers are recorded. Earnings and losses are modeled.</p>'+
      '<p class="formula">The full-take-up estimate uses synthetic APRs, amortizing closed-end balances and fully drawn lines. <a data-policy-destination="review.html" data-policy-anchor="pricing-basis" href="review.html#pricing-basis">Review the pricing assumptions and next tests</a>.</p>';
  }

  function bridge(segment) {
    const labels=[['Gained','New offers'],['Lost','Withdrawn offers'],['Resized','Resized continuing offers']];
    const extremes=Math.max(1,...labels.map(([key])=>Math.abs(segment.moves[key][1])));
    byId('ledger-bridge').innerHTML='<h3>Where did the principal move?</h3><dl>'+labels.map(([key,label])=>{
      const [n,cents]=segment.moves[key];
      return '<div class="bridge-line"><dt>'+label+' <small>('+number.format(n)+')</small></dt><dd>'+signed(cents/100,usd)+'</dd>'+
        '<dd class="bridge-bar" aria-hidden="true"><i class="'+(cents<0?'negative':'positive')+'" style="width:'+((Math.abs(cents)/extremes)*48).toFixed(2)+'%"></i></dd></div>';
    }).join('')+'</dl><p>The three amounts add to the change in offered principal. The other continuing offers stayed at their original size.</p>';
  }

  function accountExample() {
    const key=comparison.value;
    const boundary=window.CDSBoundary.options(overviewState);
    const pool=boundary.stage==='all'?E.cases[key]:window.CDSBoundary.expand(E.cases[key],key,product.value);
    let cases=pool.filter(c=>(product.value==='All products'||c.product===product.value)&&(!selectedTransition||c.sides.map(x=>x.decision).join(',')===selectedTransition.cell));
    const preferred=key==='CG18' ? 40465 : key==='CG20' ? 547 : key==='CG02' ? 32476 : null;
    const changedRoute=c=>c.sides[0].decision!==c.sides[1].decision;
    const changedAmount=c=>c.sides[0].amount!==c.sides[1].amount;
    const gained=c=>c.sides[0].decision>=2&&c.sides[1].decision<2;
    const requested=Number((overviewState.get('app')||'').replace(/^APP-/i,''));
    if(requested&&!cases.some(c=>c.id===requested)&&E.history[requested]){
      const history=groups[key].pair.map(i=>E.history[requested][i]);
      const item={id:requested,src:{request:history[0][1]},product:history[0][0],sides:history.map(v=>({decision:v[2],amount:v[3],loss:v[4]}))};
      if((product.value==='All products'||product.value===item.product)&&(!selectedTransition||item.sides.map(s=>s.decision).join(',')===selectedTransition.cell)) cases.push(item);
    }
    const input=overviewState.get('q')?.trim().toLowerCase();
    if(input) cases=cases.filter(c=>idLabel(c.id).toLowerCase().includes(input)||String(c.id).includes(input));
    if(boundary.stage!=='all') cases=cases.filter(c=>boundary.valid&&window.CDSBoundary.assess(key,c,boundary.stage,boundary.arm).rows.length);
    if(overviewState.has('app')) cases=cases.filter(c=>c.id===requested);
    const chosen=cases.find(c=>c.id===requested)||cases.find(c=>c.id===preferred)||cases.find(gained)||cases.find(changedRoute)||cases.find(changedAmount)||cases[0];
    if(!chosen) {byId('ledger-case').innerHTML='<h3>Borrower detail</h3><p>No retained borrower matches the active account and portfolio filters.</p>';return;}
    const sides=chosen.sides;
    const line=(s)=>s.decision<2 ? D.g.routes[s.decision]+' · '+usd(s.amount) : D.g.routes[s.decision]+' · no offer';
    const recordName=idLabel(chosen.id);
    const treatment=sides[1];
    let detail='';
    if(treatment.decision<2 && Number.isFinite(treatment.payment)) {
      detail='The challenger’s offered structure carries an estimated monthly payment of '+usd(treatment.payment)+'. ';
    }
    if(treatment.decision<2 && Number.isFinite(treatment.loss)) {
      detail+='The model assigns '+usd(treatment.loss)+' of expected loss to that offer.';
    }
    if(!detail && treatment.reason) detail='The recorded challenger reason is '+treatment.reason.toLowerCase().replaceAll('_',' ')+'.';
    const originalImage=key==='CG02' && chosen.id===32476 ? '<figure class="borrower-exhibit"><img src="assets/auto-loan-comparison.png" width="1200" height="630" loading="lazy" alt="Original CG02 exhibit for the $12,839.56 auto loan showing manual review under baseline and approval as requested under growth."><figcaption>Original teaching exhibit · CG02 · APP-00032476</figcaption></figure>' : '';
    const route='portfolio.html?comparison='+encodeURIComponent(key)+'&amp;app='+chosen.id+'#detail';
    byId('ledger-case').innerHTML='<h3>A borrower behind these totals</h3><p><strong>'+esc(recordName)+'</strong> requested '+usd(chosen.src.request)+' in the '+esc(chosen.product.toLowerCase())+' category'+'.</p>'+
      '<dl><div><dt>Baseline</dt><dd>'+esc(line(sides[0]))+'</dd></div><div><dt>Challenger</dt><dd>'+esc(line(treatment))+'</dd></div></dl><p>'+esc(detail)+'</p>'+originalImage+'<a data-app="'+chosen.id+'" href="'+route+'">Inspect '+esc(recordName)+' in '+esc(key)+' <span aria-hidden="true">→</span></a>';
  }

  function draw() {
    const segment=active();
    const supplement=selectedTransition?.basis || exposures.groups?.[comparison.value]?.[product.value];
    drawLedger(segment,groups[comparison.value],supplement);
    bridge(segment);
    accountExample();
    drawPlanning();
  }

  const assumptionFields = [
    {id:'takeup',label:'Offer take-up (%)',sample:70,max:100},
    {id:'fee',label:'Upfront fees (% of booked principal)',sample:0.5},
    {id:'funding',label:'Annual funding rate (% of average balance)',sample:4},
    {id:'origination',label:'Booking and origination ($ per booked account)',sample:150},
    {id:'servicing',label:'Year-one servicing ($ per booked account)',sample:60},
    {id:'overhead',label:'Overhead and other ($ per booked account)',sample:40},
    {id:'loss',label:'Share of archive expected loss charged in year one (%)',sample:100,max:100},
    {id:'capital',label:'Annual capital charge (% of average balance)',sample:1},
    {id:'application',label:'Acquisition and processing ($ per evaluated application)',sample:20}
  ];

  const pathState=window.CDSPolicyRoute;
  const initialPolicy=pathState.policy(pathState.read().params,Boolean(population));
  let overviewState=new URLSearchParams(initialPolicy);
  function readBudget() {
    const input=initialPolicy.get('budget');
    if(input===null) return null;
    const values=input.split(',');
    if(values.length===8) values.push('0');
    return values.length===assumptionFields.length && values.every(v=>v===''||Number.isFinite(Number(v))) ? values : Array(assumptionFields.length).fill('');
  }
  const budgetString=()=>assumptionFields.map(f=>byId('assumption-'+f.id).value).join(',');
  function activeView() {
    const v=population ? new URLSearchParams(overviewState) : explorerParams();
    v.set('comparison',comparison.value);
    if(product.value==='All products') v.delete('product'); else v.set('product',product.value);
    if(selectedTransition) v.set('cell',selectedTransition.cell); else v.delete('cell');
    v.set('budget',budgetString());
    return v;
  }
  function syncLinks() {
    const v=activeView();
    pathState.nav(v);
    for (const link of document.querySelectorAll('[data-historical-brief]')) {
      link.href=pathState.target('executive-reader.html',v)+'&from='+(population?'overview':'explorer');
    }
    const account=byId('ledger-case')?.querySelector('[data-app]');
    if(account){
      const route=new URLSearchParams(v);
      route.set('app',account.dataset.app);
      account.setAttribute('href',pathState.target('portfolio.html',route,'detail'));
    }
    const defaults=assumptionFields.map(f=>String(f.sample)).join(',');
    // Overview Trace cards keep their published illustrative-budget links.
    for(const a of document.querySelectorAll('.compare-link')){
      const p=new URLSearchParams({comparison:a.dataset.pair||new URL(a.href).searchParams.get('comparison')});
      a.dataset.pair=p.get('comparison');
      if(v.get('budget')!==defaults)p.set('budget',v.get('budget'));
      a.setAttribute('href',pathState.target('portfolio.html',p,'comparison-results'));
    }
  }
  function persistBudget(push=false) {
    const v=activeView(),anchor=pathState.read().anchor;
    if(population){
      const query=pathState.target('index.html',v).split('?')[1];
      pathState.write(new URLSearchParams(query),anchor,push);
    }else{
      pathState.write(v,anchor,push);
    }
    syncLinks();
  }

  function budgetInputs() {
    if(byId('assumption-takeup')) return;
    const inputs=assumptionFields.map(f=>'<label for="assumption-'+f.id+'">'+esc(f.label)+
      '<input id="assumption-'+f.id+'" type="number" min="0" '+(f.max?'max="'+f.max+'" ':'')+
      'step="any" inputmode="decimal"></label>').join('');
    const forecastIntro=population ?
      '<p class="earnings-horizon">The campaign recorded offers. This budget estimates interest, fees, costs and losses for the first 12 months after an assumed booking. Actual bookings and earnings were outside the study.</p>' :
      '<p class="earnings-horizon">The study ends at the offer decision, before actual bookings and earnings. The budget projects the first 12 months after an assumed booking. Contribution is interest and fees less evaluation, funding and operating costs, modeled credit loss and a capital charge.</p>';
    byId('ledger-planning').innerHTML='<section class="budget"><h3>Projected first-year earnings on offers</h3>'+
      '<p id="budget-scope" class="formula"></p>'+forecastIntro+'<p id="budget-status" class="formula" role="status"></p><div id="budget-highlights"></div>'+
      '<details class="plan"><summary>Review or change the nine planning assumptions</summary>'+
      '<p>Both policies use the same editable assumptions. Change take-up, fees, costs or the share of modeled loss charged in the first year.</p>'+
      '<div class="budget-actions"><button type="button" id="budget-example">Restore illustrative assumptions</button> '+
      '<button type="button" id="budget-clear">Clear assumptions</button></div>'+
      '<fieldset><legend>Year-one assumptions for both policies</legend><div class="plan-inputs">'+inputs+'</div></fieldset></details>'+
      '<details class="budget-detail"><summary>Inspect interest, fees, costs and margins</summary><div id="plan-output"></div>'+
      '<p class="formula">Each application incurs evaluation expense. Expected bookings carry origination, servicing and allocated overhead, plus an upfront fee on principal. Annual funding and capital rates apply to the average of 12 monthly opening balances. The selected loss share is charged against projected bookings. Contribution after capital excludes tax and unallocated enterprise overhead. Margin divides contribution by expected revenue.</p></details></section>';
    if(!population) {
      byId('budget-highlights').insertAdjacentHTML('afterend','<button class="brief-link" type="button" data-open-meeting-brief>One-page brief for this selection</button>');
    }
    document.body.insertAdjacentHTML('beforeend',
      '<dialog id="selection-brief" aria-labelledby="brief-title"><div class="brief-controls">'+
      '<button type="button" id="print-selection">Print or save PDF</button><button type="button" id="close-brief">Return to selection</button></div>'+
      '<article><p class="brief-byline">Andrew R. Goad · Credit Decisioning Strategy Simulator</p><h1 id="brief-title">Policy comparison brief</h1>'+
      '<h2 id="brief-comparison"></h2><p id="brief-scope"></p><p id="brief-finding"></p><div id="brief-ledger"></div>'+
      '<h2>First-year planning assumptions</h2><dl id="brief-budget"></dl><p class="brief-note">The archive records offers and modeled credit risk. The forecast applies synthetic pricing and assumed take-up to the first 12 months after booking. Each evaluated application incurs its budgeted expense. A dash marks a result that needs an input.</p></article></dialog>');
    const brief=byId('selection-brief');
    for(const trigger of document.querySelectorAll('[data-open-meeting-brief]')) {
      trigger.addEventListener('click',()=>brief.showModal());
    }
    byId('print-selection').addEventListener('click',()=>window.print());
    byId('close-brief').addEventListener('click',()=>brief.close());
    function fill(useExample) {
      for(const f of assumptionFields) byId('assumption-'+f.id).value=useExample?f.sample:'';
      persistBudget();drawPlanning();
    }
    const initial=readBudget();
    assumptionFields.forEach((f,i)=>{byId('assumption-'+f.id).value=initial ? initial[i] : f.sample;});
    byId('budget-example').addEventListener('click',()=>fill(true));
    byId('budget-clear').addEventListener('click',()=>fill(false));
    for(const f of assumptionFields) byId('assumption-'+f.id).addEventListener('input',()=>{persistBudget();drawPlanning();});
  }

  function model(a,segment,side,i) {
      const booked=a.takeup?.scaled(2) ?? null;
      const accounts=multiply(segment.offers[i],booked);
      const principal=multiply(Decimal.from(segment.principalCents[i]).scaled(2),booked);
      const interest=multiply(side?.interest,booked);
      const balance=multiply(side?.balanceYears,booked);
      const fees=multiply(principal,a.fee)?.scaled(2) ?? null;
      const funding=multiply(balance,a.funding)?.scaled(2) ?? null;
      const evaluation=multiply(segment.n,a.application);
      const acquisition=multiply(accounts,a.origination);
      const service=multiply(accounts,a.servicing);
      const overhead=multiply(accounts,a.overhead);
      const loss=multiply(segment.loss[i],booked,a.loss)?.scaled(2) ?? null;
      const capital=multiply(balance,a.capital)?.scaled(2) ?? null;
      const revenue=add(interest,fees);
      const costs=add(funding,evaluation,acquisition,service,overhead);
      const preTax=subtract(subtract(revenue,costs),loss);
      const net=subtract(preTax,capital);
      const preMargin=revenue>0 && valid(preTax) ? 100*preTax/revenue : null;
      const netMargin=revenue>0 && valid(net) ? 100*net/revenue : null;
      return {accounts,principal,interest,fees,revenue,funding,evaluation,acquisition,service,overhead,costs,loss,preTax,capital,net,preMargin,netMargin};
    }
  function assumptions(){
    return Object.fromEntries(assumptionFields.map(f=>{
      const field=byId('assumption-'+f.id);
      return [f.id,field.validity.valid&&Number.isFinite(field.valueAsNumber)?Decimal.from(field.value):null];
    }));
  }
  function accountPricing(record){
    const basis=window.CDS_BORROWER_PRICING;
    const runs=groups[comparison.value].pair;
    const [apr,term,weight]=basis.applicants[record.id][basis.runSource[runs[0]]];
    const segments={n:1,offers:[],principalCents:[],loss:[]};
    const arms=record.sides.map((side,i)=>{
      const offered=side.decision<2;
      const price=offered?side.amount:0;
      segments.offers[i]=offered?1:0;
      segments.principalCents[i]=Math.round(price*100);
      segments.loss[i]=offered?side.loss:0;
      return model(assumptions(),segments,{interest:multiply(price,weight,apr),balanceYears:multiply(price,weight)},i);
    });
    const calc=(label,k,em=false)=>row(label,arms.map(arm=>arm[k]),usd,usd,em);
    const steps=[['Gross year-one interest','interest'],['Upfront fees','fees'],['Funding','funding'],['Acquisition and processing per application','evaluation'],['Booking and origination','acquisition'],['Servicing','service'],['Allocated overhead and other expense','overhead'],['Total non-credit expense','costs'],['Year-one credit loss charge','loss'],['Pre-tax contribution','preTax'],['Capital charge','capital']];
    const summaries=[row('Principal offered',segments.principalCents.map(n=>n/100),usd),calc('Expected year-one revenue','revenue'),
      row('Non-credit expense, loss and capital',arms.map(x=>add(x.costs,x.loss,x.capital)),usd),
      calc('Contribution after capital','net',true)];
    const same=arms.every(x=>valid(x.net));
    const takeup=byId('assumption-takeup');
    const takeupText=takeup.validity.valid && takeup.value ? takeup.value+'%' : 'unspecified';
    const copy='The receipt projects the first 12 months after an assumed booking ('+takeupText+' take-up). Both policies incur the evaluation expense, including when the borrower receives no offer.';
    const reversal=same&&record.sides[1].decision<2&&visibleCents(arms[1].net)<0n?' The challenger issued an offer whose projected revenue falls short of its costs, loss and capital charge.':'';
    return '<h3>What could this borrower contribute in the first year?</h3><p>'+copy+reversal+'</p><table aria-label="Borrower year-one pricing summary">'+head+'<tbody>'+summaries.join('')+'</tbody></table>'+
      '<details class="budget-detail"><summary>Reconcile this application’s pricing</summary><p class="formula">The application’s synthetic APR is '+percent(apr*100)+
      (['Revolving line','Home equity line'].includes(record.product)?'. The projection holds the line fully drawn for 12 months.':' over '+term+' months. Interest accrues on each of the first 12 monthly opening balances as principal is repaid.')+
      ' Interest excludes principal repayments. The budget applies the selected share of offer-stage modeled loss to expected bookings. Figures are projections, and totals use unrounded amounts.</p><table aria-label="Borrower pricing components">'+head+'<tbody>'+
      steps.map(([label,k])=>calc(label,k)).join('')+'</tbody></table></details>';
  }
  function refreshAccountPricing(){
    const container=byId('borrower-pricing');
    if(!container||!state.active) return;
    const expanded=container.querySelector('details')?.open||false;
    container.innerHTML=accountPricing(state.active);
    container.querySelector('details').open=expanded;
  }
  function explainEarnings(segment,arms,preset){
    const target=byId('opening-earnings');
    if(!target) return;
    const positiveBooks=arms.every(arm=>valid(arm.net)&&visibleCents(arm.net)>0n);
    if(!positiveBooks || (segment.offers[0]===segment.offers[1]&&visibleCents(subtract(arms[1].net,arms[0].net))===0n)) {
      target.textContent=explorerEarnings(segment,arms,preset);
      return;
    }
    if(!arms.every(x=>valid(x.net))){
      target.textContent='Complete the shared budget to compare earnings after capital. The ledger below retains the recorded offers and principal for the selected applications.';
      return;
    }
    const delta=k=>subtract(arms[1][k],arms[0][k]);
    const money=displayMoney;
    const effect=(x,up,down)=>visibleCents(x)===0n?'was unchanged':(x>0?up:down)+' '+money(x);
    const count=segment.offers[1]-segment.offers[0];
    const costChange=add(delta('costs'),delta('loss'),delta('capital'));
    target.textContent='The challenger made '+(count?number.format(Math.abs(count))+(count>0?' more':' fewer')+(Math.abs(count)===1?' offer':' offers'):'the same number of offers')+'. Under '+(preset?'the illustrative':'your current')+' budget, expected year-one revenue '+effect(delta('revenue'),'rose','fell')+
      '. Combined expenses, modeled loss and capital charges '+(visibleCents(costChange)===0n?'were unchanged':(costChange>0?'rose ':'fell ')+money(costChange))+'. Contribution after capital '+effect(delta('net'),'rose','fell')+'.';
  }

  function explorerEarnings(segment,arms,preset) {
    const money=displayMoney;
    const [baseline,challenger]=arms.map(arm=>arm.net);
    const offers=segment.offers[1]-segment.offers[0];
    let decisions;
    if(offers) {
      decisions='The challenger made '+number.format(Math.abs(offers))+(offers>0?' more':' fewer')+(Math.abs(offers)===1?' offer.':' offers.');
    } else {
      decisions=segment.offers[0]===0?'Neither policy made an offer.':
        'Each policy made '+number.format(segment.offers[0])+(segment.offers[0]===1?' offer.':' offers.');
      // The selected transition has a single source and destination. Other scopes carry a full matrix.
      const transition=selectedTransition?.cell.split(',').map(Number);
      const routeDelta=index=>transition ?
        segment.n*(Number(transition[1]===index)-Number(transition[0]===index)) :
        segment.routes.reduce((total,row,i)=>total+row[index]-segment.routes[index][i],0);
      const reviews=routeDelta(2), declines=routeDelta(3);
      if(reviews && declines===-reviews) {
        decisions+=' The challenger recorded '+number.format(Math.abs(reviews))+(reviews<0?' fewer manual reviews and as many additional declines.':' more manual reviews and as many fewer declines.');
      }
    }
    if(selectedTransition) {
      const [from,to]=selectedTransition.cell.split(',').map(i=>D.g.routes[Number(i)]);
      decisions=from+' → '+to+' ('+number.format(segment.n)+(segment.n===1?' application). ':' applications). ')+decisions;
    }
    if(![baseline,challenger].every(valid)) {
      return decisions+' Complete the shared budget below to project contribution for each policy.';
    }
    const delta=field=>subtract(arms[1][field],arms[0][field]);
    const revenue=delta('revenue'), cost=add(delta('costs'),delta('loss'),delta('capital'));
    const riseOrFall=value=>(value>0?'rose ':'fell ')+money(value);
    const budget=preset?'the illustrative budget':'the current budget';
    const movement=(value,unchanged)=>visibleCents(value)===0n?unchanged:riseOrFall(value);
    const drivers=visibleCents(revenue)===0n&&visibleCents(cost)===0n ?
      'Under '+budget+', expected first-year revenue and combined expenses, modeled loss and capital charges were unchanged.' :
      'Under '+budget+', expected first-year revenue '+movement(revenue,'was unchanged')+'. Combined expenses, modeled loss and capital charges '+movement(cost,'were unchanged')+'.';
    const outcome=value=>visibleCents(value)===0n?'break even':(value<0?'lose ':'contribute ')+money(value);
    const difference=subtract(challenger,baseline);
    let result;
    if(visibleCents(difference)===0n) {
      result='Both policies would '+outcome(baseline)+' after capital.';
    } else if(visibleCents(baseline)<0n && visibleCents(challenger)<0n) {
      result='Both policies would lose money after capital (Baseline '+money(baseline)+', challenger '+money(challenger)+'). The challenger’s projected loss is '+money(difference)+(difference>0?' smaller.':' larger.');
    } else {
      const level=value=>money(value)+(visibleCents(value)<0n?' loss':'');
      result='Projected contribution after capital '+riseOrFall(difference)+' (Baseline '+level(baseline)+', challenger '+level(challenger)+').';
    }
    return [decisions,drivers,result].join(' ');
  }

  function manualReviewOutlook(segment) {
    const review=D.g.routes.indexOf('Manual review');
    const [baseline,challenger]=selectedTransition ?
      selectedTransition.cell.split(',').map(route=>Number(route)===review?segment.n:0) :
      [segment.routes[review].reduce((sum,n)=>sum+n,0),segment.routes.reduce((sum,row)=>sum+row[review],0)];
    if(baseline===0 && challenger===0) return 'Neither policy referred an application for manual review.';
    const referrals=count=>number.format(count)+(count===1?' referral':' referrals');
    return 'Manual review could add bookings (Baseline '+referrals(baseline)+', challenger '+referrals(challenger)+'). Final terms, approvals and take-up are unrecorded, so the earnings effect is unknown.';
  }

  function transitionLosses(comparisonId, productName, cell) {
    const segments=E.segments[comparisonId];
    const included=productName==='All products'?Object.values(segments):[segments[productName]];
    const components=included.map(segment=>segment[cell]).filter(Boolean);
    return [0,1].map(i=>add(...components.map(component=>component.loss[i])));
  }
  function drawPlanning() {
    budgetInputs();
    const a=assumptions();
    const supplied=selectedTransition?.basis || exposures.groups?.[comparison.value]?.[product.value];
    const segment=active();
    const preset=assumptionFields.every(f=>a[f.id]!==null && subtract(a[f.id],f.sample).units===0n);
    const ready=assumptionFields.every(f=>a[f.id]!==null);
    const route=selectedTransition ? selectedTransition.cell.split(',').map(i=>D.g.routes[Number(i)]).join(' → ') : 'All decision transitions';
    byId('budget-scope').textContent=comparison.value+' · '+product.value+' · '+route+' · '+number.format(segment.n)+' matched applications.';
    syncLinks();
    byId('budget-status').textContent=preset ?
      'Illustrative budget · 70% offer take-up · $20 per evaluated application.' :
      ready ? 'Custom budget · Both policies use your selected assumptions.' :
      'Enter your assumptions or restore the illustrative budget. A dash marks a result that needs an input.';
    const arms=[model(a,segment,supplied?.baseline,0),model(a,segment,supplied?.challenger,1)];
    explainEarnings(segment,arms,preset);
    const reviewOutlook=manualReviewOutlook(segment);
    if(population) {
      const note=document.createElement('span');
      note.id='opening-manual-review';
      note.textContent=reviewOutlook;
      byId('opening-earnings').append(' ',note);
    } else {
      byId('explorer-earnings').textContent=explorerEarnings(segment,arms,preset);
      refreshAccountPricing();
    }
    const rows=[
      ['Expected booked accounts','accounts',n=>number.format(+Number(n).toFixed(2))],['Expected booked principal','principal'],
      ['Projected gross interest','interest'],['Upfront fees','fees'],['Total expected revenue','revenue',usd,true],
      ['Funding expense','funding'],['Acquisition and processing · all applications','evaluation'],['Booking and origination · booked accounts','acquisition'],['Servicing','service'],
      ['Overhead and other expense','overhead'],['Total non-credit expense','costs',usd,true],
      ['Expected credit loss charged to year one','loss'],['Pre-tax contribution','preTax',usd,true],
      ['Capital charge','capital'],['Capital-adjusted contribution','net',usd,true],
      ['Pre-tax contribution margin','preMargin',percent],['Capital-adjusted margin','netMargin',percent]
    ];
    const fromModel=(label,key,strong=false)=>row(label,arms.map(x=>x[key]),usd,usd,strong).replaceAll('Unmeasured','—');
    const summary=[
      row('Recorded offers',segment.offers,n=>number.format(n)),
      row('Offered principal',segment.principalCents.map(x=>x/100),usd),
      row('Modeled loss on offered principal',segment.loss,usd),
      fromModel('Expected booked principal','principal'),
      fromModel('Expected year-one revenue','revenue'),fromModel('Non-credit expense','costs'),
      fromModel('Expected credit loss charged to year one','loss'),
      fromModel('Pre-tax contribution','preTax',true),fromModel('Capital-adjusted contribution','net',true)
    ];
    byId('budget-highlights').innerHTML='<table aria-label="Policy economics summary">'+head+'<tbody>'+summary.join('')+'</tbody></table>';
    byId('brief-comparison').textContent=comparison.value+' · '+groups[comparison.value].name;
    byId('brief-scope').textContent=groups[comparison.value].population+' · '+product.value+' · '+route+' · '+number.format(segment.n)+' matched applications';
    byId('brief-finding').textContent=explorerEarnings(segment,arms,preset).replace('the shared budget below','the shared budget')+' '+reviewOutlook;
    const briefRows=[...summary.slice(0,-1),fromModel('Capital charge','capital'),summary[summary.length-1]];
    byId('brief-ledger').innerHTML='<table aria-label="Selected policy earnings">'+head+'<tbody>'+briefRows.join('')+'</tbody></table>';
    byId('brief-budget').innerHTML=assumptionFields.map(field=>{
      const input=byId('assumption-'+field.id);
      const display=input.value ? input.value+(input.validity.valid?'':' (outside range)') : 'Not supplied';
      return '<div><dt>'+esc(field.label)+'</dt><dd>'+esc(display)+'</dd></div>';
    }).join('');
    byId('plan-output').innerHTML='<table aria-label="Year-one planning economics">'+head+'<tbody>'+rows.map(([label,id,format=usd,strong=false])=>{
      const amounts=arms.map(arm=>arm[id]);
      return row(label,amounts,format,format===percent?pp:format,strong).replaceAll('Unmeasured','—');
    }).join('')+'</tbody></table>';
  }

  if(!population) {
    window.CDSBudget={budgetString,accountPricing,syncLinks,
      show(cell,detail) {
        selectedTransition=null;
        if(cell && detail) {
          const routes=cell.split(',').map(Number);
          const basis=window.CDS_TRANSITION_BASIS[comparison.value][product.value][cell];
          selectedTransition={cell,segment:{n:detail.n,offers:routes.map(i=>i<2?detail.n:0),
            principalCents:detail.principal,loss:transitionLosses(comparison.value,product.value,cell)},
            basis:{baseline:{interest:basis[0],balanceYears:basis[1]},challenger:{interest:basis[2],balanceYears:basis[3]}}};
        }
        drawPlanning();
      }
    };
    return;
  }
  const populationLabels = {'Baseline v2':'Standard requests · Baseline v2','High Balance Appetite':'Larger requests · High Balance Appetite'};
  options(population,[...new Set(Object.values(groups).map(g=>g.population))].map(p=>[p,populationLabels[p] || p]));
  const requestProblem=pathState.filterProblem(pathState.read().params,true);
  const requested=initialPolicy.get('comparison');
  const initialPair=Object.hasOwn(groups,requested)?requested:'CG18';
  const initialProduct=initialPolicy.get('product');
  const validProduct=Object.hasOwn(groups[initialPair].segments,initialProduct);
  const resetProduct=validProduct?initialProduct:'All products';
  const cell=initialPolicy.get('cell');
  const invalidScope=requested!==null && !Object.hasOwn(groups,requested)?['comparison',requested]:
    initialProduct!==null && !validProduct?['lending product',initialProduct]:
    cell!==null && !Object.hasOwn(window.CDS_TRANSITION_BASIS[initialPair][resetProduct],cell)?['decision transition',cell]:null;
  if(requestProblem || invalidScope) {
    const reset=new URLSearchParams({comparison:initialPair,product:resetProduct});
    if(initialPolicy.has('budget')) reset.set('budget',initialPolicy.get('budget'));
    const section=document.createElement('section');
    section.className='ledger';
    section.innerHTML='<h1>Selection unavailable</h1><p role="status">'+(requestProblem?esc(requestProblem):'The requested '+esc(invalidScope[0])+' “'+esc(invalidScope[1])+'” is unavailable.')+'</p>'+
      '<a href="'+esc(pathState.target('index.html',reset))+'">Reset to '+esc(initialPair)+' · '+esc(resetProduct)+' · all transitions</a>';
    document.querySelector('main').replaceChildren(section);
    return;
  }
  population.value=groups[initialPair].population;
  selectComparison(initialPair);
  options(product,Object.keys(groups.CG18.segments).map(p=>[p,p]));
  if(Object.hasOwn(groups[initialPair].segments,initialProduct)) product.value=initialProduct;
  function changeScope(){
    selectedTransition=null;overviewState=new URLSearchParams();
    byId('active-transition').hidden=true;
    draw();persistBudget(true);
  }
  population.addEventListener('change',()=>{selectComparison(comparison.value);changeScope();});
  comparison.addEventListener('change',changeScope);
  product.addEventListener('change',changeScope);
  byId('release-transition').addEventListener('click',changeScope);
  const basis=window.CDS_TRANSITION_BASIS[comparison.value][product.value][cell];
  if(cell&&basis){
    const [i,j]=cell.split(',').map(Number);
    const data=E.segments[comparison.value];
    const parts=(product.value==='All products'?Object.values(data):[data[product.value]]).map(group=>group[cell]).filter(Boolean);
    const sum=k=>parts.reduce((a,r)=>a+r[k],0);
    const amount=k=>[0,1].map(h=>parts.reduce((a,r)=>a+r[k][h],0));
    const n=sum('n'),principalCents=amount('principal'),loss=transitionLosses(comparison.value,product.value,cell),resized=sum('resized');
    const routes=Array.from({length:4},()=>Array(4).fill(0));routes[i][j]=n;
    const change=principalCents[1]-principalCents[0];
    const moves={'Gained':i>=2&&j<2?[n,change]:[0,0],'Lost':i<2&&j>=2?[n,change]:[0,0],'Resized':i<2&&j<2?[resized,change]:[0,0]};
    selectedTransition={cell,segment:{n,principalCents,loss,routes,moves,offers:[i<2?n:0,j<2?n:0]},
      basis:{baseline:{interest:basis[0],balanceYears:basis[1]},challenger:{interest:basis[2],balanceYears:basis[3]}}};
    byId('active-transition').hidden=false;
    byId('transition-name').textContent=D.g.routes[i]+' → '+D.g.routes[j];
  }
  draw();
})();
