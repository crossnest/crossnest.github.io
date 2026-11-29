/* Shared two-random-factor structure descriptions, aliases, and N/C badge text. */
(function(global){'use strict';
 const normalize=raw=>({crossed:'PQ',pinq:'P:Q',qinp:'Q:P'})[raw]||raw||'PQ';
 const module={count:2,letters:['P','Q'],normalize,
  describe(raw,names={}){
   const code=normalize(raw), P=names.P||'P',Q=names.Q||'Q';
   if(code==='P:Q')return `Each ${P} unit is nested within one ${Q} unit.`;
   if(code==='Q:P')return `Each ${Q} unit is nested within one ${P} unit.`;
   return `${P} and ${Q} are crossed. The same sampled units may be combined, subject to fixed-factor allocation.`;
  },
  badges(code,cssClass='cn-step2-nc',nestedClass='cn-step2-nested'){
   return global.CrossNestCommonDesign.badgeHtml(code,this.letters,cssClass,nestedClass);
  },
  badgeText(code){return global.CrossNestCommonDesign.badgeText(code,this.letters);}
 };
 (global.CrossNestRandomUI||(global.CrossNestRandomUI={}))[2]=Object.freeze(module);
})(window);
