/* CrossNest v0.1: one schematic presentation layer for all nine calculators.
   The engines keep their own structure matrices and treatment incidence. */
(function (g) {
  'use strict';
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const familyFor = (r, family) => {
    if (r===1) return 'Random units (P)';
    if (r===2) {
      if (['PQ','crossed','D1'].includes(family)) return 'Fully crossed (P × Q)';
      if (['P:Q','pinq'].includes(family)) return 'P nested in Q';
      if (['Q:P','qinp'].includes(family)) return 'Q nested in P';
      return 'Random-factor combinations';
    }
    return ({D1:'Fully crossed (P × Q × R)',D2:'P nested in Q, crossed with R',D3:'P × Q crossed within R',D4:'R nested in P × Q',D5:'Fully nested (P in Q in R)'})[family] || 'Random-factor combinations';
  };
  const familyNote = (r,family) => {
    if (r===1) return 'Each box represents one P unit. No additional measurement-level random factor is implied.';
    if (r===2) {
      if (['PQ','crossed','D1'].includes(family)) return 'Every illustrated P × Q pair is observed before applying fixed-predictor restrictions.';
      if (['P:Q','pinq'].includes(family)) return 'Each P unit belongs to one Q unit; P units are not shared between Q units.';
      if (['Q:P','qinp'].includes(family)) return 'Each Q unit belongs to one P unit; Q units are not shared between P units.';
      return '';
    }
    return ({D1:'Each P unit is crossed with every Q × R combination.',D2:'P is nested within Q; R is crossed with these units.',D3:'P and Q are crossed within R, but are not shared across R units.',D4:'Each P × Q pair contains distinct R units.',D5:'P is nested within Q, and Q is nested within R.'})[family] || '';
  };
  function sync(rootOrSelector, options={}) {
    const root = typeof rootOrSelector==='string'?document.querySelector(rootOrSelector):rootOrSelector;
    if (!root) return;
    const r=Number(root.dataset.rssR||options.r||1);
    const overlay=options.overlay||'none';
    const family=options.family|| (r===1?'P':r===2?'PQ':'D1');
    const note=root.querySelector('[data-rss-note]');
    const legend=root.querySelector('[data-rss-legend]');
    // The shared note replaces four conflicting engine-specific explanations.
    const lead=familyNote(r,family);
    const operation=options.isRotation?' The colored cells illustrate treatment rotation across random units.':options.isRep?' Additional blocks use independently sampled random units.':'';
    const selection=overlay==='none'?' Select a fixed predictor to see its levels.':' Green indicates both levels within a unit; blue indicates + only and orange indicates − only.';
    const neutral=r===1?' Blue cells are observed P units.':' Grey cells indicate combinations not observed in the displayed structure.';
    if (note) note.textContent=`${lead} The diagram uses illustrative units, not your planned sample sizes.${neutral}${operation}${selection}`;
    if (legend) {
      const entries=overlay==='none'?[['observed','Observed'],['absent','Not observed']]:[['both','Both levels (+/−)'],['plus','+ only'],['minus','− only'],['absent','Not observed']];
      legend.innerHTML=entries.map(([cls,label])=>`<span><i class="cn-rss-swatch ${cls}"></i>${esc(label)}</span>`).join('');
    }
    // Normalize the family title across engines; keep 'Block N' prefixes when repeated.
    const familyTitle=familyFor(r,family);
    root.querySelectorAll('.schemCard > h3,.schematicCard > h3').forEach(el=>{
      const old=el.textContent||'';
      const match=old.match(/^Block\s+\d+\s*[·:]\s*/i);
      el.textContent=(match?match[0]:'')+familyTitle;
    });
    // Engine-specific diagram descriptions are retained in the DOM for compatibility
    // but the same short explanation is shown on all pages for a given structure.
    root.querySelectorAll('.schemCard > p.tiny,.schematicCard > p.small,.schematicCard > p:not([class])').forEach(el=>{
      // Preserve additional technical details in titles rather than showing duplicate paragraphs.
      if (!el.dataset.rssOld) el.dataset.rssOld=el.textContent||'';
      // Information is consolidated in the common note above the diagram.
      el.hidden=true;
    });
  }
  g.CrossNestRSS={sync,familyFor,familyNote};
})(window);
