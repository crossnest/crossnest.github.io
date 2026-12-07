/* Step 5 presentation controller, common to all nine CrossNest calculators.
 * The calculator engine retains responsibility for models, parameter values,
 * and variance calculations. This module owns only tab presentation and ARIA.
 */
(function(){'use strict';
  const root=document.getElementById('cnStep5');
  if(!root)return;
  const tabs=Array.from(root.querySelectorAll('[data-cn-step5-tab]'));
  const modePairs={
    generic:['randomVariances','randomCorrelations'],
    special21:['variancePanel','correlationPanel'],
    special12:['variancePanel','correlationPanel'],
    special33:['varianceView','correlationView']
  };
  const pairs=modePairs[root.dataset.engine];
  const views=pairs&&pairs.map(id=>document.getElementById(id));
  const summary=document.getElementById('cnStep5UnifiedSummary');
  const engineApis=['__crossnestGeneric','__crossnest12','__crossnest21','__crossnest33Power'];
  const structureLabels={P:'One random factor (P)',PQ:'Fully crossed (P × Q)',
    'P:Q':'P nested in Q','Q:P':'Q nested in P',
    D1:'Fully crossed (P × Q × R)',D2:'One nested pair ((P : Q) × R)',
    D3:'P and Q crossed within R',D4:'R nested within P × Q',D5:'Fully nested (P : (Q : R))'};
  const factorName=l=>{
    const candidates=l==='P'?['rNameP','nameP','randomName']:
      l==='Q'?['rNameQ','nameQ']:['rNameR','nameR'];
    for(const id of candidates){const el=document.getElementById(id);
      if(el&&el.value.trim())return el.value.trim();}
    return l;
  };
  // Reuse the actual source identity (including nesting) in the Step 5 summary.
  // Never substitute symbols sequentially: P, Q, and R may occur in user names.
  function formatSourceName(id,members){
    const n={P:factorName('P'),Q:factorName('Q'),R:factorName('R')};
    const labels={
      P:n.P,Q:n.Q,R:n.R,
      PQ:`${n.P} × ${n.Q}`,PR:`${n.P} × ${n.R}`,QR:`${n.Q} × ${n.R}`,
      PQR:`${n.P} × ${n.Q} × ${n.R}`,
      'P(Q)':`${n.P} (${n.Q})`,'Q(P)':`${n.Q} (${n.P})`,
      'P(Q)R':`${n.P} (${n.Q}) × ${n.R}`,
      'P(R)':`${n.P} (${n.R})`,'Q(R)':`${n.Q} (${n.R})`,
      'PQ(R)':`(${n.P} × ${n.Q}) within ${n.R}`,
      'R(PQ)':`${n.R} (${n.P} × ${n.Q})`,
      'P(Q:R)':`${n.P} (${n.Q} : ${n.R})`
    };
    return labels[id]??((members||[]).map(factorName).join(' × ')||id);
  }
  let priorSummary='';
  function refreshSummary(){
    if(!summary)return;
    const api=engineApis.map(k=>window[k]).find(a=>typeof a?.powerConfig==='function');
    if(!api)return;
    let cfg;try{cfg=api.powerConfig();}catch(e){return;}
    if(!cfg?.sources)return;
    const entries=cfg.sources.map(s=>({id:s.id,members:s.members}));
    const signature=JSON.stringify([cfg.family,entries,...['P','Q','R'].map(factorName)]);
    if(signature===priorSummary)return;
    priorSummary=signature;
    const title=document.createElement('p');title.className='cn-step5-unified-family';
    title.textContent=structureLabels[cfg.family]||String(cfg.family||'Random-factor structure');
    const count=document.createElement('p');count.className='cn-step5-unified-count';
    count.textContent=entries.length+' random-effect source'+(entries.length===1?'':'s');
    const rows=document.createElement('div');rows.className='cn-step5-unified-rows';
    entries.forEach(s=>{
      const row=document.createElement('div');row.className='cn-step5-unified-row';
      const names=formatSourceName(s.id,s.members);
      const text=document.createElement('span');text.textContent=names;
      const code=document.createElement('strong');code.textContent=s.id;
      row.append(text,code);rows.appendChild(row);
    });
    summary.replaceChildren(title,count,rows);
  }
  function reflect(mode){
    tabs.forEach(btn=>{
      const on=btn.dataset.cnStep5Tab===mode;
      btn.classList.toggle('active',on);
      btn.setAttribute('aria-selected',String(on));
      btn.tabIndex=on?0:-1;
    });
  }
  // Calculator-specific code changes view.hidden and state; reflect those values
  // without changing what the engine has selected.
  function sync(){
    if(!views||views.some(el=>!el))return;
    reflect(views[1].hidden?'variance':'correlation');
  }
  tabs.forEach(btn=>btn.addEventListener('click',()=>setTimeout(sync,0)));
  let queued=false;
  function queueSummary(){if(queued)return;queued=true;setTimeout(()=>{queued=false;refreshSummary();},0);}
  document.addEventListener('input',queueSummary);
  document.addEventListener('change',queueSummary);
  document.addEventListener('click',queueSummary);
  for(const id of ['familyChip','familyBadge','modelCode','sourceSummary','sourceOverview','modelOverview']){
    const el=document.getElementById(id);
    if(el)new MutationObserver(queueSummary).observe(el,{subtree:true,childList:true,characterData:true});
  }
  const varInput=document.getElementById('residualVar');
  if(varInput)varInput.setAttribute('aria-label','Residual variance σ²(E)');
  window.CrossNestStep5UI={sync,refresh:refreshSummary};
  sync();queueSummary();
})();
