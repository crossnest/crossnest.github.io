/* CrossNest v0.1: shared R export metadata, contrast definitions, and analysis options.
 * Native Simple and Full exporters supply the actual R code without simr.
 */
(function(root){'use strict';
const M=root.CrossNestPower;
if(!M)throw Error('Load crossnest-power.js before simr-readable.js');
const ABC=['A','B','C'], units=['P','Q','R'];
const fx=fs=>fs.reduce((a,f)=>a.concat(a.map(x=>x+f)),['']).filter(Boolean).sort((a,b)=>a.length-b.length||a.localeCompare(b));
const quote=s=>'"'+String(s).replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\n/g,' ')+'"';
const fmt=n=>Number.isFinite(n)?String(Number(n.toPrecision(14))):'NA_real_';
const rvec=(a)=>'c('+a.map(x=>typeof x==='number'?fmt(x):quote(x)).join(', ')+')';
const effterm=e=>e==='0'?'(Intercept)':e.split('').join(':');
const sexpr=(e,p='d')=>e==='0'?`rep(1, nrow(${p}))`:e.split('').map(f=>`${p}$${f}`).join(' * ');
const args=(l,n='d')=>l.map(x=>`${n}$${x}`).join(', ');
const parentsByFamily={P:{},PQ:{},'P:Q':{P:['Q']},'Q:P':{Q:['P']},D1:{},D2:{P:['Q']},D3:{P:['R'],Q:['R']},D4:{R:['P','Q']},D5:{P:['Q','R'],Q:['R']}};
const flags={allowDifferent:false, excluded:{}, saveFits:false, enableCompare:false, comparisons:[], compareMethod:'lr'};
function normalizedSources(cfg){
 const ff=ABC.slice(0,cfg.f), ll=units.slice(0,cfg.r), terms=['0',...fx(ff)], out=[];
 for(let i=0;i<cfg.sources.length;i++){
  const src=cfg.sources[i], effNames=['0',...fx(ff.filter(f=>src.members.every(u=>cfg.allocations[f][ll.indexOf(u)]==='C')))];
  const ix=Object.fromEntries(effNames.map((e,j)=>[e,j]));
  const mapped=terms.map(e=>e==='0'?'0':[...e].filter(f=>src.members.every(u=>cfg.allocations[f][ll.indexOf(u)]==='C')).join('')||'0');
  const S=src.cov, cov=effNames.map(()=>effNames.map(()=>0));
  for(let j=0;j<terms.length;j++)for(let k=0;k<terms.length;k++){
   if(j!==k && Math.abs(S[j][k])>1e-9 && (mapped[j]!==terms[j]||mapped[k]!==terms[k]))
    throw Error('Nonzero covariance of an aliased random slope at '+src.id+' cannot be expressed by a common lmer covariance block.');
   cov[ix[mapped[j]]][ix[mapped[k]]]+=S[j][k];
  }
  const keep=effNames.map((e,j)=>({e,j})).filter(({j})=>cov[j][j]>1e-12);
  if(!keep.length)continue;
  out.push({id:src.id,group:'g'+(i+1),members:src.members,
   effects:keep.map(x=>x.e),cov:keep.map(x=>keep.map(y=>cov[x.j][y.j]))});
 }
 return out;
}
function allContrasts(f){
 const ff=ABC.slice(0,f), out=fx(ff);
 if(f>1)for(const x of ff){const rest=ff.filter(z=>z!==x);for(const c of M.cells(rest.length))out.push(x+'|'+rest.map((u,j)=>u+(c[j]>0?'+':'−')).join(','));}
 if(f===3)for(const pair of ['AB','AC','BC']){const other=ff.find(x=>!pair.includes(x));for(const ch of ['−','+'])out.push(pair+'|'+other+ch);}
 return out;
}
function numericContrasts(f, ids){
 const ff=ABC.slice(0,f), ee=['0',...fx(ff)], cc=M.cells(f);
 return ids.map(id=>({id,L:ee.map(e=>cc.reduce((v,c,i)=>{
  const x=e==='0'?1:[...e].reduce((prod,a)=>prod*c[ff.indexOf(a)],1);
  return v+M.weights(id,f)[i]*x;
 },0))}));
}
function rmodelFormula(effects, sources){
 const fixed=effects.length?effects.join(' + '):'1';
 const rnd=sources.map(s=>'('+(s.effects.includes('0')?'1':'0')+s.effects.filter(e=>e!=='0').map(e=>' + '+effterm(e)).join('')+' | '+s.group+')');
 return 'y ~ '+fixed+(rnd.length?' + '+rnd.join(' + '):'');
}
// Reusable export metadata and options; native Simple/Full engines are loaded afterwards.
const api={flags,normalizedSources,allContrasts,mode:'simple',lastCfg:null,lastRequested:null};
root.CrossNestReadable=api;
})(typeof globalThis!=='undefined'?globalThis:window);
