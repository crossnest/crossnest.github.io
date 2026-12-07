/* CrossNest v0.1 — rotation calculation extension, 27/11/2026.
 * Based on the 27-Nov-2026 mathematical reference, Part I §§4,7–10,
 * C3.4 and D7/D8. This module is loaded AFTER crossnest-power.js and BEFORE
 * generic.js. In rotated designs it replaces the old order-only interpretation.
 * Exact population variance: equal-factorial-cell contrast, actual incidence,
 * random source loading quadratic forms (including random covariances).
 * Inferential status: exact aggregate block/R-unit t where justified;
 * a restricted Judd–Westfall–Kenny balanced-checkerboard WS t approximation;
 * otherwise the explicitly exploratory known-covariance z benchmark.
 */
(function(root){'use strict';
const FS=['A','B','C'], RS=['P','Q','R'];
const FAMILY_AXES={PQ:[['P','Q']],D1:[['P','Q'],['P','R'],['Q','R'],['P','Q','R']],D2:[['P','R'],['Q','R']],D3:[['P','Q']],D4:[['P','Q']]};
const PARENTS={PQ:{},D1:{},D2:{P:['Q']},D3:{P:['R'],Q:['R']},D4:{R:['P','Q']}};
const isRot=cfg=>cfg&&['cb','repcb','replicate-cb','rotation','rotation-replicate'].includes(cfg.operation);
const allCells=n=>{let out=[[]];for(let k=0;k<n;k++)out=out.flatMap(x=>[x.concat(-1),x.concat(1)]);return out;};
const key=c=>c.join(',');
const signEff=(c,e,fs)=>e==='0'?1:[...e].reduce((v,f)=>v*c[fs.indexOf(f)],1);
function choices(family){return (FAMILY_AXES[family]||[]).map(x=>x.slice());}
function eligible(cfg,f){
 const code=cfg.allocations?.[f];
 if(cfg.r===2)return cfg.family==='PQ'&&code==='CC';
 if(cfg.r===3)return ['D1','D2','D3'].includes(cfg.family)?code==='CCC':cfg.family==='D4'&&code==='CCN';
 return false;
}
function resolve(cfg){
 if(!isRot(cfg))throw Error('This calculation is not a rotation.');
 const fam=cfg.family,allowed=choices(fam),fs=FS.slice(0,cfg.f),rs=RS.slice(0,cfg.r);
 if(!allowed.length)throw Error('Axis rotation is unavailable for this nesting/crossing structure.');
 let rotated=cfg.rotationFactors??cfg.rotateFactors;
 if(!rotated&&root.CrossNestRotationSelection?.factors)rotated=root.CrossNestRotationSelection.factors;
 if(!rotated)rotated=fs.filter(f=>eligible(cfg,f)).slice(0,1);
 if(typeof rotated==='string')rotated=/^[ABC]+$/.test(rotated)?rotated.split(''):rotated.split(/[,+\s]+/).filter(Boolean);
 rotated=[...new Set(rotated)];
 if(!rotated.length)throw Error('Select at least one fixed predictor for rotation.');
 if(rotated.some(f=>!fs.includes(f)||!eligible(cfg,f)))throw Error('Rotated predictors must be measurement-compatible: CC for P×Q, CCC for D1–D3, or CCN for D4 (R nested in P×Q).');
 let axes=cfg.rotationAxes??cfg.rotateAxes;
 if(!axes&&root.CrossNestRotationSelection?.axes)axes=root.CrossNestRotationSelection.axes;
 if(!axes)axes=allowed[0];
 if(typeof axes==='string')axes=/^[PQR]+$/.test(axes)?axes.split(''):axes.split(/[×x,\s]+/).filter(Boolean);
 const match=allowed.find(a=>a.length===axes.length&&a.every(x=>axes.includes(x)));
 if(!match)throw Error('Unsupported rotation axes for '+fam+'. Choose '+allowed.map(a=>a.join('×')).join(' or ')+'.');
 const K=2**rotated.length,parents=PARENTS[fam]||{};
 // Independent N-coded strata and Walsh rotation must occupy different label
 // bits on every assignment axis. Reusing bit zero aliases e.g. A=BC when
 // A is rotated over P×Q and B/C are fixed at Q/P respectively.
 const activeN=Object.fromEntries(rs.map(l=>[l,fs.filter(f=>!rotated.includes(f)&&cfg.allocations[f][rs.indexOf(l)]==='N'&&!(parents[l]||[]).some(p=>cfg.allocations[f][rs.indexOf(p)]==='N'))]));
 for(const a of match){const n=Number(cfg.counts[a]),multiple=K*2**activeN[a].length;
  if(!Number.isInteger(n)||n<multiple||n%multiple!==0)
   throw Error(`Rotation of ${rotated.join('×')} over ${a} requires a multiple of ${multiple} ${a} units per parent (2^${rotated.length} rotated labels × 2^${activeN[a].length} independent N strata; current ${n}).`);
 }
 return {fs,rs,axes:match,rotated,K,activeN};
}
function legacyMeta(cfg,spec){
 const checkCfg={...cfg,allocations:{...cfg.allocations}};
 // D4 nested R inherits its P×Q pair rotation: do NOT split R into
 // independent treatment strata merely because its N/C code is CCN.
 if(cfg.family==='D4')for(const f of spec.rotated)checkCfg.allocations[f]='CCC';
 return root.CrossNestPower.check(checkCfg);
}
function make(cfg){
 const spec=resolve(cfg),meta=legacyMeta(cfg,spec),{fs,rs,axes,rotated,K}=spec;
 const nCells=2**cfg.f,effs=meta.ee,nEff=effs.length,cs=allCells(cfg.f),par=PARENTS[cfg.family]||{};
 const N=rs.reduce((t,l)=>t*Number(cfg.counts[l]),1);
 if(!Number.isSafeInteger(N)||N*nCells>1200000)throw Error('Rotation incidence is too large for browser calculation. Reduce random-unit counts or use offline analysis.');
 const active=spec.activeN;
 for(const l of rs){const div=2**active[l].length;if(cfg.counts[l]%div)throw Error('Unrotated between-unit assignment requires '+l+' count divisible by '+div);}
 function assigned(f,l,loc){
  for(const parent of par[l]||[])if(cfg.allocations[f][rs.indexOf(parent)]==='N')return assigned(f,parent,loc);
  const j=active[l].indexOf(f);if(j<0)throw Error('Inconsistent nested assignment for '+f+'/'+l);
  return (Math.floor(loc[l]/(2**j))%2)?1:-1;
 }
 function rotatedSign(f,loc){const j=rotated.indexOf(f);return axes.reduce((v,l)=>v*((Math.floor(loc[l]/(2**(active[l].length+j)))%2)?1:-1),1);}
 const groups=cfg.sources.map(src=>({spec:src,values:new Map()}));
 const counts=new Float64Array(nCells),exposures={};
 const unitLoads=Object.fromEntries(rs.map(l=>[l,new Map()]));
 const locations={};let nrow=0,tupleCount=0;
 function addTuple(depth){
  if(depth<rs.length){const l=rs[depth];for(let i=0;i<cfg.counts[l];i++){locations[l]=i;addTuple(depth+1);}return;}
  tupleCount++;
  const sourceKeys=groups.map(g=>g.spec.members.map(l=>locations[l]).join(':'));
  for(let ci=0;ci<nCells;ci++){
   const c=cs[ci];let keep=true;
   for(let j=0;j<fs.length&&keep;j++){
    const f=fs[j];if(rotated.includes(f)){if(c[j]!==rotatedSign(f,locations))keep=false;}
    else for(const l of rs)if(cfg.allocations[f][rs.indexOf(l)]==='N'&&c[j]!==assigned(f,l,locations)){keep=false;break;}
   }
   if(!keep)continue;
   nrow++;counts[ci]++;
   for(const l of rs){const ancestors=(function visit(x,seen=new Set()){for(const p of par[x]||[]){seen.add(p);visit(p,seen);}return seen;})(l);const unitKey=[...ancestors].sort().map(x=>x+':'+locations[x]).concat(l+':'+locations[l]).join('/');const map=unitLoads[l];map.set(unitKey,(map.get(unitKey)||0)+1);}
   for(const l of axes){const parents=(par[l]||[]).map(p=>locations[p]);const unit=l+':'+[...parents,locations[l]].join(':');
    if(!exposures[unit])exposures[unit]=new Set();
    exposures[unit].add(rotated.map(f=>c[fs.indexOf(f)]).join(','));}
   for(let si=0;si<groups.length;si++){
    const group=groups[si];let sum=group.values.get(sourceKeys[si]);if(!sum){sum=new Float64Array(nCells*nEff);group.values.set(sourceKeys[si],sum);}
    const off=ci*nEff;for(let j=0;j<nEff;j++)sum[off+j]+=signEff(c,effs[j],fs);
   }
  }
 }
 addTuple(0);
 const missing=cs.filter((c,i)=>counts[i]===0).map(c=>c.map(x=>x>0?'+':'−').join(''));
 if(missing.length)throw Error('Fixed effect is not estimable. Missing treatment cells: '+missing.join(', '));
 const incomplete=Object.entries(exposures).filter(([,seen])=>seen.size!==K);
 if(incomplete.length)throw Error('The selected axis has incomplete joint factorial exposure for '+incomplete.length+' units. Increase counts or change allocations.');
 const nonzero=Array.from(counts).filter(x=>x>0),min=Math.min(...nonzero),max=Math.max(...nonzero);
 const notes=[];if(max!==min)notes.push('Unequal factorial cell sizes: equal-cell unbiased estimator, not necessarily GLS-optimal.');
 // The design is one primitive row per observed random tuple and fixed cell;
 // m residual trials are represented analytically by sigma2/m.
 const completeRows=tupleCount*nCells;
 return {rotation:true,cfg,meta,spec,cc:cs,groups,nByCell:counts,nrow,tupleCount,nCells,completeRows,notes,unitLoads,exposureCount:Object.keys(exposures).length};
}
function normalCDF(x){
 const sign=x<0?-1:1,t=1/(1+0.3275911*Math.abs(x)/Math.SQRT2);
 const erfx=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x/2);
 return 0.5*(1+sign*erfx);
}
// Acklam rational inverse-normal approximation, absolute error typically < 1e-8.
function normalQuantile(p){
 if(!(p>0&&p<1))throw Error('Normal quantile probability must lie in (0,1)');
 const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239],
 b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572],
 c=[-0.007784894002430293,-0.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],
 d=[0.007784695709041462,0.3224671290700398,2.445134137142996,3.754408661907416];
 if(p<.02425||p>1-.02425){const q=Math.sqrt(-2*Math.log(p<.5?p:1-p));const z=(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);return p<.5?z:-z;}
 const q=p-.5,r=q*q;
 return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
}
const zPower=(a,nc)=>{const z=normalQuantile(1-a/2);return Math.min(1,Math.max(0,normalCDF(-z-nc)+normalCDF(nc-z)));};
// Judd, Westfall & Kenny (2017), original two_factor_power/server.R,
// "Counterbalanced" branch. This approximates a FINITE-SAMPLE TEST, not
// the known-covariance variance, for one balanced P×Q checkerboard.
// The original formula assumes one observation per pair, independent random
// coefficient sources, no intercept-slope correlations, and a balanced
// condition assignment. It should NOT be generalized to arbitrary rotations.
function jwkCounterbalancedTest(prep,contrastVariance){
 const {cfg,spec}=prep;
 if(cfg.f!==1||cfg.r!==2||cfg.family!=='PQ'||cfg.allocations?.A!=='CC'||
    spec.axes.join('')!=='PQ'||spec.rotated.join('')!=='A'||
    cfg.blocks!==1||cfg.counts.m!==1)return null;
 const p=cfg.counts.P,q=cfg.counts.Q;
 if(!(p>2&&q>2&&p%2===0&&q%2===0))return null;
 // No intercept/slope covariance in the published counterbalanced formula.
 if(cfg.sources.some(s=>s.cov.length!==2||Math.abs(s.cov[0][1])>1e-12||
       Math.abs(s.cov[1][0])>1e-12))return null;
 const byId=Object.fromEntries(cfg.sources.map(s=>[s.id,s]));
 if(cfg.sources.some(s=>!['P','Q','PQ'].includes(s.id)))return null;
 const sP=byId.P?.cov[1][1]??0, sQ=byId.Q?.cov[1][1]??0;
 // Each P×Q pair receives only one A level; its intercept and A slope
 // are therefore both single-observation noise. With zero covariance they
 // pool with the residual exactly as the original pair intercept term does.
 const pair=byId.PQ, e=cfg.residual+(pair?.cov[0][0]??0)+(pair?.cov[1][1]??0);
 if(!(e>0))return null;
 // The raw A+ minus A- sampling variance is 4 times the variance of beta_A.
 const expectedVariance=4*(e/(p*q)+sQ/q+sP/p);
 if(Math.abs(expectedVariance-contrastVariance)>1e-8*Math.max(1,contrastVariance))return null;
 const msE=e,msQ=e+p*sQ/2,msP=e+q*sP/2;
 const denom=msE*msE/((p-2)*(q-2))+msQ*msQ/(q-2)+msP*msP/(p-2);
 if(!(denom>0))return null;
 const df=(msP+msQ-msE)**2/denom;
 if(!(df>0&&Number.isFinite(df)))return null;
 return {df,dfType:'Judd–Westfall–Kenny counterbalanced WS t df (approximate)',
   status:'structured-approx-t',
   test:'Balanced one-block P×Q checkerboard: original JWK counterbalanced Satterthwaite approximation (not exact fitted lmerTest power)',
   meanSquares:[{name:'Pair/residual',expectedMeanSquare:msE,df:(p-2)*(q-2)},
     {name:'Target×A',expectedMeanSquare:msQ,df:q-2},
     {name:'Rater×A',expectedMeanSquare:msP,df:p-2}],
   notes:['Reference df is approximate and is not the observed lmerTest REML df.']};
}
// Prospective full-source projected-mean-square Satterthwaite methods.
// These are NOT the observed fitted lmerTest Satterthwaite df. In particular,
// only the specified balanced Walsh schedules and homogeneous bottom source
// admit the independent-mean-square calculations below. See working reference
// C3.3, D7.5, D7.7(Q), D7.9 and Sections 6/12 for limitations.
function projectedRotationTest(prep,id,contrastVariance){
 const {cfg,spec,cc,meta}=prep;
 if(cfg.blocks!==1||spec.rotated.length!==cfg.f||!spec.fs.every(f=>spec.rotated.includes(f)))return null;
 const H=2**cfg.f, eff=meta.ee, counts=cfg.counts;
 const contrastWeights=root.CrossNestPower.weights(id,cfg.f);
 const c=eff.map(e=>cc.reduce((sum,cell,i)=>sum+contrastWeights[i]*signEff(cell,e,spec.fs),0));
 if(Math.abs(c[0])>1e-9)return null;
 const A2=c.reduce((sum,x)=>sum+x*x,0);
 if(!(A2>0))return null;
 const sources=Object.fromEntries(cfg.sources.map(s=>[s.id,s]));
 const quadratic=(id,v)=>{const cov=sources[id]?.cov;if(!cov)return 0;
  return v.reduce((sum,x,i)=>sum+x*cov[i].reduce((z,y,j)=>z+y*v[j],0),0);};
 const conditional=(id,cell)=>{const cov=sources[id]?.cov;if(!cov)return 0;
  const z=eff.map(e=>signEff(cell,e,spec.fs));
  return z.reduce((sum,x,i)=>sum+x*cov[i].reduce((a,y,j)=>a+y*z[j],0),0);};
 // For one jointly rotated factorial combination at each crossed-axis tuple,
 // the bottom source must have the SAME variance for every treatment cell.
 // This check admits correlated upper-level random coefficients, including
 // correlation between factorial slopes; it does not silently assume them 0.
 const isPure=c.filter((x,i)=>i>0&&Math.abs(x)>1e-9).length===1;
 let axes=[], upper={}, bottom=[], divisor=1, method='';
 if(cfg.family==='PQ'&&cfg.r===2&&spec.axes.join('')==='PQ'){
  axes=['P','Q'];upper={P:[['P',1]],Q:[['Q',1]]};bottom=[['PQ',1]];
  divisor=1;method='C3.3 two-axis Walsh projected-MS WS (all contrasts)';
 } else if(cfg.family==='D1'&&cfg.r===3&&spec.axes.join('')==='PQR'&&isPure){
  axes=['P','Q','R'];upper={P:[['P',1]],Q:[['Q',1]],R:[['R',1]],
    PQ:[['PQ',1]],PR:[['PR',1]],QR:[['QR',1]]};bottom=[['PQR',1]];
  method='D7.5 seven-MS WS (pure factorial contrast only)';
 } else if(cfg.family==='D2'&&cfg.r===3&&spec.axes.join('')==='QR'&&isPure){
  axes=['Q','R'];upper={Q:[['Q',1],['P(Q)',1/counts.P]],R:[['R',1]]};
  bottom=[['QR',1],['P(Q)R',1/counts.P]];divisor=counts.P;
  method='D7.7 Q×R reduced-axis three-MS WS (pure factorial contrast only)';
 } else if(cfg.family==='D4'&&cfg.r===3&&spec.axes.join('')==='PQ'&&isPure){
  axes=['P','Q'];upper={P:[['P',1]],Q:[['Q',1]]};
  bottom=[['PQ',1],['R(PQ)',1/counts.R]];divisor=counts.R;
  method='D7.9 P×Q reduced-axis three-MS WS (pure factorial contrast only)';
 } else return null;
 const present=new Set([...Object.values(upper).flat().map(x=>x[0]),...bottom.map(x=>x[0])]);
 if(cfg.sources.some(s=>!present.has(s.id)))return null;
 if(axes.some(x=>!(counts[x]>H&&counts[x]%H===0)))return null;
 // The actual empirical incidence is already checked by prepare(), and
 // this schedule has all predictors jointly rotated with no unrotated factors.
 const n=axes.reduce((v,x)=>v*counts[x],1);
 const pairVar=cc.map(cell=>bottom.reduce((sum,[id,k])=>sum+k*conditional(id,cell),cfg.residual/(divisor*counts.m)));
 const omega=pairVar.reduce((s,x)=>s+x,0)/pairVar.length;
 if(!(omega>0)||pairVar.some(x=>Math.abs(x-omega)>1e-8*Math.max(1,omega)))return null;
 const s={};for(const [name,terms] of Object.entries(upper))s[name]=terms.reduce((v,[id,k])=>v+k*quadratic(id,c),0);
 // Pure factorial uses a single Walsh character with magnitude sqrt(A2).
 // For 2 axes, the C3.3 weighted score/test supports simple effects as well.
 // For >=3 axes, only pure factorial (constant weight magnitude) is supported.
 const base=A2*omega;
 const ms=[], subsets=axes.reduce((arr,x)=>arr.concat(arr.map(v=>v+x)),['']).filter(Boolean);
 for(const name of subsets){
  let expected=base;
  for(const [src,val] of Object.entries(s))if(name.split('').every(a=>src.includes(a))) {
   // Source T is present in MS_S when S is a subset of T.
   // Number of replicated complementary axes multiplies its covariance.
   expected+=n/src.split('').reduce((v,a)=>v*counts[a],1)*val;
  }
  const df=name.split('').reduce((v,a)=>v*(counts[a]-H),1);
  if(!(expected>0&&df>0))return null;
  ms.push({name,expectedMeanSquare:expected,df,sign:name.length%2===1?1:-1});
 }
 const numerator=ms.reduce((v,x)=>v+x.sign*x.expectedMeanSquare,0);
 const denom=ms.reduce((v,x)=>v+x.expectedMeanSquare**2/x.df,0);
 const estimatedVariance=numerator/n;
 if(!(numerator>0&&denom>0)||Math.abs(estimatedVariance-contrastVariance)>1e-8*Math.max(1,contrastVariance))return null;
 const df=numerator*numerator/denom;
 if(!(df>0&&Number.isFinite(df)))return null;
 return {df,dfType:method+' (approximate)',status:'structured-approx-t',
  test:'Full-source expected-MS Welch–Satterthwaite approximation for canonical balanced Walsh rotation; not fitted lmerTest df',
  meanSquares:ms,notes:['Provisional full-source theoretical df (the reduced-source toggle is not implemented for rotations): verify Type I error and power by Monte Carlo before using in sample-size recommendations.']};
}
// Pooling b independent, identically designed rotation blocks preserves the
// one-block expected mean squares but multiplies every pooled source df by b.
// The variance of the averaged contrast is v_1/b. Thus the prospective
// full-source WS df is b*df_1 for the *same* pooled-source variance estimator.
// This is not the exact one-sample t test based on b block contrast estimates.
function pooledBlockRotationTest(prep,contrastVariance,id){
 const b=prep.cfg.blocks;
 if(!(Number.isInteger(b)&&b>=2))return null;
 // The incidence in prep is already one block; only the population contrast
 // variance passed to the one-block reference method must be restored.
 const cfg1={...prep.cfg,blocks:1,counts:{...prep.cfg.counts,b:1},operation:'cb'};
 const prep1={...prep,cfg:cfg1};
 const oneBlockVariance=b*contrastVariance;
 const one=jwkCounterbalancedTest(prep1,oneBlockVariance)||
           projectedRotationTest(prep1,id,oneBlockVariance);
 if(!one||one.status!=='structured-approx-t'||!(one.df>0))return null;
 return {
  ...one,
  df:b*one.df,
  dfType:'Pooled '+b+' independent blocks: '+one.dfType,
  test:'Pooled source mean squares over '+b+' independent identically designed rotation blocks; prospective Welch–Satterthwaite t (NOT the b−1 block-only t and NOT fitted lmerTest df)',
  meanSquares:(one.meanSquares||[]).map(ms=>({...ms,df:b*ms.df})),
  notes:[...(one.notes||[]),
   'Independent replication pools the same mean-square sources across blocks: contrast variance v_1/b and prospective source df b×df_1. All P/Q/R units must be newly sampled in each block.',
   'The alternative exact one-sample t on b block estimates has b−1 df; its power is for a different, more conservative analysis.']
 };
}
function refTest(prep,contrastVariance,id){
 const {cfg,spec}=prep,b=cfg.blocks;
 // (P×Q):R: different P and Q in every R, all factors vary within
 // each independent R. Each R gives an identically distributed Gaussian
 // contrast, so direct R-level score t has b*r-1 degrees of freedom.
 if(cfg.family==='D3'&&spec.axes.length===2&&spec.axes.includes('P')&&spec.axes.includes('Q')&&spec.fs.every(f=>cfg.allocations[f]==='CCC')&&b*cfg.counts.R>=2)
  return {df:b*cfg.counts.R-1,dfType:'Exact R-unit aggregate t',status:'exact-aggregate-t',test:'Independent R-level contrast scores (not lmerTest trial-level t)'};
 // Keep the *same* inferential approach when adding independent blocks.
 // If a defensible structured one-block WS estimator exists, pool its MS
 // sources across all blocks; do not silently replace it with df=b−1.
 if(b>=2){
  const pooled=pooledBlockRotationTest(prep,contrastVariance,id);
  if(pooled)return pooled;
  // Without a justified pooled-source df, retain the SAME exploratory
  // known-covariance z benchmark used for one block. Swapping silently to
  // the b−1 block-only t would again compare different statistical tests.
  return {df:null,dfType:'Exploratory z for replicated rotation (known covariance)',status:'exploratory-z',
   test:'Oracle-covariance normal benchmark for b independently resampled rotation blocks; not fitted-model power',
   notes:['No validated pooled-source df was available for this rotation/contrast, so the identical one-block exploratory z method is retained after scaling the exact population variance by 1/b.',
    'An exact alternative is a one-sample t test of b independent block contrasts (df=b−1), but it is a different, potentially much more conservative test and is NOT the displayed power.']};
 }
 const jwk=jwkCounterbalancedTest(prep,contrastVariance);if(jwk)return jwk;
 const projected=projectedRotationTest(prep,id,contrastVariance);if(projected)return projected;
 return {df:null,dfType:'Exploratory z (known covariance)',status:'exploratory-z',test:'Oracle-covariance normal test; not calibrated fitted-LMM power'};
}
function evaluate(prep,id,alpha){
 if(!prep?.rotation)throw Error('Expected a prepared rotation incidence.');
 const {cfg,cc,groups,meta,nByCell,nrow}=prep,fs=meta.ff,ee=meta.ee,nEff=ee.length,bs=cfg.blocks;
 const w=root.CrossNestPower.weights(id,cfg.f),delta=cc.reduce((s,c,i)=>s+w[i]*Number(cfg.means[key(c)]),0);
 if(!Number.isFinite(delta))throw Error('Nonfinite fixed-cell mean');
 let resV=0;for(let ci=0;ci<cc.length;ci++)resV+=w[ci]*w[ci]*cfg.residual/(nByCell[ci]*cfg.counts.m*bs);
 let v=resV;const pieces=[];
 for(const src of groups){let contribution=0,weightedSquares=0,groupCount=0;const G=src.spec.cov,loading=new Float64Array(nEff);
  for(const cellSums of src.values.values()){
   loading.fill(0);for(let ci=0;ci<cc.length;ci++){const wt=w[ci]/nByCell[ci],off=ci*nEff;if(wt!==0)for(let j=0;j<nEff;j++)loading[j]+=wt*cellSums[off+j];}
   let one=0;for(let j=0;j<nEff;j++)for(let k=0;k<nEff;k++)one+=loading[j]*G[j][k]*loading[k];
   if(one < -1e-8)throw Error('Random source covariance appears invalid: '+src.spec.id);
   one=Math.max(0,one);contribution+=one;weightedSquares+=one*one;if(one>1e-15)groupCount++;
  }
  v+=contribution/bs;pieces.push({name:src.spec.id,variance:contribution/bs,n:groupCount,neff:weightedSquares>0?contribution*contribution/weightedSquares*bs:0});
 }
 if(!Number.isFinite(v)||v<=0)throw Error('Sampling variance is nonpositive or nonfinite; check covariance and trial inputs.');
 const SE=Math.sqrt(v),nc=Math.abs(delta)/SE,test=refTest(prep,v,id),alphas=[alpha??cfg.alpha,(alpha??cfg.alpha)/(cfg.k2||2),(alpha??cfg.alpha)/(cfg.k4||4)];
 const powerFn=a=>test.df!==null&&root.StatMath?.power?root.StatMath.power(a,test.df,nc):zPower(a,nc);
 const powers=alphas.map(powerFn);
 return {id,delta,SE,variance:v,df:test.df,dfType:test.dfType,meanSquares:test.meanSquares||[],power:powers[0],powers,pieces,residualVariance:resV,nObs:nrow*cfg.counts.m*bs,method:test.test,status:test.status,rotationFactors:prep.spec.rotated.slice(),rotationAxes:prep.spec.axes.slice(),notes:prep.notes.concat(test.notes||[]),cellCounts:Array.from(nByCell),estimator:'Equal-factorial-cell estimator; exact assumed-model population variance'};
}
function analyze(cfg,ids){const prep=make(cfg);return {prep,results:ids.map(id=>evaluate(prep,id))};}
function solve(cfg,id,goal,desired,opts={}){
 if(!(desired>0&&desired<1))throw Error('Target power must be in (0,1).');
 const alpha=opts.alpha??cfg.alpha,prep=make(cfg),base=evaluate(prep,id,alpha);
 if(goal==='effect'){
  let lo=0,hi=1;const pow=nc=>base.df!==null&&root.StatMath?.power?root.StatMath.power(alpha,base.df,nc):zPower(alpha,nc);
  while(pow(hi)<desired&&hi<1e6)hi*=2;
  for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(pow(mid)<desired)lo=mid;else hi=mid;}
  return {value:base.SE*hi,achieved:pow(hi),unit:'outcome units',testStatus:base.status};
 }
 if(![...RS.slice(0,cfg.r),'m'].includes(goal))throw Error('Unsupported sample-size goal '+goal);
 const spec=prep.spec,parents=PARENTS[cfg.family]||{},nFixed=spec.fs.filter(f=>!spec.rotated.includes(f)&&cfg.allocations[f][spec.rs.indexOf(goal)]==='N'&&!(parents[goal]||[]).some(p=>cfg.allocations[f][spec.rs.indexOf(p)]==='N')).length;
 const step=goal==='m'?1:(spec.axes.includes(goal)?spec.K*(2**nFixed):2**nFixed);const min=goal==='m'?1:Math.max(2,step);const limit=opts.limit||(goal==='m'?3000:goal==='P'?10000:2000);
 function at(n){const x={...cfg,counts:{...cfg.counts,[goal]:n}};return evaluate(make(x),id,alpha).power;}
 let high=Math.max(min,Math.ceil(cfg.counts[goal]/step)*step),p=at(high);
 if(p<desired){while(high<limit){const old=high;high=Math.min(Math.floor(limit/step)*step,Math.ceil(Math.max(high*1.6,high+step)/step)*step);if(high<=old)break;p=at(high);if(p>=desired)break;}}
 if(p<desired)throw Error('Target power not reached within search limit '+limit+'.');
 let low=min/step,right=high/step;
 while(low<right){const mid=Math.floor((low+right)/2),p=at(mid*step);if(p>=desired)right=mid;else low=mid+1;}
 return {value:right*step,achieved:at(right*step),unit:goal==='m'?'residual trials per cell':goal+' units per parent',step,testStatus:base.status};
}
function install(){
 const old=root.CrossNestPower;
 if(!old||old.__rotationInstalled)throw Error('Load crossnest-power.js before crossnest-rotation.js');
 const base={prepare:old.prepare,evaluate:old.evaluate,analyze:old.analyze,solve:old.solve};
 old.prepare=cfg=>isRot(cfg)?make(cfg):base.prepare(cfg);
 old.evaluate=(prep,id,alpha)=>prep?.rotation?evaluate(prep,id,alpha):base.evaluate(prep,id,alpha);
 old.analyze=(cfg,ids)=>isRot(cfg)?analyze(cfg,ids):base.analyze(cfg,ids);
 old.solve=(cfg,id,goal,desired,opts)=>isRot(cfg)?solve(cfg,id,goal,desired,opts):base.solve(cfg,id,goal,desired,opts);
 old.__rotationInstalled=true;
}
root.CrossNestRotation={version:'0.1',date:'29/11/2026',choices,eligible,resolve,prepare:make,evaluate,analyze,solve,zPower,normalCDF,normalQuantile,install};
if(root.CrossNestPower)install();
if(typeof module!=='undefined'&&module.exports)module.exports=root.CrossNestRotation;
})(typeof globalThis!=='undefined'?globalThis:window);
