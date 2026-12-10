/* CrossNest v0.1 (29 Nov 2026) — one Step 6 presentation controller.
 * Move existing inputs rather than cloning them: this preserves every model
 * calculator's event handlers, IDs, stored state, and analytic algorithms.
 */
(function(){
  'use strict';
  const root=document.getElementById('cnStep6');
  if(!root)return;
  const engine=root.dataset.engine;
  const stage=root.querySelector(':scope > .pairedStage, :scope > .stage');
  if(!stage)return;
  const left=stage.querySelector(':scope > section.panel, :scope > .stageLeft > section.panel, :scope > .stageLeft.panel, :scope > .cn-design-left > section.panel');
  const right=stage.querySelector(':scope > .stageRight > section.panel, :scope > .stageRight.panel');
  if(!left||!right)return;
  stage.classList.add('cn6-stage');left.classList.add('cn6-left');right.classList.add('cn6-right');
  const $=id=>document.getElementById(id);
  const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
  function title(panel,named,withNumber){
    const head=Array.from(panel.children).find(el=>el.classList?.contains('sectiontop')||el.classList?.contains('top'));
    if(head){
      head.classList.add('cn6-heading');
      const h=head.querySelector('h2');
      if(h){h.textContent='';if(withNumber)h.appendChild(make('span','cn6-badge','6'));h.appendChild(document.createTextNode(named));}
      for(const chip of head.querySelectorAll('.chip,.tag')){
        if(chip.id)chip.classList.add('cn6-original-tag');
        else chip.remove();
      }
      if(!withNumber && !head.querySelector('.cn6-tag'))head.appendChild(make('span','cn6-tag','Calculated'));
    }
    return head;
  }
  const leftHead=title(left,'Power-analysis and sample-size settings',true);
  const rightHead=title(right,'Planned contrast outputs',false);
  if(!leftHead||!rightHead)return;
  // The selector and df comparison are injected by shared df-mode scripts (or
  // already exist in the 3×3 calculator). Keep these genuine controls intact.
  const dfArea=make('div','cn6-df-area');leftHead.insertAdjacentElement('afterend',dfArea);
  const dfSelect=left.querySelector('#cnDfMode');
  if(dfSelect){const wrap=dfSelect.closest('.cn-df-selector');if(wrap)dfArea.appendChild(wrap);}
  const dfDetails=$('cnDfComparison');if(dfDetails&&root.contains(dfDetails))dfArea.appendChild(dfDetails);
  // The 3×3 engine has a larger, always-open df inspector. Preserve it, but
  // present it through the same collapsed comparison control used in 2F×3R.
  if(engine==='special33'){
    const dfPanel=$('cn33DfPanel');
    if(dfPanel){
      const detail=make('details','cn6-df-comparison');
      detail.appendChild(make('summary','', 'Compare reduced-model and full-ANOVA df calculations'));
      detail.appendChild(dfPanel);dfArea.appendChild(detail);
    }
    const select=$('cnDfMode');
    if(select?.options?.length>=2){
      select.options[0].textContent='Reduced model (default) — omit inactive variance sources';
      select.options[1].textContent='Full ANOVA (PANGEA-style) — retain all mean squares';
    }
  }
  const main=make('div','cn6-main-fields');dfArea.insertAdjacentElement('afterend',main);
  const sizeSection=make('section','cn6-size-section');
  sizeSection.appendChild(make('h3','cn6-section-title','Proposed sample sizes'));
  const sizes=make('div','cn6-size-grid');sizeSection.appendChild(sizes);
  main.insertAdjacentElement('afterend',sizeSection);
  const actions=make('div','cn6-actions');sizeSection.insertAdjacentElement('afterend',actions);
  const explanation=make('p','cn6-explanation','Known-covariance power uses the assumed balanced design and variance–covariance parameters. Degrees of freedom can differ from fitted-model tests; validate your final design with the exported Monte Carlo R script.');
  actions.insertAdjacentElement('afterend',explanation);
  const save=make('div','cn6-save');explanation.insertAdjacentElement('afterend',save);
  const slot=(id,container,label)=>{
    const el=$(id);if(!el || !root.contains(el))return null;
    let field=el.parentElement;
    // Only relocate the direct field wrapper, not the enclosing form grid.
    if(field===left || field===main || field===sizes){field=make('div','cn6-field');el.before(field);field.appendChild(el);}
    field.classList.add('cn6-field');
    const lbl=field.querySelector('label[for="'+id+'"]');if(lbl && label)lbl.textContent=label;
    container.appendChild(field);return el;
  };
  const commonFields={
    generic:[['goal','Calculate'],['planContrast','Target test'],['alpha','Significance level α'],['targetPower','Desired power'],['mult2','Pairwise divisor k₂'],['mult4','Four-test divisor k₄']],
    special21:[['calcMode','Calculate'],['targetTest','Target test'],['alpha','Significance level α'],['desired','Desired power'],['divisor2','Pairwise divisor k₂'],['divisor4','Four-test divisor k₄'],['targetRule','Significance criterion for target']],
    special12:[['calcMode','Calculate'],['alpha','Significance level α'],['targetPower','Desired power'],['alphaDivisor','Pairwise divisor k₂'],['alphaDivisor4','Four-test divisor k₄']],
    special33:[['planGoal','Calculate'],['planContrast','Target test'],['planAlpha','Significance level α'],['planTarget','Desired power'],['planMultiplicity','Pairwise divisor k₂'],['planMultiplicity4','Four-test divisor k₄']]
  };
  const fixedDivisorIds={
    generic:[['mult2',2],['mult4',4]],
    special21:[['divisor2',2],['divisor4',4]],
    special12:[['alphaDivisor',2],['alphaDivisor4',4]],
    special33:[['planMultiplicity',2],['planMultiplicity4',4]]
  };
  const multiplicityIds=new Set((fixedDivisorIds[engine]||[]).map(x=>x[0]));
  for(const [id,label] of commonFields[engine]||[]){
    if(!multiplicityIds.has(id))slot(id,main,label);
  }
  // Values remain in the DOM only for compatibility with the separate
  // calculation engines. The user-facing design always uses α, α/2 and α/4.
  for(const [id,value] of fixedDivisorIds[engine]||[]){
    const el=slot(id,main);
    if(!el)continue;
    el.value=String(value);
    el.closest('.cn6-field').hidden=true;
  }
  if(engine==='special12'){
    // Only one fixed predictor: the target is necessarily A. This is an
    // explanatory disabled selector, not a second state variable.
    const field=make('div','cn6-field cn6-target-static');
    const label=make('label','', 'Target test');
    const control=make('select','');control.disabled=true;control.setAttribute('aria-label','Target test');
    control.appendChild(make('option','', 'A main effect'));
    field.append(label,control);main.insertBefore(field,main.children[1]||null);
  }
  if(engine==='generic'){
    const orig=$('plannedCounts');if(orig){orig.classList.add('cn6-size-grid');sizes.replaceWith(orig);}
  }else if(engine==='special21'){
    for(const [id,label] of [['unitCount','Participants (P)'],['trialsCount','Trials per observed cell, m'],['planB','Independent blocks, b']])slot(id,sizes,label);
  }else if(engine==='special12'){
    for(const [id,label] of [['nP','Participants (P)'],['nQ','Targets (Q)'],['nTrials','Trials per observed cell, m'],['nBlocks','Independent blocks, b']]){
      const el=$(id);if(el)slot(id,sizes,(id==='nP'||id==='nQ')?null:label);
    }
  }else{
    for(const [id,label] of [['planCountP',null],['planCountQ',null],['planCountR',null],['planCountM','Trials per observed cell, m']])slot(id,sizes,label);
    if(engine==='special33'){
      // Step 3 owns b. Step 6 offers a synchronized view of the very same count.
      const blockField=make('div','cn6-field');
      const blockLabel=make('label','', 'Independent blocks, b');blockLabel.htmlFor='planCountB';
      const blockInput=make('input');blockInput.id='planCountB';blockInput.type='number';
      blockInput.min='2';blockInput.max='25';blockInput.step='1';
      blockInput.value=$('replicationCount')?.value||'2';
      blockField.append(blockLabel,blockInput);sizes.appendChild(blockField);
      blockInput.addEventListener('input',()=>{
        const canonical=$('replicationCount');if(!canonical)return;
        if(!Number.isFinite(blockInput.valueAsNumber)||blockInput.valueAsNumber<2||blockInput.valueAsNumber>25)return;
        canonical.value=String(Math.round(blockInput.valueAsNumber));
        canonical.dispatchEvent(new Event('input',{bubbles:true}));
      });
    }
  }
  const byEngine={
    generic:{button:'solvePower',status:'solveOutput',copy:'copySummary',saveStatus:'saveStatus',details:'loadText'},
    special12:{button:'cn12Calculate',status:'cn12Solver',copy:'copySummary',saveStatus:'copySummaryStatus',details:'savedDesignDetails'},
    special21:{button:'calculateBtn',status:'solverMessage',copy:'copySummary',saveStatus:'copySummaryStatus',details:'savedText'},
    special33:{button:'cn33Calculate',status:'cn33Solver',copy:'copyDesign',saveStatus:'copyStatus',details:'cn33SavedDesign'}
  }[engine];
  const primary=$(byEngine.button);if(primary){primary.classList.add('cn6-primary');actions.appendChild(primary);}
  const status=$(byEngine.status);if(status){status.classList.add('cn6-status');actions.appendChild(status);}
  if($(byEngine.copy)){const b=$(byEngine.copy);b.classList.add('cn6-secondary');save.appendChild(b);}
  if($(byEngine.saveStatus))save.appendChild($(byEngine.saveStatus));
  const details=$(byEngine.details)?.closest('details');
  if(details){
    save.insertAdjacentElement('afterend',details);
    const summary=details.querySelector('summary');
    if(summary)summary.textContent='Load saved design · paste an earlier CrossNest summary';
  }
  // Source engines may retain a heading after their inputs have been moved.
  // The shared section already renders this heading once above the inputs.
  for(const h of [...left.children]){
    if(/^H[2-5]$/.test(h.tagName)&&/^Proposed sample sizes$/i.test(h.textContent.trim()))h.remove();
  }
  // Replication is an experimental-design operation, not a permanent sample
  // size input. Only reveal b for independent replications, in every engine.
  function syncBlocks(){
    const active=engine==='special21'
      ?!!document.querySelector('#cnAllocationControl input[name="operation"]:checked, input[name="operation"]:checked')?.value?.startsWith('replicate')
      :(engine==='special12'||engine==='special33')
        ?!!document.querySelector('#cnAllocationModes input[name="operation"]:checked')?.value?.startsWith('replicate')
        :false;
    if(engine==='special33'){
      const el=$('planCountB'),field=el?.closest('.cn6-field');
      if(field)field.hidden=!active;
      if(el){el.disabled=!active;el.value=$('replicationCount')?.value||'2';}
    }
    if(engine==='special21'){
      const field=$('planB')?.closest('.cn6-field');
      if(field){field.hidden=!active;field.querySelector('input').disabled=!active;}
      if(active && $('planB')){$('planB').value=$('replicationCount')?.value||2;}
    }else if(engine==='special12'){
      const field=$('nBlocks')?.closest('.cn6-field');
      if(field){field.hidden=!active;field.querySelector('input').disabled=!active;}
      if(active && $('nBlocks')){$('nBlocks').value=$('replicationCount')?.value||2;}
    }
  }
  if(engine==='special21'){
    // Keep the Section 6 count editable and synchronized with Step 3.
    $('planB')?.addEventListener('input',event=>{
      const rep=$('replicationCount');if(!rep)return;
      const n=Math.max(2,Math.round(Number(event.target.value)||2));
      event.target.value=String(n);rep.value=String(n);
      rep.dispatchEvent(new Event('input',{bubbles:true}));
    });
  }
  if(engine==='special12'){
    // The special 1F×2R engine already has a two-way input listener for
    // nBlocks and replicationCount. Keep that genuine input editable.
    $('nBlocks')?.removeAttribute('readonly');
  }
  if(engine==='special12'||engine==='special21'||engine==='special33'){
    document.addEventListener('change',event=>{
      if(event.target.matches('input[name="operation"],input[name="family"]'))queueMicrotask(syncBlocks);
    });
    $('replicationCount')?.addEventListener('input',()=>queueMicrotask(syncBlocks));
    for(const id of ['loadSummary','loadSavedDesign', 'cn33LoadButton'])$(id)?.addEventListener('click',()=>requestAnimationFrame(syncBlocks));
    syncBlocks();
  }
  // Place the main comparison controls under their shared heading.
  const cmp=$('cnDfComparison');if(cmp && root.contains(cmp))dfArea.appendChild(cmp);
  // Default common result overview (read-only). The engine retains ownership
  // of the result table, contrast selection, and all numeric power estimates.
  const overview=make('div','cn6-overview');
  const target=make('strong','cn6-overview-target');
  const note=make('span','cn6-overview-note');
  overview.append(target,note);rightHead.insertAdjacentElement('afterend',overview);
  // Move the workload card below the target overview, on ALL engines.
  const workload=$('cnObservationSummary');if(workload && root.contains(workload))overview.insertAdjacentElement('afterend',workload);
  const nativeSelectors={
    generic:['.summaryItem'],special12:['.resultFlag','.summaryGrid'],
    special21:['#targetSummary','#alphaPowers'],special33:['.resultOverview']
  }[engine]||[];
  for(const selector of nativeSelectors){
    const el=right.querySelector(selector);if(el)el.classList.add('cn6-engine-summary');
  }
  // The specialist 1F×2R and 2F×1R engines did not expose result filters.
  // Give them the same lightweight contrast filters as the generic calculators.
  if(engine==='special12'||engine==='special21'){
    const all=engine==='special21'?7:1;
    const bar=make('div','resultFilters cn6-extra-filters');
    const groups=[['all','All '+all],['factorial','Factorial'+(all===7?' (3)':'')],...(all===7?[['simple','Simple effects (4)']]:[])];
    let active='all';
    for(const [kind,text] of groups){
      const button=make('button',kind==='all'?'active':'',text);
      button.type='button';button.dataset.filter=kind;button.setAttribute('aria-pressed',String(kind==='all'));
      button.addEventListener('click',()=>{active=kind;applyFilter();});bar.appendChild(button);
    }
    const table=right.querySelector('table');
    if(table){table.parentElement.insertAdjacentElement('beforebegin',bar);}
    function applyFilter(){
      bar.querySelectorAll('button').forEach(b=>{const selected=b.dataset.filter===active;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});
      const rows=[...right.querySelectorAll('table tbody tr:not(.cn6-group-row):not(.resultGroup)')];
      rows.forEach((tr,i)=>{tr.hidden=active!=='all'&&(active==='factorial'?i>=3:i<3);});
    }
    // A source-engine update can recreate the result rows. Reapply the visual
    // filter without changing any calculated results.
    const tbody=right.querySelector('table tbody');
    if(tbody && window.MutationObserver){new MutationObserver(applyFilter).observe(tbody,{childList:true});}
  }
  // One terminology contract. Both multiplicity divisors are fixed at 2 and 4.
  const resultsTable=right.querySelector('table');
  function normalizeTable(){
    if(!resultsTable)return;
    const columns=[...resultsTable.querySelectorAll('thead th')];
    const standard=['Contrast','Expected δ','SE','df','Power α','Power α/2','Power α/4'];
    if(columns.length===7){columns.forEach((c,i)=>c.textContent=standard[i]);}
    if(engine==='special12' && columns.length===5){
      ['Contrast','SE','df','Power α','Power α/2'].forEach((x,i)=>columns[i].textContent=x);
    }
    if(engine==='special12'){
      resultsTable.querySelectorAll('tbody tr td:first-child strong').forEach(c=>{
        if(c.textContent.trim()==='A+ − A−')c.textContent='A main effect';
      });
    }
  }
  normalizeTable();
  // Engines replace their result rows during design changes. Keep the
  // presentation labels synchronized without altering numeric calculations.
  const resultBody=resultsTable?.querySelector('tbody');
  if(resultBody && engine==='special12' && window.MutationObserver){
    new MutationObserver(normalizeTable).observe(resultBody,{childList:true});
  }
  const names={generic:'planContrast',special21:'targetTest',special12:null,special33:'planContrast'};
  const goals={generic:'goal',special21:'calcMode',special12:'calcMode',special33:'planGoal'};
  const alphaIds={generic:'alpha',special21:'alpha',special12:'alpha',special33:'planAlpha'};
  const targets={generic:'targetPower',special21:'desired',special12:'targetPower',special33:'planTarget'};
  const labelForContrast=()=>{
    if(engine==='special12')return 'A main effect';
    if(engine==='generic')return $('selectedTest')?.textContent?.trim()||$('planContrast')?.selectedOptions?.[0]?.textContent?.trim()||'Selected target';
    if(engine==='special33')return $('resultTargetLabel')?.textContent?.trim()||$('planContrast')?.selectedOptions?.[0]?.textContent?.trim()||'Selected target';
    return $('targetTest')?.selectedOptions?.[0]?.textContent?.trim()||'Selected target';
  };
  const goalText=()=>{
    const el=$(goals[engine]);return el?.selectedOptions?.[0]?.textContent?.trim()||'Statistical power';
  };
  const goalKey=()=>{
    const value=$(goals[engine])?.value||'power';
    if(value==='power'||value==='Statistical power')return 'power';
    if(value==='units'||value==='p'||value==='q'||value.includes('P units')||value.includes('Q units')||value.includes('R units'))return 'units';
    if(value==='trials'||value.includes('trials'))return 'trials';return 'effect';
  };
  function refresh(){
    target.textContent=labelForContrast();
    const desired=Number($(targets[engine])?.value),alpha=Number($(alphaIds[engine])?.value);
    const pct=Number.isFinite(desired)?Math.round(desired*100)+'%':'—';
    note.textContent='Goal: '+goalText()+' · target '+pct+' · α = '+(Number.isFinite(alpha)?alpha:'—');
    // The result is being calculated from current settings, not from a fixed
    // text copied into the new summary.
    const toDim=[...main.querySelectorAll('.cn6-field'),...sizes.querySelectorAll('.cn6-field')];
    toDim.forEach(field=>field.classList.remove('cn6-target-input'));
    const choice=$(goals[engine])?.value||'power';
    let targetId=null;
    if(goalKey()==='power')targetId=targets[engine];
    else if(goalKey()==='trials')targetId={generic:'countm',special21:'trialsCount',special12:'nTrials',special33:'planCountM'}[engine];
    else if(goalKey()==='units'){
      if(engine==='generic')targetId='countP';
      else if(engine==='special21')targetId='unitCount';
      else if(engine==='special12')targetId=choice==='q'?'nQ':'nP';
      else targetId=choice.includes('Q units')?'planCountQ':choice.includes('R units')?'planCountR':'planCountP';
    }
    if(targetId && $(targetId))$(targetId).closest('.cn6-field, .inputWrap')?.classList.add('cn6-target-input');
  }
  root.addEventListener('change',()=>{queueMicrotask(refresh);if(engine==='special12'||engine==='special21'||engine==='special33')queueMicrotask(syncBlocks);});
  root.addEventListener('input',()=>queueMicrotask(refresh));
  // Saved designs and dynamic planned-count fields are updated by the engines.
  for(const id of ['loadButton','loadSummary','loadSavedDesign','cn33LoadButton']){
    $(id)?.addEventListener('click',()=>requestAnimationFrame(refresh));
  }
  refresh();
  window.CrossNestStep6UI={refresh};
})();
