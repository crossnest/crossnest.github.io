/* CrossNest v0.1: live, method-aware EMS / Satterthwaite df inspector (3×3 UX only). */
(function(){'use strict';
 const $=id=>document.getElementById(id);
 const select=$('cnDfMode');
 if(!select||!$('cn33DfPanel')||!window.__crossnest33Power||!window.CrossNestPower)return;
 const descriptions={
  reduced:'Reduced-source EMS approximation: retain unbiasedness for positive sources in the selected contrast, then choose prospective minimum-variance mean-square weights. This is NOT the fitted-model lmerTest Satterthwaite df.',
  full:'Full ANOVA (PANGEA-style): retain the signed inclusion–exclusion mean-square estimator even when some contrast variance components equal zero.'
 };
 const f=(n,d=3)=>!Number.isFinite(n)?'—':Math.abs(n)>1e6?n.toExponential(3):n.toFixed(d);
 const percent=n=>Number.isFinite(n)?(100*n).toFixed(1)+'%':'—';
 const weight=n=>Number.isFinite(n)?(Math.abs(n)<.0001&&n!==0?n.toExponential(2):n.toFixed(3)):'—';
 const node=(tag,text,cls)=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;};
 const isRotation=()=>document.querySelector('input[name="cn33Operation"]:checked')?.value==='cb'||document.querySelector('input[name="cn33Operation"]:checked')?.value==='repcb' ||
   window.__mm3UX?.getState()?.operation==='cb'||window.__mm3UX?.getState()?.operation==='replicate-cb';
 const updateText=()=>{
  $('cnDfExplanation').textContent=descriptions[select.value]||descriptions.reduced;
  document.querySelectorAll('[data-cn-df-card]').forEach(el=>el.classList.toggle('selected',el.dataset.cnDfCard===select.value));
 };
 function update(){
  updateText();
  const panel=$('cn33DfPanel');
  const target=$('planContrast')?.value||'ABC';
  $('cn33DfContrastLabel').textContent='Selected contrast: '+target;
  const empty=(message)=>{
   for(const id of ['cn33DfReducedValue','cn33DfFullValue','cn33DfReducedPower','cn33DfFullPower','cn33DfVarianceText'])$(id).textContent='—';
   $('cn33DfPanelNote').textContent=message;
   $('cn33DfComponents').replaceChildren();$('cn33DfMSRows').replaceChildren();$('cn33DfEquations').replaceChildren();
  };
  if(isRotation()){
   try{const cfg=window.__crossnest33Power.powerConfig(),r=CrossNestPower.evaluate(CrossNestPower.prepare(cfg),target);
    empty('Rotation: exact assumed-model variance and '+r.dfType+'. Reduced and full complete-design EMS methods are not valid for this selected rotation.');
    $('cn33DfVarianceText').textContent='V = '+f(r.variance,5)+'; SE = '+f(r.SE,5)+'; power = '+percent(r.power)+'.';
    for(const id of ['cn33DfReducedValue','cn33DfFullValue'])$(id).textContent=r.df===null?'z; no finite df':'df = '+f(r.df,2);
    for(const id of ['cn33DfReducedPower','cn33DfFullPower'])$(id).textContent='Power '+percent(r.power);
    for(const x of [...r.pieces,{name:'Residual',variance:r.residualVariance}])$('cn33DfComponents').appendChild(node('span',x.name+': '+f(x.variance,4),'cn33DfComponent'));
   }catch(err){empty('Rotation variance unavailable: '+err.message);}
   return;
  }
  try{
   const cfg=window.__crossnest33Power.powerConfig();
   const prep=CrossNestPower.prepare({...cfg,dfMode:'full'});
   const full=CrossNestPower.evaluate(prep,target);
   prep.cfg.dfMode='reduced';
   const reduced=CrossNestPower.evaluate(prep,target);
   $('cn33DfReducedValue').textContent='df = '+f(reduced.df,2);
   $('cn33DfFullValue').textContent='df = '+f(full.df,2);
   $('cn33DfReducedPower').textContent='Power '+percent(reduced.power);
   $('cn33DfFullPower').textContent='Power '+percent(full.power);
   $('cn33DfPanelNote').textContent='Both methods: δ = '+f(full.delta)+', SE = '+f(full.SE)+', V = '+f(full.variance)+'. '+(Math.abs(full.df-reduced.df)<1e-6?'These methods have the same df for this design.':'Only df and the resulting reference-test power differ.');
   $('cn33DfVarianceText').textContent='V = '+f(full.variance,5)+'; SE = √V = '+f(full.SE,5)+'.';
   const components=$('cn33DfComponents');components.replaceChildren();
   const vv=[...full.pieces.map(x=>[x.name,x.variance]),['Residual',full.residualVariance]];
   const tolerance=Math.max(1,full.variance)*1e-12;
   for(const [name,value] of vv)components.appendChild(node('span',name+': '+f(value,4), 'cn33DfComponent'+(Math.abs(value)<=tolerance?' zero':'')));
   const reducedRows=new Map(reduced.meanSquares.map(x=>[x.name,x]));
   const table=$('cn33DfMSRows');table.replaceChildren();
   for(const x of full.meanSquares){
    const y=reducedRows.get(x.name);
    const fw=x.sign??Math.sign(x.coefficient);
    const rw=y?.optimizedWeight??(y?1:0);
    const tr=document.createElement('tr');
    for(const val of [x.name,f(x.df,1),f(x.weightedEMS,4),weight(fw),weight(rw),f(fw*x.weightedEMS,4),f(rw*x.weightedEMS,4)])tr.appendChild(node('td',val));
    table.appendChild(tr);
   }
   function equation(result,kind){
    const list=result.meanSquares;
    const terms=list.map(x=>({expected:x.weightedEMS,df:x.df,w:kind==='full'?(x.sign??1):(x.optimizedWeight??1)}));
    const sum=terms.reduce((a,x)=>a+x.w*x.expected,0);
    const denom=terms.reduce((a,x)=>a+Math.pow(x.w*x.expected,2)/x.df,0);
    const card=node('div','', 'cn33DfEquation');card.appendChild(node('strong',kind==='full'?'Full ANOVA':'Reduced model'));
    card.appendChild(node('div','Σ wᵢAᵢ = '+f(sum,5)));
    card.appendChild(node('div','Σ(wᵢAᵢ)²/dfᵢ = '+f(denom,6)));
    card.appendChild(node('code','df = '+f(result.variance,4)+'² / '+f(denom,6)+' = '+f(result.df,2)));
    return card;
   }
   const eq=$('cn33DfEquations');eq.replaceChildren(equation(reduced,'reduced'),equation(full,'full'));
   panel.dataset.cnDfStatus='ready';
  }catch(err){empty('Degrees-of-freedom details unavailable for this configuration: '+err.message);panel.dataset.cnDfStatus='error';}
 }
 select.addEventListener('change',()=>{
  updateText();
  // The 3×3 controller listens to planContrast input and updates its results.
  $('planContrast').dispatchEvent(new Event('input',{bubbles:true}));
  update();
 });
 // The original shared df script skips an existing selector; expose the same
 // API so saving/loading a 3×3 design preserves the selected method.
 window.CrossNestDfMode={get:()=>select.value,
  set:(v,rerender=true)=>{select.value=v==='full'?'full':'reduced';updateText();if(rerender)$('planContrast').dispatchEvent(new Event('input',{bubbles:true}));}};
 window.CrossNestDfInspector33={update};
 update();
})();
