/* CrossNest v0.1 — inspect reduced-source and full-ANOVA EMS df on eight non-3×3 pages. */
(function(){'use strict';
 const select=document.getElementById('cnDfMode');
 if(!select || document.getElementById('cn33DfPanel') || !window.CrossNestPower)return;
 const sources=['__crossnestGeneric','__crossnest12','__crossnest21'];
 const api=sources.map(x=>window[x]).find(x=>typeof x?.powerConfig==='function');
 if(!api)return;
 const area=select.closest('.cn-df-selector');if(!area)return;
 const panel=document.createElement('details');panel.className='cn-df-compare';panel.id='cnDfComparison';
 panel.innerHTML='<summary>Compare reduced-model and full-ANOVA df calculations</summary>'+
  '<div class="cn-df-cards"><div class="cn-df-card" data-mode="reduced"><strong>Reduced model</strong><b id="cnDfr">—</b><span id="cnPr">—</span></div>'+
  '<div class="cn-df-card" data-mode="full"><strong>Full ANOVA</strong><b id="cnDff">—</b><span id="cnPf">—</span></div></div>'+
  '<p class="cn-df-note" id="cnDfNote">The contrast variance and SE are shared; only the df estimator differs.</p>'+
  '<div class="cn-df-table-scroll"><table><thead><tr><th>MS source</th><th>df</th><th>Scaled E(MS)</th><th>Full w</th><th>Reduced w</th></tr></thead><tbody id="cnDfRows"></tbody></table></div>'+
  '<p class="cn-df-note" id="cnDfEquation"></p>'+
  '<p class="cn-df-note">This is an expected-mean-square approximation, not the observed REML Hessian calculation used by <code>lmerTest</code>. Rotation z power is an exploratory known-covariance benchmark unless an exact aggregate test applies.</p>';
 area.insertAdjacentElement('afterend',panel);
 const $=id=>document.getElementById(id), fmt=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d}):'—';
 const pct=v=>Number.isFinite(v)?fmt(100*v,1)+'%':'—';
 let pending=false;
 function update(){
  pending=false;
  panel.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x.dataset.mode===select.value));
  const operation=document.querySelector('input[name="operation"]:checked')?.value;
  if(operation==='cb'||operation==='replicate-cb'||operation==='repcb'){
   try{const cfg=api.powerConfig(false),key=$('planContrast')?.value||'A';const output=CrossNestPower.evaluate(CrossNestPower.prepare(cfg),key);
    $('cnDfNote').textContent='Rotation variance = '+fmt(output.variance,4)+'; SE = '+fmt(output.SE,4)+'. '+output.dfType+'. Complete-design full/reduced EMS comparisons do not apply.';
    for(const id of ['cnDfr','cnDff'])$(id).textContent=output.df===null?'z (no df)':'df = '+fmt(output.df);
    for(const id of ['cnPr','cnPf'])$(id).textContent='Power '+pct(output.power);
   }catch(err){$('cnDfNote').textContent='Rotation: '+err.message;for(const id of ['cnDfr','cnDff','cnPr','cnPf'])$(id).textContent='—';}
   $('cnDfEquation').textContent='Exact assumed-model sampling variance; inference method is displayed above. No generic EMS df is asserted.';
   $('cnDfRows').replaceChildren();return;
  }
  try{
   const cfg=api.powerConfig(false);
   const key=$('planContrast')?.value||$('targetTest')?.value||'A';
   const contrast=({A_Bplus:'A|B+',A_Bminus:'A|B−',B_Aplus:'B|A+',B_Aminus:'B|A−'})[key]||key;
   const prep=CrossNestPower.prepare({...cfg,dfMode:'full'});
   const full=CrossNestPower.evaluate(prep,contrast);
   prep.cfg.dfMode='reduced';
   const reduced=CrossNestPower.evaluate(prep,contrast);
   $('cnDfr').textContent='df = '+fmt(reduced.df);
   $('cnDff').textContent='df = '+fmt(full.df);
   $('cnPr').textContent='Power '+pct(reduced.power);
   $('cnPf').textContent='Power '+pct(full.power);
   $('cnDfNote').textContent=`Selected ${contrast}: contrast δ = ${fmt(full.delta,3)}, variance = ${fmt(full.variance,4)}, SE = ${fmt(full.SE,4)}. Both methods share these quantities.`;
   const rows=$('cnDfRows');rows.replaceChildren();
   const byReduced=new Map(reduced.meanSquares.map(x=>[x.name,x]));
   for(const x of full.meanSquares){
    const tr=document.createElement('tr'); const y=byReduced.get(x.name);
    for(const value of [x.name,fmt(x.df,1),fmt(x.weightedEMS,4),fmt(x.sign??1,3),fmt(y?.optimizedWeight??(y?1:0),3)]){
     const cell=document.createElement('td');cell.textContent=value;tr.appendChild(cell);
    }rows.appendChild(tr);
   }
   $('cnDfEquation').textContent=`Welch–Satterthwaite df = V² / Σ [(wᵢ Aᵢ)² / dfᵢ]; V = ${fmt(full.variance,4)}. Full weights retain the complete ANOVA combination; reduced weights optimize the retained positive variance sources.`;
  }catch(err){
   $('cnDfNote').textContent='The df comparison cannot be evaluated for this configuration: '+err.message;
   for(const id of ['cnDfr','cnDff','cnPr','cnPf','cnDfEquation'])$(id).textContent='—';
   $('cnDfRows').replaceChildren();
  }
 }
 function schedule(){if(pending)return;pending=true;requestAnimationFrame(update);}
 // Changes to parameters update the comparison when opened; no polling is required.
 document.addEventListener('input',schedule,true);
 document.addEventListener('change',schedule,true);
 panel.addEventListener('toggle',schedule);
 update();
})();
