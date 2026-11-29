/* CrossNest observation workload v2.5 (27 November 2026) — shared by all nine design pages.
 * Counts the rows in the balanced full-factorial allocation, not just random tuples.
 * Within-C predictors generate two levels per random tuple; N predictors are
 * assigned to independent root/anchor groups. Incompatible N assignments remove
 * a fraction of tuples. Each random-unit count includes its nested ancestors.
 * Independent blocks introduce NEW random units. Multi-random rotation workload comes from actual observed assignment incidence.
 */
(function(root){'use strict';
const R=['P','Q','R'],F=['A','B','C'];
const PARENTS={P:{},PQ:{},'P:Q':{P:['Q']},'Q:P':{Q:['P']},D1:{},D2:{P:['Q']},D3:{P:['R'],Q:['R']},D4:{R:['P','Q']},D5:{P:['Q','R'],Q:['R']}};
const validOperations=new Set(['complete','replicate','cb','repcb','replicate-cb']);
const int=(x,k,minimum)=>{if(!Number.isSafeInteger(x)||x<minimum)throw Error(k+' must be an integer ≥ '+minimum);return x;};
function calculate(cfg){
 if(!cfg||!Number.isInteger(cfg.f)||cfg.f<1||cfg.f>3||!Number.isInteger(cfg.r)||cfg.r<1||cfg.r>3)throw Error('Unsupported factor dimensions');
 const ll=R.slice(0,cfg.r),ff=F.slice(0,cfg.f),parents=PARENTS[cfg.family];
 if(!parents)throw Error('Unknown random-factor nesting structure');
 if(!validOperations.has(cfg.operation||'complete'))throw Error('Unknown observation allocation');
 if(cfg.r>1 && ['cb','repcb','replicate-cb'].includes(cfg.operation)){
  if(!root.CrossNestRotation)throw Error('Load rotation engine before calculating workload.');
  const prep=root.CrossNestRotation.prepare(cfg),blocks=/^(repcb|replicate-cb)$/.test(cfg.operation)?cfg.blocks:1;
  const m=int(cfg.counts.m,'m',1),total=prep.nrow*m*blocks,units={};
  for(const l of ll){
   const loads=[...prep.unitLoads[l].values()].map(x=>x*m);
   const countsPerUnit=loads.length?Math.min(...loads):0;
   const peak=loads.length?Math.max(...loads):0;
   const ancestry=new Set();const walk=x=>{for(const a of parents[x]||[]){ancestry.add(a);walk(a);}};walk(l);
   const planned=cfg.counts[l]*[...ancestry].reduce((v,p)=>v*cfg.counts[p],1);
   units[l]={perUnit:countsPerUnit,perUnitMax:peak,distinct:loads.length*blocks,plannedDistinct:planned*blocks,perBlock:loads.length,nestedWithin:[...ancestry]};
  }
  const cellCounts=Array.from(prep.nByCell, n=>n*m*blocks);
  const cells=cellCounts.length,perCellMin=Math.min(...cellCounts),perCellMax=Math.max(...cellCounts);
  const tuples=prep.tupleCount;
  return {total,units,blocks,trialRepetitions:m,observationsPerBlock:prep.nrow*m,freeFactors:null,rotation:true,
          observedTuplesPerBlock:tuples,observedCellsPerBlock:prep.nrow,
          cellCounts,cells,perCellMin,perCellMax};
 }
 const blocks=/^(replicate|repcb|replicate-cb)$/.test(cfg.operation)?int(cfg.blocks,'b',2):1;
 const m=int(cfg.counts.m,'m',1),n={};
 for(const l of ll)n[l]=int(cfg.counts[l],l,2);
 let denominator=1,unrestricted=0;
 const anchorsByFactor={};
 for(const f of ff){
  const code=cfg.allocations[f];
  if(typeof code!=='string'||code.length!==ll.length||/[^NC]/.test(code))throw Error('Invalid N/C allocation for '+f);
  const nested=ll.filter((l,i)=>code[i]==='N');
  if(!nested.length){unrestricted++;anchorsByFactor[f]=[];continue;}
  // Roots are N units that have no ancestor N; their signs are independently balanced.
  const roots=nested.filter(l=>!(parents[l]||[]).some(parent=>nested.includes(parent)));
  anchorsByFactor[f]=roots;
  denominator*=2**(roots.length-1);
 }
 // Balanced population assignments at each random level must be equally divisible.
 for(const l of ll){
  const local=ff.filter(f=>anchorsByFactor[f].includes(l)).length;
  const groups=2**local;
  if(n[l]%groups!==0)throw Error('Balanced design requires '+l+' divisible by '+groups+' (currently '+n[l]+').');
 }
 const tuples=ll.reduce((v,l)=>v*n[l],1);
 const total=tuples*(2**unrestricted)/denominator*m*blocks;
 if(!Number.isSafeInteger(total)||total<1)throw Error('Observation count exceeds safe integer precision');
 const units={};
 for(const l of ll){
  // True random-unit IDs include the coordinates of ALL hierarchical ancestors.
  const ancestor=new Set();
  function include(p){for(const a of parents[p]||[]){if(!ancestor.has(a)){ancestor.add(a);include(a);}}}
  include(l);
  const perBlock=n[l]*[...ancestor].reduce((v,a)=>v*n[a],1);
  // Some nested units are never observed when their crossed ancestors receive
  // incompatible N assignments (e.g. R:(P×Q) when A is NN at P and Q).
  const subgroup=new Set([l,...ancestor]);
  let possibleFraction=1;
  for(const f of ff){const anchored=anchorsByFactor[f].filter(a=>subgroup.has(a)).length;
   if(anchored>1)possibleFraction/=2**(anchored-1);
  }
  const plannedDistinct=perBlock*blocks;
  const distinct=plannedDistinct*possibleFraction;
  const observations=total/distinct;
  if(!Number.isSafeInteger(distinct)||!Number.isSafeInteger(observations))throw Error('The allocation does not yield equal integer observations per '+l+' unit.');
  units[l]={perUnit:observations,distinct,plannedDistinct,perBlock,nestedWithin:[...ancestor]};
 }
 return {total,units,blocks,trialRepetitions:m,observationsPerBlock:total/blocks,freeFactors:unrestricted};
}
const nf=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
function render(container,cfg,names={}){
 if(typeof container==='string')container=document.getElementById(container);
 if(!container)return null;
 const content=container.querySelector('[data-cn-obs-content]');
 const note=container.querySelector('[data-cn-obs-note]');
 try{
  const result=calculate(cfg);
  const safe=x=>String(x).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  content.innerHTML='<div class="cn-obs-total"><strong>'+nf.format(result.total)+'</strong><span>Total observations</span></div>'+
   (result.rotation?'<p class="cn-obs-breakdown">'+nf.format(result.cells)+' factorial treatment cells · '+
     (result.perCellMin===result.perCellMax?nf.format(result.perCellMin):nf.format(result.perCellMin)+'–'+nf.format(result.perCellMax))+
     ' observations per treatment cell · '+nf.format(result.observedCellsPerBlock)+' observed unit–treatment combinations per block × '+nf.format(result.trialRepetitions)+' trial'+(result.trialRepetitions===1?'':'s')+'</p>':'')+
   '<div class="cn-obs-items">'+Object.entries(result.units).map(([l,u])=>
   '<div class="cn-obs-item"><span class="cn-obs-letter">'+l+'</span><div class="cn-obs-label"><strong>'+safe(names[l]||l)+'</strong><small>'+nf.format(u.distinct)+' observed units'+(u.distinct!==u.plannedDistinct?' of '+nf.format(u.plannedDistinct)+' possible':'')+(u.nestedWithin.length?' · nested':'')+'</small></div><div class="cn-obs-value"><strong>'+(u.perUnitMax!==undefined&&u.perUnitMax!==u.perUnit?nf.format(u.perUnit)+'–'+nf.format(u.perUnitMax):nf.format(u.perUnit))+'</strong><small>observations / '+safe(l)+' unit</small></div></div>').join('')+'</div>';
  note.textContent=(result.rotation?'Rotation workload uses retained random-unit × treatment incidence, not the unrotated full factorial. Each rotated predictor has one level at a given lowest-level combination. ':'Per-unit workload across all conditions and trials, within one independent block. ')+(result.blocks>1?'Total includes '+result.blocks+' independent blocks with new random units. ':'')+'Balanced allocations assumed; random units with no observations are excluded.'+(cfg.r===1?' Counterbalancing changes presentation order, not the number of observations.':'');
  container.dataset.valid='true';
  return result;
 }catch(e){
  content.innerHTML='<p class="cn-obs-error">Counts unavailable: '+String(e.message).replace(/[&<>]/g,'')+'</p>';
  note.textContent='Check the balanced N/C assignments and random-unit counts above.';
  container.dataset.valid='false';
  return null;
 }
}
root.CrossNestObservations={calculate,render,PARENTS};
if(typeof module!=='undefined'&&module.exports)module.exports=root.CrossNestObservations;
})(typeof globalThis!=='undefined'?globalThis:window);
