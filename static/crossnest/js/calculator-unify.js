/* CrossNest shared presentation-only behavior, 29 November 2026.
 * Use this module for common UX. Do NOT change statistical model state.
 */
(function(){'use strict';
 const page=document.querySelector('main.cng,main.cn12,main.cn21,main.mm3');if(!page)return;
 const $=id=>document.getElementById(id);
 const controls=[
  {goal:'calcMode',mapping:{power:['desired'],units:['unitCount'],trials:['trialsCount'],effect:[]}},
  {goal:'calcMode',mapping:{power:['targetPower'],p:['nP'],q:['nQ'],trials:['nTrials'],effect:[]}},
  {goal:'planGoal',mapping:{'Statistical power':['planTarget'],'Required P units':['planCountP'],'Required Q units':['planCountQ'],'Required R units':['planCountR'],'Required trials':['planCountM'],'Minimum detectable contrast':[]}},
  {goal:'goal',mapping:{power:['targetPower'],units:['countP'],trials:['countm'],effect:[]}}
 ];
 const selected=page.classList.contains('cn21')?controls[0]:page.classList.contains('cn12')?controls[1]:page.classList.contains('mm3')?controls[2]:controls[3];
 function updateDimming(){
  const mode=$(selected.goal)?.value;
  const ids=Object.values(selected.mapping).flat();
  for(const id of new Set(ids)){
   const el=$(id);if(!el)continue;
   const wrap=el.closest('.inputWrap,.mcField')||el.parentElement;
   if(!wrap)continue;
   wrap.classList.toggle('cn-target-dim',(selected.mapping[mode]||[]).includes(id));
   if((selected.mapping[mode]||[]).includes(id))el.title='This value will be calculated';else el.removeAttribute('title');
  }
 }
 document.addEventListener('change',updateDimming);
 document.addEventListener('click',()=>setTimeout(updateDimming,0));
 window.CrossNestSharedUI={refresh:updateDimming};
 updateDimming();
})();
