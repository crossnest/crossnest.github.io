/* All two-fixed-factor calculators share their seven planned contrast labels. */
(function(global){'use strict';
 const signs=[['−',-1],['+',1]];
 const module={
  count:2, letters:['A','B'],
  contrasts(){
   const out=['A','B','AB'].map(e=>({id:e,group:'factorial',label:e.split('').join(' × ')+(e.length===1?' main effect':' interaction')}));
   for(const f of ['A','B']){
    const other=f==='A'?'B':'A';
    for(const [sign] of signs)out.push({id:f+'|'+other+sign,group:'simple',label:f+' at '+other+sign});
   }
   return out;
  },
  chartTitle(){return 'Two-way interaction preview';},
  overlayNames(names){return {A:names.A||'A',B:names.B||'B'};}
 };
 (global.CrossNestFixedUI||(global.CrossNestFixedUI={}))[2]=Object.freeze(module);
})(window);
