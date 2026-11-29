/* CrossNest v0.1 / 29 November 2026
 * Shared Monte Carlo presentation; existing mathematical engines are retained.
 * Simplified exports always target the highest-order interaction.
 * Full exports always contain all supported factorial and simple contrasts.
 */
(function(){'use strict';
const section=document.querySelector('.cn-step7');
const api=window.CrossNestReadable;
if(!section||!api)return;
const $=id=>document.getElementById(id);
const engine=section.dataset.engine;
const code=$('mcCode')||$('mcRPreview');
const alphaSource=$('planAlpha')||$('alpha');
const alphaLabel=$('cnMCAlpha');
const ciField=$('mcCi')||$('mcCI');
let synchronizingAlpha=false;
const scope=$('mcScope');
const scriptMode=$('cnScriptMode');
const repValue=()=>{
 const sel=document.querySelector('input[name="operation"]:checked');
 const value=sel?.value||window.__crossnestGeneric?.getState?.()?.operation||window.__mm3UX?.getState?.()?.operation||window.__cn21UX?.state?.()?.operation||'complete';
 return ['replicate','replicate-cb','repcb','rep'].includes(value);
};
// All engines use their Section 6 alpha in the R simulation model.
function alpha(){const a=Number(alphaSource?.value);return Number.isFinite(a)&&a>0&&a<1?a:0.05;}
function synchronizeConfidence(a){
 // Special 1F×2R and 2F×1R store confidence as a proportion; all other
 // engines store the same confidence level as a percentage.
 if(!ciField)return;
 const percentFormat=engine==='generic'||engine==='special33';
 const required=String(Number(((percentFormat?100:1)*(1-a)).toPrecision(12)));
 if(ciField.value!==required){
  ciField.value=required;
  // Keep the specialized engines' saved state in step with their field.
  // Dispatching change is safe: this function makes no change if already synced.
  ciField.dispatchEvent(new Event('change',{bubbles:false}));
 }
}
function normalize(){
 const a=alpha();
 if(alphaLabel && document.activeElement!==alphaLabel)alphaLabel.value=String(a);
 synchronizeConfidence(a);
 if(scope && scope.value!=='all')scope.value='all';
 const active=repValue();
 const suffix=$('cnStep7RepeatSuffix');if(suffix)suffix.hidden=!active;
 const blockFields=[...section.querySelectorAll('.cn-step7-block')];
 if(engine==='generic'){
  const input=section.querySelector('[data-mccount="b"]');
  if(input){const wrap=input.closest('.inputWrap')||input.parentElement;wrap.classList.add('cn-step7-block');blockFields.push(wrap);}
 }
 for(const field of blockFields){field.classList.toggle('cn-step7-inactive',!active);field.hidden=!active;
  const input=field.querySelector('input');if(input)input.disabled=!active;
 }
}
// Step 7's editable alpha updates the actual Section 6 control so both the
// fitted-model exporter and the analytic plan use the same significance level.
function changeFromMonteCarlo(){
 if(!alphaLabel||!alphaSource||synchronizingAlpha)return;
 const proposed=Number(alphaLabel.value);
 if(alphaLabel.value.trim()===''||!Number.isFinite(proposed)||!(proposed>0&&proposed<=0.5))return;
 if(proposed===alpha())return;
 synchronizingAlpha=true;
 alphaSource.value=String(proposed);
 alphaSource.dispatchEvent(new Event('input',{bubbles:true}));
 alphaSource.dispatchEvent(new Event('change',{bubbles:true}));
 synchronizingAlpha=false;
 normalize();refreshCode();
}
if(alphaLabel){
 alphaLabel.addEventListener('input',changeFromMonteCarlo);
 alphaLabel.addEventListener('change',()=>{
  changeFromMonteCarlo();
  const proposed=Number(alphaLabel.value);
  if(alphaLabel.value.trim()===''||!(proposed>0&&proposed<=0.5))alphaLabel.value=String(alpha());
 });
}
// Wrap the existing exporter so any engine-triggered refresh cannot revert
// Full mode to the selected contrast or Simplified mode to a lower-order test.
if(typeof api.exportSimr==='function' && !api.__step7Unified){
 const original=api.exportSimr;
 const wrapped=function(cfg, requested){
  const ids=api.mode==='full'?api.allContrasts(cfg.f):['ABC'.slice(0,cfg.f)];
  return original.call(api,{...cfg,alpha:alpha(),ci:1-alpha(),method:'sa'},ids);
 };
 api.exportSimr=wrapped;
 if(window.CrossNestPower)window.CrossNestPower.exportSimr=wrapped;
 api.__step7Unified=true;
}
function cfg(){for(const key of ['__crossnestGeneric','__crossnest12','__crossnest21','__crossnest33Power']){
 const g=window[key];if(g&&typeof g.powerConfig==='function')try{return g.powerConfig(true);}catch(e){}
 }return api.lastCfg;}
function refreshCode(){normalize();const c=cfg();if(!c||!code||typeof api.exportSimr!=='function')return;
 try{code.value=api.exportSimr(c);code.dispatchEvent(new Event('input',{bubbles:true}));}catch(err){code.value='# Cannot generate R script: '+err.message;}
}
// Regular page renderers may replace the generic count grid after a design
// or saved-settings change; sync after that update has completed.
function afterRender(){setTimeout(()=>{normalize();refreshCode();},0);}
for(const type of ['change','input'])document.addEventListener(type,e=>{
 const node=e.target;
 if(!node||!node.closest||node===code)return;
 if(node===scriptMode||node===scope||node===alphaSource||node.name==='operation'||node.id==='replicationCount'||node.id==='planGoal'||node.id==='calcMode'||node.id==='cn33LoadButton'||node.id==='loadButton'||node.id==='loadSavedDesign'||node.id==='loadSummary'||node.id==='mcResetCounts'||node.id==='resetMcSizes'||node.id==='resetMc'||node.closest('.cn-step7')||node.closest('#monte-carlo-section'))afterRender();
},true);
if(scriptMode)scriptMode.addEventListener('change',afterRender);
const reset=$('mcResetCounts')||$('resetMcSizes')||$('resetMc');if(reset)reset.addEventListener('click',afterRender);
for(const id of ['cn33LoadButton','loadButton','loadSavedDesign','loadSummary','cn33Calculate','calculateBtn','solvePower']){const e=$(id);if(e)e.addEventListener('click',afterRender);}
// Generic calculators rebuild their count inputs when other sections change.
// Reapply conditional block visibility to every rebuilt grid.
const dynamicCounts=$('mcCounts');
if(dynamicCounts){new MutationObserver(()=>normalize()).observe(dynamicCounts,{childList:true});}
// A single standard copy action remains; the ZIP downloader is not loaded.
normalize();afterRender();
})();
