/* All one-fixed-factor calculators share these presentation choices. */
(function(global){'use strict';
 const module={
  count:1, letters:['A'],
  contrasts(){return [{id:'A',group:'factorial',label:'A main effect'}];},
  chartTitle(){return 'Expected outcome preview';},
  overlayNames(names){return {A:names.A||'A'};}
 };
 (global.CrossNestFixedUI||(global.CrossNestFixedUI={}))[1]=Object.freeze(module);
})(window);
