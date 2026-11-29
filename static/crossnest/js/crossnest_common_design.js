/* CrossNest v0.1: UI building blocks shared across all nine calculators.
 * Presentation only; statistical models and data-generation logic live in the engines.
 * Load before the calculator engine scripts. No global event-loop or framework dependency.
 */
(function (global) {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g,
    c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const factors = n => 'ABC'.slice(0, n).split('');
  const axes = n => 'PQR'.slice(0, n).split('');
  const badgeText = (code, axisNames) => [...String(code)].map((v, i) => `${axisNames[i]}: ${v}`);
  const badgeHtml = (code, axisNames, cssClass='cn-step2-nc', nestedClass='cn-step2-nested') =>
    badgeText(code, axisNames).map((value, i) =>
      `<span class="${escape(cssClass)}${String(code)[i]==='N'?' '+escape(nestedClass):''}">${escape(value)}</span>`).join('');

  // The same overlay-tab labels and active/ARIA state on all engines.
  function syncOverlayButtons(container, mode, factorNames={}, selector='[data-overlay]', attribute='overlay') {
    if (!container) return;
    container.querySelectorAll(selector).forEach(button => {
      const key = button.dataset[attribute];
      if (key !== undefined) {
        button.classList.toggle('active', key===mode);
        button.setAttribute('aria-selected', String(key===mode));
        if (key==='none') button.textContent='No fixed predictor';
        else if (Object.prototype.hasOwnProperty.call(factorNames,key))
          button.textContent=key+' · '+factorNames[key];
      }
    });
  }

  // Shared selector tab state (Lines/Bars, Means/Effects, etc.).
  function syncTabButtons(container, selector, selected, datasetKey) {
    if (!container) return;
    container.querySelectorAll(selector).forEach(button => {
      const active=button.dataset[datasetKey]===selected;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected',String(active));
    });
  }

  // Generic engines dynamically generate their tabs; specialist engines already
  // have the tab DOM and use syncOverlayButtons() above.
  function renderOverlayButtons(container, mode, factorNames, onSelect) {
    const keys=['none', ...Object.keys(factorNames)];
    container.innerHTML=keys.map(key=>
      `<button type="button" class="tab" data-overlay="${escape(key)}"></button>`).join('');
    syncOverlayButtons(container,mode,factorNames);
    container.querySelectorAll('[data-overlay]').forEach(button=>
      button.addEventListener('click',()=>onSelect(button.dataset.overlay)));
  }

  function initStep1Banner() {
    const section=document.querySelector('section.cn-step1');
    const banner=document.getElementById('cnStep1SharedBanner');
    if (!section||!banner)return;
    const count=section.classList.contains('cn-step1-1r')?1:
      section.classList.contains('cn-step1-2r')?2:3;
    const module=global.CrossNestRandomUI?.[count];
    if (!module) throw Error('Missing CrossNest '+count+'R UI module');
    const names=()=>Object.fromEntries('PQR'.split('').map(letter=>{
      const field=section.querySelector('.cn-step1-name-field input[id$="'+letter+'"], .cn-step1-name-field input[id="randomName"]');
      return [letter, field?.value?.trim()||letter];
    }));
    const refresh=()=>{
      const code=section.querySelector('.cn-step1-choices input[type="radio"]:checked')?.value;
      banner.textContent=module.describe(code,names());
    };
    section.addEventListener('change',refresh);
    section.addEventListener('input',refresh);
    refresh();
  }

  global.CrossNestCommonDesign=Object.freeze({escape,factors,axes,badgeText,badgeHtml,
    syncOverlayButtons,renderOverlayButtons,syncTabButtons,initStep1Banner});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initStep1Banner);
  else initStep1Banner();
})(window);
