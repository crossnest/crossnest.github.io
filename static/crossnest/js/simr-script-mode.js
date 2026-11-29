/* CrossNest v0.1 (2026-11-27): Simplified vs Full R script selector on all nine pages. */
(function(){'use strict';
const api=window.CrossNestReadable;
if(!api)return;
const code=document.getElementById('mcCode')||document.getElementById('mcRPreview');
if(!code)return;
const section=code.closest('#monteCarlo, #monte-carlo-section, .mcSection')||code.parentElement;
const heading=Array.from(section.querySelectorAll('h2,h3')).find(x=>/R (simulation )?code|R code/i.test(x.textContent));
const top=heading?.closest('.top,.sectiontop,.cn-step7-code-heading')||code.parentElement;
const outer=document.createElement('div');outer.className='cn-script-mode';
outer.innerHTML='<label for="cnScriptMode">R script version</label><select id="cnScriptMode" aria-label="R script version"><option value="simple">Simplified · highest-order effect</option><option value="full">Full · all contrasts + diagnostics</option></select><p id="cnScriptModeNote" class="cn-script-mode-note"></p>';
if(top.parentNode)top.parentNode.insertBefore(outer,top.nextSibling);else code.parentNode.insertBefore(outer,code);
const select=outer.querySelector('select'),note=outer.querySelector('p');
const scope=document.getElementById('mcScope');
const scopeLabel=scope?document.querySelector('label[for="mcScope"]'):null;
const scopeOriginalLabel=scopeLabel?.textContent||'Contrasts';
function getCfg(){for(const key of ['__crossnestGeneric','__crossnest12','__crossnest21','__crossnest33Power'])if(window[key]?.powerConfig)return window[key].powerConfig(true);return api.lastCfg;}
function ids(cfg){return api.mode==='full'?api.allContrasts(cfg.f):['ABC'.slice(0,cfg.f)];}
function updateText(){
 const cfg=getCfg();
 if(!cfg)return;
 try{code.value=api.exportSimr(cfg,ids(cfg));}
 catch(e){code.value='# Cannot generate simulation: '+e.message+'\n';}
}
function apply(){
 api.mode=select.value;
 if(scope){scope.value='all';scope.dispatchEvent(new Event('change',{bubbles:false}));}
 note.textContent='';note.hidden=true;
 updateText();
}
select.addEventListener('change',apply);
apply();
})();
