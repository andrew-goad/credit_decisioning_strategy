/* The URL contains the complete policy view so bookmarks and private file links are reproducible. */
'use strict';
window.CDSPolicyRoute=(()=>{
  const keys=['comparison','product','cell','app','q','near','nearStage','nearArm','day','budget'];
  const overviewKey=key=>key==='comparison'?'overviewPair':key==='budget'?'budget':'overview'+key[0].toUpperCase()+key.slice(1);
  function read(){
    const fragmented=location.hash.startsWith('#view?');
    const params=new URLSearchParams(fragmented?location.hash.slice(6):location.search);
    return {params,anchor:fragmented?(params.get('anchor')||''):location.hash.slice(1)};
  }
  function filterProblem(params,isOverview) {
    const accepted=new Set(['anchor',...keys,...(isOverview?keys.map(overviewKey):[])]);
    for (const key of params.keys()) {
      if (/^(utm_.+|gclid|dclid|msclkid|fbclid|mc_cid|mc_eid|ref|referrer)$/i.test(key)) continue;
      if (!accepted.has(key)) return 'Unrecognized selection field “'+key+'”.';
      if (new Set(params.getAll(key)).size>1) return 'Conflicting values for selection field “'+key+'”.';
    }
    if (isOverview) for (const key of keys) {
      const alias=overviewKey(key);
      if (alias!==key && params.has(alias) && params.has(key) && params.get(alias)!==params.get(key)) {
        return 'Conflicting values for selection field “'+key+'”.';
      }
    }
    return '';
  }
  function policy(params,isOverview){
    const result=new URLSearchParams();
    for(const key of keys){
      const alias=isOverview?overviewKey(key):key;
      if(params.has(alias)) result.set(key,params.get(alias));
      else if(isOverview && params.has(key)) result.set(key,params.get(key));
    }
    return result;
  }
  function target(file,view,anchor=''){
    let params=new URLSearchParams();
    if(file==='index.html'){
      for(const key of keys) if(view.has(key)) params.set(overviewKey(key),view.get(key));
    }else if(file==='portfolio.html'){
      params=policy(view,false);
    }else{
      const nested=policy(view,false);
      if(nested.size) params.set('policyView',nested.toString());
    }
    return file+(params.size?'?'+params.toString():'')+(anchor?'#'+anchor:'');
  }
  function write(params,anchor='',push=false){
    const url=new URL(location.href);url.search=params.toString();url.hash=anchor;
    if(url.href!==location.href){
      const method=push?'pushState':'replaceState';
      try{history[method](null,'',url.href);}
      catch(_){
        // Some extracted-file viewers allow writes only to the fragment.
        const fallback=new URLSearchParams(params);
        if(anchor) fallback.set('anchor',anchor);
        const hash='#view?'+fallback.toString();
        if(location.hash!==hash) history[method](null,'',hash);
      }
    }
    rendered=signature();
  }
  function signature(){
    const view=read().params;view.delete('anchor');view.sort();return view.toString();
  }
  function remember(){rendered=signature();}
  function nav(view){
    for(const a of document.querySelectorAll('.topnav nav a[href], a[data-policy-destination]')){
      const file=a.dataset.policyDestination || (a.getAttribute('href')||'').split(/[?#]/)[0];
      if(!['index.html','portfolio.html','architecture.html','workstreams.html','review.html'].includes(file)) continue;
      let destinationView=view;
      if(a.dataset.policyList==='boundary'){
        destinationView=new URLSearchParams(view);
        const search=destinationView.get('q')?.trim()||'';
        const pinned=destinationView.get('app')?.replace(/^APP-/i,'');
        if(!search || /^(?:APP-)?\d{8}$/i.test(search) || (pinned && /^\d+$/.test(search) && +search===+pinned)) destinationView.delete('q');
        destinationView.delete('app');destinationView.delete('day');
        if(!destinationView.has('comparison')) destinationView.set('comparison','CG18');
        destinationView.set('near','1');
        destinationView.set('nearStage','either');
        destinationView.set('nearArm','either');
      }
      a.setAttribute('href',target(file,destinationView,a.dataset.policyAnchor || ''));
    }
  }
  document.addEventListener('click',event=>{
    if(!location.hash.startsWith('#view?')||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return;
    const link=event.target.closest('a[href^="#"]');
    if(!link) return;
    const anchor=link.getAttribute('href').slice(1),section=document.getElementById(anchor);
    if(!section) return;
    event.preventDefault();
    const view=read().params;view.delete('anchor');write(view,anchor,true);
    if(section.tagName==='DETAILS') section.open=true;
    section.scrollIntoView();
  });
  let rendered=signature();
  // Only a substantive same-document history change needs a fresh render.
  window.addEventListener('popstate',()=>{if(signature()!==rendered) location.reload();});
  const nested=read().params.get('policyView');
  if(nested!==null || document.querySelector('[data-policy-initialize]')) nav(policy(new URLSearchParams(nested || ''),false));
  return {read,write,target,nav,policy,filterProblem,remember};
})();
