/* Shared 3R D1–D5 structure descriptions and N/C badges. */
(function(global){'use strict';
 const module={count:3,letters:['P','Q','R'],normalize:raw=>raw||'D1',
  describe(raw,names={}){
   const s={P:names.P||'P',Q:names.Q||'Q',R:names.R||'R'};
   const messages={
    D1:`All three random factors are crossed: every P, Q and R combination can be observed.`,
    D2:`P is nested within Q, while R is crossed with the P–Q structure.`,
    D3:`P and Q are crossed within each R unit; new P and Q units are sampled for different R units.`,
    D4:`R units are nested within each crossed P × Q combination.`,
    D5:`P is nested within Q, and Q is nested within R.`
   };
   return messages[raw]||messages.D1;
  },
  describeDetailed(raw,names={}){
   const s={P:names.P||'P',Q:names.Q||'Q',R:names.R||'R'};
   return ({
    D1:`${s.P}, ${s.Q}, and ${s.R} are globally crossed; seven random-effect sources (P, Q, R, PQ, PR, QR, PQR).`,
    D2:`${s.P} units are nested in ${s.Q}; ${s.R} is crossed with both. Five random-effect sources.`,
    D3:`${s.P} and ${s.Q} are crossed within each ${s.R} unit, but are not shared between ${s.R} units. Four random-effect sources.`,
    D4:`${s.P} and ${s.Q} are globally crossed; ${s.R} units are unique to each pair. Four random-effect sources.`,
    D5:`${s.P} is nested within ${s.Q}, which is nested within ${s.R}. Three hierarchical random-effect sources.`
   })[raw]||this.describe(raw,names);
  },
  badges(code,cssClass='cn-step2-nc',nestedClass='cn-step2-nested'){
   return global.CrossNestCommonDesign.badgeHtml(code,this.letters,cssClass,nestedClass);
  },
  badgeText(code){return global.CrossNestCommonDesign.badgeText(code,this.letters);}
 };
 (global.CrossNestRandomUI||(global.CrossNestRandomUI={}))[3]=Object.freeze(module);
})(window);
