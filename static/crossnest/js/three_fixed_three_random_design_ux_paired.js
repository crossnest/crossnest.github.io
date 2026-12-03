/* CrossNest 3×3 v2.3 — complete saved summary + observation workload */
(function(){'use strict';
const $=id=>document.getElementById(id);
const letters=['P','Q','R'];const fixed=['A','B','C'];const effects=['0','A','B','C','AB','AC','BC','ABC'];
const ALL=['CCC','NCC','CNC','CCN','NNC','NCN','CNN','NNN'];
const valid={D1:new Set(ALL),D2:new Set(['CCC','NCC','NNC','CCN','NCN','NNN']),D3:new Set(['CCC','NCC','CNC','NNC','NNN']),D4:new Set(['CCC','CCN','NCN','CNN','NNN']),D5:new Set(['CCC','NCC','NNC','NNN'])};
const sources={
 D1:[{id:'P',g:'P',members:['P']},{id:'Q',g:'Q',members:['Q']},{id:'PQ',g:'Q',members:['P','Q']},{id:'R',g:'R',members:['R']},{id:'PR',g:'R',members:['P','R']},{id:'QR',g:'R',members:['Q','R']},{id:'PQR',g:'R',members:['P','Q','R']}],
 D2:[{id:'P(Q)',g:'P',members:['P','Q']},{id:'Q',g:'Q',members:['Q']},{id:'R',g:'R',members:['R']},{id:'QR',g:'R',members:['Q','R']},{id:'P(Q)R',g:'R',members:['P','Q','R']}],
 D3:[{id:'P(R)',g:'P',members:['P','R']},{id:'Q(R)',g:'Q',members:['Q','R']},{id:'PQ(R)',g:'Q',members:['P','Q','R']},{id:'R',g:'R',members:['R']}],
 D4:[{id:'P',g:'P',members:['P']},{id:'Q',g:'Q',members:['Q']},{id:'PQ',g:'Q',members:['P','Q']},{id:'R(PQ)',g:'R',members:['P','Q','R']}],
 D5:[{id:'P(Q:R)',g:'P',members:['P','Q','R']},{id:'Q(R)',g:'Q',members:['Q','R']},{id:'R',g:'R',members:['R']}]
};
let family='D1',meanMode='cells',chartMode='line',randMode='variance',operation='complete',repBlocks=3,schematicMode='none';
let cn33Restoring=false;
let names={P:'Participants',Q:'Adjectives',R:'Faces'},fixedNames={A:'Priming',B:'Face race',C:'Word valence'};
let fixedLevels={A:{minus:'A−',plus:'A+'},B:{minus:'B−',plus:'B+'},C:{minus:'C−',plus:'C+'}};
let allocations={A:'NCC',B:'CNC',C:'CCC'};
let variances={},correlations={};const knownGroupState={P:true,Q:true,R:true};
// Integer-only default cells: ABC raw contrast = 8, giving approximately
// 79% reduced-source analytical power with the simplified v0.1 variances.
// The previously saved ABC = 12 example is unchanged when restored; it yields
// about 98.6% reduced-model power but 71.35% under full ANOVA.
const treatmentCells={};for(const c of [-1,1])for(const b of [-1,1])for(const a of [-1,1]){const key=`${a},${b},${c}`;treatmentCells[key]=100+a*b*c;}
const v0={P:100,Q:64,R:49,PQ:0,PR:0,QR:0,PQR:0,'P(Q)':100,'P(R)':100,'Q(R)':64,'PQ(R)':0,'R(PQ)':49,'P(Q:R)':100};
function esc(s){return String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function displaySource(src){return sourceLabel(src.id);}
function notation(){return family==='D1'?`${names.P} × ${names.Q} × ${names.R}`:family==='D2'?`(${names.P} : ${names.Q}) × ${names.R}`:family==='D3'?`(${names.P} × ${names.Q}) : ${names.R}`:family==='D4'?`${names.R} : (${names.P} × ${names.Q})`:`${names.P} : (${names.Q} : ${names.R})`;}
function humanLevel(code){const n=letters.filter((l,i)=>code[i]==='N');if(!n.length)return 'Measurement-level predictor';
 if(family==='D1')return n.map(l=>names[l]).join(' × ')+'-level predictor';
 if(family==='D2')return (({NCC:`${names.P}(${names.Q})`,NNC:names.Q,CCN:names.R,NCN:`${names.P}(${names.Q}) × ${names.R}`,NNN:`${names.Q} × ${names.R}`})[code]||n.map(l=>names[l]).join(' × '))+'-level predictor';
 if(family==='D3')return (({NCC:`${names.P}(${names.R})`,CNC:`${names.Q}(${names.R})`,NNC:`${names.P} × ${names.Q} (within ${names.R})`,NNN:names.R})[code]||n.map(l=>names[l]).join(' × '))+'-level predictor';
 if(family==='D4')return (({CCN:`${names.R}(${names.P} × ${names.Q})`,NCN:names.P,CNN:names.Q,NNN:`${names.P} × ${names.Q}`})[code]||n.map(l=>names[l]).join(' × '))+'-level predictor';
 return (({NCC:`${names.P}(${names.Q} : ${names.R})`,NNC:`${names.Q}(${names.R})`,NNN:names.R})[code]||n.map(l=>names[l]).join(' × '))+'-level predictor';}
function sourceLabel(id){
 const n=names,m={
   P:n.P,Q:n.Q,R:n.R,PQ:`${n.P} × ${n.Q}`,PR:`${n.P} × ${n.R}`,QR:`${n.Q} × ${n.R}`,PQR:`${n.P} × ${n.Q} × ${n.R}`,
   'P(Q)':`${n.P} (${n.Q})`,'P(Q)R':`${n.P} (${n.Q}) × ${n.R}`,
   'P(R)':`${n.P} (${n.R})`,'Q(R)':`${n.Q} (${n.R})`,'PQ(R)':`(${n.P} × ${n.Q}) within ${n.R}`,
   'R(PQ)':`${n.R} (${n.P} × ${n.Q})`,'P(Q:R)':`${n.P} (${n.Q} : ${n.R})`
 };return m[id]||id;
}
function eText(e){return e==='0'?'Intercept':e.split('').join(' × ');}
function labelVariance(src,e){return `σ²(${sourceLabel(src)}${e==='0'?'':' × '+eText(e)})`;}
function stateValue(src,e){const k=src+'|'+e;if(!Object.prototype.hasOwnProperty.call(variances,k))variances[k]=e==='0'?(v0[src]??0):(e==='A'&&slopeApplicable(src,'A')&&/^(P|Q|R)(?:\([^)]*\))?$/.test(src)?{P:25,Q:16,R:9}[src[0]]:0);return variances[k];}
function slopeApplicable(src,e){if(e==='0')return true;const source=sources[family].find(s=>s.id===src);if(!source)return false;return e.split('').every(f=>source.members.every(l=>allocations[f][letters.indexOf(l)]==='C'));}
function chooseClosest(code){if(valid[family].has(code))return code;const choices=[...valid[family]];return choices.reduce((best,c)=>{const distance=[...c].reduce((d,v,i)=>d+(v!==code[i]?1:0),0);const bd=[...best].reduce((d,v,i)=>d+(v!==code[i]?1:0),0);return distance<bd?c:best;},choices[0]);}
function descriptions(){return window.CrossNestRandomUI[3].describeDetailed(family,names);}
function reselectAllocations(){const changes=[];for(const f of fixed){const next=chooseClosest(allocations[f]);if(next!==allocations[f]){changes.push(`${f}: ${allocations[f]} → ${next}`);allocations[f]=next;}}$('allocationChange').hidden=!changes.length;$('allocationChange').textContent=changes.length?'Adjusted incompatible predictor allocations: '+changes.join(' · '):'';}
function renderAllocations(){for(const f of fixed){const sel=$('fixedAlloc'+f);const current=allocations[f];sel.replaceChildren();for(const c of ALL){const o=document.createElement('option');o.value=c;o.disabled=!valid[family].has(c);o.textContent=`${humanLevel(c).replace('-level predictor',' level')} · ${c}${o.disabled?' — unavailable':''}`;sel.appendChild(o);}sel.value=current;const chips=$('codeChips'+f);chips.innerHTML=window.CrossNestRandomUI[3].badges(current,'nc','between');$('fixedHint'+f).textContent=current==='CCC'?'Varies within all three random units.':humanLevel(current)+'.';}
 $('validCount').textContent=valid[family].size+' options per predictor';$('structureFormula').textContent=notation();$('familyChip').textContent=family;$('structureDescription').textContent=descriptions();$('structureHint').textContent=descriptions();
 updateOperation();renderRandomSchematic();renderRandomGroups();renderSourceSummary();renderCorrelationSource();renderContrast();if(!cn33Restoring){renderResults();renderMonteCarlo();}}
function nestedFixedWithinSource(src){const source=sources[family].find(s=>s.id===src);return source?fixed.filter(f=>source.members.some(l=>allocations[f][letters.indexOf(l)]==='N')):[];}
function effectiveCoefficient(src,e){if(e==='0')return '0';const nested=nestedFixedWithinSource(src);return e.split('').filter(f=>!nested.includes(f)).join('')||'0';}
function aliasLabel(src,e){const target=effectiveCoefficient(src,e);return `→ ${labelVariance(src,target)} (condition-specific)`;}
function renderRandomGroups(){
 const box=$('rGroups');box.replaceChildren();
 for(const g of letters){
   const list=sources[family].filter(s=>s.g===g);const det=document.createElement('details');det.className='randomGroup';det.open=knownGroupState[g];det.addEventListener('toggle',()=>{knownGroupState[g]=det.open;});
   const summary=document.createElement('summary');summary.className='rGroupHead';summary.innerHTML=`<span><strong>${g}. ${esc(names[g])}</strong> <span class="srcCount">${list.length} effective source${list.length>1?'s':''}</span></span>`;det.appendChild(summary);
   const body=document.createElement('div');body.className='groupBody';
   for(const src of list){
     const title=document.createElement('div');title.className='sourceTitle';title.innerHTML=`<span>${esc(displaySource(src))}</span><span class="noteTag">${src.id}</span>`;body.appendChild(title);
     for(const e of effects){
       const enabled=slopeApplicable(src.id,e);const row=document.createElement('div');row.className='rRow'+(enabled?'':' inactive');
       const label=document.createElement('label'),inp=document.createElement('input');const id='v_'+src.id.replace(/[^a-zA-Z]/g,'_')+'_'+e;
       inp.id=id;inp.type='number';inp.step='any';inp.min='0';inp.value=stateValue(src.id,e);inp.dataset.source=src.id;inp.dataset.effect=e;
       inp.addEventListener('input',()=>{if(inp.value!==''&&Number.isFinite(Number(inp.value))){variances[src.id+'|'+e]=Number(inp.value);renderAliasPreview();renderResults();renderMonteCarlo();}});
       label.htmlFor=id;label.innerHTML=esc(labelVariance(src.id,e))+(enabled?'':`<span class="reason">${esc(aliasLabel(src.id,e))} · editable / retained</span>`);
       row.append(label,inp);body.appendChild(row);
     }
   }det.appendChild(body);box.appendChild(det);
 }
 renderAliasPreview();
}
function renderCorrelationSource(){const sel=$('corSource'),prev=sel.value;sel.replaceChildren();for(const src of sources[family]){const o=document.createElement('option');o.value=src.id;o.textContent=`${displaySource(src)} (${src.id})`;sel.appendChild(o);}if(sources[family].some(s=>s.id===prev))sel.value=prev;renderCorrelationMatrix();}
function renderCorrelationMatrix(){
 const src=$('corSource').value;if(!src)return;const tbody=document.createElement('tbody');const table=document.createElement('table');table.className='covMatrix';const thead=document.createElement('thead'),hr=document.createElement('tr');
 hr.innerHTML='<th></th>'+effects.map(e=>`<th>${e==='0'?'Int.':e}</th>`).join('');thead.appendChild(hr);table.append(thead,tbody);
 effects.forEach((e,i)=>{
   const row=document.createElement('tr');const h=document.createElement('th');h.textContent=e==='0'?'Int.':e;row.appendChild(h);
   effects.forEach((f,j)=>{
     const td=document.createElement('td');if(i===j){td.className=slopeApplicable(src,e)?'diag':'void';td.textContent='1';}
     else if(j>i){td.className='void';td.textContent='';}
     else{const enabled=slopeApplicable(src,e)&&slopeApplicable(src,f);td.className=enabled?'':'off';const inp=document.createElement('input');inp.type='number';inp.step='0.05';inp.min='-1';inp.max='1';
       inp.setAttribute('aria-label',`Correlation ${src}: ${e} and ${f}${enabled?'':' (aliased but editable)'}`);
       const key=src+'|'+f+'|'+e;inp.value=correlations[key]??0;inp.title=enabled?'Within-source correlation (−1 to 1)':`Aliased in the current design; retained. ${aliasLabel(src,e)} and ${aliasLabel(src,f)}`;
       inp.addEventListener('input',()=>{const x=Number(inp.value);const valid=inp.value!==''&&Number.isFinite(x)&&x>=-1&&x<=1;inp.classList.toggle('invalidCorrelation',!valid);inp.setAttribute('aria-invalid',String(!valid));if(valid){correlations[key]=x;renderResults();renderMonteCarlo();}});td.appendChild(inp);
     }row.appendChild(td);
   });tbody.appendChild(row);
 });$('corTableScroll').replaceChildren(table);
}
function renderSourceSummary(){const box=$('sourceSummary');box.replaceChildren();for(const g of letters){const n=sources[family].filter(s=>s.g===g).length;const d=document.createElement('div');d.className='termBox';d.innerHTML=`<strong>${n}</strong><small>${esc(names[g])} group</small>`;box.appendChild(d);}const total=document.createElement('div');total.className='termBox';total.innerHTML=`<strong>${sources[family].length}</strong><small>sources total</small>`;box.appendChild(total);}
function cbClass(index){return 'cb'+(1+(index%4));}
function cbLabel(index){return 'L'+(1+(index%4));}
function cellHTML(text,cls='obs',sub=''){return `<div class="schemCell ${cls}">${text}${sub?`<span class="sub">${sub}</span>`:''}</div>`;}
// Select the highest N-level random units whose condition assignments are
// independent. Any nested child inherits the assigned condition of its N parent.
// If two crossed N units are independently assigned opposite conditions, their
// combination is unobserved (not an observed cell with an arbitrarily chosen sign).
function schematicNRoots(code){
 const nested=letters.filter((l,i)=>code[i]==='N');
 const parents={
  D1:{P:[],Q:[],R:[]},
  D2:{P:['Q'],Q:[],R:[]},
  D3:{P:['R'],Q:['R'],R:[]},
  D4:{P:[],Q:[],R:['P','Q']},
  D5:{P:['Q','R'],Q:['R'],R:[]}
 }[family];
 return nested.filter(l=>!parents[l].some(a=>nested.includes(a)));
}
// A random-unit combination is observed only if it is structurally present AND
// the independent nested assignments for *all* fixed predictors are compatible.
// The same observation mask is used in the structure-only, A, B, and C views.
// Independent fixed predictors need their own balanced unit assignments.
// Previously every predictor used parity (odd = +, even = -). Consequently,
// a CNN predictor and a CNC predictor could inherit exactly the same R-level
// allocation, masking their distinct Q-versus-P nesting in the schematic.
// These are DESIGN PREVIEW assignments, not inferred from observed data.
// A and B use orthogonal four-unit contrasts so that 4 R units can represent
// the four AB combinations. C uses the third orthogonal contrast.
function schematicD1Dims(){
 // An independent two-factor crossing at the Q level cannot be illustrated
 // by Q1/Q2 alone. Four Q units let e.g. CNN and CNC have distinct signs;
 // each Q still has only one condition for either Q-nested predictor.
 // A 4×2×4 structural example is used when rotation is selected.
 if(isCB()){
   const n=rotationGroupSize(), axes=$('balanceScheme')?.value||'PR';
   return {p:axes.includes('P')?Math.max(4,n):4,
           q:axes.includes('Q')?Math.max(2,n):2,
           r:axes.includes('R')?Math.max(4,n):4};
 }
 const qNeedFour=fixed.filter(f=>allocations[f][1]==='N').length>=2;
 const rNeedFour=fixed.filter(f=>allocations[f][2]==='N').length>=2;
 return {p:4,q:qNeedFour?4:2,r:rNeedFour?4:qNeedFour?2:4};
}
function schematicRootSign(f,root,index){
 const n=Math.max(1,Number(index)||1);
 const signTables={
   A:[1,1,-1,-1],
   B:[1,-1,1,-1],
   C:[1,-1,-1,1]
 };
 // Q has two units in the D1 demonstration, whereas P and R have four.
 // The factor-specific patterns are balanced across a four-unit block; when
 // only two levels are shown, a +/- pair is used (not enough for 2x2 alone).
 const previewUnitCounts={
   D1:{P:schematicD1Dims().p,Q:schematicD1Dims().q,R:schematicD1Dims().r}, D2:{P:4,Q:2,R:4},
   D3:{P:2,Q:2,R:2}, D4:{P:3,Q:3,R:2},
   D5:{P:2,Q:2,R:2}
 };
 let numberOfUnits=previewUnitCounts[family][root];
 // P is nested within Q in D2: balance each nested P sample separately.
 // Two P units in each Q must show + and − rather than both +.
 if(family==='D2'&&root==='P')numberOfUnits=isCB()&&$('balanceScheme')?.value==='PR'?Math.max(2,rotationGroupSize()):2;
 // A preview with fewer than four independent units cannot display the full
 // four-group orthogonal pattern, so alternate signs at the unit level.
 return numberOfUnits<4?(n%2===1?1:-1):signTables[f][(n-1)%4];
}
function schematicNestedSign(f,p,q,r){
 const code=allocations[f]||'CCC';
 const roots=schematicNRoots(code);
 if(!roots.length)return {variable:true,valid:true,sign:null};
 // A P-level factor in P(Q) must have BOTH levels inside each Q.
 // Use P's position within its Q parent, never its global row index.
 const pPerQ=(family==='D2'&&isCB()&&$('balanceScheme')?.value==='PR')
    ?Math.max(2,rotationGroupSize()):2;
 const idx={P:family==='D2'?((p-1)%pPerQ)+1:p,Q:q,R:r};
 const signs=roots.map(l=>schematicRootSign(f,l,idx[l]));
 if(signs.some(v=>v!==signs[0]))return {variable:false,valid:false,sign:null};
 return {variable:false,valid:true,sign:signs[0]};
}
function schematicObserved(p,q,r,structurallyObserved=true){
 if(!structurallyObserved)return false;
 // In complete designs, incompatible assignments of between-unit factors
 // leave unobserved random-unit combinations. These are not repeated trials.
 for(const f of fixed){
   const assignment=schematicNestedSign(f,p,q,r);
   if(!assignment.valid)return false;

 }
 return true;
}
// Balanced rotation schematic matches the incidence-based analytical engine.
// For each selected fixed factor, a
// P×Q / P×R / Q×R checkerboard assigns one treatment per eligible pair.
// For P×Q×R the assignment varies over the three crossed indices. Distinct
// joint factor levels use different bits of the cyclic condition index.
// This preview uses the same Walsh sign assignment as the calculation/R exporter.
function rotationGroupSize(){
 const str=$('cn33RotationFactors')?.value||'';
 return 2**Math.max(1,str.length);
}
function rotationStateFor(f,p,q,r){
 if(!isCB())return null;
 const group=$('cn33RotationFactors')?.value||'';
 if(!group.includes(f))return null;
 const axes=$('balanceScheme')?.value||'';
 if(!axes)return null;
 const selected=[...axes].filter(x=>'PQR'.includes(x));
 if(selected.length<2)return null;
 const bitIndex=group.indexOf(f);
 const demoLevels={P:4,Q:2,R:4};
 const axisInfo=selected.map(x=>{
   const index='PQR'.indexOf(x);
   const raw={P:p-1,Q:q-1,R:r-1}[x];
   const nStrata=fixed.filter(g=>!group.includes(g)&&allocations[g][index]==='N' &&
     !(family==='D2'&&x==='P'&&allocations[g][1]==='N') &&
     !(family==='D3'&&x!=='R'&&allocations[g][2]==='N') &&
     !(family==='D4'&&x==='R'&&(allocations[g][0]==='N'||allocations[g][1]==='N'))).length;
   const value=raw>>nStrata;
   const levels=Math.max(1,Math.floor((demoLevels[x]||4)/(2**nStrata)));
   return {x,value,levels};
 });
 const parityAxes=axisInfo.filter(a=>a.levels>2**bitIndex);
 let plus;
 if(parityAxes.length){
   plus=parityAxes.reduce((acc,a)=>acc^((a.value>>bitIndex)&1),0)===0;
 }else{
   let joint=0;
   for(const a of axisInfo) joint=joint*a.levels+(a.value%a.levels);
   plus=((joint>>bitIndex)&1)===0;
 }
 return plus?{cls:'fxPlus',text:'+',sub:''}:{cls:'fxMinus',text:'−',sub:''};
}
function schematicStateFor(p,q,r,structurallyObserved=true){
 // A grey cell is absent in ALL tabs, not just the tab of the predictor
 // whose nesting restriction ruled that combination out.
 if(!schematicObserved(p,q,r,structurallyObserved))return {cls:'fxNone',text:'none',sub:''};
 if(schematicMode==='none')return null;
 const rotated=rotationStateFor(schematicMode,p,q,r);
 if(rotated)return rotated;
 const assignment=schematicNestedSign(schematicMode,p,q,r);
 if(assignment.variable){
   // Unrotated measurement-level predictors retain both levels in each
   // random-unit combination. Rotated predictors instead show one assignment.

   return {cls:'fxBoth',text:'+/-',sub:''};
 }
 return assignment.sign===1?{cls:'fxPlus',text:'+',sub:''}:{cls:'fxMinus',text:'−',sub:''};
}
function schematicCellHTML(p,q,r,observed,defaultText='obs',defaultCls='obs',defaultSub=''){
 const state=schematicStateFor(p,q,r,observed);
 return state?cellHTML(state.text,state.cls,state.sub):cellHTML(defaultText,defaultCls,defaultSub);
}
// Keep the nested random-unit ID visible when a fixed-factor overlay is active.
// For R:(P × Q) these are DISTINCT R units in every P×Q cell, not just
// repetitions of the parent's +/- treatment assignment. The ID and the
// assigned condition must therefore be displayed as separate elements.
// The same rule helps the fully nested P:Q:R schematic retain P IDs.
function nestedHTML(items){
 return `<div class="miniNested">${items.map(it=>{
   const state=schematicStateFor(it.p,it.q,it.r,!it.blank);
   const cls=state?state.cls:(it.cls||'');
   const unitLabel=esc(it.label);
   const stateLabel=state?esc(state.text):'';
   const title=esc((it.title||it.label)+(state?` · ${state.text}`:''));
   return `<div class="nestedChip ${cls}" title="${title}"><span class="nestedUnitLabel">${unitLabel}</span>${state?`<span class="nestedAssignment">${stateLabel}</span>`:''}</div>`;
 }).join('')}</div>`;
}
function updateSchematicModeTabs(){window.CrossNestCommonDesign.syncOverlayButtons(document,schematicMode,window.CrossNestFixedUI[3].overlayNames(fixedNames),'[data-schematic-mode]','schematicMode');}
function schematicLegend(){
 const root=$('schematicLegend');if(!root)return;
 let items;
 if(schematicMode==='none'){
   items=[['','Observed'],['fxNone','Not observed']];
 }else if(isCB()&&($('cn33RotationFactors')?.value||'').includes(schematicMode)){
   items=[['fxPlus',`${schematicMode}+ assigned to this unit combination`],['fxMinus',`${schematicMode}− assigned to this unit combination`],['fxNone','Not observed (all predictors considered)']];
 }else{
   items=[['fxBoth','Both levels (+/−) in this combination'],['fxPlus','+ only'],['fxMinus','− only'],['fxNone','None / not observed (all predictors)']];
 }
 root.innerHTML=items.map(([cls,label])=>`<span class="legendItem"><i class="legendSwatch ${cls}"></i>${label}</span>`).join('');
}
function panelShell(title,body,desc=''){return `<div class="schematicCard"><h3>${esc(title)}</h3>${desc?`<p>${desc}</p>`:''}${body}</div>`;}
function matrixPanel(title,colHeads,rowDefs,fillFn,desc=''){
 let html='<div class="schematicWrap"><table class="schematicTable"><thead><tr><th></th>';
 html+=colHeads.map(h=>`<th>${esc(h)}</th>`).join('')+'</tr></thead><tbody>';
 rowDefs.forEach((row,ri)=>{html+=`<tr class="${row.sep?'groupSep':''}"><th class="rowHead">${esc(row.label)}</th>`;colHeads.forEach((ch,ci)=>{html+='<td>'+fillFn(ri,ci,row,ch)+'</td>';});html+='</tr>';});
 html+='</tbody></table></div>';return panelShell(title,html,desc);
}
function listIndex(a,b,c){return ((a-1)*7+(b-1)*3+(c-1))%4;}
function cellClassFor(a,b,c){return 'obs';}
function cellSubFor(a,b,c){return '';}
function renderRandomSchematic(){
 const root=$('randomSchematic'); if(!root) return;
 const baseCode={D1:'P × Q × R',D2:'(P:Q) × R',D3:'(P × Q):R',D4:'R:(P × Q)',D5:'P:(Q:R)'}[family];
 const opCode=operation==='replicate'?`Rep(${baseCode})`:operation==='cb'?`Rotation(${baseCode})`:operation==='replicate-cb'?`Rep(Rotation(${baseCode}))`:baseCode;
 $('schematicDesignCode').textContent=fixed.map(f=>allocations[f]).join(' – ')+' | '+opCode+(isCB()?` · Rotate ${$('cn33RotationFactors').value||'—'} across ${$('balanceScheme').value||'—'}`:'');
 const panels=[]; const blocks=isRep()?Math.min(repBlocks,2):1;
 const noteBase={D1:`All three random factors are globally crossed.`,D2:`${names.P} is nested in ${names.Q}; ${names.R} is crossed with both.`,D3:`${names.P} and ${names.Q} are crossed within each ${names.R} block only.`,D4:`${names.R} is nested within each ${names.P} × ${names.Q} cell.`,D5:`${names.P} is nested within ${names.Q}, which is nested within ${names.R}.`}[family];
 $('schematicChip').textContent='Illustrative';
 $('schematicNote').textContent=noteBase+
  ' The schematic uses small examples to show which units are shared and nested; the numbers are not study sample sizes.'+
  ' Grey cells indicate unavailable combinations of random units.'+
  (family==='D1'&&schematicD1Dims().q===4?' Four Q units are displayed to distinguish multiple Q-level predictors.':'')+
  (isRep()?' Different random-unit IDs across repetition blocks indicate independently sampled units.':'')+
  (isCB()?' For rotated predictors, blue (+) and orange (−) cells show the illustrative assignment across the selected random-factor combination; this matches the observed rotation schedule used for statistical calculation. Unrotated measurement-level predictors continue to show both levels (+/−).':'')+
  (schematicMode!=='none'?` Showing ${schematicMode} (${fixedNames[schematicMode]}): ${isCB()&&($('cn33RotationFactors').value||'').includes(schematicMode)?'the rotated assignment for each observed random-unit combination':'within-unit available levels'}; green = both levels, blue = +, orange = −, grey = absent.`:'');
 updateSchematicModeTabs();
 // Display globally unique random-unit labels. Local indices are retained only
 // for structural-only demonstration. Replication blocks never reuse IDs.
 const globalID=(factor,block,unitsPerBlock,local)=>`${factor}${(block-1)*unitsPerBlock+local}`;
 const d1Dims=schematicD1Dims();
 for(let block=1;block<=blocks;block++){
   if(family==='D1'){
     const cols=Array.from({length:d1Dims.q*d1Dims.r},(_,j)=>`${globalID('Q',block,d1Dims.q,Math.floor(j/d1Dims.r)+1)}·${globalID('R',block,d1Dims.r,j%d1Dims.r+1)}`);
     const rows=Array.from({length:d1Dims.p},(_,i)=>({label:globalID('P',block,d1Dims.p,i+1),sep:false}));
     panels.push(matrixPanel(blocks>1?`Block ${block} · fully crossed`:'Fully crossed',cols,rows,
       (ri,ci)=>{const q=Math.floor(ci/d1Dims.r)+1,r=ci%d1Dims.r+1,p=ri+1;return schematicCellHTML(p,q,r,true,'obs',cellClassFor(p,q,r),cellSubFor(p,q,r));},
       `Each ${names.P} unit is observed with every ${names.Q} × ${names.R} combination. ${d1Dims.p} P × ${d1Dims.q} Q × ${d1Dims.r} R units shown.`));
   } else if(family==='D2'){
     const groupSize=rotationGroupSize();
     const axes=$('balanceScheme')?.value||'PR';
     const qCount=isCB()&&axes==='QR'?Math.max(2,groupSize):2;
     const pPerQ=isCB()&&axes==='PR'?Math.max(2,groupSize):2;
     const pCount=qCount*pPerQ;
     const rCount=isCB()?Math.max(4,groupSize):4;
     const cols=Array.from({length:rCount},(_,j)=>globalID('R',block,rCount,j+1));
     const rows=Array.from({length:pCount},(_,j)=>({label:`${globalID('Q',block,qCount,Math.floor(j/pPerQ)+1)} · ${globalID('P',block,pCount,j+1)}`,sep:j>0&&j%pPerQ===0}));
     panels.push(matrixPanel(blocks>1?`Block ${block} · ${names.P} nested in ${names.Q}`:`${names.P} nested in ${names.Q}`,cols,rows,
       (ri,ci)=>schematicCellHTML(ri+1,Math.floor(ri/pPerQ)+1,ci+1,true,'obs',cellClassFor(ri+1,Math.floor(ri/pPerQ)+1,ci+1),cellSubFor(ri+1,Math.floor(ri/pPerQ)+1,ci+1)),
       `Each ${names.Q} unit contains distinct ${names.P} units; the same ${names.R} units are crossed with every row. Rotated treatments appear as single + or − assignments.`));
   } else if(family==='D3'){
     const nr=isCB()?Math.max(2,rotationGroupSize()):2;
     const cols=Array.from({length:2*nr},(_,j)=>`${globalID('R',block,2,Math.floor(j/nr)+1)} · ${globalID('Q',block,2*nr,j+1)}`);
     const rows=Array.from({length:2*nr},(_,j)=>({label:`${globalID('R',block,2,Math.floor(j/nr)+1)} · ${globalID('P',block,2*nr,j+1)}`,sep:j===nr}));
     panels.push(matrixPanel(blocks>1?`Block ${block} · crossed within ${names.R}`:`Crossed within ${names.R}`,cols,rows,
       (ri,ci)=>{const same=Math.floor(ri/nr)===Math.floor(ci/nr);if(!same)return schematicCellHTML(ri%nr+1,ci%nr+1,Math.floor(ri/nr)+1,false,'—','blank');const r=Math.floor(ri/nr)+1,p=ri%nr+1,q=ci%nr+1;return schematicCellHTML(p,q,r,true,'obs',cellClassFor(p,q,r),cellSubFor(p,q,r));},
       `P × Q units are crossed separately within each ${names.R} unit; no P or Q units are reused across R blocks.`));
   } else if(family==='D4'){
     const n=isCB()?Math.max(2,rotationGroupSize()):3;
     const cols=Array.from({length:n},(_,j)=>`<th>${globalID('Q',block,n,j+1)}</th>`).join('');
     let body=`<div class="schematicWrap"><table class="schematicTable"><thead><tr><th></th>${cols}</tr></thead><tbody>`;
     for(let p=1;p<=n;p++){
       body+=`<tr><th class="rowHead">${globalID('P',block,n,p)}</th>`;
       for(let q=1;q<=n;q++){
         // R units are nested in P×Q and inherit that P×Q treatment assignment.
         const items=[1,2].map(r=>({label:globalID('R',block,2*n*n,((p-1)*n+(q-1))*2+r),title:globalID('R',block,2*n*n,((p-1)*n+(q-1))*2+r),cls:'',p,q,r}));
         body+=`<td>${nestedHTML(items)}</td>`;
       }
       body+='</tr>';
     }
     body+='</tbody></table></div>';
     panels.push(panelShell(blocks>1?`Block ${block} · ${names.R} nested in ${names.P} × ${names.Q}`:`${names.R} nested in ${names.P} × ${names.Q}`,body,
       `Every ${names.P} × ${names.Q} pair has its own distinct ${names.R} units, which inherit the rotated pair assignment.`));
   } else {
     let body='<div class="treeRows">';
     for(let r=1;r<=2;r++){
       const rLabel=globalID('R',block,2,r);
       for(let q=1;q<=2;q++){
         const qLabel=globalID('Q',block,4,(r-1)*2+q);
         const pItems=[];
         body+=`<div class="treeRow"><div class="${q===1?'treeCell':''}">${q===1?`<strong>${rLabel}</strong>`:''}</div><div class="treeCell"><strong>${qLabel} (${rLabel})</strong></div><div class="treeCell">`;
         for(let p=1;p<=2;p++){
           const pLabel=globalID('P',block,8,((r-1)*2+(q-1))*2+p);
           pItems.push({label:pLabel,title:pLabel,cls:'',p,q,r});
         }
         body+=nestedHTML(pItems);
         body+='</div></div>';
       }
     }
     body+='</div>';
     panels.push(panelShell(blocks>1?`Block ${block} · fully nested`:'Fully nested hierarchy',body,
       `${names.R} defines the top level. Each upper-level unit contains its own ${names.Q} units, which in turn contain separate ${names.P} units.`));
   }
 }
 root.innerHTML=`<div class="schematicPanels">${panels.join('')}</div>`;schematicLegend();
 window.CrossNestRSS?.sync(document.querySelector('.cn-rss'),{r:3,family,overlay:schematicMode,isRep:isRep(),isRotation:isCB()});
}

// Structural rotation choices, linked to the observed-incidence calculation engine.
const cbChoices={
 D1:[['PQ','P × Q'],['PR','P × R'],['QR','Q × R'],['PQR','P × Q × R']],
 D2:[['PR','P(Q) × R'],['QR','Q × R']],
 D3:[['PQ','P(R) × Q(R), within each R']],
 D4:[['PQ','P × Q, with R units nested in each pair']],
 D5:[]
};
// The allocation of a rotated predictor is a property of the entire assignment
// and the treatment-bearing random units, not simply a request to show a diagram.
const rotationRequiredAllocation={D1:'CCC',D2:'CCC',D3:'CCC',D4:'CCN',D5:null};
const rotationFactorGroups=['A','B','C','AB','AC','BC','ABC'];
function rotationEligibleFactor(f){return allocations[f]===rotationRequiredAllocation[family];}
function rotationEligible(){return cbChoices[family].length>0&&fixed.some(rotationEligibleFactor);}
function rotationSyncFactors(){
 const sel=$('cn33RotationFactors');if(!sel)return;
 const old=sel.value;
 sel.replaceChildren();
 for(const combination of rotationFactorGroups){
  const o=document.createElement('option');o.value=combination;
  const feasible=[...combination].every(rotationEligibleFactor);
  o.disabled=!feasible;
  o.textContent=[...combination].join(' × ')+(feasible?'':' — incompatible');
  sel.appendChild(o);
 }
 if([...sel.options].some(o=>o.value===old&&!o.disabled))sel.value=old;
 else {const first=[...sel.options].find(o=>!o.disabled); if(first)sel.value=first.value;}
 const required=rotationRequiredAllocation[family];
 $('cn33RotationFactorHelp').textContent=required?
   `Eligible predictors must have allocation ${required} for this structural rotation. Select a joint group only when each predictor qualifies.`:
   'No two-axis rotation exists for this fully nested structure.';
}
function rotationLockComputedOutput(){
 const active=false; // Rotated incidence now has an exact population-variance calculation.
 const panel=$('cn33RotationResultNotice');if(panel)panel.hidden=!active;
 const mc=$('cn33RotationMCNotice');if(mc)mc.hidden=!active;
 const result=document.querySelector('.resultPanel');if(result)result.classList.toggle('cn33RotationBlocked',active);
 const mcc=document.querySelector('.mcColumns');if(mcc)mcc.classList.toggle('cn33RotationBlocked',active);
 for(const id of ['cn33Calculate','mcCopyCode','copyDesign']){const el=$(id);if(el){el.disabled=active;el.title=active?'Unavailable for rotation until the analytical and R simulation algorithms are validated':'';}}
 if($('cn33Solver')){
  if(active)$('cn33Solver').textContent='Rotation: design preview only';
  else if($('cn33Solver').textContent==='Rotation: design preview only')$('cn33Solver').textContent='';
 }
}
const pooling={
 D1:{P:'P',Q:'Q',R:'R',PQ:'PQ',PR:'PR',QR:'QR',PQR:'PQR'},
 D2:{P:'P(Q)',Q:'Q',R:'R',PQ:'P(Q)',PR:'P(Q)R',QR:'QR',PQR:'P(Q)R'},
 D3:{P:'P(R)',Q:'Q(R)',R:'R',PQ:'PQ(R)',PR:'P(R)',QR:'Q(R)',PQR:'PQ(R)'},
 D4:{P:'P',Q:'Q',R:'R(PQ)',PQ:'PQ',PR:'R(PQ)',QR:'R(PQ)',PQR:'R(PQ)'},
 D5:{P:'P(Q:R)',Q:'Q(R)',R:'R',PQ:'P(Q:R)',PR:'P(Q:R)',QR:'Q(R)',PQR:'P(Q:R)'}
};
function isCB(){return operation==='cb'||operation==='replicate-cb';}
function isRep(){return operation==='replicate'||operation==='replicate-cb';}
function cbEligible(){return rotationEligible();}
function enforceCB(){
 if(isCB()&&!cbEligible())operation=isRep()?'replicate':'complete';
 const note=!cbEligible()
  ? `Rotation unavailable: choose a compatible predictor allocation (${rotationRequiredAllocation[family]||'no rotation in a fully nested structure'}).`
  : isCB()?'Rotation computes exact assumed-model contrast variance and exploratory z power; a block or R-unit aggregate test can supply exact t power. R exports use observed rotation incidence.'
  : isRep()?'Each independent repetition uses new random-unit samples.':'All eligible random-unit combinations are included.';
 CrossNestAllocation.sync(document.getElementById('cnAllocationControl'),{
  operation,symbol:({D1:'P × Q × R',D2:'(P : Q) × R',D3:'(P × Q) : R',D4:'R : (P × Q)',D5:'P : (Q : R)'})[family],
  eligible:cbEligible(),blocks:repBlocks,maxBlocks:25,showScheme:true,
  disabledReason:cbChoices[family].length?'Select at least one predictor with the allocation required for this rotation.':'This structure has no eligible two-axis rotation.',note
 });

}
function fullOperationName(){
 const base=notation();
 if(isCB()){const axes=$('balanceScheme').value||'?';return `${isRep()?'R(':''}Rotation(${base}; ${axes}; ${$('cn33RotationFactors').value||'?'})${isRep()?')':''}`;}
 return isRep()?`R(${base})`:base;
}
function updateOperation(){
 enforceCB();
 const sel=$('balanceScheme'),prev=sel.value;sel.replaceChildren();
 for(const [key,label] of cbChoices[family]){const o=document.createElement('option');o.value=key;o.textContent=label;sel.appendChild(o);}
 if(cbChoices[family].some(([key])=>key===prev))sel.value=prev;
 rotationSyncFactors();
 if(isCB()&&(schematicMode==='none'||!($('cn33RotationFactors').value||'').includes(schematicMode)))schematicMode=($('cn33RotationFactors').value||'')[0]||'none';
 $('cn33RotationFactorsBox').hidden=!isCB();
 $('cn33RotationExplanation').hidden=!isCB();
 $('balanceSchemeHelp').textContent='Eligible random-unit combinations in this nesting/crossing structure.';
 const group=$('cn33RotationFactors').value||'—';
 $('cn33RotationSummary').textContent=`Rotate ${[...group].join(' × ')} over ${sel.selectedOptions[0]?.textContent||'—'}. Required N/C allocation for every selected predictor: ${rotationRequiredAllocation[family]||'not applicable'}.`;
 $('balanceWarning').hidden=true;
 $('setMeasurement').hidden=true;
 $('structureDescription').textContent=descriptions()+(isCB()?' Rotation is calculated from the observed Walsh sign-product schedule.':'')+(isRep()?' Every block resamples random units independently.':'');
 $('structureFormula').textContent=fullOperationName();
 rotationLockComputedOutput();
}
function treatmentFromCB(i,j,k){
 // Zero-based indices, provided for examining the schematic's assignments.
 // A null indicates a predictor that still varies inside the displayed cell,
 // or a combination excluded by independent between-unit assignments.
 const p=i+1,q=j+1,r=k+1;
 return Object.fromEntries(fixed.map(f=>{
  const rotated=rotationStateFor(f,p,q,r);
  if(rotated)return [f,rotated.text==='+'?1:-1];
  const nested=schematicNestedSign(f,p,q,r);
  return [f,nested.valid&&!nested.variable?nested.sign:null];
 }));
}
function renderAliasPreview(){
 const tbody=$('aliasRows');if(!tbody)return;tbody.replaceChildren();let total=0;
 for(const src of sources[family])for(const ef of effects.slice(1)){
   if(slopeApplicable(src.id,ef))continue;total++;
   const row=tbody.insertRow();
   const a=row.insertCell(),b=row.insertCell(),c=row.insertCell();
   a.textContent=labelVariance(src.id,ef)+' = '+stateValue(src.id,ef);
   b.textContent=labelVariance(src.id,effectiveCoefficient(src.id,ef));
   c.textContent='Nested/constant within '+nestedFixedWithinSource(src.id).map(f=>fixedNames[f]+' ('+f+')').join(', ')+'; conditional on those levels';
 }
 if(!total){const td=tbody.insertRow().insertCell();td.colSpan=3;td.className='emptyAlias';td.textContent='No aliased random slopes under the current predictor allocations.';}
 const root=$('structuralPooling');root.replaceChildren();const holder=document.createElement('div');holder.className='mappingGrid';
 for(const src of sources[family]){
   const from=Object.entries(pooling[family]).filter(([f,target])=>target===src.id).map(([f])=>f).join(' + ');
   const d=document.createElement('div');d.className='mappingItem';d.innerHTML=`<strong>${esc(from)}</strong><span> → ${esc(displaySource(src))}</span>`;holder.appendChild(d);
 }root.appendChild(holder);
}
function renderMeans(){
 const box=$('meanPanels');box.replaceChildren();
 for(const c of [-1,1]){
  const panel=document.createElement('div');panel.className='meanPanel';
  const title=document.createElement('h3');title.textContent=`${fixedNames.C} · ${fixedLevels.C[c===1?'plus':'minus']}`;panel.appendChild(title);
  const axisKey=document.createElement('div');axisKey.className='cn4-axis-key';axisKey.textContent=`${fixedNames.A} (columns) · ${fixedNames.B} (rows)`;panel.appendChild(axisKey);
  const grid=document.createElement('div');grid.className='meanGrid';
  grid.innerHTML=`<span></span><span class="colhead">${esc(fixedLevels.A.minus)}</span><span class="colhead">${esc(fixedLevels.A.plus)}</span>`;
  for(const b of [-1,1]){
    const lab=document.createElement('div');lab.className='rowhead';lab.textContent=fixedLevels.B[b===1?'plus':'minus'];grid.appendChild(lab);
    for(const a of [-1,1]){
      const input=document.createElement('input');input.type='number';input.step='any';input.dataset.cell=`${a},${b},${c}`;
      input.value=tidy(treatmentCells[input.dataset.cell]);
      input.setAttribute('aria-label',`Mean ${fixedLevels.A[a===1?'plus':'minus']} ${fixedLevels.B[b===1?'plus':'minus']} ${fixedLevels.C[c===1?'plus':'minus']}`);
      input.addEventListener('input',()=>{const v=Number(input.value);if(input.value!==''&&Number.isFinite(v)){treatmentCells[input.dataset.cell]=v;drawCharts();renderResults();renderMonteCarlo();}});
      grid.appendChild(input);
    }
  }
  panel.appendChild(grid);box.appendChild(panel);
 }
}
function tidy(v){return Number(v.toFixed(4)).toString();}
function getEffectCoeff(){const coefficients={};for(const e of effects){let sum=0;for(const c of [-1,1])for(const b of [-1,1])for(const a of [-1,1]){const sign={A:a,B:b,C:c};const prod=e==='0'?1:[...e].reduce((x,l)=>x*sign[l],1);sum+=prod*treatmentCells[`${a},${b},${c}`];}coefficients[e]=sum/8*(e==='0'?1:2**e.length);}return coefficients;}
function renderEffectFields(){const box=$('meanEffectsFields');box.replaceChildren();const co=getEffectCoeff();for(const e of effects){const wrap=document.createElement('div');const label=document.createElement('label');const inp=document.createElement('input');const id='eff_'+e;label.htmlFor=id;label.textContent=e==='0'?'Grand mean · μ':`Effect ${e} · δ${e}`;inp.id=id;inp.type='number';inp.step='any';inp.value=tidy(co[e]);inp.dataset.coeff=e;inp.addEventListener('input',()=>{const vals={};for(const el of box.querySelectorAll('[data-coeff]')){const v=Number(el.value);if(!Number.isFinite(v)||el.value==='')return;vals[el.dataset.coeff]=v;}for(const c of [-1,1])for(const b of [-1,1])for(const a of [-1,1]){let y=vals['0'];for(const ef of effects.slice(1)){const sign={A:a,B:b,C:c};const prod=[...ef].reduce((p,l)=>p*sign[l],1);y+=vals[ef]*prod/(2**ef.length);}treatmentCells[`${a},${b},${c}`]=y;}drawCharts();renderResults();renderMonteCarlo();});wrap.append(label,inp);box.appendChild(wrap);}}
function drawCharts(){
 const box=$('graphs');box.replaceChildren();
 const axis=window.CrossNestChartAxis.ticks(Object.values(treatmentCells),chartMode),{lo,hi}=axis;
 for(const c of [-1,1]){
  const div=document.createElement('div');div.className='graphUnit';
  const label=document.createElement('div');label.className='graphLabel';label.textContent=`${fixedNames.C} · ${fixedLevels.C[c===1?'plus':'minus']}`;div.appendChild(label);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 315 246');svg.setAttribute('role','img');svg.setAttribute('aria-label',`Expected response for ${fixedLevels.C[c===1?'plus':'minus']}, by A and B`);
  const el=(tag,attrs,text)=>{const x=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs||{}))x.setAttribute(k,String(v));if(text!==undefined)x.textContent=text;svg.appendChild(x);return x;};
  const left=43,right=301,top=13,bottom=213;
  const y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top),x=a=>a===-1?96:245;
  for(const value of axis.ticks){const yy=y(value);el('line',{x1:left,y1:yy,x2:right,y2:yy,stroke:'#e8eef5','stroke-width':1});el('text',{x:left-6,y:yy+3,'text-anchor':'end',fill:'#8495a6','font-size':10},axis.format(value));}
  for(const a of [-1,1])el('text',{x:x(a),y:233,'text-anchor':'middle',fill:'#6c7e91','font-size':11},fixedLevels.A[a===1?'plus':'minus']);
  for(const b of [-1,1]){
    const color=b===-1?'#2771c7':'#cf8140',v1=treatmentCells[`-1,${b},${c}`],v2=treatmentCells[`1,${b},${c}`];
    if(chartMode==='line'){
      el('path',{d:`M${x(-1)} ${y(v1)} L${x(1)} ${y(v2)}`,fill:'none',stroke:color,'stroke-width':3,'stroke-linecap':'round'});
      for(const [a,v] of [[-1,v1],[1,v2]])el('circle',{cx:x(a),cy:y(v),r:4.5,fill:color,stroke:'#fff','stroke-width':1.2});
    }else for(const [a,v] of [[-1,v1],[1,v2]]){
      const xx=x(a)+(b===-1?-25:3);el('rect',{x:xx,y:Math.min(y(v),y(0)),width:21,height:Math.abs(y(0)-y(v)),fill:color,rx:2});
    }
  }
  div.appendChild(svg);const axisName=document.createElement('div');axisName.className='cn4-axis-title';axisName.textContent=fixedNames.A+' (horizontal axis)';div.appendChild(axisName);box.appendChild(div);
 }
 const legend=$('cn33GraphLegend');if(legend)legend.innerHTML=`<span><i class="lineKey" style="background:#2771c7"></i>${esc(fixedNames.B)}: ${esc(fixedLevels.B.minus)}</span><span><i class="lineKey" style="background:#cf8140"></i>${esc(fixedNames.B)}: ${esc(fixedLevels.B.plus)}</span>`;
}
function renderContrast(){const sel=$('planContrast'),prev=sel.value;sel.replaceChildren();const addGroup=(label,list)=>{const g=document.createElement('optgroup');g.label=label;for(const [value,text] of list){const o=document.createElement('option');o.value=value;o.textContent=text;g.appendChild(o);}sel.appendChild(g);};addGroup('Main effects',[['A','A main effect'],['B','B main effect'],['C','C main effect']]);addGroup('Factorial interactions',[['AB','A × B'],['AC','A × C'],['BC','B × C'],['ABC','A × B × C']]);const simple2=[];for(const [ab,conditioning] of [['AB','C'],['AC','B'],['BC','A']])for(const sign of ['−','+'])simple2.push([`${ab}|${conditioning}${sign}`,`${ab} at ${conditioning}${sign}`]);addGroup('Simple two-way interactions',simple2);const simple=[];for(const v of fixed){const others=fixed.filter(x=>x!==v);for(const s1 of ['−','+'])for(const s2 of ['−','+'])simple.push([`${v}|${others[0]}${s1},${others[1]}${s2}`,`${v} at ${others[0]}${s1}, ${others[1]}${s2}`]);}addGroup('Simple effects',simple);sel.value=prev||'ABC';if(!sel.value)sel.value='ABC';}

let resultFilter='all';
function resultGroups(){
  const groups=[
    {key:'factorial',title:'Main effects',items:[['A',`A · ${fixedNames.A}`],['B',`B · ${fixedNames.B}`],['C',`C · ${fixedNames.C}`]]},
    {key:'factorial',title:'Factorial interactions',items:[['AB','A × B'],['AC','A × C'],['BC','B × C'],['ABC','A × B × C']]},
    {key:'simple2',title:'Simple two-way interactions',items:[]},
    {key:'simple',title:'Simple effects',items:[]}
  ];
  for(const [effect,other] of [['AB','C'],['AC','B'],['BC','A']])for(const sign of ['−','+'])groups[2].items.push([`${effect}|${other}${sign}`,`${effect.split('').join(' × ')} | ${other}${sign}`]);
  for(const factor of fixed){const other=fixed.filter(f=>f!==factor);for(const s1 of ['−','+'])for(const s2 of ['−','+'])groups[3].items.push([`${factor}|${other[0]}${s1},${other[1]}${s2}`,`${factor} | ${other[0]}${s1}, ${other[1]}${s2}`]);}
  return groups;
}
function labelForResult(value){for(const group of resultGroups())for(const [id,label] of group.items)if(id===value)return label;return value;}
function formatNum(v,d=2){return Number.isFinite(v)?v.toFixed(d).replace(/^0\./,'.'): '—';}
function cnPowerConfig(useMC=false){
 const vv={};for(const src of sources[family])for(const ef of effects)vv[src.id+'|'+ef]=stateValue(src.id,ef);
 const covs={};for(const src of sources[family])for(const i of effects)for(const j of effects){
   const k=src.id+'|'+i+'|'+j;const rho=Number(correlations[k]??0);
   if(rho)covs[k]=rho;
 }
 // The legacy correlation keys are entered in lower-triangular [row,column] order.
 const ss=sources[family].map(src=>({id:src.id,members:src.members,cov:effects.map((x,i)=>effects.map((y,j)=>{
  if(i===j)return vv[src.id+'|'+x];
  const rho=Number(correlations[src.id+'|'+(i>j?y:x)+'|'+(i>j?x:y)]??correlations[src.id+'|'+(i>j?x:y)+'|'+(i>j?y:x)]??0);
  return rho*Math.sqrt(vv[src.id+'|'+x]*vv[src.id+'|'+y]);
 }))}));
 const counts=Object.fromEntries(letters.map(l=>[l,Number($(useMC?'mcCount'+l:'planCount'+l).value)]));
 counts.m=Number($(useMC?'mcCountM':'planCountM').value);
 return {f:3,r:3,family,allocations:{...allocations},operation,rotationAxes:$('balanceScheme').value,rotationFactors:$('cn33RotationFactors').value,counts,blocks:isRep()?Number($(useMC?'mcCountB':'replicationCount').value):1,
 means:{...treatmentCells},sources:ss,residual:Number($('residualVar').value),alpha:Number($('planAlpha').value),
 k2:2,k4:4,nsim:Number($('mcNsim').value),seed:Number($('mcSeed').value),
 ci:Number($('mcCi').value)/100,method:$('mcMethod').value};
}
function renderResults(){
 CrossNestObservations.render('cnObservationSummary',cnPowerConfig(),names);
 const target=$('planContrast').value||'ABC', alpha=Number($('planAlpha').value), k2=2, k4=4;
 $('resultTargetLabel').textContent=labelForResult(target);
 $('resultGoalLabel').textContent=$('planGoal').value+' · target power '+$('planTarget').value;
 $('resultDesiredPower').textContent=(Number($('planTarget').value)*100).toFixed(0)+'%';
 $('resultAlphaLabel').textContent='α = '+alpha;
 $('adjustedResultsCol').textContent='Power α/'+k2;
 $('furtherAdjustedResultsCol').textContent='Power α/'+k4;
 let out=null,err='';try{out=CrossNestPower.analyze(cnPowerConfig(),resultGroups().flatMap(g=>g.items.map(x=>x[0])));}catch(e){err=e.message;}
 const res=Object.fromEntries((out?.results||[]).map(r=>[r.id,r]));
 const fmt=x=>Number.isFinite(x)?x.toFixed(3):'—';const pct=x=>Number.isFinite(x)?(100*x).toFixed(1)+'%':'—';
 const tbody=$('resultsRows');tbody.replaceChildren();let shown=0;
 for(const group of resultGroups()){
  if(resultFilter!=='all'&&group.key!==resultFilter)continue;
  const heading=document.createElement('tr');heading.className='resultGroup';heading.innerHTML=`<td colspan="7">${esc(group.title)}</td>`;tbody.appendChild(heading);
  for(const [id,label] of group.items){shown++;const r=res[id];const row=document.createElement('tr');row.className=id===target?'targetRow':'';
   const td=document.createElement('td'),btn=document.createElement('button');btn.className='testButton';btn.type='button';btn.textContent=label;btn.onclick=()=>{$('planContrast').value=id;renderResults();renderMonteCarlo();};td.appendChild(btn);row.appendChild(td);
   for(const v of [r?fmt(r.delta):'—',r?fmt(r.SE):'—',r?(r.df===null?'z':fmt(r.df)):'—',r?pct(r.powers[0]):'—',r?pct(r.powers[1]):'—',r?pct(r.powers[2]):'—']){const el=document.createElement('td');el.textContent=v;row.appendChild(el);}tbody.appendChild(row);
  }
 }
 $('resultAdjustNote').textContent=err?'Power unavailable: '+err:isCB()?'Rotation: exact assumed-model contrast SE. A displayed z means exploratory known-covariance power, not a fitted-model test. Independent block/upper-unit t power is only exact for its specified aggregate test. Validate using null and alternative Monte Carlo simulations.':((document.getElementById('cnDfMode')?.value==='full')?'Full ANOVA':'Reduced-model EMS')+' df; known-covariance contrast SE. Details for both methods appear above. This may differ from lmerTest.';
 $('resultsCount').textContent=shown+' of 25 contrasts shown';
 document.querySelectorAll('[data-result-filter]').forEach(btn=>btn.classList.toggle('active',btn.dataset.resultFilter===resultFilter));
 window.CrossNestDfInspector33?.update();
}
$('resultFilters').addEventListener('click',e=>{const btn=e.target.closest('[data-result-filter]');if(!btn)return;resultFilter=btn.dataset.resultFilter;renderResults();});
for(const id of ['planGoal','planContrast','planTarget','planAlpha','planMultiplicity','planMultiplicity4'])$(id).addEventListener('input',()=>{renderResults();renderMonteCarlo();updatePlanTargetDimming();});



function mcTestList(){
 const scope=$('mcScope').value;
 if(scope==='selected')return [[ $('planContrast').value||'ABC',labelForResult($('planContrast').value||'ABC') ]];
 const groups=resultGroups();return groups.filter(g=>scope==='all'||g.key==='factorial').flatMap(g=>g.items);
}
const mcCountIds=['P','Q','R','M'];const mcOverrides=new Set();
const mcFactorRelations={D1:[' total',' total',' total'],D2:[' per Q',' total',' total'],D3:[' per R',' per R',' total'],D4:[' total',' total',' per P × Q'],D5:[' per Q(R)',' per R',' total']};
function mcInt(id,minimum=1,def=1){const v=Number($(id).value);return Number.isFinite(v)&&v>=minimum?Math.round(v):def;}
function mcEffectiveAlpha(){const a=Number($('planAlpha').value);return Number.isFinite(a)&&a>0&&a<1?a:.05;}
function mcContrastTerm(key){return /^(A|B|C|AB|AC|BC|ABC)$/.test(key)?key.split('').join(':'):null;}
function mcDesignCodeText(){return `${fixed.map(f=>allocations[f]).join(' – ')} | ${fullOperationName()}`;}
function mcUnitCountLabels(){
 const rel=mcFactorRelations[family];
 letters.forEach((l,i)=>{
   $('mcCount'+l+'Label').textContent=`${names[l]}${rel[i]}`;
   $('planCount'+l+'Label').textContent=`${names[l]}${rel[i]}`;
 });
 $('mcCountNote').textContent='';
 $('mcCountB').disabled=!isRep();
 $('mcCountB').title=isRep()?'Editable simulation block count':'Independent blocks are only applicable to R( ) or R(CB) designs';
}
function mcApplyPlanSizes(force=false){
 for(const l of mcCountIds){if(force||!mcOverrides.has(l))$('mcCount'+l).value=$('planCount'+l).value;}
 if(force||!mcOverrides.has('B'))$('mcCountB').value=isRep()?$('replicationCount').value:'1';
 if(force)mcOverrides.clear();
}
function mcQuoteR(x){return JSON.stringify(String(x)).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');}
function mcBuildCode(){try{return CrossNestPower.exportSimr(cnPowerConfig(true),mcTestList().map(x=>x[0]));}catch(e){return '# Cannot build valid R script: '+e.message;}}
function renderMonteCarlo(){
 const code=mcDesignCodeText(), rel=mcFactorRelations[family];
 mcUnitCountLabels();
 mcApplyPlanSizes(false);
 $('mcDesignCode').textContent=code;
 $('mcSizeSummary').innerHTML=letters.map(l=>`<div class="bridgeCell"><small>${esc(names[l])}</small><strong>${mcInt('mcCount'+l,2,8)}</strong></div>`).join('')+
 `<div class="bridgeCell"><small>Trials/cell · m</small><strong>${mcInt('mcCountM',1,1)}</strong></div><div class="bridgeCell"><small>Blocks · b</small><strong>${isRep()?mcInt('mcCountB',1,1):1}</strong></div>`;
 const simple=mcTestList().some(([id])=>mcContrastTerm(id)===null);
 $('mcCompatibility').textContent='';
 $('mcRPreview').value=mcBuildCode();
}
['mcScope','mcMethod','mcNsim','mcSeed','mcCi','mcFailureHandling','mcCountP','mcCountQ','mcCountR','mcCountM','mcCountB'].forEach(id=>{
 $(id).addEventListener('input',()=>{if(/^mcCount/.test(id))mcOverrides.add(id.slice(7));renderMonteCarlo();});
});
mcCountIds.forEach(l=>$('planCount'+l).addEventListener('input',()=>{renderResults();renderMonteCarlo();}));
$('mcResetCounts').addEventListener('click',()=>{mcApplyPlanSizes(true);renderMonteCarlo();});
$('mcCopyCode').addEventListener('click',async()=>{
 const txt=$('mcRPreview').value;
 try{await navigator.clipboard.writeText(txt);$('mcCopyStatus').textContent='R code copied';}
 catch(e){$('mcRPreview').focus();$('mcRPreview').select();$('mcCopyStatus').textContent='Select and copy code (Ctrl+C)';}
});

function syncNames(){for(const l of letters){names[l]=$('rName'+l).value.trim()||l;}for(const f of fixed){fixedNames[f]=$('fixedName'+f).value.trim()||f;fixedLevels[f]={minus:$('fixedMinus'+f).value.trim()||f+'−',plus:$('fixedPlus'+f).value.trim()||f+'+'};}renderAllocations();renderMeans();if(meanMode==='effects')renderEffectFields();drawCharts();renderResults();renderMonteCarlo();}
function setFamily(code){family=code;reselectAllocations();renderAllocations();}
$('structChoices').addEventListener('change',e=>{if(e.target.name==='family')setFamily(e.target.value);});for(const l of letters)$('rName'+l).addEventListener('input',syncNames);for(const f of fixed){for(const id of ['fixedName','fixedMinus','fixedPlus'])$(id+f).addEventListener('input',syncNames);$('fixedAlloc'+f).addEventListener('change',e=>{allocations[f]=e.target.value;$('allocationChange').hidden=true;renderAllocations();});}
$('meanTabCells').addEventListener('click',()=>{meanMode='cells';$('meanCellArea').hidden=false;$('meanEffectArea').hidden=true;$('meanTabCells').classList.add('active');$('meanTabEffects').classList.remove('active');$('meanTabCells').setAttribute('aria-selected','true');$('meanTabEffects').setAttribute('aria-selected','false');renderMeans();});
$('meanTabEffects').addEventListener('click',()=>{meanMode='effects';$('meanCellArea').hidden=true;$('meanEffectArea').hidden=false;$('meanTabCells').classList.remove('active');$('meanTabEffects').classList.add('active');$('meanTabCells').setAttribute('aria-selected','false');$('meanTabEffects').setAttribute('aria-selected','true');renderEffectFields();});
$('randTabVar').addEventListener('click',()=>{randMode='variance';$('varianceView').hidden=false;$('correlationView').hidden=true;$('randTabVar').classList.add('active');$('randTabCor').classList.remove('active');$('randTabVar').setAttribute('aria-selected','true');$('randTabCor').setAttribute('aria-selected','false');});
$('randTabCor').addEventListener('click',()=>{randMode='correlation';$('varianceView').hidden=true;$('correlationView').hidden=false;$('randTabCor').classList.add('active');$('randTabVar').classList.remove('active');$('randTabCor').setAttribute('aria-selected','true');$('randTabVar').setAttribute('aria-selected','false');renderCorrelationMatrix();});$('corSource').addEventListener('change',renderCorrelationMatrix);
for(const btn of document.querySelectorAll('[data-chart]'))btn.addEventListener('click',()=>{chartMode=btn.dataset.chart;window.CrossNestCommonDesign.syncTabButtons(document,'[data-chart]',chartMode,'chart');drawCharts();});
$('cnAllocationModes').addEventListener('change',e=>{if(e.target.name!=='operation')return;operation=e.target.value;renderAllocations();});
$('replicationCount').addEventListener('input',()=>{repBlocks=Math.max(2,Math.min(25,Math.round(Number($('replicationCount').value)||2)));renderAllocations();});
$('balanceScheme').addEventListener('change',()=>{updateOperation();renderRandomSchematic();});
$('cn33RotationFactors').addEventListener('change',()=>{updateOperation();renderRandomSchematic();});
$('schematicModeTabs').addEventListener('click',e=>{const btn=e.target.closest('[data-schematic-mode]');if(!btn)return;schematicMode=btn.dataset.schematicMode;renderRandomSchematic();});
$('setMeasurement').addEventListener('click',()=>{for(const f of fixed)allocations[f]='CCC';renderAllocations();});
// 3×3 now uses the same restorable JSON summary envelope as the generic pages.
// No storage or network requests are made.
const CN33_BEGIN='----- BEGIN CROSSNEST SETTINGS JSON -----';
const CN33_END='----- END CROSSNEST SETTINGS JSON -----';
const goalAliases={
 'Statistical power':'power','Required P units':'P','Required Q units':'Q',
 'Required R units':'R','Required trials':'trials','Minimum detectable contrast':'effect'
};
function cn33GoalFromSaved(v){
 const options=Object.entries(goalAliases);
 const pair=options.find(([label,key])=>v===label||v===key);
 return pair?pair[0]:'Statistical power';
}
function cn33Snapshot(){
 // Materialize all active model parameters, including collapsed/aliased coefficients.
 for(const src of sources[family])for(const e of effects)stateValue(src.id,e);
 const plan=Object.fromEntries(letters.map(l=>[l,Number($('planCount'+l).value)]));
 plan.m=Number($('planCountM').value);plan.b=isRep()?repBlocks:1;
 const sim=Object.fromEntries(letters.map(l=>[l,Number($('mcCount'+l).value)]));
 sim.m=Number($('mcCountM').value);sim.b=isRep()?Number($('mcCountB').value):1;
 return {schema:'crossnest-design-v1',fixed:3,random:3,
  design:{family,operation:operation==='replicate-cb'?'repcb':operation,rotationAxes:$('balanceScheme').value,rotationFactors:$('cn33RotationFactors').value,blocks:plan.b,
   allocations:{...allocations},names:{...names},fixedNames:{...fixedNames},
   levels:structuredClone(fixedLevels)},
  model:{cells:{...treatmentCells},variances:{...variances},correlations:{...correlations},
   residual:Number($('residualVar').value)},
  planning:{counts:plan,goal:goalAliases[$('planGoal').value]||'power',contrast:$('planContrast').value,
   alpha:Number($('planAlpha').value),power:Number($('planTarget').value),dfMode:window.CrossNestDfMode?.get()||'reduced',
   k2:2,k4:4},
  simulation:{counts:sim,overrides:Object.fromEntries(['P','Q','R','M','B'].map(k=>[k,mcOverrides.has(k)])),
   scope:$('mcScope').value,method:$('mcMethod').value,nsim:Number($('mcNsim').value),
   seed:Number($('mcSeed').value),ci:Number($('mcCi').value),failure:$('mcFailureHandling').value},
  specialized33:{meanMode,chartMode,randMode,schematicMode,cbScheme:$('balanceScheme').value,rotationFactors:$('cn33RotationFactors').value,resultFilter}
 };
}
function cn33Summary(){
 const d=cn33Snapshot();
 const lines=['CrossNest — 3 fixed, 3 random','Design: '+fixed.map(f=>allocations[f]).join(' – ')+' | '+fullOperationName(),
  'Random factors: '+letters.map(l=>l+'='+names[l]).join('; '),
  'Fixed predictors: '+fixed.map(f=>f+'='+fixedNames[f]+' ('+allocations[f]+')').join('; '),
  'Cell means: '+Object.entries(treatmentCells).map(([k,v])=>k+'='+v).join('; '),
  'Random-effect variances:', ...Object.entries(d.model.variances).map(([k,v])=>'  '+k+' = '+v),
  'Random-effect correlations:', ...Object.entries(d.model.correlations).map(([k,v])=>'  '+k+' = '+v),
  'Residual variance: '+d.model.residual,
  'Planned counts: '+Object.entries(d.planning.counts).map(([k,v])=>k+'='+v).join(', '),
  'Simulation counts: '+Object.entries(d.simulation.counts).map(([k,v])=>k+'='+v).join(', '),
  'Active independent blocks: '+d.planning.counts.b,
  'Degrees of freedom: '+(isCB()?'rotational contrast uses exact aggregate t or exploratory oracle z; no generic complete-design EMS df.':'nonrotated design uses '+(window.CrossNestDfMode?.get()==='full'?'Full ANOVA (PANGEA-style)':'Reduced-source expected-MS approximation'))+'. Validate with exported Monte Carlo simulations.',
  '',CN33_BEGIN,JSON.stringify(d,null,2),CN33_END];
 return lines.join('\n');
}
function cn33ValidateSaved(text){
 const open=text.indexOf(CN33_BEGIN),close=text.indexOf(CN33_END);
 if(open<0||close<=open)throw Error('Paste a complete summary containing BEGIN/END CROSSNEST SETTINGS JSON.');
 let d;try{d=JSON.parse(text.slice(open+CN33_BEGIN.length,close));}
 catch(e){throw Error('Saved settings JSON could not be parsed.');}
 if(d.schema!=='crossnest-design-v1'||d.fixed!==3||d.random!==3)throw Error('This summary is not for the 3-fixed/3-random calculator.');
 if(!Object.hasOwn(valid,d.design?.family))throw Error('Invalid random-factor structure.');
 for(const f of fixed){
  if(!valid[d.design.family].has(d.design.allocations?.[f]))throw Error('Invalid N/C allocation for '+f+'.');
  if(typeof d.design.fixedNames?.[f]!=='string')throw Error('Invalid fixed-factor name '+f+'.');
  for(const lvl of ['minus','plus'])if(d.design.levels?.[f]?.[lvl]!==undefined&&typeof d.design.levels[f][lvl]!=='string')throw Error('Invalid '+f+' '+lvl+' level name.');
 }
 for(const l of letters)if(typeof d.design.names?.[l]!=='string')throw Error('Invalid random-factor name '+l+'.');
 if(!['complete','replicate','cb','repcb','replicate-cb'].includes(d.design.operation))throw Error('Invalid allocation operation.');
 if(['cb','repcb','replicate-cb'].includes(d.design.operation)){const sel=d.specialized33?.cbScheme||d.design.rotationAxes||'PQ',rot=d.specialized33?.rotationFactors||d.design.rotationFactors||'A';CrossNestRotation.resolve({r:3,f:3,family:d.design.family,operation:d.design.operation,rotationAxes:sel,rotationFactors:rot,allocations:d.design.allocations,counts:d.planning.counts});}
 const numeric=(x,label,min=-Infinity,max=Infinity,integer=false)=>{
  if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max||(integer&&!Number.isInteger(x)))throw Error('Invalid '+label);
 };
 for(const k of Object.keys(treatmentCells))numeric(d.model?.cells?.[k],'cell mean '+k);
 for(const [k,v] of Object.entries(d.model?.variances||{}))numeric(v,'variance '+k,0);
 for(const [k,v] of Object.entries(d.model?.correlations||{}))numeric(v,'correlation '+k,-1,1);
 numeric(d.model?.residual,'residual variance',0);
 for(const key of ['P','Q','R','m','b']){
  numeric(d.planning?.counts?.[key],'planned '+key,key==='m'?1:1,1e7,true);
  numeric(d.simulation?.counts?.[key],'simulation '+key,key==='m'?1:1,1e7,true);
 }
 for(const key of ['P','Q','R']){
  if(d.planning.counts[key]<2||d.simulation.counts[key]<2)throw Error('A random factor needs at least two units.');
 }
 numeric(d.planning?.alpha,'alpha',.00001,.5);
 numeric(d.planning?.power,'target power',.01,.999);
 numeric(d.planning?.k2,'k2',1,100,true);numeric(d.planning?.k4,'k4',1,100,true);
 numeric(d.simulation?.nsim,'nsim',1,1e7,true);numeric(d.simulation?.seed,'seed',1,2147483647,true);
 if(!(Number.isFinite(Number(d.simulation?.ci)) && Number(d.simulation.ci)>0 && Number(d.simulation.ci)<100))throw Error('Invalid simulation confidence level.');
 if(!['selected','factorial','all'].includes(d.simulation?.scope))throw Error('Invalid simulation scope.');
 if(!['sa','kr','lr','z'].includes(d.simulation?.method))throw Error('Invalid simulation test method.');
 if(!d.planning?.contrast||!resultGroups().some(g=>g.items.some(([id])=>id===d.planning.contrast)))throw Error('Unknown contrast.');
 const candidate={f:3,r:3,family:d.design.family,allocations:d.design.allocations,operation:d.design.operation,rotationAxes:d.specialized33?.cbScheme||d.design.rotationAxes||'PQ',rotationFactors:d.specialized33?.rotationFactors||d.design.rotationFactors||'A',
  counts:d.planning.counts,blocks:/^(replicate|repcb|replicate-cb)$/.test(d.design.operation)?d.planning.counts.b:1};
 CrossNestObservations.calculate(candidate); // catches impossible N/C balanced allocations before modifying the UI.
 return d;
}
function cn33RestoreSaved(d){
 family=d.design.family;
 allocations={...d.design.allocations};names={...d.design.names};fixedNames={...d.design.fixedNames};
 fixedLevels=Object.fromEntries(fixed.map(f=>[f,{minus:d.design.levels?.[f]?.minus||f+'−',plus:d.design.levels?.[f]?.plus||f+'+'}]));
 operation=d.design.operation==='repcb'?'replicate-cb':d.design.operation;
 repBlocks=Math.min(25,Math.max(2,Number(d.planning.counts.b)||Number(d.design.blocks)||2));
 for(const key of Object.keys(treatmentCells))treatmentCells[key]=d.model.cells[key];
 variances={...d.model.variances};correlations={...d.model.correlations};
 const saved=d.specialized33||{};
 meanMode=['cells','effects'].includes(saved.meanMode)?saved.meanMode:'cells';
 chartMode=['line','bar'].includes(saved.chartMode)?saved.chartMode:'line';
 randMode=['variance','correlation'].includes(saved.randMode)?saved.randMode:'variance';
 schematicMode=['none','A','B','C'].includes(saved.schematicMode)?saved.schematicMode:'none';
 resultFilter=['all','factorial','simple2','simple'].includes(saved.resultFilter)?saved.resultFilter:'all';
 for(const l of letters){$('rName'+l).value=names[l];$('planCount'+l).value=d.planning.counts[l];}
 for(const f of fixed){$('fixedName'+f).value=fixedNames[f];$('fixedMinus'+f).value=fixedLevels[f].minus;$('fixedPlus'+f).value=fixedLevels[f].plus;}
 $('planCountM').value=d.planning.counts.m;
 $('replicationCount').value=repBlocks;
 $('planGoal').value=cn33GoalFromSaved(d.planning.goal);window.CrossNestDfMode?.set(d.planning.dfMode,false);
 $('planTarget').value=d.planning.power;$('planAlpha').value=d.planning.alpha;
 $('planMultiplicity').value=2;$('planMultiplicity4').value=4;
 $('residualVar').value=d.model.residual;
 const selected=d.planning.contrast;
 $('mcScope').value=d.simulation.scope;$('mcMethod').value=d.simulation.method;
 $('mcNsim').value=d.simulation.nsim;$('mcSeed').value=d.simulation.seed;
 $('mcCi').value=d.simulation.ci;$('mcFailureHandling').value=d.simulation.failure||'report';
 mcOverrides.clear();
 for(const [key,k] of [['P','P'],['Q','Q'],['R','R'],['M','m'],['B','b']]){
  const v=d.simulation.counts[k];$('mcCount'+key).value=v;
  if(d.simulation.overrides?.[key]||d.simulation.overrides?.[k]||v!==d.planning.counts[k])mcOverrides.add(key);
 }
 cn33Restoring=true;try{renderAllocations();}finally{cn33Restoring=false;} // Restore target before the single final power render.
 $('planContrast').value=selected;
 updatePlanTargetDimming();
 // Restore the legacy scheme only if still valid among current axes.
 if(saved.cbScheme&&[...$('balanceScheme').options].some(o=>o.value===saved.cbScheme))$('balanceScheme').value=saved.cbScheme;
 if(saved.rotationFactors&&[...$('cn33RotationFactors').options].some(o=>o.value===saved.rotationFactors&&!o.disabled))$('cn33RotationFactors').value=saved.rotationFactors;
 $('meanCellArea').hidden=meanMode!=='cells';$('meanEffectArea').hidden=meanMode!=='effects';
 $('meanTabCells').classList.toggle('active',meanMode==='cells');$('meanTabEffects').classList.toggle('active',meanMode==='effects');
 $('meanTabCells').setAttribute('aria-selected',String(meanMode==='cells'));
 $('meanTabEffects').setAttribute('aria-selected',String(meanMode==='effects'));
 $('varianceView').hidden=randMode!=='variance';$('correlationView').hidden=randMode!=='correlation';
 $('randTabVar').classList.toggle('active',randMode==='variance');$('randTabCor').classList.toggle('active',randMode==='correlation');
 $('randTabVar').setAttribute('aria-selected',String(randMode==='variance'));
 $('randTabCor').setAttribute('aria-selected',String(randMode==='correlation'));
 window.CrossNestCommonDesign.syncTabButtons(document,'[data-chart]',chartMode,'chart');
 renderMeans();if(meanMode==='effects')renderEffectFields();drawCharts();renderRandomSchematic();renderResults();renderMonteCarlo();
}
function updatePlanTargetDimming(){
 const goal=$('planGoal').value;
 const toggle=(id,on)=>{const el=$(id);if(!el)return;const wrap=el.parentElement;if(wrap)wrap.classList.toggle('cn-target-dim',!!on);el.classList.toggle('cn-target-dim-input',!!on);};
 toggle('planTarget',goal==='Statistical power');
 toggle('planCountP',goal==='Required P units');
 toggle('planCountQ',goal==='Required Q units');
 toggle('planCountR',goal==='Required R units');
 toggle('planCountM',goal==='Required trials');
}

$('copyDesign').addEventListener('click',async()=>{
 const txt=cn33Summary();try{await navigator.clipboard.writeText(txt);$('copyStatus').textContent='Complete restorable summary copied';}
 catch(e){const ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();
  const ok=document.execCommand('copy');ta.remove();$('copyStatus').textContent=ok?'Copied':'Clipboard unavailable';}
});
$('cn33LoadButton').addEventListener('click',()=>{
 try{const data=cn33ValidateSaved($('cn33LoadText').value);cn33RestoreSaved(data);$('cn33LoadStatus').textContent='Design and analysis settings restored.';}
 catch(e){$('cn33LoadStatus').textContent=e.message;}
});
// Public hooks facilitate UI regression and statistical validation tests.
window.__mm3UX={getState:()=>({family,names:{...names},fixedNames:{...fixedNames},fixedLevels:structuredClone(fixedLevels),allocations:{...allocations},sources:sources[family].map(s=>s.id),meanMode,chartMode,randMode,operation,repBlocks,schematicMode,mcScope:$('mcScope').value,mcMethod:$('mcMethod').value,cbScheme:$('balanceScheme').value}),treatmentFromCB,rotationStateFor,schematicObserved,schematicNestedSign,effectiveCoefficient,pooling,valid,sources,previewMeans:()=>({...treatmentCells})};
renderAllocations();renderMeans();drawCharts();updatePlanTargetDimming();

window.__crossnest33Power={powerConfig:cnPowerConfig,save:cn33Snapshot,summary:cn33Summary,validateSaved:cn33ValidateSaved,restoreSaved:cn33RestoreSaved};

$('residualVar').addEventListener('input',()=>{renderResults();renderMonteCarlo();});

$('cn33Calculate').onclick=()=>{
 const box=$('cn33Solver');box.textContent='';
 try{const cfg=cnPowerConfig(),target=$('planContrast').value||'ABC',desired=Number($('planTarget').value),goal=$('planGoal').value;
 if(goal==='Statistical power'){const r=CrossNestPower.evaluate(CrossNestPower.prepare(cfg),target);box.textContent='Power: '+(100*r.power).toFixed(1)+'%'+(r.df===null?' (exploratory z)':' (df '+r.df.toFixed(1)+')');return;}
 const w=goal.includes('P units')?'P':goal.includes('Q units')?'Q':goal.includes('R units')?'R':goal.includes('trials')?'m':'effect';
 const sol=CrossNestPower.solve(cfg,target,w,desired);
 box.textContent=w==='effect'?`Minimum |δ| ≈ ${sol.value.toFixed(3)}`:`Required ${w}: ${sol.value} (${(100*sol.achieved).toFixed(1)}% power).`;
 }catch(e){box.textContent=e.message;}
};
})();

