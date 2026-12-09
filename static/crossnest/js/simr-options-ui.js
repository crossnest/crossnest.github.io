/* CrossNest v2.5: optional fitted-model exclusions and nested-model comparisons. */
(function(){'use strict';
const api=window.CrossNestReadable;
if(!api)return;
const fields=api.flags;
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x;};
const chooseCfg=()=>{
 for(const key of ['__crossnestGeneric','__crossnest12','__crossnest21','__crossnest33Power']){
  if(window[key]?.powerConfig)return window[key].powerConfig(true);
 }
 return null;
};
const target=document.getElementById('mcCode')||document.getElementById('mcRPreview')||document.getElementById('mcRCode')||document.getElementById('mcScript')||document.querySelector('textarea[readonly][id*="mc"]');
function refresh(){
 const cfg=chooseCfg();if(!cfg||!target)return;
 syncModelSources(cfg);
 const visible=target.value.match(/target_contrast <- "([^\"]+)"/);
 const id=visible?.[1]||'A';
 // Page-specific UIs render themselves; use their selected-test field if present.
 const raw=document.getElementById('planContrast')?.value||document.getElementById('targetTest')?.value||document.getElementById('mcTarget')?.value||id;
 const selected=({A_Bplus:'A|B+',A_Bminus:'A|B−',B_Aplus:'B|A+',B_Aminus:'B|A−'})[raw]||raw;
 const scope='all';
 const ids=api.mode==='full'?api.allContrasts(cfg.f):['ABC'.slice(0,cfg.f)];
 try{target.value=api.exportSimr(cfg,ids);}catch(e){target.value='# Cannot generate simulation: '+e.message;}
}
function check(label,checked,change){const row=el('label','cn-sim-option');const input=document.createElement('input');input.type='checkbox';input.checked=checked;input.addEventListener('change',()=>change(input.checked));row.append(input,document.createTextNode(' '+label));return row;}
const main=document.getElementById('monteCarlo')||document.getElementById('monte-carlo-section')||document.querySelector('.mcSection')||document.querySelector('section.mc');
if(!main)return;
const currentCfg=chooseCfg();if(!currentCfg)return;
const box=el('div','cn-sim-options');box.id='cnSimOptions';
box.innerHTML='<h3>Analysis model (optional)</h3><p>Population variances '+'in Section 6'+' always define the simulated data. Unchecking a random coefficient changes <strong>only the fitted analysis model</strong>. Components with zero population variance are removed automatically.</p>';
box.append(check('Allow a different random-effects analysis model',false,v=>{fields.allowDifferent=v;inner.hidden=!v;refresh();}));
const inner=el('div','cn-sim-option-grid');inner.hidden=true;box.append(inner);
const note=el('p','cn-sim-note','Checked = estimated in lmer; unchecked = omitted from lmer. Excluding an intercept while retaining a slope fits a no-intercept random block.');inner.append(note);
const sourceHost=el('div','cn-sim-source-options');inner.append(sourceHost);
let specs=[], sourceSignature='';
function syncModelSources(cfg){
 let next,err=null;
 try{next=api.normalizedSources(cfg);}catch(e){next=[];err=e.message;}
 const sig=JSON.stringify({error:err,groups:next.map(s=>({id:s.id,effects:s.effects}))});
 if(sig===sourceSignature)return;
 sourceSignature=sig;specs=next;
 sourceHost.replaceChildren();
 if(err){sourceHost.append(el('p','cn-sim-note','Unable to list fitted random coefficients: '+err));}
 for(const src of specs){
  const group=el('fieldset','cn-sim-fieldset');group.append(el('legend','',src.id));
  for(const effect of src.effects){
   const key=src.id+'|'+effect;
   group.append(check(effect==='0'?'Random intercept':`Random ${effect.split('').join('×')} slope`,
    !fields.excluded[key],allowed=>{fields.excluded[key]=!allowed;refresh();}));
  }
  sourceHost.append(group);
 }
 if(typeof rebuildComparisons==='function')rebuildComparisons();
}
const saveRow=check('Keep fitted models in the saved RDS (can be large)',false,v=>{fields.saveFits=v;refresh();});
box.append(saveRow);
const inlineInMC=!!(main.id==='monte-carlo-section' && main.closest('.mm3'));
const optionsHost=inlineInMC ? main.querySelector('.cn33MCSettings') : (
 main.querySelector('.mcColumns > .mcLeft, .mcColumns > div:first-child') ||
 main.querySelector('.mcGrid > div:first-child') || main
);
const exampleHost=inlineInMC?optionsHost.querySelector('#cn33ExampleResults'):null;
if(exampleHost)optionsHost.insertBefore(box,exampleHost);
else optionsHost.append(box);
const sec=el('section','cn-sim-options cn-sim-seven');sec.id='cnModelComparison7';
sec.innerHTML= inlineInMC
 ? '<div class="cn33CompareTitle"><h3>Optional model comparisons</h3><span class="chip">Additional fits</span></div><p>Compare nested models on the same simulated datasets. These tests require additional model fits, separate from the Section 7 contrast tests. Removing a fixed main effect also removes its interactions.</p>'
 : '<h3>Optional model comparisons</h3><p>Compare nested models on the same simulated datasets. These require additional fits, separate from the Section 7 contrast tests. Fixed-effect comparisons remove terms hierarchically.</p>';
sec.append(check('Generate optional nested-model comparisons',false,v=>{fields.enableCompare=v;alternatives.hidden=!v;if(v){fields.saveFits=true;saveRow.querySelector('input').checked=true;}refresh();}));
const alternatives=el('div','cn-sim-option-grid');alternatives.hidden=true;sec.append(alternatives);
const checks=el('div','cn-sim-compare');alternatives.append(checks);
function rebuildComparisons(){
 const available=[...['A','B','C'].slice(0,currentCfg.f).map(f=>[f,'Exclude '+f+' and all its interactions']),...(currentCfg.f>1?[['all_interactions','Main effects only (exclude all interactions)']]:[]),...(currentCfg.f===3?[['three_way','Exclude the three-way interaction']]:[])];
 for(const x of specs){
  available.push(['random|'+x.id,'Remove entire random source '+x.id]);
  for(const e of x.effects)if(e!=='0')available.push(['randomterm|'+x.id+'|'+e,'Remove '+e+' slope from '+x.id]);
 }
 checks.replaceChildren();
 for(const [id,label] of available)checks.append(check(label,fields.comparisons.includes(id),on=>{
  fields.comparisons=on?[...new Set([...fields.comparisons,id])]:fields.comparisons.filter(x=>x!==id);refresh();
 }));
}
const choice=el('label','cn-sim-option','Comparison method: ');const sel=document.createElement('select');sel.innerHTML='<option value="lr">Likelihood-ratio test (LRT)</option><option value="kr">Kenward–Roger (fixed effects only)</option>';sel.addEventListener('change',()=>{fields.compareMethod=sel.value;refresh();});choice.append(sel);alternatives.append(choice);
alternatives.append(el('p','cn-sim-note','Random-source LRTs are exploratory: a zero variance lies on the parameter boundary. Standard chi-square p-values can be inaccurate; use a calibrated bootstrap for confirmatory conclusions. Kenward–Roger is available only when comparing fixed-effects models with the same covariance structure.'));
if(exampleHost)optionsHost.insertBefore(sec,exampleHost);
else if(inlineInMC)optionsHost.append(sec);
else optionsHost.append(sec);
// Update from the CURRENT design, not only the defaults when this script
// first runs. Generic pages use change events; 3F-3R updates variances on input.
// The model exclusions are retained when a parameter temporarily disappears.
document.addEventListener('change',event=>{
 if(!box.contains(event.target)&&!sec.contains(event.target))queueMicrotask(refresh);
});
document.addEventListener('input',event=>{
 if(event.target.closest('#rGroups'))queueMicrotask(refresh);
});
document.addEventListener('click',event=>{
 if(event.target.closest('#loadButton, #cn33LoadButton, #setMeasurement'))queueMicrotask(refresh);
});
refresh();
})();
