/* CrossNest v0.1 · Consistent actions and goal-responsive primary button on all nine calculators. */
(function () {
  'use strict';
  const schemes = [
    {
      select: 'calcMode', button: 'calculateBtn', // 2 fixed × 1 random
      names: {power:'Calculate power', units:'Find required units', trials:'Find required trials', effect:'Find minimum detectable contrast'}
    },
    {
      select: 'calcMode', button: 'cn12Calculate', // 1 fixed × 2 random
      names: {power:'Calculate power', p:'Find required P units', q:'Find required Q units', trials:'Find required trials', effect:'Find minimum detectable difference'}
    },
    {
      select: 'planGoal', button: 'cn33Calculate', // 3 fixed × 3 random
      names: {
        'Statistical power':'Calculate power',
        'Required P units':'Find required P units',
        'Required Q units':'Find required Q units',
        'Required R units':'Find required R units',
        'Required trials':'Find required trials',
        'Minimum detectable contrast':'Find minimum detectable contrast'
      }
    },
    {
      select: 'goal', button: 'solvePower', // Shared page: other six designs
      names: {power:'Calculate power', units:'Find required P units', trials:'Find required trials', effect:'Find minimum detectable contrast'}
    }
  ];
  const found = schemes.find(x => document.getElementById(x.select) && document.getElementById(x.button));
  if (!found) return;
  const select = document.getElementById(found.select);
  const primary = document.getElementById(found.button);
  const update = () => {
    const selected = select.value;
    primary.textContent = found.names[selected] || 'Calculate selected goal';
    primary.title = primary.textContent;
  };
  primary.classList.add('cn-primary-action');
  update();
  select.addEventListener('change', update);
  select.addEventListener('input', update);
  // Saved-design restoration updates the selected goal programmatically.
  for (const id of ['loadButton','loadSavedDesign','loadSummary','cn33LoadButton']) {
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', () => queueMicrotask(update));
  }
  for (const id of ['copySummary','copyDesign','loadButton','loadSavedDesign','loadSummary','cn33LoadButton','copyMc','mcCopyCode','resetMc','resetMcSizes','mcResetCounts']) {
    const b = document.getElementById(id);
    if (b && b !== primary) b.classList.add('cn-secondary-action');
  }
})();
