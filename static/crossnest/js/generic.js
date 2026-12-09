/* VERIFIED CrossNest UI v2.4 — shared observation workload and consistent active blocks */
(function(){'use strict';
const pageRoot=document.getElementById("crossnestCalculator");
const CONFIG={f:Number(pageRoot.dataset.fixedCount),r:Number(pageRoot.dataset.randomCount)};
const $=id=>document.getElementById(id), L=['P','Q','R'].slice(0,CONFIG.r), F=['A','B','C'].slice(0,CONFIG.f), allEffects=['0',...F];
const combinations=(arr)=>arr.reduce((a,x)=>a.concat(a.map(s=>s+x)),['']).filter(Boolean).sort((a,b)=>a.length-b.length||a.localeCompare(b));
const effects=['0',...combinations(F)];
const validByFamily={P:['C','N'],PQ:['CC','CN','NC','NN'],'P:Q':['CC','NC','NN'],'Q:P':['CC','CN','NN'],D1:['CCC','CCN','CNC','CNN','NCC','NCN','NNC','NNN'],D2:['CCC','CCN','NCC','NCN','NNC','NNN'],D3:['CCC','CNC','NCC','NNC','NNN'],D4:['CCC','CCN','NCN','CNN','NNN'],D5:['CCC','NCC','NNC','NNN']};
const families=CONFIG.r===1?[{id:'P',name:'One random factor',symbol:'P',info:'Each observation belongs to a random P unit.'}]:CONFIG.r===2?[
{id:'PQ',name:'Fully crossed',symbol:'P × Q',info:'Each P unit is crossed with each Q unit.'},
{id:'P:Q',name:'P nested in Q',symbol:'P : Q',info:'Distinct P units inside each Q unit.'},
{id:'Q:P',name:'Q nested in P',symbol:'Q : P',info:'Distinct Q units inside each P unit.'}]:[
{id:'D1',name:'Fully crossed',symbol:'P × Q × R',info:'Every P, Q, and R combination is observed.'},
{id:'D2',name:'One nested pair',symbol:'(P : Q) × R',info:'P nested in Q; R crossed with both.'},
{id:'D3',name:'Crossed within R',symbol:'(P × Q) : R',info:'Different P and Q samples within each R.'},
{id:'D4',name:'R within each pair',symbol:'R : (P × Q)',info:'R nested in each P–Q combination.'},
{id:'D5',name:'Fully nested',symbol:'P : (Q : R)',info:'P within Q, which is within R.'}];
const srcDefs={
P:[{id:'P',group:'P',members:['P']}],
PQ:[{id:'P',group:'P',members:['P']},{id:'Q',group:'Q',members:['Q']},{id:'PQ',group:'Q',members:['P','Q']}],
'P:Q':[{id:'P(Q)',group:'P',members:['P','Q']},{id:'Q',group:'Q',members:['Q']}],
'Q:P':[{id:'P',group:'P',members:['P']},{id:'Q(P)',group:'Q',members:['P','Q']}],
D1:[{id:'P',group:'P',members:['P']},{id:'Q',group:'Q',members:['Q']},{id:'PQ',group:'Q',members:['P','Q']},{id:'R',group:'R',members:['R']},{id:'PR',group:'R',members:['P','R']},{id:'QR',group:'R',members:['Q','R']},{id:'PQR',group:'R',members:['P','Q','R']}],
D2:[{id:'P(Q)',group:'P',members:['P','Q']},{id:'Q',group:'Q',members:['Q']},{id:'R',group:'R',members:['R']},{id:'QR',group:'R',members:['Q','R']},{id:'P(Q)R',group:'R',members:['P','Q','R']}],
D3:[{id:'P(R)',group:'P',members:['P','R']},{id:'Q(R)',group:'Q',members:['Q','R']},{id:'PQ(R)',group:'Q',members:['P','Q','R']},{id:'R',group:'R',members:['R']}],
D4:[{id:'P',group:'P',members:['P']},{id:'Q',group:'Q',members:['Q']},{id:'PQ',group:'Q',members:['P','Q']},{id:'R(PQ)',group:'R',members:['P','Q','R']}],
D5:[{id:'P(Q:R)',group:'P',members:['P','Q','R']},{id:'Q(R)',group:'Q',members:['Q','R']},{id:'R',group:'R',members:['R']}]
};
const parents={P:{},PQ:{},'P:Q':{P:['Q']},'Q:P':{Q:['P']},D1:{},D2:{P:['Q']},D3:{P:['R'],Q:['R']},D4:{R:['P','Q']},D5:{P:['Q','R'],Q:['R']}};
const defaults={1:['Priming'],2:['Priming','Participant group'],3:['Priming','Face race','Word valence']}[CONFIG.f];
const defaultAlloc=CONFIG.r===1?(CONFIG.f===1?['C']:CONFIG.f===2?['C','N']:['C','N','C']):CONFIG.r===2?(CONFIG.f===1?['CC']:CONFIG.f===2?['CC','NC']:['CC','CN','NC']):(CONFIG.f===1?['NCC']:CONFIG.f===2?['NCC','CNC']:['NCC','CNC','CCC']);
const state={family:CONFIG.r===1?'P':CONFIG.r===2?'PQ':'D1',operation:'complete',blocks:2,schematic:'none',meansMode:'cells',chart:'line',randomTab:'variance',filter:'all',names:{P:'Participants',Q:CONFIG.r===3?'Faces':'Targets',R:'Adjectives'},fixedNames:Object.fromEntries(F.map((f,i)=>[f,defaults[i]])),levels:Object.fromEntries(F.map(f=>[f,{minus:f+'−',plus:f+'+'}])),allocations:Object.fromEntries(F.map((f,i)=>[f,defaultAlloc[i]])),variances:{},correlations:{},residual:400,counts:{P:40,Q:20,R:12,m:2,b:2},mcCounts:{P:40,Q:20,R:12,m:2,b:2},mcOverride:{},cells:{},contrast:CONFIG.f===3?'ABC':CONFIG.f===2?'AB':'A',alpha:.05,power:.8,k2:2,k4:4,goal:'power',mcScope:'selected',mcMethod:'sa',mcNsim:1000,mcSeed:12345,mcCI:95,mcFailure:'report'};
// Illustrative v0.1 presets: whole-number cell means and moderate default power.
// For these fully balanced example cells, 2^f times the cell offset is the
// highest-order raw contrast (difference, double difference, etc.).
const exampleContrast={
  '1-1':8, '1-3':10,
  '2-2':8, '2-3':8,
  '3-1':24, '3-2':8
}[CONFIG.f+'-'+CONFIG.r];
for(const c of conditionList()){
  const factorialSign=c.reduce((product,sign)=>product*sign,1);
  state.cells[c.join(',')]=100+(exampleContrast/(2**CONFIG.f))*factorialSign;
}
const esc=x=>String(x).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const num=x=>Number.isFinite(Number(x))?Number(x):0;
const tidy=x=>Number(x.toFixed(5)).toString();
const isRep=()=>['replicate','repcb'].includes(state.operation);
const isCB=()=>['cb','repcb'].includes(state.operation);
// UX-only rotation eligibility follows the 3×3 page. These are illustrative
// incidence patterns and are NOT the current analytical-power/R-export model.
const rotationRules={
 PQ:{axes:[['PQ','P × Q']],required:'CC'},
 D1:{axes:[['PQ','P × Q'],['PR','P × R'],['QR','Q × R'],['PQR','P × Q × R']],required:'CCC'},
 D2:{axes:[['PR','P(Q) × R'],['QR','Q × R']],required:'CCC'},
 D3:{axes:[['PQ','P(R) × Q(R), within each R']],required:'CCC'},
 D4:{axes:[['PQ','P × Q, with R nested in each pair']],required:'CCN'}
};
state.rotationAxes='PQ'; state.rotationFactors='A';
const rotationRule=()=>rotationRules[state.family]||{axes:[],required:null};
const eligibleRotationFactors=()=>F.filter(f=>state.allocations[f]===rotationRule().required);
const rotationGroups=()=>combinations(F).filter(x=>[...x].every(f=>eligibleRotationFactors().includes(f)));

// A rotated allocation requires at least one predictor varying at the
// measurement/lowest-unit level. All-between designs cannot be rotated.
const cbEligible=()=>CONFIG.r>1 && rotationRule().axes.length>0 && eligibleRotationFactors().length>0;
function ensureCBEligibility(){
 if(!cbEligible()&&isCB())state.operation=isRep()?'replicate':'complete';
}

const valid=()=>validByFamily[state.family];
const sourceList=()=>srcDefs[state.family];
const selectedContrast=()=>allContrasts().find(x=>x.id===state.contrast);
function conditionList(){let a=[[]];for(const _ of F){a=a.flatMap(x=>[x.concat(-1),x.concat(1)]);}return a;}
function factorSymbol(){return families.find(x=>x.id===state.family)?.symbol||'P';}
// Replace source-symbol tokens once; never replace letters inside user-supplied names.
function displayFamily(){const d=state.names;return factorSymbol().replace(/[PQR]/g,l=>d[l]);}
function designCode(){let op=factorSymbol();if(isCB())op='Rotation('+op+'; '+state.rotationAxes+'; '+state.rotationFactors+')';if(isRep())op='Rep('+op+')';return F.map(x=>state.allocations[x]).join(' – ')+' | '+op;}
// Step 5 source names are built from their identities, not by editing substituted text.
// This preserves nesting and separates crossed sources with the multiplication sign.
function unitName(src){
 const n=state.names;
 const labels={
  P:n.P,Q:n.Q,R:n.R,
  PQ:`${n.P} × ${n.Q}`,PR:`${n.P} × ${n.R}`,QR:`${n.Q} × ${n.R}`,
  PQR:`${n.P} × ${n.Q} × ${n.R}`,
  'P(Q)':`${n.P} (${n.Q})`,'Q(P)':`${n.Q} (${n.P})`,
  'P(Q)R':`${n.P} (${n.Q}) × ${n.R}`,
  'P(R)':`${n.P} (${n.R})`,'Q(R)':`${n.Q} (${n.R})`,
  'PQ(R)':`(${n.P} × ${n.Q}) within ${n.R}`,
  'R(PQ)':`${n.R} (${n.P} × ${n.Q})`,
  'P(Q:R)':`${n.P} (${n.Q} : ${n.R})`
 };
 return labels[src]||src;
}
function nestedAncestors(){return parents[state.family]||{};}
function anchors(f){const code=state.allocations[f];const all=L.filter((l,i)=>code[i]==='N');return all.filter(l=>!all.some(t=>t!==l&&(nestedAncestors()[l]||[]).includes(t)));}
function effectApplicable(src,e){if(e==='0')return true;return [...e].every(f=>src.members.every(l=>state.allocations[f][L.indexOf(l)]==='C'));}
// Only individual random-factor intercepts and (when identifiable) A slopes
// are nonzero by default. Higher-order random sources start at exactly zero.
function effDefault(source,e){
 const unit=/^([PQR])(?:\([^)]*\))?$/.exec(source.id);
 if(!unit)return 0;
 const intercept={P:100,Q:64,R:49}[unit[1]];
 if(e==='0')return intercept;
 // All random slopes, including interactions, start at zero.
 // Keep supplied values if the user edits a field or loads a saved design.
 return 0;
}
function varValue(source,e){const key=source+'|'+e;if(!Object.prototype.hasOwnProperty.call(state.variances,key))state.variances[key]=effDefault({id:source},e);return state.variances[key];}
function corValue(source,a,b){const [v,w]=[a,b].sort();const key=source+'|'+v+'|'+w;return state.correlations[key]??0;}
function selectClosest(code){if(valid().includes(code))return code;return valid().reduce((acc,c)=>{const dist=s=>[...s].reduce((z,x,i)=>z+(x!==code[i]),0);return dist(c)<dist(acc)?c:acc;},valid()[0]);}
function syncRotationOptions(){
 const scheme=$('balanceScheme'),factors=$('cnRotationFactors'),factorBox=$('cnRotationFactorsBox');
 if(!scheme)return;
 const rules=rotationRule(),choices=rules.axes;
 scheme.replaceChildren();for(const [v,label] of choices)scheme.add(new Option(label,v));
 if(!choices.some(([v])=>v===state.rotationAxes))state.rotationAxes=choices[0]?.[0]||'';
 scheme.value=state.rotationAxes;
 scheme.onchange=e=>{state.rotationAxes=e.target.value;renderAll();};
 if(factors){
  const groups=rotationGroups();factors.replaceChildren();
  for(const group of groups)factors.add(new Option([...group].join(' × '),group));
  if(!groups.includes(state.rotationFactors))state.rotationFactors=groups[0]||'';
  factors.value=state.rotationFactors;
  factors.onchange=e=>{state.rotationFactors=e.target.value;state.schematic=state.rotationFactors[0]||state.schematic;renderAll();};
  if(factorBox)factorBox.hidden=!isCB();
  const help=$('cnRotationFactorHelp');if(help)help.textContent=rules.required?
   `Eligible predictors must have allocation ${rules.required} to participate in this rotation. Other predictors remain at their specified levels.`:
   'This random-factor structure has no eligible crossed-unit rotation.';
 }
 const help=$('balanceSchemeHelp');if(help)help.textContent='Balanced Walsh rotation: selected axis counts must be divisible by 2 to the power of the number of jointly rotated predictors plus any independent N-coded strata. The model uses the exact observed incidence.';
 if(isCB() && (!F.includes(state.schematic) || !state.rotationFactors.includes(state.schematic)))state.schematic=state.rotationFactors[0]||'none';
}
// Step 1 controls are rendered by Django Step1_1R/2R/3R includes.
// Bind the existing DOM rather than replacing it with engine-specific markup.
function structureOptions(){
 const box=$('structureOptions');
 if(box){
  box.querySelectorAll('input[type="radio"]').forEach(inp=>{
   inp.checked=inp.value===state.family;
   inp.onchange=()=>{
    state.family=inp.value;
    for(const f of F) state.allocations[f]=selectClosest(state.allocations[f]);
    renderAll();
   };
  });
 }
 const description=$('structureDescription');
 if(description)description.textContent=families.find(f=>f.id===state.family)?.info||'';
 for(const l of L){
  const input=$('name'+l);
  if(!input)throw Error('Missing shared Step 1 name field name'+l);
  input.value=state.names[l];
  input.onchange=e=>{state.names[l]=e.target.value.trim()||l;renderAll();};
 }
 ensureCBEligibility();
 const allowed=cbEligible();
 const rule=rotationRule();
 const note=!allowed ? (CONFIG.r===1?'Rotation needs at least two crossed random factors.':rule.required?
   `Rotation requires at least one predictor with ${rule.required} allocation for this structure.`:
   'No crossed-unit rotation is available for this structure.')
   : isCB()?'Rotation: exact variance from observed random-unit incidence; exploratory known-covariance z power except for specified exact independent-unit tests. R exports generate rotated records.'
   : isRep()?'Each repetition resamples independent random units.'
   :'All eligible random-unit combinations are included.';
 CrossNestAllocation.sync(document.getElementById('cnAllocationControl'),{
   operation:state.operation,symbol:factorSymbol(),eligible:allowed,blocks:state.blocks,maxBlocks:1000,note,showScheme:true,
   disabledReason:rule.required?`Requires at least one ${rule.required} predictor.`:'This structure has no crossed-unit rotation.'
 });
 syncRotationOptions();
}
function renderFactorCards(){
 const box=$('fixedCards');
 box.innerHTML=F.map(f=>`<div class="cn-step2-card factorCard" data-factor="${f}">
  <div class="cn-step2-card-title"><span class="cn-step2-letter">${f}</span> Fixed predictor ${f}</div>
  <div class="cn-step2-fields">
   <div class="cn-step2-field"><label for="fName${f}">Predictor name</label><input id="fName${f}" maxlength="60" value="${esc(state.fixedNames[f])}"></div>
   <div class="cn-step2-field"><label for="fMinus${f}">− level</label><input id="fMinus${f}" maxlength="50" value="${esc(state.levels[f].minus)}"></div>
   <div class="cn-step2-field"><label for="fPlus${f}">+ level</label><input id="fPlus${f}" maxlength="50" value="${esc(state.levels[f].plus)}"></div>
  </div>
  <div class="cn-step2-allocation"><label for="fCode${f}">Level / N–C allocation</label><select id="fCode${f}">${valid().map(code=>`<option value="${code}" ${code===state.allocations[f]?'selected':''}>${esc(levelName(code))} · ${code}</option>`).join('')}</select></div>
  <div class="cn-step2-chips">${window.CrossNestRandomUI[CONFIG.r].badges(state.allocations[f])}</div>
 </div>`).join('');
 F.forEach(f=>{for(const k of ['Name','Minus','Plus'])$('f'+k+f).addEventListener('change',e=>{const x=e.target.value.trim();if(k==='Name')state.fixedNames[f]=x||f;else state.levels[f][k.toLowerCase()]=x||(k==='Plus'?'+':'−');renderAll();});$('fCode'+f).addEventListener('change',e=>{state.allocations[f]=e.target.value;renderAll();});});
 $('validCount').textContent=valid().length+' options per predictor';
}
function levelName(code){if(!code.includes('N'))return 'Measurement-level';let nested=L.filter((l,i)=>code[i]==='N');return nested.map(l=>state.names[l]).join(' × ')+'-level';}
function fSign(f,anchor,index,n){const i=F.indexOf(f);const masks=n>=8?[4,2,1]:n>=4?[2,1,3]:[1,1,1];const mask=masks[i]||1;let v=((index-1)&mask),parity=0;while(v){parity^=(v&1);v>>=1;}return parity?-1:1;}
// The schematic uses globally numbered nested units, but an N-coded
// predictor must be assigned within each parent stratum. For example, with
// P:(Q:R), NCC alternates P1/P2 *inside every Q(R)*, not P1-P4 vs P5-P8.
// These are preview-only index mappings; the exact power engine already
// enumerates per-parent P/Q/R indices independently.
function previewNestedIndex(axis,loc,ns){
 const nestedPerParent={
  'P:Q':{P:2},'Q:P':{Q:2},D2:{P:2},
  D3:{P:2,Q:2},D4:{R:2},D5:{P:2,Q:2}
 };
 const per=nestedPerParent[state.family]?.[axis];
 if(!per)return {index:loc[axis],size:ns[axis]||4};
 return {index:((loc[axis]-1)%per)+1,size:per};
}
function fixedSign(f,loc,ns){
 const as=anchors(f);if(!as.length)return null;
 const signs=as.map(axis=>{const x=previewNestedIndex(axis,loc,ns);return fSign(f,axis,x.index,x.size);});
 return signs.every(x=>x===signs[0])?signs[0]:undefined;
}
function cbSign(f,loc,ns){
 if(!state.rotationFactors.includes(f))return null;
 const coords=state.rotationAxes.split('').filter(x=>'PQR'.includes(x));
 if(coords.length<2)return null;
 const bit=state.rotationFactors.indexOf(f);
 const par=parents[state.family]||{};
 const axisInfo=coords.map(l=>{
   const active=F.filter(g=>!state.rotationFactors.includes(g) &&
       state.allocations[g][L.indexOf(l)]==='N' &&
       !(par[l]||[]).some(parent=>state.allocations[g][L.indexOf(parent)]==='N')).length;
   const raw=Math.max(1,loc[l]||1)-1;
   const value=raw>>active;
   const levels=Math.max(1,Math.floor((ns?.[l]||4)/(2**active)));
   return {l,active,raw,value,levels};
 });
 const parityAxes=axisInfo.filter(a=>a.levels>2**bit);
 if(parityAxes.length){
   const parity=parityAxes.reduce((sum,a)=>sum^((a.value>>bit)&1),0);
   return parity===0?1:-1;
 }
 let joint=0;
 for(const a of axisInfo) joint=joint*a.levels+(a.value%a.levels);
 return ((joint>>bit)&1)===0?1:-1;
}
function overlayState(loc,ns,ms=1,baseObserved=true){if(!baseObserved)return {observed:false};const vals={};for(const f of F){if(isCB()&&state.rotationFactors.includes(f)){vals[f]=cbSign(f,loc,ns);continue;}const s=fixedSign(f,loc,ns);if(s===undefined)return {observed:false};vals[f]=s;}return {observed:true,values:vals};}
function overlayCell(loc,ns,ms=1,baseObserved=true,unitID=null){
 const cell=overlayState(loc,ns,ms,baseObserved);let content;
 if(!cell.observed)content='<div class="cell none">none</div>';
 else if(state.schematic==='none')content='<div class="cell">obs</div>';
 else{
  const sign=cell.values[state.schematic];
  if(sign===null && CONFIG.r===1 && isCB()){
    // C means BOTH levels within each participant. Counterbalance their order
    // across participants (illustration only; no period/carryover in the power model).
    const firstPlus=((loc.P||1)%2)===1;
    content='<div class="cell both cn-cb-sequence" title="Both levels for this participant; illustrative rotated order">'
      +(firstPlus?'+ → −':'− → +')+'</div>';
  }else{
    content=sign===null?'<div class="cell both">+/−</div>':sign===1?'<div class="cell plus">+</div>':'<div class="cell minus">−</div>';
  }
 }
 return unitID?'<div class="nestedCell"><span class="unitID">'+esc(unitID)+'</span>'+content+'</div>':content;
}
function matrixCard(title,colHeads,rows,values,desc){let html=`<div class="schemCard"><h3>${esc(title)}</h3><p class="tiny">${esc(desc)}</p><div class="schematicScroll"><table class="schematic"><thead><tr><th></th>${colHeads.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>`;for(let i=0;i<rows.length;i++){html+=`<tr><th>${esc(rows[i])}</th>${colHeads.map((_,j)=>`<td>${values(i,j)}</td>`).join('')}</tr>`;}return html+'</tbody></table></div></div>';}
function renderSchematic(){const box=$('schematicPanels');$('designCode').textContent=designCode();$('mcDesignCode').textContent=designCode();window.CrossNestCommonDesign.renderOverlayButtons($('schematicTabs'),state.schematic,window.CrossNestFixedUI[CONFIG.f].overlayNames(state.fixedNames),mode=>{state.schematic=mode;renderSchematic();});
 $('schematicNote').textContent=(isRep()?'Independent blocks use unique random-unit identifiers. ':'')+(isCB()?(CONFIG.r===1?'Rotated order: some participants begin with +, others with −; all measurement-level (C) predictors still occur at both levels within every participant. The arrows illustrate possible order, not a period/carryover model or a literal R simulation schedule. ':'Rotated cells show one illustrative assigned level at each lowest-level combination. '):'')+(state.schematic==='none'?'Grey cells are unavailable in all overlays. Select a fixed predictor to see where its levels occur.':'Grey cells are unavailable in all overlays. Green indicates both levels within a random unit.');
 const panels=[],bmax=isRep()?Math.min(state.blocks,2):1;
 for(let block=1;block<=bmax;block++){
  const prefix=bmax>1?'Block '+block+' · ':'';const gid=(l,i,n)=>l+((block-1)*n+i);
  if(CONFIG.r===1){
   // The only random units are P. No invented measurement-set columns.
   // C means both levels are available WITHIN the same P unit.
   const ns={P:8};
   let body='<div class="unitSchematicGrid">';
   for(let i=1;i<=8;i++){
     body+=`<div class="unitSchematicTile"><strong>${gid('P',i,8)}</strong>${overlayCell({P:i},ns,1)}</div>`;
   }
   body+='</div>';
   panels.push(`<div class="schemCard"><h3>${esc(prefix+state.names.P+' · random units only')}</h3><p class="tiny">${isCB()?'Green arrows show illustrative rotated order for measurement-level predictors (C): every participant receives both + and −. Between-participant (N) predictors still show just one level per participant.':'Green +/− means both predictor levels occur within the same participant.'} No additional measurement random factor is implied.</p>${body}</div>`);
  }
  else if(CONFIG.r===2){
   if(state.family==='PQ'){const ns={P:4,Q:4};panels.push(matrixCard(prefix+'Fully crossed',Array.from({length:4},(_,j)=>gid('Q',j+1,4)),Array.from({length:4},(_,i)=>gid('P',i+1,4)),(i,j)=>overlayCell({P:i+1,Q:j+1},ns),'Every P × Q pair is observed before fixed-factor restrictions.'));}
   else if(state.family==='P:Q'){const ns={P:4,Q:2};const rows=Array.from({length:4},(_,i)=>`${gid('Q',Math.floor(i/2)+1,2)} · ${gid('P',i+1,4)}`);
     panels.push(matrixCard(prefix+'P nested in Q',Array.from({length:2},(_,j)=>gid('Q',j+1,2)),rows,(i,j)=>overlayCell({P:i+1,Q:Math.floor(i/2)+1},ns,1,j===Math.floor(i/2)),'Every P unit belongs to just one Q unit; green indicates variation at the measurement level within that observed P(Q) unit.'));}
   else {const ns={P:4,Q:8};const rows=Array.from({length:4},(_,i)=>gid('P',i+1,4));const cols=Array.from({length:8},(_,j)=>gid('Q',j+1,8));panels.push(matrixCard(prefix+'Q nested in P',cols,rows,(i,j)=>overlayCell({P:i+1,Q:j+1},ns,1,Math.floor(j/2)===i),'Each P unit owns its own pair of Q units; no Q is shared across P.'));}
  } else {
    if(state.family==='D1'){const ns={P:4,Q:4,R:2};const cols=Array.from({length:8},(_,j)=>`${gid('Q',Math.floor(j/2)+1,4)}·${gid('R',j%2+1,2)}`);panels.push(matrixCard(prefix+'Fully crossed',cols,Array.from({length:4},(_,i)=>gid('P',i+1,4)),(i,j)=>overlayCell({P:i+1,Q:Math.floor(j/2)+1,R:j%2+1},ns),'Each P is crossed with all Q × R combinations.'));}
    if(state.family==='D2'){const ns={P:4,Q:2,R:4};const rows=Array.from({length:4},(_,i)=>`${gid('Q',Math.floor(i/2)+1,2)} · ${gid('P',i+1,4)}`),cols=Array.from({length:4},(_,j)=>gid('R',j+1,4));panels.push(matrixCard(prefix+'P(Q) crossed with R',cols,rows,(i,j)=>overlayCell({P:i+1,Q:Math.floor(i/2)+1,R:j+1},ns),'The same R units are crossed with distinct P units within each Q.'));}
    if(state.family==='D3'){const ns={P:4,Q:4,R:2},rows=Array.from({length:4},(_,i)=>`${gid('R',Math.floor(i/2)+1,2)}·${gid('P',i+1,4)}`),cols=Array.from({length:4},(_,j)=>`${gid('R',Math.floor(j/2)+1,2)}·${gid('Q',j+1,4)}`);panels.push(matrixCard(prefix+'Crossed within each R',cols,rows,(i,j)=>overlayCell({P:i+1,Q:j+1,R:Math.floor(i/2)+1},ns,1,Math.floor(i/2)===Math.floor(j/2)),'The block diagonal shows that P and Q are not shared between R units.'));}
    if(state.family==='D4'){const ns={P:3,Q:3,R:18},rows=Array.from({length:3},(_,i)=>gid('P',i+1,3)),cols=Array.from({length:3},(_,i)=>gid('Q',i+1,3));panels.push(matrixCard(prefix+'R nested in P × Q',cols,rows,(i,j)=>`<div class="nestedGrid">${[1,2].map(k=>{const r=(i*3+j)*2+k;return overlayCell({P:i+1,Q:j+1,R:r},ns,1,true,gid('R',r,18));}).join('')}</div>`,'Each P × Q cell has its own R1/R2 pair, with unique identities.'));}
    if(state.family==='D5'){const ns={P:8,Q:4,R:2};const rows=Array.from({length:8},(_,i)=>`${gid('R',Math.floor(i/4)+1,2)} · ${gid('Q',Math.floor(i/2)+1,4)} · ${gid('P',i+1,8)}`);
      const cols=Array.from({length:4},(_,j)=>`${gid('Q',j+1,4)} (${gid('R',Math.floor(j/2)+1,2)})`);
      panels.push(matrixCard(prefix+'Fully nested hierarchy',cols,rows,(i,j)=>overlayCell({P:i+1,Q:Math.floor(i/2)+1,R:Math.floor(i/4)+1},ns,1,Math.floor(i/2)===j),'Each P unit belongs to just one Q(R) unit. No measurement-set columns are introduced.'));}
  }
 }
 box.innerHTML=panels.join('');$('schematicLegend').innerHTML=(state.schematic==='none'?[[ 'plus','Observed'],['none','Not observed']]:[['both',isCB()&&CONFIG.r===1?'Both levels (arrows = example order)':'Both levels (+/−)'],['plus','+ only'],['minus','− only'],['none','Not observed']]).map(([c,l])=>`<span><i class="${c}"></i>${l}</span>`).join('');
 window.CrossNestRSS?.sync(document.querySelector('.cn-rss'),{r:CONFIG.r,family:state.family,overlay:state.schematic,isRep:isRep(),isRotation:isCB()});
}
function renderMeans(){const box=$('meanInputs');$('meanTabs').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.means===state.meansMode));const signLabel=(f,v)=>esc(state.levels[f][v===1?'plus':'minus']);
 if(state.meansMode==='cells'){
   if(CONFIG.f===1){box.innerHTML=`<div class="meansTwo">${[-1,1].map(v=>`<div class="inputWrap"><label for="mean${v}">${esc(state.fixedNames.A)}: ${signLabel('A',v)}</label><input id="mean${v}" type="number" step="any" inputmode="decimal" data-cell="${v}" value="${tidy(state.cells[String(v)])}"></div>`).join('')}</div>`;}
   else {const rows=[-1,1],cols=[-1,1];const panels=CONFIG.f===3?[-1,1]:[null];box.innerHTML=`<div class="meansGrid">${panels.map(c=>`<div class="meansCard"><h3>${c===null?'Expected cell means':esc(state.fixedNames.C)+' · '+signLabel('C',c)}</h3><div class="cn4-axis-key">${esc(state.fixedNames.A)} (columns) · ${esc(state.fixedNames.B)} (rows)</div><div class="meansTable"><span></span>${cols.map(a=>`<label>${signLabel('A',a)}</label>`).join('')}${rows.map(b=>`<label>${signLabel('B',b)}</label>${cols.map(a=>`<input type="number" step="any" aria-label="Mean A${a} B${b}" data-cell="${CONFIG.f===3?[a,b,c].join(','):[a,b].join(',')}" value="${tidy(state.cells[CONFIG.f===3?[a,b,c].join(','):[a,b].join(',')])}">`).join('')}`).join('')}</div></div>`).join('')}</div>`;}
   box.querySelectorAll('[data-cell]').forEach(inp=>inp.addEventListener('input',()=>{if(inp.value!==''&&Number.isFinite(Number(inp.value))){state.cells[inp.dataset.cell]=Number(inp.value);drawGraph();renderResults();renderMcCode();}}));
 }else{
   const coefficients=getFactorialCoeffs();box.innerHTML=`<div class="effectGrid">${effects.map(e=>`<div class="inputWrap"><label for="meanEff${e}">${e==='0'?'Grand mean μ':'Raw effect '+e}</label><input id="meanEff${e}" type="number" step="any" inputmode="decimal" data-effect="${e}" value="${tidy(coefficients[e])}"></div>`).join('')}</div>`;
   box.querySelectorAll('[data-effect]').forEach(inp=>inp.addEventListener('input',()=>{const vals={};for(const x of box.querySelectorAll('[data-effect]')){if(x.value==='')return;vals[x.dataset.effect]=Number(x.value);}if(Object.values(vals).some(v=>!Number.isFinite(v)))return;for(const c of conditionList()){let y=vals['0'];for(const e of effects.slice(1)){let sg=1;for(const f of e)sg*=c[F.indexOf(f)];y+=sg*vals[e]/(2**e.length);}state.cells[c.join(',')]=y;}drawGraph();renderResults();renderMcCode();}));
 }
}
function getFactorialCoeffs(){const out={};for(const e of effects){let sum=0;for(const c of conditionList()){let sg=1;for(const f of e==='0'?'':e)sg*=c[F.indexOf(f)];sum+=sg*state.cells[c.join(',')];}out[e]=sum/(2**CONFIG.f)*(e==='0'?1:2**e.length);}return out;}
function svgPlot(title,series,sharedAxis){
 const vals=series.flat(),axis=sharedAxis||window.CrossNestChartAxis.ticks(vals,state.chart),{lo,hi}=axis;
 const W=330,H=246,left=42,right=308,top=18,bottom=213;
 const y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top),x=i=>i===0?98:247;
 let parts=[`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)} interaction graph">`];
 for(const val of axis.ticks){const yy=y(val);parts.push(`<path d="M${left} ${yy.toFixed(1)} H${right}" stroke="#e5edf5" fill="none"/><text x="${left-6}" y="${yy+3}" text-anchor="end" fill="#8192a5" font-size="10">${axis.format(val)}</text>`);}
 for(let i=0;i<2;i++)parts.push(`<text x="${x(i)}" y="234" text-anchor="middle" fill="#708298" font-size="11">${esc(state.levels.A[i===0?'minus':'plus'])}</text>`);
 const colors=['#2771c7','#ce8140'];
 series.forEach((ss,j)=>{const color=colors[j];if(state.chart==='line'){
  parts.push(`<path d="M${x(0)} ${y(ss[0])} L${x(1)} ${y(ss[1])}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`);
  ss.forEach((v,i)=>parts.push(`<circle cx="${x(i)}" cy="${y(v)}" r="4.5" fill="${color}" stroke="white" stroke-width="1.4"/>`));
 }else ss.forEach((v,i)=>parts.push(`<rect x="${x(i)-20+j*22}" y="${Math.min(y(v),y(0))}" width="19" height="${Math.max(1,Math.abs(y(v)-y(0)))}" fill="${color}" rx="2"/>`));});
 parts.push('</svg>');return `<div class="graphBox"><strong>${esc(title)}</strong>${parts.join('')}<div class="cn4-axis-title">${esc(state.fixedNames.A)} (horizontal axis)</div></div>`;
}
function drawGraph(){const b=$('graphPanels');$('graphTitle').textContent=window.CrossNestFixedUI[CONFIG.f].chartTitle();window.CrossNestCommonDesign.syncTabButtons(document,'[data-chart]',state.chart,'chart');
 if(CONFIG.f===1){const v=[state.cells['-1'],state.cells['1']];b.innerHTML=svgPlot(state.fixedNames.A,[v]);$('graphLegend').innerHTML='';return;}
 // Three-factor panels must use one joint axis: otherwise a zero ABC
 // interaction can look different simply because each C panel is rescaled.
 const sharedAxis=CONFIG.f===3?window.CrossNestChartAxis.ticks(Object.values(state.cells),state.chart):null;
 const panels=CONFIG.f===3?[-1,1]:[null];b.innerHTML=panels.map(c=>{const series=[-1,1].map(bb=>[-1,1].map(a=>state.cells[CONFIG.f===3?[a,bb,c].join(','):[a,bb].join(',')]));return svgPlot(c===null?state.fixedNames.A+' × '+state.fixedNames.B:state.fixedNames.C+' '+(c===1?'+':'−'),series,sharedAxis);}).join('');$('graphLegend').innerHTML=[['#2771c7',state.fixedNames.B+': '+state.levels.B.minus],['#ce8140',state.fixedNames.B+': '+state.levels.B.plus]].map(([color,txt])=>`<span><i class="lineKey" style="background:${color}"></i>${esc(txt)}</span>`).join('');
}
function renderRandomVariances(){const groups=$('randomVariances'),oldOpen={};groups.querySelectorAll('details').forEach(d=>oldOpen[d.dataset.group]=d.open);groups.innerHTML=L.map(l=>{const ss=sourceList().filter(s=>s.group===l);return `<details class="randomGroup" data-group="${l}" ${oldOpen[l]!==false?'open':''}><summary>${l}. ${esc(state.names[l])} · ${ss.length} source${ss.length===1?'':'s'}</summary><div class="rGroupBody">${ss.map(s=>`<div class="sourceCaption">${esc(unitName(s.id))} (${esc(s.id)})</div>${effects.map(e=>{const on=effectApplicable(s,e);return `<div class="varRow ${on?'':'inactive'}"><label for="v_${s.id.replace(/[^A-Z]/g,'')}_${e}">σ²(${esc(unitName(s.id))}${e==='0'?'':' × '+e})</label><input id="v_${s.id.replace(/[^A-Z]/g,'')}_${e}" type="number" min="0" step="any" data-source="${esc(s.id)}" data-effect="${e}" value="${tidy(varValue(s.id,e))}"></div>`;}).join('')}`).join('')}</div></details>`;}).join('');
 groups.querySelectorAll('input').forEach(inp=>inp.addEventListener('change',()=>{const v=Number(inp.value);if(Number.isFinite(v)&&v>=0){state.variances[inp.dataset.source+'|'+inp.dataset.effect]=v;renderResults();renderMcCode();}else{inp.value=varValue(inp.dataset.source,inp.dataset.effect);}}));
 $('residualVar').value=state.residual;$('residualVar').onchange=e=>{const v=Number(e.target.value);if(Number.isFinite(v)&&v>=0){state.residual=v;renderResults();renderMcCode();}else e.target.value=state.residual;};
}
function renderCorRelations(){const sel=$('corSource'),prior=sel.value;sel.innerHTML=sourceList().map(s=>`<option value="${esc(s.id)}">${esc(unitName(s.id))}</option>`).join('');if(sourceList().some(s=>s.id===prior))sel.value=prior;sel.onchange=renderCorMatrix;renderCorMatrix();}
function renderCorMatrix(){const src=$('corSource').value;if(!src)return;let html='<table class="corMatrix"><thead><tr><th></th>'+effects.map(e=>`<th>${e==='0'?'Int.':e}</th>`).join('')+'</tr></thead><tbody>';for(let i=0;i<effects.length;i++){const a=effects[i];html+=`<tr><th>${a==='0'?'Int.':a}</th>`;for(let j=0;j<effects.length;j++){const b=effects[j];if(j>i)html+='<td class="upper">—</td>';else if(j===i)html+='<td class="diag">1</td>';else {const source=sourceList().find(s=>s.id===src),enabled=effectApplicable(source,a)&&effectApplicable(source,b);html+=`<td class="${enabled?'':'inactive'}"><input data-a="${a}" data-b="${b}" type="number" min="-1" max="1" step="any" aria-label="Correlation ${a} ${b}" value="${corValue(src,a,b)}"></td>`;}}html+='</tr>';}html+='</tbody></table>';$('correlationMatrix').innerHTML=html;
 $('correlationMatrix').querySelectorAll('input').forEach(inp=>inp.addEventListener('change',()=>{const v=Number(inp.value);if(Number.isFinite(v)&&Math.abs(v)<=1){const [a,b]=[inp.dataset.a,inp.dataset.b].sort();state.correlations[src+'|'+a+'|'+b]=v;inp.style.borderColor='';$('corNote').textContent='Correlation entries stored. Full positive-semidefinite validation runs in the power engine.';renderResults();renderMcCode();}else{inp.style.borderColor='#d43d3d';$('corNote').textContent='Correlations must be between −1 and +1.';}}));
}
function renderSourceSummary(){$('familyChip').textContent=state.family;const srcs=sourceList();$('sourceSummary').innerHTML=`<div class="summaryItem"><strong>${esc(displayFamily())}</strong></div>${srcs.map(s=>`<div class="summaryItem"><strong>${esc(s.id)}</strong> · ${esc(unitName(s.id))}<span class="tiny"> · intercept and any supported random slopes</span></div>`).join('')}`;
 let aliases=[];for(const s of srcs)for(const e of effects.slice(1))if(!effectApplicable(s,e)) {const reduced=[...e].filter(f=>s.members.every(l=>state.allocations[f][L.indexOf(l)]==='C')).join('')||'intercept';aliases.push(`${s.id} × ${e} → effective ${s.id} × ${reduced}, conditional on between-unit predictor levels`);}
 $('aliasSummary').innerHTML=aliases.length?aliases.map(x=>`<p class="tiny">${esc(x)}</p>`).join(''):'<p class="tiny">All displayed random slopes are within their grouping units for this allocation.</p>';
}
function allContrasts(){return window.CrossNestFixedUI[CONFIG.f].contrasts();}
function effectEstimate(id){const [eff,conditional]=id.split('|');const cond={};if(conditional)for(const item of conditional.split(',')){const f=item[0];cond[f]=item.slice(1)==='+'?1:-1;}let sum=0;let free=0;for(const c of conditionList()){let okay=true;for(const f in cond)if(c[F.indexOf(f)]!==cond[f]){okay=false;break;}if(!okay)continue;let sg=1;for(const f of eff)sg*=c[F.indexOf(f)];sum+=sg*state.cells[c.join(',')];free++;}return sum/(free/(2**eff.length));}
function updatePlanningTargetState(){
 const toggle=(id,on)=>{const el=$(id);if(!el)return;const wrap=el.closest('.inputWrap');if(wrap)wrap.classList.toggle('cn-target-dim',!!on);el.classList.toggle('cn-target-dim-input',!!on);};
 toggle('targetPower',state.goal==='power');
 toggle('countP',state.goal==='units');
 toggle('countm',state.goal==='trials');
}
function renderPlanning(){const box=$('plannedCounts');box.innerHTML=[...L.map(l=>[l,`${state.names[l]} (${l})`,2]),['m','Trials per observed cell, m',1],['b','Independent blocks, b',1]].filter(([l])=>l!=='b'||isRep()).map(([key,title,min])=>`<div class="inputWrap"><label for="count${key}">${esc(title)}</label><input type="number" id="count${key}" data-count="${key}" value="${state.counts[key]}" min="${isRep()&&key==='b'?2:min}" step="1"></div>`).join('');box.querySelectorAll('[data-count]').forEach(inp=>inp.addEventListener('change',()=>{const k=inp.dataset.count,n=Math.floor(num(inp.value));if(n>=Number(inp.min)){state.counts[k]=n;if(!state.mcOverride[k])state.mcCounts[k]=n;if(k==='b')state.blocks=n;renderAll();}else inp.value=state.counts[k];}));
 for(const [id,key,parse] of [['goal','goal',String],['alpha','alpha',Number],['targetPower','power',Number],['mult2','k2',Number],['mult4','k4',Number]]){const el=$(id);el.value=state[key];el.onchange=e=>{const v=parse(e.target.value);if(key==='alpha'&&!(v>0&&v<=.5)||key==='power'&&!(v>0&&v<1)||['k2','k4'].includes(key)&&!(Number.isInteger(v)&&v>=1)){e.target.value=state[key];return;}state[key]=v;renderResults();renderMcCode();};}
 const sel=$('planContrast');sel.innerHTML=allContrasts().map(c=>`<option value="${esc(c.id)}" ${c.id===state.contrast?'selected':''}>${esc(c.label)}</option>`).join('');sel.onchange=e=>{state.contrast=e.target.value;renderResults();renderMcCode();};
 updatePlanningTargetState();
}
function powerConfig(useMC=false){
 const variances={},cors={};for(const s of sourceList())for(const e of effects)variances[s.id+'|'+e]=varValue(s.id,e);
 const model={f:CONFIG.f,r:CONFIG.r,family:state.family,allocations:{...state.allocations},
 operation:state.operation,rotationAxes:state.rotationAxes,rotationFactors:state.rotationFactors,counts:{...(useMC?state.mcCounts:state.counts),b:isRep()?(useMC?state.mcCounts.b:state.counts.b):1},blocks:isRep()?(useMC?state.mcCounts.b:state.counts.b):1,
 means:{...state.cells},sources:sourceList().map(s=>({id:s.id,members:s.members.slice(),cov:CrossNestPower.covFromParams(CONFIG.f,s.id,variances,state.correlations)})),
 residual:state.residual,alpha:state.alpha,k2:2,k4:4,method:state.mcMethod,
 nsim:Math.floor(state.mcNsim),seed:Math.floor(state.mcSeed),ci:state.mcCI/100};
 return model;
}
function renderResults(){
 CrossNestObservations.render('cnObservationSummary',powerConfig(),state.names);
 $('selectedTest').textContent=(selectedContrast()||{label:state.contrast}).label;
 $('selectedTestNote').textContent=`Goal: ${state.goal} · target ${Math.round(state.power*100)}% · α = ${state.alpha}`;
 $('colAlpha2').textContent='Power α/2';$('colAlpha4').textContent='Power α/4';
 const cts=allContrasts(),groups=[['all','All '+cts.length],['factorial','Factorial'],...(CONFIG.f===3?[['simple2','Simple interactions']]:[]),...(CONFIG.f>1?[['simple','Simple effects']]:[])];
 $('resultFilters').innerHTML=groups.map(([key,title])=>`<button data-filter="${key}" type="button" class="${state.filter===key?'active':''}">${title}</button>`).join('');
 $('resultFilters').querySelectorAll('button').forEach(b=>b.onclick=()=>{state.filter=b.dataset.filter;renderResults();});
 let results={},message='';try{const res=CrossNestPower.analyze(powerConfig(),cts.map(c=>c.id));for(const r of res.results)results[r.id]=r;message=res.results.length+' contrasts · known-covariance SE; '+res.results[0].dfType+'.';}
 catch(err){message='Power calculation unavailable: '+err.message;}
 const fmt=x=>Number.isFinite(x)?Number(x.toFixed(3)).toString():'—',pct=x=>Number.isFinite(x)?(100*x).toFixed(1)+'%':'—';
 $('resultsRows').innerHTML=cts.filter(c=>state.filter==='all'||c.group===state.filter).map(c=>{const r=results[c.id];return `<tr class="${c.id===state.contrast?'selected':''}" data-contrast="${esc(c.id)}"><td>${esc(c.label)}</td><td>${fmt(r?r.delta:effectEstimate(c.id))}</td><td>${r?fmt(r.SE):'—'}</td><td>${r?(r.df===null?'z':fmt(r.df)):'—'}</td><td>${r?pct(r.powers[0]):'—'}</td><td>${r?pct(r.powers[1]):'—'}</td><td>${r?pct(r.powers[2]):'—'}</td></tr>`;}).join('');
 $('resultsRows').querySelectorAll('tr').forEach(tr=>tr.addEventListener('click',()=>{state.contrast=tr.dataset.contrast;$('planContrast').value=state.contrast;renderResults();renderMcCode();}));
 $('resultFoot').textContent=message+(isCB()?' Rotation: exact assumed-model equal-cell sampling variance; z-power is an exploratory known-covariance benchmark, NOT fitted-LMM power. Exact t only where independent block/upper-unit tests are justified.':' Power uses the displayed reference-test df; independent blocks redraw all sampled units.');
 $('resultFoot').style.color=Object.keys(results).length?'':'#b93a3a';
}
function renderMcSettings(){for(const [id,key] of [['mcScope','mcScope'],['mcMethod','mcMethod'],['mcNsim','mcNsim'],['mcSeed','mcSeed'],['mcCI','mcCI'],['mcFailure','mcFailure']]){const e=$(id);e.value=state[key];e.onchange=ev=>{state[key]=e.type==='number'?num(ev.target.value):ev.target.value;renderMcCode();};}
 const b=$('mcCounts');b.innerHTML=[...L.map(l=>[l,`${state.names[l]} (${l})`,2]),['m','Trials per observed cell, m',1],['b',isRep()?'Independent blocks, b':'Independent blocks, b (inactive)',isRep()?2:1]].map(([k,label,min])=>`<div class="inputWrap"><label for="mcN${k}">${esc(label)}</label><input id="mcN${k}" data-mccount="${k}" type="number" min="${min}" step="1" value="${isRep()||k!=='b'?state.mcCounts[k]:1}" ${k==='b'&&!isRep()?'disabled title="Select Independent repetitions in Section 3 to activate b"':''}></div>`).join('');b.querySelectorAll('input').forEach(inp=>inp.addEventListener('change',()=>{const k=inp.dataset.mccount,n=Math.floor(num(inp.value));if(n>=Number(inp.min)){state.mcCounts[k]=n;state.mcOverride[k]=true;renderMcCode();}else inp.value=state.mcCounts[k];}));$('resetMc').onclick=()=>{for(const k of [...L,'m','b']){state.mcCounts[k]=state.counts[k];delete state.mcOverride[k];}renderMcSettings();renderMcCode();};renderMcCode();
}
function renderMcCode(){
 const box=$('mcCode');if(!box)return;
 try{const cfg=powerConfig(true);const all=allContrasts(),ids=state.mcScope==='selected'?[state.contrast]:state.mcScope==='factorial'?all.filter(x=>x.group==='factorial').map(x=>x.id):all.map(x=>x.id);
 box.value=CrossNestPower.exportSimr(cfg,ids);
 }catch(err){box.value='# Cannot construct a valid R design: '+err.message+'\n# Correct the inputs before copying the script.';}
}
function snapshot(){return {schema:'crossnest-design-v1',fixed:CONFIG.f,random:CONFIG.r,design:{family:state.family,operation:state.operation,blocks:isRep()?state.blocks:1,preferredBlocks:state.blocks,rotationAxes:state.rotationAxes,rotationFactors:state.rotationFactors,allocations:{...state.allocations},names:{...state.names},fixedNames:{...state.fixedNames},levels:structuredClone(state.levels)},model:{cells:{...state.cells},variances:{...state.variances},correlations:{...state.correlations},residual:state.residual},planning:{counts:{...state.counts,b:isRep()?state.counts.b:1},goal:state.goal,contrast:state.contrast,alpha:state.alpha,power:state.power,dfMode:window.CrossNestDfMode?.get()||'reduced',k2:state.k2,k4:state.k4},simulation:{counts:{...state.mcCounts,b:isRep()?state.mcCounts.b:1},overrides:{...state.mcOverride},scope:state.mcScope,method:state.mcMethod,nsim:state.mcNsim,seed:state.mcSeed,ci:state.mcCI,failure:state.mcFailure}};}
function summaryText(){const fxs=getFactorialCoeffs();const note=[`CrossNest — ${CONFIG.f} fixed, ${CONFIG.r} random`,`Design: ${designCode()}`,'Random factor names: '+L.map(l=>l+'='+state.names[l]+' ('+state.counts[l]+' units)').join('; '),'Fixed predictors: '+F.map(f=>`${f}=${state.fixedNames[f]} (${state.allocations[f]}; ${state.levels[f].minus} / ${state.levels[f].plus})`).join('; '),'Cell means: '+conditionList().map(c=>c.map(x=>x===1?'+':'−').join('')+'='+state.cells[c.join(',')]).join('; '),'Factorial effects: '+effects.slice(1).map(x=>x+'='+tidy(fxs[x])).join('; '),'Random-effect variances:',...Object.entries(state.variances).map(([k,v])=>'  '+k+' = '+v),'Random-effect correlations:',...Object.entries(state.correlations).map(([k,v])=>'  '+k+' = '+v),'Residual variance: '+state.residual,'Active independent blocks: '+(isRep()?state.counts.b:1)+' ('+state.operation+'); b>1 requires Independent replications.', 'Planned counts: '+Object.entries({...state.counts,b:isRep()?state.counts.b:1}).map(([k,v])=>k+'='+v).join(', '),'Goal: '+state.goal+'; target contrast='+state.contrast+'; α='+state.alpha,'Simulation counts: '+Object.entries({...state.mcCounts,b:isRep()?state.mcCounts.b:1}).map(([k,v])=>k+'='+v).join(', '),'Degrees of freedom method: '+(window.CrossNestDfMode?.get()==='full'?'Full ANOVA (PANGEA-style)':'Reduced-source expected-MS approximation')+'. Trial-level fitted-model inference may differ; validate separately.','', '----- BEGIN CROSSNEST SETTINGS JSON -----',JSON.stringify(snapshot(),null,2),'----- END CROSSNEST SETTINGS JSON -----'];return note.join('\n');}
function validateLoad(text){const m=text.match(/----- BEGIN CROSSNEST SETTINGS JSON -----\s*([\s\S]*?)\s*----- END CROSSNEST SETTINGS JSON -----/);if(!m)throw Error('No saved CrossNest settings block found. Copy the full design summary.');let d;try{d=JSON.parse(m[1]);}catch{throw Error('Settings JSON could not be parsed.');}if(d.schema!=='crossnest-design-v1'||d.fixed!==CONFIG.f||d.random!==CONFIG.r)throw Error(`This saved design belongs to another calculator. Use ${CONFIG.f} fixed × ${CONFIG.r} random.`);if(!validByFamily[d.design?.family])throw Error('Unknown structure.');if(['cb','repcb'].includes(d.design?.operation)&&!F.some(f=>CrossNestRotation.eligible({r:CONFIG.r,family:d.design.family,allocations:d.design.allocations},f)))throw Error('Rotation requires a compatible fixed predictor (CC/CCC, or CCN in D4).');const nextValid=validByFamily[d.design.family];for(const f of F){if(!nextValid.includes(d.design.allocations?.[f]))throw Error('Invalid allocation code '+f);if(typeof d.design.fixedNames?.[f]!=='string')throw Error('Invalid predictor name');}for(const k of L){if(typeof d.design.names?.[k]!=='string')throw Error('Invalid random-factor name');}for(const [k,v] of Object.entries(d.model?.variances||{}))if(!Number.isFinite(v)||v<0)throw Error('A variance must be nonnegative: '+k);for(const [k,v] of Object.entries(d.model?.correlations||{}))if(!Number.isFinite(v)||Math.abs(v)>1)throw Error('A correlation is outside [−1,+1]: '+k);for(const [k,v] of Object.entries(d.model?.cells||{}))if(!Number.isFinite(v))throw Error('Invalid cell mean');if(!Number.isFinite(d.model?.residual)||d.model.residual<0)throw Error('Invalid residual variance');for(const k of [...L,'m','b']){for(const v of [d.planning?.counts?.[k],d.simulation?.counts?.[k]])if(!Number.isInteger(v)||v<1||v>1e7)throw Error('Invalid count '+k);}if(!(d.planning.alpha>0&&d.planning.alpha<=.5)||!(d.planning.power>0&&d.planning.power<1))throw Error('Invalid α or target power');if(!allContrasts().some(x=>x.id===d.planning.contrast))throw Error('Invalid target contrast');return d;}
function loadSnapshot(d){state.family=d.design.family;state.operation=d.design.operation;state.blocks=d.design.preferredBlocks??d.design.blocks;state.rotationAxes=d.design.rotationAxes||'PQ';state.rotationFactors=d.design.rotationFactors||'A';state.allocations={...d.design.allocations};state.names={...d.design.names};state.fixedNames={...d.design.fixedNames};state.levels=structuredClone(d.design.levels);state.cells={...d.model.cells};state.variances={...d.model.variances};state.correlations={...d.model.correlations};state.residual=d.model.residual;state.counts={...d.planning.counts};state.alpha=d.planning.alpha;state.power=d.planning.power;window.CrossNestDfMode?.set(d.planning.dfMode,false);state.k2=2;state.k4=4;state.goal=d.planning.goal;state.contrast=d.planning.contrast;state.mcCounts={...d.simulation.counts};state.mcOverride={...d.simulation.overrides};state.mcScope=d.simulation.scope;state.mcMethod=d.simulation.method;state.mcNsim=d.simulation.nsim;state.mcSeed=d.simulation.seed;state.mcCI=d.simulation.ci;state.mcFailure=d.simulation.failure;
 // One-random-factor models have no separate replication dimension. When
 // restoring older summaries, fold independent block counts into total P units.
 if(CONFIG.r===1){
   const oldRep=['replicate','repcb','replicate-cb'].includes(state.operation);
   if(oldRep){
     const planB=Math.max(1,Number(state.counts.b)||Number(state.blocks)||1);
     const mcB=Math.max(1,Number(state.mcCounts.b)||planB);
     state.counts.P*=planB;
     state.mcCounts.P*=mcB;
   }
   state.operation='complete';state.blocks=1;
   state.counts.b=1;state.mcCounts.b=1;
   delete state.mcOverride.b;
 }
 state.schematic='none';state.meansMode='cells';state.randomTab='variance';state.filter='all';renderAll();}
async function copyText(txt,status){try{await navigator.clipboard.writeText(txt);status.textContent='Copied';}catch{const t=document.createElement('textarea');t.value=txt;t.style.position='fixed';t.style.top='-10000px';document.body.appendChild(t);t.select();const ok=document.execCommand('copy');t.remove();status.textContent=ok?'Copied':'Select and copy the text manually';}}
function renderAll(){ensureCBEligibility();$('pageTitle').textContent=['One','Two','Three'][CONFIG.f-1]+' fixed factor'+(CONFIG.f>1?'s':'')+' · '+['One','Two','Three'][CONFIG.r-1]+' random factor'+(CONFIG.r>1?'s':'');structureOptions();renderFactorCards();renderSchematic();renderMeans();drawGraph();renderRandomVariances();renderCorRelations();renderSourceSummary();renderPlanning();renderResults();renderMcSettings();showRandomTab();}
function showRandomTab(){const b=state.randomTab==='variance';$('randomVariances').hidden=!b;$('randomCorrelations').hidden=b;document.querySelectorAll('[data-randomtab]').forEach(t=>t.classList.toggle('active',t.dataset.randomtab===state.randomTab));}
document.querySelectorAll('[data-randomtab]').forEach(b=>b.onclick=()=>{state.randomTab=b.dataset.randomtab;showRandomTab();});document.querySelectorAll('[data-means]').forEach(b=>b.onclick=()=>{state.meansMode=b.dataset.means;renderMeans();});document.querySelectorAll('[data-chart]').forEach(b=>b.onclick=()=>{state.chart=b.dataset.chart;drawGraph();});
$('cnAllocationModes').addEventListener('change',e=>{
 if(e.target.name!=='operation'||e.target.disabled)return;
 state.operation=e.target.value==='replicate-cb'?'repcb':e.target.value;
 if(isRep()){
   // Complete/Rotation saved designs have only one active block. The stored
   // preference may be one (older exports); R()/R(CB()) require >= 2.
   const b=Math.max(2,Math.floor(num(state.counts.b)||0),Math.floor(num(state.blocks)||0));
   state.blocks=b;state.counts.b=b;
   state.mcCounts.b=Math.max(2,Math.floor(num(state.mcCounts.b)||0));
 }
 renderAll();
});
$('replicationCount').addEventListener('change',e=>{
 state.blocks=Math.max(2,Math.min(1000,Math.floor(num(e.target.value)||2)));
 state.counts.b=state.blocks;
 if(!state.mcOverride.b)state.mcCounts.b=state.blocks;
 renderAll();
});
$('solvePower').onclick=()=>{
 const box=$('solveOutput');box.textContent='';
 try{const cfg=powerConfig(),goal=state.goal,alpha=cfg.alpha,r=CrossNestPower.evaluate(CrossNestPower.prepare(cfg),state.contrast,alpha);
  if(goal==='power'){box.textContent='Power: '+(100*r.power).toFixed(1)+'% (SE '+r.SE.toFixed(3)+', '+(r.df===null?'exploratory z':('df '+r.df.toFixed(1)))+')';return;}
  const which=goal==='units'?'P':goal==='trials'?'m':goal==='effect'?'effect':null;
  if(!which)throw Error('Choose a supported calculation goal');
  const answer=CrossNestPower.solve(cfg,state.contrast,which,state.power);
  box.textContent=which==='effect'?`Minimum detectable |δ| ≈ ${answer.value.toFixed(3)} (at ${(state.power*100).toFixed(0)}% power).`:
   `Required ${which} = ${answer.value} (${(100*answer.achieved).toFixed(1)}% power; other counts held fixed).`;
 }catch(e){box.textContent='Cannot solve: '+e.message;}
};
$('copySummary').onclick=()=>copyText(summaryText(),$('saveStatus'));
$('loadButton').onclick=()=>{try{const d=validateLoad($('loadText').value);loadSnapshot(d);const legacyInactive=!['replicate','repcb','replicate-cb'].includes(d.design.operation)&&(d.planning.counts.b>1||d.simulation.counts.b>1);$('loadStatus').textContent=legacyInactive?'Design restored. Saved b > 1 is INACTIVE in Complete/Rotation mode. To use b = '+Math.max(d.planning.counts.b,d.simulation.counts.b)+', choose Independent replications in Section 1.':'Design restored successfully';}catch(e){$('loadStatus').textContent=e.message;}};
$('copyMc').onclick=()=>copyText($('mcCode').value,$('mcCopyStatus'));
window.__crossnestGeneric={powerConfig,getState:()=>({fixed:CONFIG.f,random:CONFIG.r,family:state.family,allocations:{...state.allocations},operation:state.operation,code:designCode(),counts:{...state.counts},target:state.contrast}),getSnapshot:snapshot,designCode,contrasts:allContrasts,overlayState,loadSnapshot,update:renderAll};
renderAll();
})();


