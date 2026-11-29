/* One chart, one method, all nine calculators. No statistical power code is modified.
 * With effect coding (-1,+1), the average over the complete factorial of
 * z(a)'G_s z(a) equals trace(G_s). Cross covariance cancels when averaging
 * over equally weighted factorial treatment combinations.
 * This is population response variance, NOT contrast-estimator variance.
 */
(function(){'use strict';
  const box=document.getElementById('cnVarianceComposition');if(!box)return;
  const bar=document.getElementById('cnVarianceStack');
  const legend=document.getElementById('cnVarianceLegend');
  const note=document.getElementById('cnVarianceNote');
  const palette=['#347dc8','#21988b','#8a66be','#d08a43','#437aab','#c85f92','#739b49','#7897b8','#9ba8b3'];
  const getConfig=()=>{
    for(const key of ['__crossnestGeneric','__crossnest12','__crossnest21','__crossnest33Power']){
      const api=window[key];if(api?.powerConfig)return api.powerConfig();
    }
    return null;
  };
  const number=x=>Number.isFinite(Number(x))?Number(x):NaN;
  const fmt=n=>Number(n).toLocaleString(undefined,{maximumFractionDigits:2});
  const clean=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let prev='';
  function render(){
    let cfg;try{cfg=getConfig();}catch(e){note.textContent='Unavailable: '+e.message;return;}
    if(!cfg?.sources)return;
    const sources=cfg.sources.map((s,i)=>{
      const cov=s.cov||[];
      const value=cov.reduce((total,row,j)=>total+number(row?.[j]),0);
      return {label:s.id.replace(/([PQR])(?=[PQR])/g,'$1×'),value,color:palette[i%palette.length]};
    });
    sources.push({label:'Residual',value:number(cfg.residual),color:'#aebccc'});
    if(sources.some(s=>!Number.isFinite(s.value)||s.value < 0)){
      bar.replaceChildren();legend.replaceChildren();note.textContent='Enter valid nonnegative variance components to display the chart.';return;
    }
    const total=sources.reduce((sum,s)=>sum+s.value,0);
    const ident=JSON.stringify(sources.map(s=>[s.label,s.value]));if(ident===prev)return;prev=ident;
    const valid=total>0;
    bar.replaceChildren();legend.replaceChildren();
    bar.setAttribute('aria-label',valid?sources.filter(s=>s.value>0).map(s=>s.label+': '+(100*s.value/total).toFixed(1)+'%').join('; '):'No variance specified');
    for(const s of sources){
      const pct=valid?100*s.value/total:0;
      if(pct>0){const seg=document.createElement('span');seg.className='cn-vc-segment';seg.style.width=pct+'%';seg.style.background=s.color;seg.title=s.label+': '+pct.toFixed(1)+'%';bar.appendChild(seg);}
      const row=document.createElement('div');row.className='cn-vc-row';
      row.innerHTML='<span class="cn-vc-label"><i style="background:'+s.color+'"></i>'+clean(s.label)+'</span><span class="cn-vc-value">'+fmt(s.value)+'</span><strong class="cn-vc-pct">'+pct.toFixed(1)+'%</strong>';
      legend.appendChild(row);
    }
    note.textContent=(valid?'Total marginal variance: '+fmt(total)+'. ':'')+'Each random-source share sums its intercept and slope variances across the balanced treatment cells; covariances cancel in this equal-cell average. Check covariance validity in the calculator.';
  }
  // Input changes are committed by each engine's own listeners. Defer until
  // those listeners have updated the engine state; never mutate the model.
  let pending=false;const update=()=>{
    if(pending)return;pending=true;
    setTimeout(()=>{pending=false;render();},0);
  };
  document.addEventListener('change',update);
  document.addEventListener('input',update);
  document.addEventListener('click',update);
  for(const id of ['sourceSummary','sourceOverview','modelOverview','randomVariances','varianceRows','rGroups']){
    const el=document.getElementById(id);if(el)new MutationObserver(update).observe(el,{childList:true,subtree:true,characterData:true});
  }
  window.CrossNestVarianceComposition={refresh:render};
  update();
})();
