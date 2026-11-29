/* Section 7 optional cross-platform parallel Monte Carlo switch, all pages. */
(function(){'use strict';
const a=window.CrossNestReadable;
const box=document.querySelector('.cn-script-mode');
const textarea=document.getElementById('mcCode')||document.getElementById('mcRPreview');
if(!a||!box||!textarea)return;
const outer=document.createElement('div');outer.className='cn-parallel-controls';
outer.innerHTML=`<label class="cn-parallel-check" for="cnParallelEnabled"><input id="cnParallelEnabled" type="checkbox"> <span>Run Monte Carlo simulations in parallel</span></label>
<div class="cn-parallel-row"><label for="cnParallelWorkers">R workers</label><input id="cnParallelWorkers" type="number" min="1" max="256" step="1" placeholder="Auto" disabled><span id="cnParallelHelp" class="cn-parallel-help">Uses <code>parallel::detectCores()</code>; automatically leaves one physical core free (up to 8 workers). Windows, macOS and Linux supported.</span></div>`;
box.insertAdjacentElement('afterend',outer);
const check=outer.querySelector('#cnParallelEnabled'),workers=outer.querySelector('#cnParallelWorkers');
function update(){
  workers.disabled=!check.checked;outer.classList.toggle('is-off',!check.checked);
  a.parallelSettings={enabled:check.checked, workers:check.checked&&workers.value.trim()?Number(workers.value):null};
  const getter=['__crossnestGeneric','__crossnest12','__crossnest21','__crossnest33Power']
    .map(k=>window[k]).find(v=>typeof v?.powerConfig==='function');
  const cfg=getter?.powerConfig(true)||a.lastCfg;
  if(!cfg)return;
  let ids=a.lastRequested?.length?a.lastRequested:[('ABC'.slice(0,cfg.f))];
  const scope=document.getElementById('mcScope');
  if(scope?.value==='all') ids=a.allContrasts(cfg.f);
  else if(scope?.value==='factorial')ids=a.allContrasts(cfg.f).filter(s=>!s.includes('|'));
  else if(scope?.value==='selected'){
    const raw=document.getElementById('planContrast')?.value||document.getElementById('mcTarget')?.value||document.getElementById('targetTest')?.value;
    const mapped=({A_Bplus:'A|B+',A_Bminus:'A|B−',B_Aplus:'B|A+',B_Aminus:'B|A−'})[raw]||raw;
    if(a.allContrasts(cfg.f).includes(mapped))ids=[mapped];
  }
  try{textarea.value=a.exportSimr(cfg,ids);textarea.dispatchEvent(new Event('input',{bubbles:true}));}
  catch(e){textarea.value='# Cannot generate simulation: '+e.message+'\n';textarea.dispatchEvent(new Event('input',{bubbles:true}));}
}
check.addEventListener('change',update);workers.addEventListener('input',update);
outer.classList.add('is-off');
})();
