/* CrossNest v0.1 · rotation-aware covariance/source projection for native R exporters. */
(function(root){'use strict';
const M=root.CrossNestPower,R=root.CrossNestRotation,A=root.CrossNestReadable;
if(!M||!R||!A)throw Error('CrossNest rotation R exporter loaded before prerequisites');
const rot=cfg=>cfg.r>1&&['cb','repcb','replicate-cb'].includes(cfg.operation);
const escapeR=s=>'"'+String(s).replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\n/g,'\\n')+'"';
function rLiteral(x){if(x==null)return 'NULL';if(typeof x==='string')return escapeR(x);if(typeof x==='boolean')return x?'TRUE':'FALSE';if(typeof x==='number')return Number.isFinite(x)?String(x):'NA_real_';if(Array.isArray(x))return 'list('+x.map(rLiteral).join(', ')+')';return 'list('+Object.entries(x).map(([k,v])=>escapeR(k)+' = '+rLiteral(v)).join(', ')+')';}
const vec=x=>'c('+x.map(v=>typeof v==='number'?String(v):escapeR(v)).join(', ')+')';
const E=ff=>ff.reduce((a,f)=>a.concat(a.map(x=>x+f)),['']).filter(Boolean).sort((a,b)=>a.length-b.length||a.localeCompare(b));
const term=e=>e==='0'?'(Intercept)':[...e].join(':');
const parents={PQ:{},D1:{},D2:{P:['Q']},D3:{P:['R'],Q:['R']},D4:{R:['P','Q']}};
// A random-effect column can be constant (and therefore aliased) within its
// source grouping even though its predictor is CC for P and Q marginally.
function collapseSource(cfg,spec,source,allEffects){
 const ff=spec.fs,rs=spec.rs,p=parents[cfg.family]||{};
 const fixedInside=ff.filter(f=>source.members.some(l=>cfg.allocations[f][rs.indexOf(l)]==='N')||
   (spec.rotated.includes(f)&&spec.axes.every(l=>source.members.includes(l))));
 const map=allEffects.map(e=>e==='0'?'0':([...e].filter(f=>!fixedInside.includes(f)).join('')||'0'));
 const names=[...new Set(map)];const cov=names.map(()=>names.map(()=>0));
 for(let i=0;i<allEffects.length;i++)for(let j=0;j<allEffects.length;j++){
   const value=Number(source.cov[i][j]);
   if(Math.abs(value)<1e-12)continue;
   if(i!==j&&(map[i]!==allEffects[i]||map[j]!==allEffects[j]))
     throw Error('Rotation R fit: '+source.id+' has covariance involving an aliased random coefficient ('+allEffects[i]+'/'+allEffects[j]+'). Its conditional variance depends on treatment. Population variance is available, but a common lmer VarCorr cannot represent this without a richer fitted model. Remove the corresponding covariance for the R export.');
   cov[names.indexOf(map[i])][names.indexOf(map[j])]+=value;
 }
 const keep=names.map((e,i)=>({e,i})).filter(({i})=>cov[i][i]>1e-10);
 return {id:source.id,members:source.members,group:null,effects:keep.map(x=>x.e),cov:keep.map(x=>keep.map(y=>cov[x.i][y.i]))};
}
root.CrossNestRotationR={collapseSource};
})(typeof globalThis!=='undefined'?globalThis:window);
