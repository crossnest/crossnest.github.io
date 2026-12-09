/* CrossNest 1×2 v2.3 — observation workload panel */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const codes={crossed:['NN','NC','CN','CC'],pinq:['NN','NC','CC'],qinp:['NN','CN','CC']};
const sourceDefs={
 crossed:[{id:'P',group:'P',members:['P']},{id:'Q',group:'Q',members:['Q']},{id:'PQ',group:'Q',members:['P','Q']}],
 pinq:[{id:'P(Q)',group:'P',members:['P','Q']},{id:'Q',group:'Q',members:['Q']}],
 qinp:[{id:'P',group:'P',members:['P']},{id:'Q(P)',group:'Q',members:['P','Q']}]
};
// Illustrative random-intercept defaults only; every A slope starts at zero.
const defaultVariance={'P|0':100,'P|A':0,'Q|0':64,'Q|A':0,'PQ|0':0,'PQ|A':0,'P(Q)|0':100,'P(Q)|A':0,'Q(P)|0':64,'Q(P)|A':0};
const state={family:'crossed',names:{P:'Participants',Q:'Targets'},fixedName:'Priming',levelNames:{minus:'A−',plus:'A+'},allocation:'CC',operation:'complete',b:3,overlay:'none',meanMode:'cells',chart:'line',means:{minus:97,plus:103},variances:{...defaultVariance},correlations:{},randomTab:'variance',counts:{p:40,q:20,m:2,b:3},mcCounts:{p:40,q:20,m:2,b:3},mcOverrides:{p:false,q:false,m:false,b:false},mcTextDirty:false};
const symbols={P:'P',Q:'Q'};
const safe=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const isCB=()=>state.operation==='cb'||state.operation==='replicate-cb';
const isRep=()=>state.operation==='replicate'||state.operation==='replicate-cb';
const cbEligible=()=>state.family==='crossed'&&state.allocation==='CC';
const rotationScheme=$('balanceScheme');if(rotationScheme){rotationScheme.replaceChildren(new Option('P × Q','PQ'));}
const rotationFactors=$('cnRotationFactors');if(rotationFactors){rotationFactors.replaceChildren(new Option('A','A'));}
function enforceCB(){if(!cbEligible()&&isCB())state.operation=isRep()?'replicate':'complete';CrossNestAllocation.sync($('cnAllocationControl'),{operation:state.operation,symbol:codeFormula(),eligible:cbEligible(),blocks:state.b,showScheme:true,note:cbEligible()?(isCB()?'Rotation now computes observed incidence and population variance. The one-block normal power benchmark is exploratory; validate fitted-model tests using R.':isRep()?'Replications use new P and Q units in each block.':'Balanced design schematic; not a literal trial schedule.'):'Rotation requires fully crossed P × Q and a CC predictor.',disabledReason:'Requires P × Q with a CC predictor.'});const factorBox=$('cnRotationFactorsBox');if(factorBox)factorBox.hidden=!isCB();}

const sourceLabel=id=>({P:state.names.P,Q:state.names.Q,PQ:`${state.names.P} × ${state.names.Q}`,'P(Q)':`${state.names.P} (${state.names.Q})`,'Q(P)':`${state.names.Q} (${state.names.P})`})[id]||id;
const formula=()=>state.family==='crossed'?`${state.names.P} × ${state.names.Q}`:state.family==='pinq'?`${state.names.P} : ${state.names.Q}`:`${state.names.Q} : ${state.names.P}`;
const codeFormula=()=>state.family==='crossed'?'P × Q':state.family==='pinq'?'P : Q':'Q : P';
const designCode=()=>`${state.allocation} | ${isRep()?'R('+ (isCB()?'Rotation('+codeFormula()+')':codeFormula())+')':isCB()?'Rotation('+codeFormula()+')':codeFormula()}`;
const explainFamily=()=>window.CrossNestRandomUI[2].describe(state.family,state.names);
const humanLevel=c=>{
 if(c==='CC')return 'Measurement-level (CC)';
 if(c==='NN')return state.family==='pinq'?`${state.names.Q}-level (NN)`:state.family==='qinp'?`${state.names.P}-level (NN)`:`${state.names.P} × ${state.names.Q}-level (NN)`;
 if(c==='NC')return state.family==='pinq'?`${state.names.P} (within ${state.names.Q})-level (NC)`:`${state.names.P}-level (NC)`;
 return state.family==='qinp'?`${state.names.Q} (within ${state.names.P})-level (CN)`:`${state.names.Q}-level (CN)`;
};
function assignUnit(u,n,between){if(!between)return null;return u<=n/2?1:-1;}
function rootCondition(p,q){const code=state.allocation;
 const pSign=assignUnit(p,4,code[0]==='N'),qSign=assignUnit(q,4,code[1]==='N');
 if(pSign!==null&&qSign!==null&&pSign!==qSign)return {obs:false};
 const one=pSign!==null?pSign:qSign!==null?qSign:null;
 return {obs:true,sign:one};
}
function childCondition(family,p,q){
 if(family==='pinq'){
   const parent=Math.ceil(p/2);
   if(q!==parent)return {obs:false};
   if(state.allocation==='NN')return {obs:true,sign:parent<=2?1:-1};
   if(state.allocation==='NC')return {obs:true,sign:p%2?1:-1};
   return {obs:true,sign:null};
 }
 const parent=Math.ceil(q/2);
 if(p!==parent)return {obs:false};
 if(state.allocation==='NN')return {obs:true,sign:parent<=2?1:-1};
 if(state.allocation==='CN')return {obs:true,sign:q%2?1:-1};
 return {obs:true,sign:null};
}
function assignCell(p,q){
 let output=state.family==='crossed'?rootCondition(p,q):childCondition(state.family,p,q);
 if(!output.obs)return output;
 if(isCB()&&output.sign===null){
   // Rotation allocation with one treatment per observed pair:
   // valid in the crossed design for CC. Nested CC requires additional
   // scheduling beyond distinct child unit combinations; do not fake it.
   if(state.family==='crossed')return {obs:true,sign:(p+q)%2?1:-1};
   return {obs:true,sign:null,unsupported:true};
 }
 return output;
}
function clsFor(cell){if(!cell.obs||cell.unsupported)return 'fxNone';if(state.overlay==='none')return '';
 if(cell.sign===null)return 'fxBoth';return cell.sign===1?'fxPlus':'fxMinus';}
function textFor(cell){if(!cell.obs)return state.overlay==='none'?'—':'none';if(cell.unsupported)return 'n/a';if(state.overlay==='none')return 'obs';return cell.sign===null?'+/−':cell.sign===1?'+':'−';}
function countObsIllustration(){let sum=0;const pMax=state.family==='pinq'?8:4;const qMax=state.family==='qinp'?8:4;for(let p=1;p<=pMax;p++)for(let q=1;q<=qMax;q++)if(assignCell(p,q).obs)sum++;return sum;}
function drawSchematic(){
 $('designCode').textContent=designCode();$('mcDesignCode').textContent=designCode();
 $('schematicBadge').textContent='Illustrative';
 window.CrossNestCommonDesign.syncOverlayButtons(document,state.overlay,window.CrossNestFixedUI[1].overlayNames({A:state.fixedName}));
 $('schematicExplanation').textContent=explainFamily()+' Grey cells are not observed in any overlay.'+(state.overlay==='none'?' Select a fixed predictor above to see its condition allocation.':' Colored cells show the A allocation.');
 const pMax=state.family==='pinq'?8:4;const qMax=state.family==='qinp'?8:4;
 const blocks=isRep()?Math.min(state.b,2):1;
 const panels=[];
 for(let block=1;block<=blocks;block++){
  let head='<tr><th></th>'+Array.from({length:qMax},(_,j)=>`<th>Q${(block-1)*qMax+j+1}</th>`).join('')+'</tr>';
  let body='';
  for(let p=1;p<=pMax;p++){
    body+=`<tr${state.family==='pinq'&&p%2===1&&p>1?' class="groupSep"':''}><th class="rowHead">P${(block-1)*pMax+p}</th>`;
    for(let q=1;q<=qMax;q++){
      const cell=assignCell(p,q),status=clsFor(cell),txt=textFor(cell);
      const parent=state.family==='pinq'?`P${(block-1)*pMax+p} nested in Q${(block-1)*qMax+Math.ceil(p/2)}`:state.family==='qinp'?`Q${(block-1)*qMax+q} nested in P${(block-1)*pMax+Math.ceil(q/2)}`:'P and Q crossed';
      body+=`<td><div class="schemCell ${!cell.obs?'blank':status}" title="${safe(parent+(cell.sign===null?' · both levels':` · A${cell.sign===1?'+':'−'}`))}">${txt}</div></td>`;
    }
    body+='</tr>';
  }
  const desc=state.family==='crossed'?'Each P row is crossed with the Q columns.':state.family==='pinq'?'Every P row belongs to exactly one Q column.':'Every Q column belongs to exactly one P row.';
  const title=isRep()?`Block ${block} · ${codeFormula()}`:codeFormula();
  panels.push(`<div class="schematicCard"><h3>${safe(title)}</h3><p>${safe(desc)}</p><div class="schematicWrap"><table class="schematicTable"><thead>${head}</thead><tbody>${body}</tbody></table></div></div>`);
 }
 $('schematic').innerHTML=`<div class="schematicPanels">${panels.join('')}</div>`;
 const leg=state.overlay==='none'?[['','Observed'],['blank','Not observed']]:[['fxBoth','A+ and A− (both)'],['fxPlus','A+ only'],['fxMinus','A− only'],['fxNone','None / not observed']];
 $('schematicLegend').innerHTML=leg.map(([cls,l])=>`<span class="legendItem"><i class="legendSwatch ${cls}"></i>${safe(l)}</span>`).join('');
 const pShow=state.family==='pinq'?8:4,qShow=state.family==='qinp'?8:4;
 $('schemaNote').textContent=`${pShow} P × ${qShow} Q illustrative units; ${countObsIllustration()} observed lowest-level combinations per block.`+(isRep()?` Blocks 1–2 of ${state.b} shown. Every block has new random-unit IDs.`:'')+(isCB()?' Rotation assigns exactly one A level per P×Q pair using the Walsh product.':'');
 window.CrossNestRSS?.sync(document.querySelector('.cn-rss'),{r:2,family:state.family,overlay:state.overlay,isRep:isRep(),isRotation:isCB()});
}
function updateAllocation(){
 if(!codes[state.family].includes(state.allocation))state.allocation=state.family==='pinq'?'NC':state.family==='qinp'?'CN':'CC';
 $('allocation').innerHTML=['CC','CN','NC','NN'].map(c=>`<option value="${c}" ${codes[state.family].includes(c)?'':'disabled'}>${safe(humanLevel(c))}${codes[state.family].includes(c)?'':' — unavailable'}</option>`).join('');
 $('allocation').value=state.allocation;
 $('validChip').textContent=`${codes[state.family].length} options per predictor`;
 $('allocationChips').innerHTML=window.CrossNestRandomUI[2].badges(state.allocation,'nc','between');
 const explanation=state.allocation==='CC'?'Each eligible lowest-level unit is exposed to both conditions in the complete design.':`Each grouping unit where A is N is assigned to exactly one condition; ${state.allocation==='NN'?'both P and Q impose a between-unit restriction':'the other random factor can contain both conditions'}.`;
 $('allocationHint').textContent=explanation;
}
function updateWarning(){
 // Constraints are reported in the shared allocation note by enforceCB().
}
function updateFamily(){
 enforceCB();
 $('familyHint').textContent=explainFamily();$('familyBadge').textContent=state.family==='crossed'?'Crossed':'Nested';$('familyFormula').textContent=formula();$('familyDescription').textContent=explainFamily();
 $('bPlanBox').hidden=!isRep();$('mcBlocksBox').hidden=!isRep();
 state.b=Math.max(2,Number($('replicationCount').value)||3);$('replicationCount').value=state.b;
 const pSuffix=state.family==='pinq'?` · per ${state.names.Q}`:' · total';
 const qSuffix=state.family==='qinp'?` · per ${state.names.P}`:' · total';
 $('nPLabel').textContent=`${state.names.P} (P)${pSuffix}`;
 $('nQLabel').textContent=`${state.names.Q} (Q)${qSuffix}`;
 $('mcPLabel').textContent=`${state.names.P} (P)${pSuffix}`;
 $('mcQLabel').textContent=`${state.names.Q} (Q)${qSuffix}`;
 updateAllocation();updateWarning();drawSchematic();drawSources();drawOverview();drawResults();updateMcCode();
}
function drawMeans(){
 const mn=state.means.minus,mx=state.means.plus;
 if(document.activeElement!==$('meanMinus'))$('meanMinus').value=mn;if(document.activeElement!==$('meanPlus'))$('meanPlus').value=mx;
 const minusLabel=document.querySelector('label[for="meanMinus"]');if(minusLabel)minusLabel.textContent=state.fixedName+': '+state.levelNames.minus;
 const plusLabel=document.querySelector('label[for="meanPlus"]');if(plusLabel)plusLabel.textContent=state.fixedName+': '+state.levelNames.plus;
 if(document.activeElement!==$('grandMean'))$('grandMean').value=+((mn+mx)/2).toFixed(5);if(document.activeElement!==$('meanDiff'))$('meanDiff').value=+(mx-mn).toFixed(5);
 $('deltaPreview').textContent=+(mx-mn).toFixed(4);
 const label=state.fixedName;
 $('contrastTitle').textContent=`${label} A+ − A−`;
 const axis=window.CrossNestChartAxis.ticks([mn,mx],state.chart),{lo,hi}=axis;
 const y=v=>206-(v-lo)/(hi-lo)*170;
 const x1=100,x2=302;
 let svg=`<svg viewBox="0 0 395 247" role="img" aria-label="Expected means in A− and A+">`;
 for(const val of axis.ticks){const yy=y(val);svg+=`<line x1="55" y1="${yy}" x2="368" y2="${yy}" stroke="#e8eff6"/><text x="46" y="${yy+3}" text-anchor="end" fill="#768da3" font-size="10">${axis.format(val)}</text>`;}
 if(state.chart==='line')svg+=`<path d="M${x1},${y(mn)} L${x2},${y(mx)}" stroke="#2875cd" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="${x1}" cy="${y(mn)}" r="6" fill="#2875cd"/><circle cx="${x2}" cy="${y(mx)}" r="6" fill="#cf8140"/>`;
 else for(const [x,v,c] of [[x1,mn,'#2875cd'],[x2,mx,'#cf8140']])svg+=`<rect x="${x-24}" y="${Math.min(y(v),y(0))}" width="48" height="${Math.abs(y(0)-y(v))}" fill="${c}" rx="5"/>`;
 svg+=`<text x="${x1}" y="229" text-anchor="middle" fill="#56748f" font-size="12">${safe(state.levelNames.minus)}</text><text x="${x2}" y="229" text-anchor="middle" fill="#56748f" font-size="12">${safe(state.levelNames.plus)}</text><text x="198" y="21" text-anchor="middle" fill="#3a6689" font-size="12" font-weight="700">δ = ${+((mx-mn).toFixed(2))}</text></svg>`;
 $('meanGraph').innerHTML=svg+`<div class="cn4-axis-title">${safe(state.fixedName)} (horizontal axis)</div>`; drawResults(); updateMcCode();
}
function slopeActive(src){
 if(isCB()&&state.family==='crossed'&&state.allocation==='CC'&&src.id==='PQ')return false;
 return src.members.every(l=>state.allocation[l==='P'?0:1]==='C');
}
const groupSources=g=>sourceDefs[state.family].filter(s=>s.group===g);
function drawSources(){
 const list=$('varianceRows');
 const previousOpen={};list.querySelectorAll('details[data-group]').forEach(d=>previousOpen[d.dataset.group]=d.open);
 list.replaceChildren();
 for(const g of ['P','Q']){
  const sources=groupSources(g),wrapper=document.createElement('details');
  wrapper.className='randomGroup';wrapper.dataset.group=g;wrapper.open=previousOpen[g]!==false;
  const summary=document.createElement('summary');
  summary.textContent=`${g}. ${state.names[g]} · ${sources.length} source${sources.length>1?'s':''}`;
  const content=document.createElement('div');content.className='rGroupBody';
  wrapper.appendChild(summary);
  for(const src of sources){
   const id=src.id,active=slopeActive(src);const panel=document.createElement('div');panel.className='sourceBox';
   let rows='';for(const eff of ['0','A']){
    const on=eff==='0'||active,k=id+'|'+eff,value=state.variances[k]??(eff==='0'?2:0.5);
    rows+=`<div class="parameterRow ${on?'':'inactive'}"><label for="input-${safe(id.replace(/[^A-Z]/g,''))}-${eff}">σ²(${safe(sourceLabel(id))}${eff==='A'?' × A':''})${on?'':'<span class="paramReason">Aliased in this allocation · retained for comparisons</span>'}</label><input type="number" min="0" step="any" data-variance="${safe(k)}" id="input-${safe(id.replace(/[^A-Z]/g,''))}-${eff}" value="${value}"></div>`;
   }
   panel.innerHTML=`<div class="sourceHead"><span>${safe(sourceLabel(id))}</span><span class="pairTag">${safe(id)}</span></div><div class="sourceBody">${rows}</div>`;content.appendChild(panel);
  }
  wrapper.appendChild(content);list.appendChild(wrapper);
 }
 list.querySelectorAll('[data-variance]').forEach(i=>i.addEventListener('input',()=>{if(i.value!==''&&Number.isFinite(Number(i.value)))state.variances[i.dataset.variance]=Number(i.value);drawOverview();drawResults();updateMcCode();}));
 const corr=$('correlationRows');corr.innerHTML=sourceDefs[state.family].map(src=>{const active=slopeActive(src),id=src.id,k=id+'|0A',val=state.correlations[k]??0;
  return `<div class="corrRow ${active?'':'inactive'}"><label for="rho-${id.replace(/\W/g,'')}">ρ(${safe(sourceLabel(id))}: Intercept, A)${active?'':'<span class="paramReason">Retained; slope currently aliased</span>'}</label><input id="rho-${id.replace(/\W/g,'')}" data-correlation="${safe(k)}" type="number" min="-1" max="1" step="0.05" value="${val}"></div>`;
 }).join('');
 corr.querySelectorAll('[data-correlation]').forEach(i=>i.addEventListener('input',()=>{const v=Number(i.value);if(i.value!==''&&Number.isFinite(v)){state.correlations[i.dataset.correlation]=v;drawResults();updateMcCode();}}));
}
function drawOverview(){
 const defs=sourceDefs[state.family],active=defs.filter(s=>slopeActive(s)).length;
 $('sourceCount').textContent=defs.length;$('slopeCount').textContent=active;
 $('unitSummary').textContent=codeFormula();
 $('sourceOverview').innerHTML=defs.map(d=>`<div class="summaryCard"><strong>${safe(sourceLabel(d.id))}</strong><small>${slopeActive(d)?'Random intercept + A slope':'Random intercept; A slope aliased in this design'}</small></div>`).join('');
 $('aliasTable').innerHTML=defs.filter(d=>!slopeActive(d)).map(d=>`<tr><td>${safe(sourceLabel(d.id))} × A</td><td>Condition-specific intercept; variance depends on σ²(0), σ²(A), and ρ(0,A).</td></tr>`).join('')||'<tr><td colspan="2">No aliased A slopes in this allocation.</td></tr>';
}
function sizeCounts(nP=state.counts.p,nQ=state.counts.q,m=state.counts.m,b=state.counts.b){
 const useB=isRep()?Math.max(2,b):1;
 if(state.family==='crossed')return useB*nP*nQ*m*(state.allocation==='NN'?0.5:(state.allocation==='CC'&&!isCB()?2:1));
 // Nested design: the child count is per parent, so the total is nP × nQ.
 return useB*nP*nQ*m*(state.allocation==='CC'&&!isCB()?2:1);
}
function checkSizeConstraints(){
 const p=state.counts.p,q=state.counts.q;let issues=[];
 if(state.family==='crossed'){
   if(state.allocation[0]==='N'&&p%2!==0)issues.push('P must be divisible by 2.');
   if(state.allocation[1]==='N'&&q%2!==0)issues.push('Q must be divisible by 2.');
 }else if(state.family==='pinq'){
   if(state.allocation==='NC'&&p%2!==0)issues.push('P units per Q must be divisible by 2 for NC allocation.');
   if(state.allocation==='NN'&&q%2!==0)issues.push('Q units need equal numbers in both conditions.');
   if(state.allocation==='NC'&&p<2)issues.push('At least two P units per Q are needed for within-Q treatment allocation.');
 }else{
   if(state.allocation==='CN'&&q%2!==0)issues.push('Q units per P must be divisible by 2 for CN allocation.');
   if(state.allocation==='NN'&&p%2!==0)issues.push('P units need equal numbers in both conditions.');
   if(state.allocation==='CN'&&q<2)issues.push('At least two Q units per P are needed for within-P treatment allocation.');
 }
 if(issues.length)issues.unshift('Balanced-count check:');
 return issues.join(' ');
}
function cnPowerConfig(useMC=false){
 const n=useMC?state.mcCounts:state.counts,cc={},sources=sourceDefs[state.family].map(s=>{
  const v0=Number(state.variances[s.id+'|0']??0),va=Number(state.variances[s.id+'|A']??0),rho=Number(state.correlations[s.id+'|0A']??0);
  return {id:s.id,members:s.members,cov:[[v0,rho*Math.sqrt(v0*va)],[rho*Math.sqrt(v0*va),va]]};
 });
 return {f:1,r:2,family:state.family==='crossed'?'PQ':state.family==='pinq'?'P:Q':'Q:P',
 allocations:{A:state.allocation},operation:state.operation,rotationAxes:'PQ',rotationFactors:'A',counts:{P:n.p,Q:n.q,m:n.m},blocks:isRep()?n.b:1,
 means:{'-1':state.means.minus,'1':state.means.plus},sources,
 residual:Number($('residualVar').value),alpha:Number($('alpha').value),k2:2,k4:4,
 nsim:Number($('mcNSim').value),seed:Number($('mcSeed').value),ci:Number($('mcCI').value),
 method:$('mcTest').value==='t'?'sa':$('mcTest').value};
}
function drawResults(){
 CrossNestObservations.render('cnObservationSummary',cnPowerConfig(),state.names);
 const a=Number($('alpha').value),k=Math.max(1,Number($('alphaDivisor').value)||2);
 $('alphaPreview').textContent=Number.isFinite(a)?a.toFixed(3):'—';
 $('adjustedAlphaPreview').textContent=Number.isFinite(a)?(a/k).toFixed(4):'—';
 $('contrastTitle').textContent=state.fixedName+': A+ − A−';
 const table=document.querySelector('.resultsTable tbody');
 try{const v=CrossNestPower.evaluate(CrossNestPower.prepare(cnPowerConfig()),'A');
 table.innerHTML=`<tr><td><strong>A main effect</strong></td><td>${v.delta.toFixed(3)}</td><td>${v.SE.toFixed(3)}</td><td>${v.df===null?'z':v.df.toFixed(1)+'*'}</td><td>${(v.power*100).toFixed(1)}%</td><td>${(v.powers[1]*100).toFixed(1)}%</td><td>${(v.powers[2]*100).toFixed(1)}%</td></tr>`;
 $('cn12PowerNote').textContent=`Exact assumed-model SE, ${v.dfType}; ${v.nObs} observations. ${isCB()?(v.status==='structured-approx-t'?'Rotation power uses the original Judd–Westfall–Kenny counterbalanced Welch–Satterthwaite t approximation; fitted lmerTest power may differ.':v.df===null?'Rotation power is exploratory known-covariance z, not fitted-model power.':'Rotation power uses an exact aggregate test; fitted-model power may differ.'):'Displayed df approximation applies to nonrotated designs.'} Nested random-unit counts are specified per parent, consistent with other CrossNest calculators.`;
 $('familyDescription').textContent=explainFamily();
 }catch(e){table.innerHTML='<tr><td colspan="7">—</td></tr>';$('cn12PowerNote').textContent='Power unavailable: '+e.message;}
}
function syncStage5(){
 for(const [k,id] of [['p','nP'],['q','nQ'],['m','nTrials'],['b','nBlocks']]){
  const x=Number($(id).value);if(Number.isFinite(x)&&x>0)state.counts[k]=Math.floor(x);
  if(!state.mcOverrides[k]){state.mcCounts[k]=state.counts[k];$('mc'+(k==='p'?'NP':k==='q'?'NQ':k==='m'?'M':'B')).value=state.counts[k];}
 }
 drawResults();updateMcCode();
}
function renderMcCode(){try{return CrossNestPower.exportSimr(cnPowerConfig(true),['A']);}catch(e){return '# Cannot export a valid R simulation: '+e.message;}}
function updateMcCode(){
 // The user may edit the generated script; refreshing other inputs replaces it.
 $('mcCode').value=renderMcCode();
}
async function copy(text,statusEl){
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);statusEl.textContent='Copied';return;}}catch(e){}
 try{const t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();statusEl.textContent='Copied';}catch(e){statusEl.textContent='Copy unavailable in this browser';}
}
const SAVE_BEGIN='CROSSNEST_STATE_V2_BEGIN',SAVE_END='CROSSNEST_STATE_V2_END';
const LEGACY_SAVE_BEGIN='CROSSNEST_STATE_V1_BEGIN',LEGACY_SAVE_END='CROSSNEST_STATE_V1_END';
const allowedRandomSources=new Set(['P','Q','PQ','P(Q)','Q(P)']);
function createSavedDesign(){
 return {
  format:'CrossNest design state',version:2,dimensions:{fixed:1,random:2},
  design:{family:state.family,operation:state.operation,allocation:state.allocation,names:{...state.names},fixedName:state.fixedName,levelNames:{...state.levelNames},blocks:state.b},
  outcomes:{minus:state.means.minus,plus:state.means.plus},
  random:{variances:{...state.variances},correlations:{...state.correlations},residualVariance:Number($('residualVar').value)},
  analysis:{mode:$('calcMode').value,dfMode:window.CrossNestDfMode?.get()||'reduced',alpha:Number($('alpha').value),targetPower:Number($('targetPower').value),alphaDivisor:Number($('alphaDivisor').value),alphaDivisor4:Number($('alphaDivisor4').value),counts:{...state.counts}},
  simulation:{counts:{...state.mcCounts},overrides:{...state.mcOverrides},nsim:Number($('mcNSim').value),seed:Number($('mcSeed').value),test:$('mcTest').value,ci:Number($('mcCI').value)},
  display:{overlay:state.overlay,meanMode:state.meanMode,chart:state.chart,randomTab:state.randomTab}
 };
}
function validateSavedDesign(data){
 const fail=m=>{throw new Error('Invalid saved design: '+m);};
 if(!data||typeof data!=='object'||Array.isArray(data)||data.format!=='CrossNest design state'||data.version!==2||data.dimensions?.fixed!==1||data.dimensions?.random!==2)fail('the text is not a CrossNest 1×2 version 2 save.');
 const {design:d,outcomes:o,random:r,analysis:a,simulation:mc,display:v}=data;
 if(!d||!o||!r||!a||!mc||!v)fail('one or more settings sections are missing.');
 if(!Object.prototype.hasOwnProperty.call(codes,d.family))fail('unknown random-factor structure.');
 if(!codes[d.family].includes(d.allocation))fail('incompatible N/C allocation.');
 if(!['complete','replicate','cb','replicate-cb'].includes(d.operation))fail('unknown observation allocation.');
 if(['cb','replicate-cb'].includes(d.operation)&&(d.family!=='crossed'||d.allocation!=='CC'))fail('Rotation requires CC | P × Q in this calculator.');
 for(const k of ['P','Q'])if(typeof d.names?.[k]!=='string'||!d.names[k].trim()||d.names[k].length>38)fail('invalid random-factor name '+k+'.');
 if(typeof d.fixedName!=='string'||!d.fixedName.trim()||d.fixedName.length>38)fail('invalid fixed-factor name.');
 if(d.levelNames)for(const k of ['minus','plus'])if(typeof d.levelNames[k]!=='string'||d.levelNames[k].length>50)fail('invalid '+k+' level name.');
 const number=(x,min,max,label,integer=false)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max||(integer&&!Number.isInteger(x)))fail(label+' is out of range.');};
 number(d.blocks,2,10000,'independent blocks',true);
 number(o.minus,-1e12,1e12,'A− mean');number(o.plus,-1e12,1e12,'A+ mean');
 if(!r.variances||typeof r.variances!=='object'||Array.isArray(r.variances)||!r.correlations||typeof r.correlations!=='object'||Array.isArray(r.correlations))fail('random-effect settings are missing.');
 for(const [key,val] of Object.entries(r.variances)){const m=/^(P|Q|PQ|P\(Q\)|Q\(P\))\|(0|A)$/.exec(key);if(!m||!allowedRandomSources.has(m[1]))fail('unknown variance input.');number(val,0,1e15,'variance '+key);}
 for(const [key,val] of Object.entries(r.correlations)){const m=/^(P|Q|PQ|P\(Q\)|Q\(P\))\|0A$/.exec(key);if(!m||!allowedRandomSources.has(m[1]))fail('unknown correlation input.');number(val,-1,1,'correlation '+key);}
 number(r.residualVariance,0,1e15,'residual variance');
 if(!['power','p','q','trials','effect'].includes(a.mode))fail('unknown calculation mode.');
 number(a.alpha,.0001,.5,'alpha');number(a.targetPower,.05,.999,'target power');number(a.alphaDivisor,1,100,'multiplicity divisor',true);if(a.alphaDivisor4!==undefined)number(a.alphaDivisor4,1,100,'four-test divisor',true);
 for(const [key,min] of [['p',2],['q',2],['m',1],['b',2]]){number(a.counts?.[key],min,10000000,'planned count '+key,true);number(mc.counts?.[key],min,10000000,'simulation count '+key,true);if(typeof mc.overrides?.[key]!=='boolean')fail('invalid simulation override '+key);}
 number(mc.nsim,50,100000,'simulation replications',true);number(mc.seed,1,2147483647,'simulation seed',true);
 if(!['t','lr','z'].includes(mc.test))fail('invalid simulation test.');if(![.9,.95,.99].includes(mc.ci))fail('invalid confidence level.');
 if(!['none','A'].includes(v.overlay)||!['cells','effects'].includes(v.meanMode)||!['line','bar'].includes(v.chart)||!['variance','correlation'].includes(v.randomTab))fail('invalid display settings.');
 return data;
}
function formatSavedDesign(data){
 const active=sourceDefs[data.design.family];
 const lines=[
  'CrossNest — 1 fixed, 2 random',
  'Design: '+designCode(),
  `P: ${data.design.names.P} (${data.analysis.counts.p} ${data.design.family==='pinq'?'per Q':'total'}${data.design.family==='pinq'?`; ${data.analysis.counts.p*data.analysis.counts.q} total`:''})`,
  `Q: ${data.design.names.Q} (${data.analysis.counts.q} ${data.design.family==='qinp'?'per P':'total'}${data.design.family==='qinp'?`; ${data.analysis.counts.p*data.analysis.counts.q} total`:''})`,
  `Fixed A: ${data.design.fixedName}, ${data.design.allocation} (−: ${data.design.levelNames?.minus||'A−'}; +: ${data.design.levelNames?.plus||'A+'})`,
  `M−=${data.outcomes.minus}; M+=${data.outcomes.plus}; delta=${data.outcomes.plus-data.outcomes.minus}`,
  `Trials per observed cell (m): ${data.analysis.counts.m}`,
  `Independent blocks: ${isRep()?data.design.blocks:1}`,
  'Random effects (variance components and correlations):',
  ...active.map(src=>`  ${src.id} (${sourceLabel(src.id)}): σ²(intercept)=${data.random.variances[src.id+'|0']??0}; σ²(A)=${data.random.variances[src.id+'|A']??0}; ρ(intercept,A)=${data.random.correlations[src.id+'|0A']??0}`),
  `  Residual σ²(E)=${data.random.residualVariance}`,
  `Power settings: ${data.analysis.mode}; α=${data.analysis.alpha}; desired power=${data.analysis.targetPower}; α divisor=${data.analysis.alphaDivisor}`,
  `Monte Carlo: P=${data.simulation.counts.p}${data.design.family==='pinq'?' per Q':''}, Q=${data.simulation.counts.q}${data.design.family==='qinp'?' per P':''}, m=${data.simulation.counts.m}, b=${isRep()?data.simulation.counts.b:1}; simulations=${data.simulation.nsim}; seed=${data.simulation.seed}; test=${data.simulation.test}`,
  'Status: rotation uses exact assumed-model variance. Balanced one-block P×Q, m=1, uses Judd–Westfall–Kenny approximate t df when its assumptions hold; other rotations may use exploratory z or exact aggregate t. Fitted-model validation recommended.',
  '',
  'SAVE/LOAD: Keep the complete text below and paste it into “Load saved design” in CrossNest.',
  SAVE_BEGIN,JSON.stringify(data,null,2),SAVE_END
 ];
 return lines.join('\n');
}
function migrateLegacySavedDesign(obj){
 // V1 used GLOBAL totals for both nested P and Q; V2 uses units per parent.
 // Never interpret an old total as a per-parent count without conversion.
 if(obj?.format!=='CrossNest design state'||obj.version!==1||obj.dimensions?.fixed!==1||obj.dimensions?.random!==2)return obj;
 const copy=JSON.parse(JSON.stringify(obj)),family=copy.design?.family;
 for(const counts of [copy.analysis?.counts,copy.simulation?.counts]){
   if(!counts)continue; // The regular V2 validator reports malformed saves.
   if(family==='pinq'){
     if(!Number.isInteger(counts.p)||!Number.isInteger(counts.q)||counts.q<1||counts.p%counts.q!==0)
       throw new Error('Cannot migrate V1 P : Q counts: total P must be divisible by total Q. Check the old saved design.');
     counts.p/=counts.q;
   }else if(family==='qinp'){
     if(!Number.isInteger(counts.p)||!Number.isInteger(counts.q)||counts.p<1||counts.q%counts.p!==0)
       throw new Error('Cannot migrate V1 Q : P counts: total Q must be divisible by total P. Check the old saved design.');
     counts.q/=counts.p;
   }
 }
 copy.version=2;
 return copy;
}
function parseSavedDesign(raw){
 if(typeof raw!=='string'||raw.length>160000)throw new Error('Paste a complete CrossNest summary (maximum 160 KB).');
 const legacy=raw.indexOf(SAVE_BEGIN)<0;
 const begin=legacy?LEGACY_SAVE_BEGIN:SAVE_BEGIN,endMarker=legacy?LEGACY_SAVE_END:SAVE_END;
 const start=raw.indexOf(begin),end=raw.indexOf(endMarker);
 if(start<0||end<start)throw new Error('No restorable settings found. Paste a complete V1 or V2 CrossNest 1×2 summary.');
 const json=raw.slice(start+begin.length,end).trim();
 let obj;try{obj=JSON.parse(json);}catch(e){throw new Error('The saved settings block is not valid JSON. Copy the entire summary again.');}
 if(legacy && obj?.version!==1)throw new Error('The V1 markers do not match the saved design version.');
 if(!legacy && obj?.version!==2)throw new Error('The V2 markers do not match the saved design version.');
 return validateSavedDesign(migrateLegacySavedDesign(obj));
}
function restoreSavedDesign(snapshot){
 // Validate fully before touching any current settings.
 const d=validateSavedDesign(snapshot),z=d.design,a=d.analysis,mc=d.simulation,v=d.display;
 state.family=z.family;state.allocation=z.allocation;state.operation=z.operation;
 state.names={P:z.names.P,Q:z.names.Q};state.fixedName=z.fixedName;state.levelNames={minus:z.levelNames?.minus||'A−',plus:z.levelNames?.plus||'A+'};state.b=z.blocks;
 state.means={minus:d.outcomes.minus,plus:d.outcomes.plus};
 state.variances={...defaultVariance,...d.random.variances};state.correlations={...d.random.correlations};
 state.counts={...a.counts};state.mcCounts={...mc.counts};state.mcOverrides={...mc.overrides};
 state.overlay=v.overlay;state.chart=v.chart;state.meanMode=v.meanMode;state.randomTab=v.randomTab;
 document.querySelector(`#familyOptions input[value="${z.family}"]`).checked=true;
 document.querySelector(`#cnAllocationModes input[value="${z.operation}"]`).checked=true;
 $('nameP').value=z.names.P;$('nameQ').value=z.names.Q;$('fixedName').value=z.fixedName;
 $('fixedMinusName').value=state.levelNames.minus;$('fixedPlusName').value=state.levelNames.plus;
 $('replicationCount').value=z.blocks;
 $('nP').value=a.counts.p;$('nQ').value=a.counts.q;$('nTrials').value=a.counts.m;$('nBlocks').value=a.counts.b;
 window.CrossNestDfMode?.set(a.dfMode,false);$('alpha').value=a.alpha;$('targetPower').value=a.targetPower;$('alphaDivisor').value=2;$('alphaDivisor4').value=4;$('calcMode').value=a.mode;
 $('residualVar').value=d.random.residualVariance;
 $('mcNSim').value=mc.nsim;$('mcSeed').value=mc.seed;$('mcTest').value=mc.test;$('mcCI').value=mc.ci;
 $('mcNP').value=mc.counts.p;$('mcNQ').value=mc.counts.q;$('mcM').value=mc.counts.m;$('mcB').value=mc.counts.b;
 $('meanCells').hidden=v.meanMode!=='cells';$('meanEffects').hidden=v.meanMode!=='effects';
 document.querySelectorAll('[data-mean-mode]').forEach(btn=>{const on=btn.dataset.meanMode===v.meanMode;btn.classList.toggle('active',on);btn.setAttribute('aria-selected',String(on));});
 window.CrossNestCommonDesign.syncTabButtons(document,'[data-chart]',v.chart,'chart');
 $('variancePanel').hidden=v.randomTab!=='variance';$('correlationPanel').hidden=v.randomTab!=='correlation';
 document.querySelectorAll('[data-param-tab]').forEach(btn=>{const on=btn.dataset.paramTab===v.randomTab;btn.classList.toggle('active',on);btn.setAttribute('aria-selected',String(on));});
 updateFamily();drawMeans();drawResults();updateMcCode();
}
function register(){
 $('familyOptions').addEventListener('change',e=>{if(e.target.name==='family'){state.family=e.target.value;updateFamily();}});
 $('nameP').addEventListener('input',()=>{state.names.P=$('nameP').value.trim()||'P';updateFamily();});
 $('nameQ').addEventListener('input',()=>{state.names.Q=$('nameQ').value.trim()||'Q';updateFamily();});
 $('fixedName').addEventListener('input',()=>{state.fixedName=$('fixedName').value.trim()||'A';drawSchematic();drawMeans();drawResults();updateMcCode();});
 for(const kind of ['minus','plus']){const id=kind==='minus'?'fixedMinusName':'fixedPlusName';$(id).addEventListener('input',()=>{state.levelNames[kind]=$(id).value.trim()||(kind==='minus'?'A−':'A+');drawSchematic();drawMeans();});}
 $('allocation').addEventListener('change',e=>{state.allocation=e.target.value;updateFamily();});
 $('cnAllocationModes').addEventListener('change',e=>{if(e.target.name==='operation'){state.operation=e.target.value;updateFamily();}});
 $('replicationCount').addEventListener('input',()=>{state.b=Math.max(2,Number($('replicationCount').value)||3);state.counts.b=state.b;$('nBlocks').value=state.b;syncStage5();updateFamily();});
 $('nBlocks').addEventListener('input',()=>{state.b=Math.max(2,Number($('nBlocks').value)||3);state.counts.b=state.b;$('replicationCount').value=state.b;syncStage5();updateFamily();});
 document.querySelectorAll('[data-overlay]').forEach(el=>el.addEventListener('click',()=>{state.overlay=el.dataset.overlay;drawSchematic();}));
 document.querySelectorAll('[data-mean-mode]').forEach(el=>el.addEventListener('click',()=>{state.meanMode=el.dataset.meanMode;$('meanCells').hidden=state.meanMode!=='cells';$('meanEffects').hidden=state.meanMode!=='effects';document.querySelectorAll('[data-mean-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.meanMode===state.meanMode);b.setAttribute('aria-selected',String(b.dataset.meanMode===state.meanMode));});drawMeans();}));
 for(const id of ['meanMinus','meanPlus'])$(id).addEventListener('input',()=>{const mn=Number($('meanMinus').value),mx=Number($('meanPlus').value);if(Number.isFinite(mn)&&Number.isFinite(mx)){state.means={minus:mn,plus:mx};drawMeans();}});
 for(const id of ['grandMean','meanDiff'])$(id).addEventListener('input',()=>{const mu=Number($('grandMean').value),delta=Number($('meanDiff').value);if(Number.isFinite(mu)&&Number.isFinite(delta)){state.means={minus:mu-delta/2,plus:mu+delta/2};drawMeans();}});
 document.querySelectorAll('[data-chart]').forEach(el=>el.addEventListener('click',()=>{state.chart=el.dataset.chart;window.CrossNestCommonDesign.syncTabButtons(document,'[data-chart]',state.chart,'chart');drawMeans();}));
 document.querySelectorAll('[data-param-tab]').forEach(el=>el.addEventListener('click',()=>{state.randomTab=el.dataset.paramTab;$('variancePanel').hidden=state.randomTab!=='variance';$('correlationPanel').hidden=state.randomTab!=='correlation';document.querySelectorAll('[data-param-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.paramTab===state.randomTab);b.setAttribute('aria-selected',String(b.dataset.paramTab===state.randomTab));});}));
 $('residualVar').addEventListener('input',()=>{drawResults();updateMcCode();});
 for(const id of ['nP','nQ','nTrials','alpha','alphaDivisor','alphaDivisor4','targetPower','calcMode'])$(id).addEventListener('input',syncStage5);
 for(const [k,id] of [['p','mcNP'],['q','mcNQ'],['m','mcM'],['b','mcB']])$(id).addEventListener('input',()=>{const n=Number($(id).value);if(n>0){state.mcCounts[k]=Math.floor(n);state.mcOverrides[k]=true;updateMcCode();}});
 $('resetMcSizes').addEventListener('click',()=>{for(const k of ['p','q','m','b']){state.mcOverrides[k]=false;state.mcCounts[k]=state.counts[k];$('mc'+(k==='p'?'NP':k==='q'?'NQ':k==='m'?'M':'B')).value=state.counts[k];}updateMcCode();});
 for(const id of ['mcNSim','mcSeed','mcTest','mcCI'])$(id).addEventListener('input',updateMcCode);
 $('copySummary').addEventListener('click',()=>{try{const snapshot=createSavedDesign();validateSavedDesign(snapshot);copy(formatSavedDesign(snapshot),$('copySummaryStatus'));}catch(err){$('copySummaryStatus').textContent='Cannot copy: '+err.message;}});
 $('loadSavedDesign').addEventListener('click',()=>{const status=$('loadSavedDesignStatus');try{const snapshot=parseSavedDesign($('savedDesignText').value);restoreSavedDesign(snapshot);status.textContent='Design loaded; all settings restored.';status.className='small success';}catch(err){status.textContent=err.message;status.className='small error';}});
 $('copyMc').addEventListener('click',()=>copy($('mcCode').value,$('mcStatus')));
}
register();updateFamily();drawMeans();syncStage5();
window.__cn12UX={state:()=>({family:state.family,allocation:state.allocation,operation:state.operation,names:{...state.names},code:designCode(),counts:{...state.counts},mcCounts:{...state.mcCounts},overlay:state.overlay}),assignCell,sourceDefs,renderMcCode};

window.__crossnest12={powerConfig:cnPowerConfig};

$('cn12Calculate').onclick=()=>{
 const box=$('cn12Solver');box.textContent='';
 try{const cfg=cnPowerConfig(),mode=$('calcMode').value,alpha=cfg.alpha,k=Math.max(1,cfg.k2),r=CrossNestPower.evaluate(CrossNestPower.prepare(cfg),'A',alpha);
 if(mode==='power'){box.textContent='Power = '+(100*r.power).toFixed(1)+'%';return;}
 const w=mode==='p'?'P':mode==='q'?'Q':mode==='trials'?'m':mode==='effect'?'effect':null;
 if(!w)throw Error('Unknown mode');
 const target=Number($('targetPower').value);
 // Like the generic CrossNest calculator, nested child units are specified
 // PER PARENT. Parent and child counts can therefore be solved independently.
 const sol=CrossNestPower.solve(cfg,'A',w,target,{alpha});
 const suffix=w==='P'&&state.family==='pinq'?` per ${state.names.Q}`:
              w==='Q'&&state.family==='qinp'?` per ${state.names.P}`:
              w==='m'?' per observed cell':
              w==='effect'?'':' total';
 box.textContent=w==='effect'?`Minimum |A+−A−| ≈ ${sol.value.toFixed(3)}`:
   `Required ${w==='m'?'trials':(state.names[w]||w)} (${w})${suffix}: ${sol.value} (${(100*sol.achieved).toFixed(1)}% power)`;
 }catch(e){box.textContent=e.message;}
};
})();


