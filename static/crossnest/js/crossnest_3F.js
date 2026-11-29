/* All three-fixed-factor calculators share their 25 planned contrast labels. */
(function(global){'use strict';
 const module={
  count:3,letters:['A','B','C'],
  contrasts(){
   const ff=['A','B','C'];
   const out=['A','B','C','AB','AC','BC','ABC'].map(e=>({id:e,group:'factorial',label:e.split('').join(' × ')+(e.length===1?' main effect':' interaction')}));
   for(const f of ff){
    const others=ff.filter(x=>x!==f);
    for(const b of ['−','+'])for(const c of ['−','+'])out.push({
      id:f+'|'+others[0]+b+','+others[1]+c,group:'simple',label:f+' at '+others[0]+b+', '+others[1]+c});
   }
   for(const pair of ['AB','AC','BC']){
    const other=ff.find(x=>!pair.includes(x));
    for(const sign of ['−','+'])out.push({id:pair+'|'+other+sign,group:'simple2',label:pair+' at '+other+sign});
   }
   return out;
  },
  chartTitle(){return 'Three-way interaction preview';},
  overlayNames(names){return {A:names.A||'A',B:names.B||'B',C:names.C||'C'};}
 };
 (global.CrossNestFixedUI||(global.CrossNestFixedUI={}))[3]=Object.freeze(module);
})(window);
