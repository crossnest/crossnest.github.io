/* CrossNest v0.1 — df approach selector for all nine calculator pages. */
(function(){'use strict';
 const heading=[...document.querySelectorAll('section h2')].find(h=>
   /^\s*6\s*/.test(h.textContent||'') && /plan|power.analysis|analysis/i.test(h.textContent||''));
 if(!heading || document.getElementById('cnDfMode'))return;
 const section=heading.closest('section');
 if(!section)return;
 const box=document.createElement('div');
 box.className='cn-df-selector';
 box.innerHTML=`<label class="cn-df-label" for="cnDfMode">Degrees of freedom: treatment of zero random-effect variances</label>
 <select id="cnDfMode" aria-describedby="cnDfExplanation">
  <option value="reduced">Reduced model (default) — omit inactive variance sources</option>
  <option value="full">Full ANOVA (PANGEA-style) — retain all mean squares</option>
 </select>
 <p id="cnDfExplanation" class="cn-df-explanation"></p>`;
 const headingContainer=heading.parentElement;
 headingContainer.insertAdjacentElement('afterend',box);
 const select=box.querySelector('select'),info=box.querySelector('p');
 const descriptions={
  reduced:'Reduced-source EMS approximation for a model that does not estimate zero-variance components. Intended to be closer to the exported fitted-model analysis; its df can still differ from lmerTest.',
  full:'Original full-ANOVA expected-mean-square Satterthwaite df, comparable to PANGEA. Zero components remain in the planned ANOVA variance estimator.'
 };
 const updateText=()=>{info.textContent=descriptions[select.value]||descriptions.reduced;};
 updateText();
 const refresh=()=>{
  if(window.__crossnestGeneric?.update){window.__crossnestGeneric.update();return;}
  // The three specialized calculators use their own rendering functions.
  const id=document.getElementById('crossnest-2x1')?'alpha':
       document.getElementById('crossnest-1x2')?'nTrials':
       document.getElementById('main-content')?'planContrast':null;
  const el=id && document.getElementById(id);
  if(el)el.dispatchEvent(new Event(id==='planContrast'?'input':'change',{bubbles:true}));
 };
 select.addEventListener('change',()=>{updateText();refresh();});
 window.CrossNestDfMode={get:()=>select.value,
  set:(v,rerender=true)=>{select.value=v==='full'?'full':'reduced';updateText();if(rerender)refresh();}};
})();
