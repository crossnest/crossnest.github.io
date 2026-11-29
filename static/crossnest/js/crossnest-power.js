/* CrossNest v0.1 — dual df modes (full ANOVA / reduced EMS), updated 2026-11-27 */
/* VERIFIED CrossNest power engine v2.2 — 2026-11-25 — response-free matrix; active blocks only */
/* CrossNestPower v2.4 VERIFIED (2026-11-25) — EMS df and balanced contrast variance and native Monte Carlo export.
 * Data-generating model: Gaussian LMM with -1/+1 effect coding, independent
 * blocks, random coefficients per source and homoscedastic independent errors.
 * Browser power is exact for the specified *linear contrast estimator* when
 * covariance parameters are known, but its finite-sample df is approximate
 * outside standard one-random-factor equal-variance designs.
 */
(function(root){'use strict';
const ABC=['A','B','C'], RND=['P','Q','R'];
const subsets=fs=>fs.reduce((a,f)=>a.concat(a.map(z=>z+f)),['']).filter(Boolean).sort((a,b)=>a.length-b.length||a.localeCompare(b));
const cells=f=>{let out=[[]];for(let i=0;i<f;i++)out=out.flatMap(a=>[a.concat(-1),a.concat(1)]);return out;};
const product=(c,e,letters)=>[...e].reduce((a,f)=>a*c[letters.indexOf(f)],1);
const key=c=>c.join(',');
const absmax=arr=>Math.max(...arr.map(Math.abs));
function weights(id,f){const letters=ABC.slice(0,f), combos=cells(f),[e,spec]=id.split('|');if(!e||[...e].some(c=>!letters.includes(c)))throw Error('Unknown contrast '+id);
 const cond={};if(spec)for(const part of spec.split(',')){const k=part[0];if(!letters.includes(k)||!['+','−','-'].includes(part[1]))throw Error('Invalid simple-effect contrast '+id);cond[k]=part[1]==='+'?1:-1;}
 const out=combos.map(c=>Object.keys(cond).every(k=>c[letters.indexOf(k)]===cond[k])?product(c,e,letters):0);
 const nonzero=out.filter(x=>x!==0).length;
 if(nonzero===0)throw Error('The contrast contains no cells');
 // A main effect is a mean difference; AB is difference-in-differences;
 // ABC is the alternating 8-cell contrast.
 return out.map(w=>w*(2**e.length)/nonzero);
}
function eigmin(m){const a=m.map(r=>r.slice()),n=a.length;for(let z=0;z<120*n*n;z++){
 let p=0,q=0,max=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.abs(a[i][j])>max){max=Math.abs(a[i][j]);p=i;q=j;}
 if(max<1e-10)break;const t=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]),cs=Math.cos(t),sn=Math.sin(t),ap=a[p][p],aq=a[q][q],v=a[p][q];
 a[p][p]=cs*cs*ap-2*cs*sn*v+sn*sn*aq;a[q][q]=sn*sn*ap+2*cs*sn*v+cs*cs*aq;a[p][q]=a[q][p]=0;
 for(let k=0;k<n;k++)if(k!==p&&k!==q){const x=a[k][p],y=a[k][q];a[k][p]=a[p][k]=cs*x-sn*y;a[k][q]=a[q][k]=sn*x+cs*y;}
 }return Math.min(...a.map((r,i)=>r[i]));}
function familyParents(f){return ({P:{},PQ:{},'P:Q':{P:['Q']},'Q:P':{Q:['P']},D1:{},D2:{P:['Q']},D3:{P:['R'],Q:['R']},D4:{R:['P','Q']},D5:{P:['Q','R'],Q:['R']}})[f];}
function check(cfg){if(!cfg||!Number.isInteger(cfg.f)||cfg.f<1||cfg.f>3||!Number.isInteger(cfg.r)||cfg.r<1||cfg.r>3)throw Error('Invalid fixed/random factor counts');
 const ff=ABC.slice(0,cfg.f),ll=RND.slice(0,cfg.r),par=familyParents(cfg.family);if(!par)throw Error('Invalid random-unit family');
 if(!(cfg.residual>=0&&Number.isFinite(cfg.residual)))throw Error('Residual variance must be finite and nonnegative');
 for(const l of ll){const n=cfg.counts[l];if(!Number.isInteger(n)||n<2)throw Error(l+' must have at least 2 random units per parent combination');}
 if(!Number.isInteger(cfg.counts.m)||cfg.counts.m<1)throw Error('m must be a positive integer');
 if(!Number.isInteger(cfg.blocks)||cfg.blocks<1)throw Error('Independent replication count must be positive');
 if(!(cfg.alpha>0&&cfg.alpha<1))throw Error('α must be between 0 and 1');
 const ee=['0',...subsets(ff)];
 for(const f of ff)if(typeof cfg.allocations[f]!=='string'||cfg.allocations[f].length!==cfg.r||![...cfg.allocations[f]].every(c=>c==='N'||c==='C'))throw Error('Invalid N/C code for '+f);
 const active={};for(const l of ll){const fxs=ff.filter(f=>cfg.allocations[f][ll.indexOf(l)]==='N'&&!(par[l]||[]).some(p=>cfg.allocations[f][ll.indexOf(p)]==='N'));active[l]=fxs;const divisor=2**fxs.length;if(cfg.counts[l]%divisor)throw Error(`A balanced allocation needs ${l} divisible by ${divisor} (currently ${cfg.counts[l]}).`);}
 if(cfg.r===1){const armCount=2**ff.filter(f=>cfg.allocations[f]==='N').length;if(cfg.counts.P*cfg.blocks<=armCount)throw Error(`Need more than ${armCount} independent P units across blocks.`);}
 for(const s of cfg.sources){if(!Array.isArray(s.members)||!s.members.length)throw Error('Random source has no units');const cov=s.cov;if(!Array.isArray(cov)||cov.length!==ee.length||cov.some(r=>r.length!==ee.length))throw Error('Invalid covariance dimension for '+s.id);
  const scale=Math.max(1,...cov.map((row,i)=>Math.abs(row[i])));for(let i=0;i<ee.length;i++)for(let j=0;j<ee.length;j++)if(!Number.isFinite(cov[i][j])||Math.abs(cov[i][j]-cov[j][i])>scale*1e-9)throw Error('Non-symmetric covariance for '+s.id);
  if(eigmin(cov)<-1e-8*scale)throw Error('Covariance for '+s.id+' is not positive semidefinite. Adjust the correlations.');
 }
 return {ff,ll,par,active,ee};
}
function prepare(cfg){const meta=check(cfg),{ff,ll,par,active,ee}=meta,cc=cells(cfg.f),nCells=cc.length,nEff=ee.length;
 const combos=ll.reduce((p,l)=>p*cfg.counts[l],1);if(combos*nCells>950000)throw Error('Design is too large for the interactive exact-variance engine. Reduce random-unit counts or use the R export.');
 const assigned=(f,l,ix)=>{const p=(par[l]||[]).find(p=>cfg.allocations[f][ll.indexOf(p)]==='N');if(p)return assigned(f,p,ix);
 const fs=active[l],bit=fs.indexOf(f);if(bit<0)throw Error('Internal allocation mismatch '+f+' '+l);return ((Math.floor(ix[l])%(2**fs.length))&(1<<bit))?1:-1;};
 const groups=cfg.sources.map(s=>({spec:s,values:new Map()}));let nrow=0;const nByCell=new Float64Array(nCells);
 // Enumerate unique lowest-level random-unit tuples, then fixed cells.
 const ix={};function addTuple(depth){if(depth<ll.length){const l=ll[depth];for(let i=0;i<cfg.counts[l];i++){ix[l]=i;addTuple(depth+1);}return;}
 const sourceKeys=groups.map(g=>g.spec.members.map(l=>ix[l]).join(':'));
 for(let c=0;c<nCells;c++){const signs=cc[c];if(ff.some((f,i)=>ll.some(l=>cfg.allocations[f][ll.indexOf(l)]==='N'&&assigned(f,l,ix)!==signs[i])))continue;
 nByCell[c]++;nrow++;
 for(let si=0;si<groups.length;si++){const g=groups[si];let a=g.values.get(sourceKeys[si]);if(!a){a=new Float64Array(nCells*nEff);g.values.set(sourceKeys[si],a);}const start=c*nEff;a[start]++;for(let j=1;j<nEff;j++)a[start+j]+=product(signs,ee[j],ff);}
 }}addTuple(0);
 if([...nByCell].some(x=>x===0))throw Error('Some treatment cells have no observations under this allocation. Increase unit counts or revise the N/C codes.');
 return {cfg,meta,cc,groups,nByCell,nrow};}
// Source-based expected-mean-square (EMS) degrees of freedom.
// Complete crossed models: C1.2/D1.5-D1.7; independent top-level
// aggregates: C2.4/D3.7/D5; mixed families: D2.6-D2.9/D4.5-D4.7.
// For a source S, the variance-weighted EMS a_S * E(MS_S) equals the
// sum of the population variance contributions from all sources T containing S.
// This permits computation without forming an observation-level covariance matrix.
function msDegreesOfFreedom(prep,id,pieces,vResidual,total,sourceSpread) {
 const {cfg,meta}=prep, {ff,ll}=meta, b=cfg.blocks, family=cfg.family;
 if(cfg.r>1 && ['cb','repcb','replicate-cb'].includes(cfg.operation))
  throw Error('Counterbalanced incidence is not represented by the complete-design power engine. Analytical df/power are unavailable until a schedule-specific MS estimator is implemented.');
 // The transformed-source ANOVA equations assume common source variances
 // across ALL fixed-factor strata (including strata excluded by a simple
 // effect). A nonzero covariance involving an aliased N slope can violate
 // this homogeneity. Use a conservative guard rather than silently pooling.
 for(const src of cfg.sources)for(let j=1;j<meta.ee.length;j++){
  const term=meta.ee[j];
  const aliased=[...term].some(f=>src.members.some(axis=>cfg.allocations[f][ll.indexOf(axis)]==='N'));
  if(aliased && src.cov[j].some((v,k)=>k!==j&&Math.abs(v)>1e-10))
   throw Error('Homogeneous MS df unavailable: nonzero covariance involving aliased '+term+' slope at '+src.id+'. Use zero aliased-slope correlations or simulate the heterogeneous model.');
 }
 for(const sp of sourceSpread)if(sp.n>1&&sp.max-sp.min>1e-8*Math.max(1,sp.max))
  throw Error('The specified covariance for '+sp.name+' yields different variance across its fixed-effect assignment strata. Homogeneous MS-based df is not justified; set aliased-slope covariances to zero or use simulation.');
 // For complete designs, one mean square for independent highest-level
 // contrast scores gives an exact Gaussian aggregate t reference.
 const top=(family==='P')?'P':family==='P:Q'?'Q':family==='Q:P'?'P':
    (family==='D3'||family==='D5')?'R':null;
 if(top){
  const nNested=ff.filter(f=>cfg.allocations[f][ll.indexOf(top)]==='N').length;
  const nStrata=2**nNested, n=cfg.counts[top];
  const sourceDf=b*(n-nStrata); // pool within each block and top-level assignment stratum
  if(!(sourceDf>0))throw Error('The upper-level transformed ANOVA needs at least two '+top+' units per assignment stratum.');
  return {df:sourceDf,dfMode:cfg.dfMode || (root.document && root.document.getElementById('cnDfMode')?.value) || 'reduced',dfType:'exact upper-unit MS t df',ms:[{name:top,df:sourceDf,weightedEMS:total,expectedMeanSquare:total,coefficient:1,sign:1}]};
 }
 let axes, assigned;
 if(family==='PQ'){axes=['P','Q'];assigned={P:['P'],Q:['Q'],PQ:['PQ']};}
 else if(family==='D1'){axes=['P','Q','R'];assigned={};}
 else if(family==='D2'){axes=['Q','R'];assigned={Q:['Q','P(Q)'],R:['R'],QR:['QR','P(Q)R']};}
 else if(family==='D4'){axes=['P','Q'];assigned={P:['P'],Q:['Q'],PQ:['PQ','R(PQ)']};}
 else throw Error('No mean-square df derivation is implemented for '+family);
 const subsets=axes.reduce((a,x)=>a.concat(a.map(s=>s+x)),['']).filter(Boolean);
 // Variances in pieces and vResidual refer to the *full contrast*, already
 // divided by b. Regroup them into the effective orthogonal ANOVA sources.
 const varBy={};for(const key of subsets)varBy[key]=0;
 if(family==='D1'){
  for(const p of pieces){const k=axes.filter(x=>cfg.sources.find(s=>s.id===p.name)?.members.includes(x)).join('');
   if(!Object.hasOwn(varBy,k))throw Error('Unexpected random source '+p.name);
   varBy[k]+=p.variance;
  }
 }else{
  const index={};for(const k of subsets)for(const id2 of assigned[k])index[id2]=k;
  for(const p of pieces){const k=index[p.name];if(!k)throw Error('Unexpected source '+p.name+' for '+family);varBy[k]+=p.variance;}
 }
 varBy[axes.join('')]+=vResidual;
 // For factorial contrasts every factor is D or M. In a simple effect,
 // the conditions following '|' are S+/S-; those selected factors add
 // only one group, not two, to each source's pooled mean square.
 const conditioned=new Set((id.split('|')[1]||'').split(',').filter(Boolean).map(p=>p[0]));
 const def={};for(const k of subsets){
  const nested=ff.filter(f=>[...k].some(x=>cfg.allocations[f][ll.indexOf(x)]==='N'));
  const h=2**nested.filter(f=>!conditioned.has(f)).length;
  const nFactors=[...k].map(x=>cfg.counts[x]/(2**ff.filter(f=>cfg.allocations[f][ll.indexOf(x)]==='N').length));
  if(nFactors.some(n=>!Number.isInteger(n)||n<2))
   throw Error('The '+k+' transformed MS needs at least two random units per fixed stratum (and balanced integer allocation).');
  def[k]=b*h*nFactors.reduce((a,n)=>a*(n-1),1);
 }
 const ms=subsets.map(k=>{
  const weightedEMS=subsets.filter(t=>[...k].every(x=>t.includes(x))).reduce((a,t)=>a+varBy[t],0);
  const nested=ff.filter(f=>[...k].some(x=>cfg.allocations[f][ll.indexOf(x)]==='N'));
  const sqWeight=nested.reduce((v,f)=>v*(conditioned.has(f)?1:(id.split('|')[0].includes(f)?2:.5)),1);
  const sampleUnits=[...k].reduce((v,x)=>v*(cfg.counts[x]/(2**ff.filter(f=>cfg.allocations[f][ll.indexOf(x)]==='N').length)),1);
  const a=sqWeight/sampleUnits;
  const sign=(-1)**(k.length+1);
  return {name:k,df:def[k],coefficient:sign*a,expectedMeanSquare:weightedEMS/a,weightedEMS,sign};
 });
 // FULL ANOVA (PANGEA-style): the original inclusion-exclusion
 // combination, retaining the sampling uncertainty of all source strata.
 // REDUCED MODEL: impose only unbiasedness conditions for sources that
 // contribute positive variance to THIS contrast. Among those unbiased
 // estimators, choose the minimum prospective variance linear combination
 // of the independent expected mean squares. This is an optimized
 // effect-specific EMS estimator, NOT an exact emulation of lmerTest REML.
 const fullDenom=ms.reduce((a,x)=>a+Math.pow(x.coefficient*x.expectedMeanSquare,2)/x.df,0);
 const sum=ms.reduce((a,x)=>a+x.coefficient*x.expectedMeanSquare,0);
 if(Math.abs(sum-total)>1e-7*Math.max(1,total))
  throw Error('Internal MS identity failed: signed expected mean squares do not reproduce contrast variance.');
 if(!(fullDenom>0))throw Error('The MS variance estimator has zero variance; analytical t df cannot be determined.');
 const mode=cfg.dfMode || (root.document && root.document.getElementById('cnDfMode')?.value) || 'reduced';
 if(mode==='full')return {df:total*total/fullDenom,dfType:'full-ANOVA expected-MS Welch–Satterthwaite df',ms,dfMode:mode};
 if(mode!=='reduced')throw Error('Unknown df calculation mode '+mode);
 const active=subsets.filter(k=>varBy[k]>1e-12*Math.max(1,total));
 if(!active.length)throw Error('No positive variance components for the selected contrast.');
 // With nonzero residual variance, every transformed mean square has
 // positive expected variance, ensuring an invertible weighted problem.
 if(ms.some(x=>!(x.weightedEMS>0)&&!(x.df>0)))
  throw Error('No usable expected mean squares for the reduced model.');
 const usable=ms.filter(x=>x.weightedEMS>0&&x.df>0);
 if(!usable.length)throw Error('Cannot estimate contrast variance from the available mean squares.');
 const incidence=(s,t)=>[...s].every(a=>t.includes(a))?1:0;
 const W=usable.map(x=>x.df/(x.weightedEMS*x.weightedEMS));
 const K=active.map(t=>active.map(u=>usable.reduce((v,x,j)=>v+W[j]*incidence(x.name,t)*incidence(x.name,u),0)));
 // The K matrix can contain large or small values when variance units differ;
 // partial-pivot solve with row scaling avoids silently cancelling strata.
 const solveSystem=(matrix,rhs)=>{
  const n=rhs.length, a=matrix.map((row,i)=>row.slice().concat(rhs[i]));
  for(let i=0;i<n;i++){
   let pivot=i,best=Math.abs(a[i][i]);
   for(let j=i+1;j<n;j++)if(Math.abs(a[j][i])>best){pivot=j;best=Math.abs(a[j][i]);}
   if(!(best>1e-18))throw Error('Reduced-model MS information is singular; use full ANOVA or increase sample sizes.');
   if(pivot!==i)[a[i],a[pivot]]=[a[pivot],a[i]];
   const v=a[i][i];for(let j=i;j<=n;j++)a[i][j]/=v;
   for(let k=0;k<n;k++)if(k!==i){const mult=a[k][i];for(let j=i;j<=n;j++)a[k][j]-=mult*a[i][j];}
  }
  return a.map(row=>row[n]);
 };
 const lambda=solveSystem(K,active.map(()=>1));
 const coeffs=usable.map((x,j)=>W[j]*active.reduce((v,t,k)=>v+incidence(x.name,t)*lambda[k],0));
 const redDenom=usable.reduce((v,x,j)=>v+Math.pow(coeffs[j]*x.weightedEMS,2)/x.df,0);
 const redSum=usable.reduce((v,x,j)=>v+coeffs[j]*x.weightedEMS,0);
 if(Math.abs(redSum-total)>1e-7*Math.max(1,total)||!(redDenom>0))
  throw Error('Reduced-model EMS identities failed; use the full ANOVA mode.');
 const reducedMS=usable.map((x,j)=>({...x,coefficient:coeffs[j]*(x.coefficient/x.sign),
  optimizedWeight:coeffs[j],effectiveContribution:coeffs[j]*x.weightedEMS}));
 return {df:total*total/redDenom,dfType:'reduced-source expected-MS approximation (not fitted lmerTest df)',ms:reducedMS,dfMode:mode};
}
function evaluate(prep,id,alpha){const {cfg,meta,cc,groups,nByCell,nrow}=prep,{ee,ff}=meta,nEff=ee.length,w=weights(id,cfg.f),block=cfg.blocks;
 const delta=cc.reduce((s,c,i)=>s+w[i]*Number(cfg.means[key(c)]),0);
 if(!Number.isFinite(delta))throw Error('Invalid cell mean');
 let vResidual=0;for(let c=0;c<cc.length;c++)vResidual+=w[c]*w[c]*cfg.residual/(nByCell[c]*cfg.counts.m*block);
 const pieces=[];const sourceSpread=[];let total=vResidual;
 for(const g of groups){const cov=g.spec.cov;let v=0,nonzero=0,mn=Infinity,mx=0;const h=new Float64Array(nEff);
  for(const aggregate of g.values.values()){h.fill(0);for(let c=0;c<cc.length;c++){const mult=w[c]/nByCell[c];if(mult===0)continue;for(let j=0;j<nEff;j++)h[j]+=mult*aggregate[c*nEff+j];}
   let groupV=0;for(let i=0;i<nEff;i++)for(let j=0;j<nEff;j++)groupV+=h[i]*cov[i][j]*h[j];
   groupV=Math.max(0,groupV);v+=groupV;if(h.some(x=>Math.abs(x)>1e-15)){nonzero++;mn=Math.min(mn,groupV);mx=Math.max(mx,groupV);}
  }
  const varPart=v/block;total+=varPart;
  pieces.push({name:g.spec.id,variance:varPart,n:nonzero});
  sourceSpread.push({name:g.spec.id,n:nonzero,min:mn,max:mx});
 }
 if(total<0||!Number.isFinite(total))throw Error('Invalid total variance');
 const method=msDegreesOfFreedom(prep,id,pieces,vResidual,total,sourceSpread);
 const df=method.df;
 if(!(df>0))throw Error('Insufficient mean-square degrees of freedom');
 const SE=Math.sqrt(total),nc=SE>0?Math.abs(delta)/SE:(delta?Infinity:0);
 const pwr=a=>root.StatMath?root.StatMath.power(a,df,nc):NaN;
 return {id,delta,SE,variance:total,df,dfType:method.dfType,meanSquares:method.ms,dfMode:method.dfMode||'reduced',
   power:pwr(alpha||cfg.alpha),powers:[cfg.alpha,cfg.alpha/(cfg.k2||2),cfg.alpha/(cfg.k4||4)].map(pwr),
   pieces,residualVariance:vResidual,nObs:nrow*cfg.counts.m*block};
}
function analyze(cfg, ids){const prep=prepare(cfg);return {prep,results:ids.map(id=>evaluate(prep,id))};}
function solve(cfg,id,goal,desired,opts={}){
 if(!(desired>0&&desired<1))throw Error('Target power must be in (0,1)');
 const alpha=opts.alpha||cfg.alpha;
 if(goal==='effect'){
  const x=evaluate(prepare(cfg),id,alpha);let lo=0,hi=2;
  while(root.StatMath.power(alpha,x.df,hi)<desired&&hi<1e6)hi*=2;
  for(let it=0;it<60;it++){const mid=(lo+hi)/2;if(root.StatMath.power(alpha,x.df,mid)>=desired)hi=mid;else lo=mid;}
  return {value:x.SE*hi,achieved:root.StatMath.power(alpha,x.df,hi),unit:'outcome units',df:x.df,ncp:hi};
 }
 const counts={...cfg.counts},names=['P','Q','R','m'];if(!names.includes(goal)||goal==='R'&&cfg.r<3||goal==='Q'&&cfg.r<2)throw Error('Unknown sample-size dimension');
 const ff=ABC.slice(0,cfg.f),ll=RND.slice(0,cfg.r),par=familyParents(cfg.family)||{};
 const assigned=ff.filter(f=>cfg.allocations[f][ll.indexOf(goal)]==='N'&&!(par[goal]||[]).some(v=>cfg.allocations[f][ll.indexOf(v)]==='N'));
 const step=goal==='m'?1:2**assigned.length;
 // An EMS source mean square needs at least two levels of each active
 // orthogonal random axis *within* every assignment stratum.
 const needsTwo=(cfg.family==='P'||cfg.family==='PQ'||cfg.family==='D1')||
   (cfg.family==='P:Q'&&goal==='Q')||(cfg.family==='Q:P'&&goal==='P')||
   (cfg.family==='D2'&&['Q','R'].includes(goal))||
   (cfg.family==='D3'&&goal==='R')||
   (cfg.family==='D4'&&['P','Q'].includes(goal))||
   (cfg.family==='D5'&&goal==='R');
 const min=goal==='m'?1:Math.max(2,step*(needsTwo?2:1)),limit=opts.limit|| (goal==='m'?3000:goal==='P'?10000:1000);
 const at=n=>{const next={...cfg,counts:{...counts,[goal]:n}};return evaluate(prepare(next),id,alpha).power;};
 // Balanced allocation levels are multiples of the factorial partition size.
 let low=min,high=min,p=at(min);
 if(p>=desired)return {value:min,achieved:p,unit:goal==='m'?'trials per observed cell':goal+' units per parent combination',step};
 while(high<limit){high=Math.min(limit,Math.ceil(Math.max(high*1.65,high+step)/step)*step);if(high>limit)high=Math.floor(limit/step)*step;
 if(high<=low)break;p=at(high);if(p>=desired)break;low=high;}
 if(!(p>=desired))throw Error('Target power not attained within the search limit of '+limit+' '+goal+' units.');
 let l=Math.floor(low/step),r=Math.floor(high/step);while(l+1<r){const mid=Math.floor((l+r)/2);if(at(mid*step)>=desired)r=mid;else l=mid;}
 return {value:r*step,achieved:at(r*step),unit:goal==='m'?'trials per observed cell':goal+' units per parent combination',step};
}
function covFromParams(ef,src,variances,correlations){const keys=['0',...subsets(ABC.slice(0,ef))];const C=keys.map((e,i)=>keys.map((d,j)=>{if(i===j)return Number(variances[src+'|'+e]??0);const [x,y]=[e,d].sort();const rho=Number(correlations[src+'|'+x+'|'+y]??0);return rho*Math.sqrt(Number(variances[src+'|'+e]??0)*Number(variances[src+'|'+d]??0));}));return C;}
// The browser calculation engine has no R-package dependency.
// Native Simple and Full R exporters attach the public export method later.
root.CrossNestPower={check,prepare,evaluate,analyze,solve,weights,cells,covFromParams};
if(typeof module!=='undefined'&&module.exports)module.exports=root.CrossNestPower;
})(typeof globalThis!=='undefined'?globalThis:window);
