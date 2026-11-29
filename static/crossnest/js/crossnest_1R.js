/* Random-factor structure descriptions and N/C badges for one random factor. */
(function(global){'use strict';
 const module={count:1, letters:['P'],
  normalize(){return 'P';},
  describe(){return 'All observations belong to a random P unit. Each fixed predictor can vary within P (crossed, C) or be assigned between P units (nested, N).';},
  badges(code,cssClass='cn-step2-nc',nestedClass='cn-step2-nested'){
   return global.CrossNestCommonDesign.badgeHtml(code,this.letters,cssClass,nestedClass);
  },
  badgeText(code){return global.CrossNestCommonDesign.badgeText(code,this.letters);}
 };
 (global.CrossNestRandomUI||(global.CrossNestRandomUI={}))[1]=Object.freeze(module);
})(window);
