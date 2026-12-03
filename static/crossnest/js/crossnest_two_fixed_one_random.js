/* CrossNest 2×1 v2.3 — observation workload panel */
(function(){'use strict';
const root=document.getElementById('crossnest-2x1');if(!root)return;
const $=id=>root.querySelector('#'+id);
const C=[{a:-1,b:-1,key:'mm'},{a:-1,b:1,key:'mp'},{a:1,b:-1,key:'pm'},{a:1,b:1,key:'pp'}];
const effects=[{id:'A',label:'Main effect A',weights:[-.5,-.5,.5,.5],kind:'main'},
 {id:'B',label:'Main effect B',weights:[-.5,.5,-.5,.5],kind:'main'},
 {id:'AB',label:'A × B interaction',weights:[1,-1,-1,1],kind:'interaction'},
 {id:'A_Bplus',label:'Simple A | B+',weights:[0,-1,0,1],kind:'simple'},
 {id:'A_Bminus',label:'Simple A | B−',weights:[-1,0,1,0],kind:'simple'},
 {id:'B_Aplus',label:'Simple B | A+',weights:[0,0,-1,1],kind:'simple'},
 {id:'B_Aminus',label:'Simple B | A−',weights:[-1,1,0,0],kind:'simple'}];
const coefNames=['Intercept','A','B','A×B'];
const pairs=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
const state={name:'Participants',fixedNames:{A:'Priming',B:'Participant group'},levelNames:{A:{minus:'A−',plus:'A+'},B:{minus:'B−',plus:'B+'}}, alloc:{A:'C',B:'N'}, operation:'complete',
  b:2,means:{mm:102,mp:98,pm:98,pp:102},meanMode:'cells',chart:'line',overlay:'none',
  var:[100,25,0,0],corr:[0,0,0,0,0,0],residual:400,randomTab:'variance',
  p:80,m:8,alpha:.05,divisor2:2,divisor4:4,target:'AB',desired:.8,mode:'power',targetRule:'alpha',
  mc:{scope:'target',nsim:1000,seed:12345,ci:.95,test:'t',p:80,m:8,b:1, overrideP:false,overrideM:false,overrideB:false}};
let powers=[],computing=false;
const esc=v=>String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fmt=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d}):'—';
const pct=v=>Number.isFinite(v)?(v*100).toFixed(1)+'%':'—';
const code=()=>state.alloc.A+state.alloc.B;
const ng=()=>code()==='NN'?4:code()==='CC'?1:2;
const isRep=()=>state.operation==='replicate'||state.operation==='replicate-cb';
const isCB=()=>state.operation==='cb'||state.operation==='replicate-cb';
const cbEligible=()=>false;
const blocks=()=>isRep()?state.b:1;
const designCode=()=>code()+' | '+(isRep()?(isCB()?'Rep(CB(P))':'Rep(P)'):(isCB()?'CB(P)':'P'));
function syncOperationEligibility(){
 if(!cbEligible()&&isCB())state.operation=isRep()?'replicate':'complete';
 const note=!cbEligible()?'Rotation requires at least two crossed random factors.':
   isCB()?'Balance the order of measurement-level conditions within P; do not add a measurement random factor. This does not model order or carryover effects.':
   isRep()?'Each replication contains new independent P units, not additional observations on the same P units.':
   'Balanced schematic; no trial-by-trial measurement column is implied.';
 CrossNestAllocation.sync(root.querySelector('#cnAllocationControl'),{operation:state.operation,symbol:'P',eligible:cbEligible(),blocks:state.b,note,maxBlocks:1000});
}

const meanVec=()=>C.map(c=>state.means[c.key]);
function calcCoeffs(){const v=meanVec();return {mu:v.reduce((x,y)=>x+y,0)/4,A:v.reduce((s,m,i)=>s+C[i].a*m,0)/2,B:v.reduce((s,m,i)=>s+C[i].b*m,0)/2,AB:v.reduce((s,m,i)=>s+C[i].a*C[i].b*m,0)};}
function fromCoeffs(mu,A,B,AB){for(const c of C)state.means[c.key]=mu+A*c.a/2+B*c.b/2+AB*c.a*c.b/4;}
function updateDesignLabels(){syncOperationEligibility();const k=code();$('currentCode').textContent=designCode();$('modelCode').textContent=designCode();$('resultsCode').textContent=designCode();$('mcDesignCode').textContent=designCode();
 $('unitsLabel').textContent=state.name+' (P)';$('mcPLabel').textContent=state.name+' (P)';
 const num=ng(); $('sampleNote').textContent=`${k} requires ${num} independent treatment group${num===1?'':'s'}; P must be divisible by ${num}.`;
 const warns=[];if(state.p%num!==0)warns.push(`Choose P divisible by ${num} for balanced ${k}.`); if(state.p<num*2)warns.push(`At least ${2*num} P units are needed for the selected test.`);$('sizeWarning').hidden=!warns.length;$('sizeWarning').textContent=warns.join(' ');
 $('planB').value=blocks();$('mcDesignBlocks').textContent=`${blocks()} independent block${blocks()===1?'':'s'}`;
}
function allocationUI(){const txt={A:state.fixedNames.A,B:state.fixedNames.B};for(const f of ['A','B']){
 $('fixedName'+f).value=txt[f];$('level'+f).options[1].textContent=state.name+'-level (N)';$('level'+f).value=state.alloc[f];$('code'+f).textContent=window.CrossNestRandomUI[1].badgeText(state.alloc[f])[0];
}
 $('levelDesc').textContent=`${code()}: ${state.alloc.A==='N'?state.fixedNames.A+' is constant within each '+state.name.toLowerCase()+' unit.':state.fixedNames.A+' can vary within '+state.name.toLowerCase()+' units.'} ${state.alloc.B==='N'?state.fixedNames.B+' is constant within each unit.':state.fixedNames.B+' can vary within each unit.'}`;
 updateDesignLabels();drawSchematic();randomUI();drawOverview();updateResults();updateMc();
}
function groupCells(){switch(code()){case 'NN':return [[0],[1],[2],[3]];case 'NC':return [[0,1],[2,3]];case 'CN':return [[0,2],[1,3]];default:return [[0,1,2,3]];}}
function sampleSchematic(){
 // Four grouped measurement opportunities per independent P unit, not four fixed-treatment cells.
 // Each tile is a *set* of possible trials: green indicates the same unit can receive both levels.
 const groups=groupCells(),out=[];
 for(let i=0;i<8;i++){
  const g=groups[Math.floor(i/(8/groups.length))];
  const aVals=[...new Set(g.map(ix=>C[ix].a))],bVals=[...new Set(g.map(ix=>C[ix].b))];
  out.push({unit:i+1,allowed:g,aVals,bVals});
 }
 return out;
}
function drawSchematic(){
 const total=blocks(),shown=Math.min(2,total),mode=state.overlay,panels=[];
 for(let block=1;block<=shown;block++){
   let html=`<div class="schematicCard"><h3>${total>1?`Block ${block} · independent ${esc(state.name)} units`:`${esc(state.name)} · random units`}</h3>`;
   html+=`<p class="small">Each box is one distinct ${esc(state.name)} unit. A crossed (C) predictor shows green +/−, meaning both levels occur within that same unit.</p><div class="cn21-unitGrid">`;
   for(const row of sampleSchematic()){
     let cls='observed',text='obs';let title=`${state.name} P${(block-1)*8+row.unit}`;
     if(mode==='A'||mode==='B'){
       const vals=mode==='A'?row.aVals:row.bVals;
       if(vals.length===2){cls='fxBoth';text='+/−';}
       else if(vals.length===1){cls=vals[0]===1?'fxPlus':'fxMinus';text=vals[0]===1?'+':'−';}
       else {cls='fxNone';text='none';}
       const labels=state.levelNames[mode];
       title+=` · ${state.fixedNames[mode]}: `+(vals.length===2?`${labels.minus} and ${labels.plus}`:vals[0]===1?labels.plus:labels.minus);
     }
     html+=`<div class="cn21-unitTile"><strong>P${(block-1)*8+row.unit}</strong><div class="schemCell ${cls}" title="${esc(title)}">${text}</div></div>`;
   }
   html+='</div></div>';panels.push(html);
 }
 $('schemaTable').innerHTML=`<div class="schematicPanels">${panels.join('')}</div>`;
 $('schemaDescription').textContent=`${designCode()} · ${total>1?'Independent replicated':'Single-block'} design. Only ${state.name} units are shown; there is no invented measurement-level random factor.`+(isCB()?' Rotation requires two crossed random factors.':'')+(total>2?' Only the first two blocks are displayed.':'');
 $('schemaLevelNames').textContent=mode==='none'?'All displayed random units are observed.':`${mode}−: ${state.levelNames[mode].minus} · ${mode}+: ${state.levelNames[mode].plus}`;
 $('schemaLegend').innerHTML=mode==='none'?'<span><i class="plus"></i> Observed</span>':'<span><i class="both"></i> Both levels (+/−)</span><span><i class="plus"></i> + only</span><span><i class="minus"></i> − only</span>';
 window.CrossNestCommonDesign.syncOverlayButtons(root,state.overlay,window.CrossNestFixedUI[2].overlayNames(state.fixedNames));
 window.CrossNestRSS?.sync(root.querySelector('.cn-rss'),{r:1,family:'P',overlay:state.overlay,isRep:isRep(),isRotation:isCB()});
}

function updateMeanLabels(){
 const key=$('cn4MeanAxes'); if(key)key.textContent=`${state.fixedNames.A} (columns) · ${state.fixedNames.B} (rows)`;
 const axes=root.querySelectorAll('.cn-step4-mean-table .cn-step4-axis-a');
 if(axes.length===2){axes[0].textContent=state.levelNames.A.minus;axes[1].textContent=state.levelNames.A.plus;}
 const rows=root.querySelectorAll('.cn-step4-mean-table .cn-step4-axis-b');
 if(rows.length===2){rows[0].textContent=state.levelNames.B.minus;rows[1].textContent=state.levelNames.B.plus;}
 for(const item of C){
  const label=root.querySelector('label[for="cell'+item.key+'"]');
  if(label){const a=item.a===1?state.levelNames.A.plus:state.levelNames.A.minus;
    const b=item.b===1?state.levelNames.B.plus:state.levelNames.B.minus;
    label.textContent=`A${item.a===1?'+':'−'} B${item.b===1?'+':'−'} · ${a} × ${b}`;
    label.title=`${state.fixedNames.A}: ${a}; ${state.fixedNames.B}: ${b}`;}
 }
 for(const [k,name] of [['A',state.fixedNames.A],['B',state.fixedNames.B],['AB',state.fixedNames.A+' × '+state.fixedNames.B]]){
  const label=root.querySelector('label[for="mean'+k+'"]');if(label)label.textContent=(k==='AB'?'Interaction ':'Main effect ')+name+`, δ${k}`;
 }
}
function syncMeans(){updateMeanLabels();const coef=calcCoeffs();const put=(id,value)=>{const el=$(id);if(el!==document.activeElement)el.value=Number(value.toFixed(6));};for(const k of ['mu','A','B','AB'])put('mean'+k,coef[k]);for(const k of ['mm','mp','pm','pp'])put('cell'+k,state.means[k]);drawChart();updateResults();updateMc();}
function drawChart(){
 const axis=window.CrossNestChartAxis.ticks(Object.values(state.means),state.chart),{lo,hi}=axis;
 const x=a=>a===-1?94:262,y=v=>224-(v-lo)/(hi-lo)*194;
 let svg='<svg viewBox="0 0 335 260" role="img" aria-label="Interaction means plot">';
 for(const val of axis.ticks)svg+=`<line x1="46" x2="322" y1="${y(val)}" y2="${y(val)}" stroke="#e7edf4"/><text x="40" y="${y(val)+4}" text-anchor="end" fill="#8194a6" font-size="11">${axis.format(val)}</text>`;
 for(const a of [-1,1])svg+=`<text x="${x(a)}" y="244" text-anchor="middle" font-size="12" fill="#607790">${esc((a===1?state.levelNames.A.plus:state.levelNames.A.minus).slice(0,15))}</text>`;
 for(const b of [-1,1]){const col=b<0?'#2a75c6':'#cf8342',v1=state.means[b<0?'mm':'mp'],v2=state.means[b<0?'pm':'pp'];if(state.chart==='line'){
  svg+=`<path d="M ${x(-1)} ${y(v1)} L ${x(1)} ${y(v2)}" stroke="${col}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  for(const [a,v] of [[-1,v1],[1,v2]])svg+=`<circle cx="${x(a)}" cy="${y(v)}" r="5" fill="${col}" stroke="white" stroke-width="1.3"/>`;
 }else for(const [a,v] of [[-1,v1],[1,v2]]){const xx=x(a)+(b<0?-25:1);svg+=`<rect x="${xx}" y="${Math.min(y(v),y(0))}" width="22" height="${Math.abs(y(v)-y(0))}" fill="${col}" rx="3"/>`;}}
 svg+='</svg>';$('interactionPlot').innerHTML=svg+`<div class="cn4-axis-title">${esc(state.fixedNames.A)} (horizontal axis)</div>`;
 $('legendB').innerHTML=`<span><i style="background:#2a75c6"></i>${esc(state.fixedNames.B)}: ${esc(state.levelNames.B.minus)}</span><span><i style="background:#cf8342"></i>${esc(state.fixedNames.B)}: ${esc(state.levelNames.B.plus)}</span>`;
}
function slopeActive(ef){return ef==='0'||ef.split('').every(ch=>state.alloc[ch]==='C');}
function randomUI(){const target=$('varianceRows');target.innerHTML=''; for(let i=0;i<coefNames.length;i++){
 const ef=['0','A','B','AB'][i],inactive=!slopeActive(ef),row=document.createElement('div');row.className='parameterRow'+(inactive?' inactive':'');
 row.innerHTML=`<label for="var${i}">σ²(${esc(state.name)}${ef==='0'?'':' × '+esc(ef)})${inactive?'<span class="paramReason">May be absorbed into a condition-specific lower-order term · editable</span>':''}</label><input type="number" id="var${i}" min="0" step="any" value="${state.var[i]}">`;target.appendChild(row);
 row.querySelector('input').addEventListener('input',e=>{const v=Number(e.target.value);if(e.target.value!==''&&Number.isFinite(v)){state.var[i]=v;updateResults();updateMc();}});
 }
 const corr=$('corrRows');corr.innerHTML='';pairs.forEach(([i,j],k)=>{const on=slopeActive(['0','A','B','AB'][i])&&slopeActive(['0','A','B','AB'][j]);const div=document.createElement('div');div.className='corrRow'+(on?'':' inactive');
 div.innerHTML=`<label for="corr${k}">ρ(${esc(coefNames[i])}, ${esc(coefNames[j])})</label><input type="number" id="corr${k}" min="-1" max="1" step="any" value="${state.corr[k]}">`;corr.appendChild(div);div.querySelector('input').addEventListener('input',e=>{const v=Number(e.target.value);if(e.target.value!==''&&Number.isFinite(v)){state.corr[k]=v;updateResults();updateMc();}});});
 const inactive=['A','B','AB'].filter(x=>!slopeActive(x));$('aliasText').textContent=inactive.length?`The following random slopes are currently not separately identifiable for ${code()}: ${inactive.join(', ')}. Their stored variance and correlation values remain editable for comparison with other designs. Effective variances may depend on correlations and treatment signs.`:'All four random coefficients may vary within the random unit for the selected CC design.';
}
function drawOverview(){
  const rows=groupCells().length;
  $('modelOverview').innerHTML=`<div class="cn-step5-formula">${esc(state.name)} (P)</div><p class="small">One random factor · ${esc(code())} design · ${rows} independent treatment group${rows===1?'':'s'}.</p>`;
}
const f=x=>[1,x.a,x.b,x.a*x.b];
function covarianceMatrix(){const G=Array.from({length:4},()=>[0,0,0,0]);for(let i=0;i<4;i++)G[i][i]=state.var[i];for(let k=0;k<pairs.length;k++){const [i,j]=pairs[k],v=state.corr[k]*Math.sqrt(state.var[i]*state.var[j]);G[i][j]=G[j][i]=v;}return G;}
function validateState(){const problems=[];for(const x of [...state.var,state.residual])if(!(Number.isFinite(x)&&x>=0)){problems.push('Variances must be nonnegative.');break;}
 for(const x of state.corr)if(!Number.isFinite(x)||Math.abs(x)>1){problems.push('Correlations must be between −1 and +1.');break;}
 if(state.p<2*ng()||state.p%ng()!==0)problems.push(`Use a balanced P count divisible by ${ng()} (minimum ${2*ng()}).`);
 if(!Number.isInteger(state.m)||state.m<1)problems.push('Trials per observed cell must be a positive integer.');
 if(!(state.alpha>0&&state.alpha<1))problems.push('α must be between 0 and 1.');
 if(!(state.desired>0&&state.desired<1))problems.push('Target power must lie between 0 and 1.');
 if(!(Number.isInteger(state.divisor2)&&state.divisor2>=1&&Number.isInteger(state.divisor4)&&state.divisor4>=1))problems.push('Multiplicity divisors must be positive integers.');
 if(isRep()&&(!Number.isInteger(state.b)||state.b<2))problems.push('Independent replication blocks must be at least 2.');
 if(Object.values(state.means).some(x=>!Number.isFinite(x)))problems.push('All four cell means must be finite.');
 const mine=minEigenSymmetric4(covarianceMatrix());if(mine< -1e-8*Math.max(1,...state.var))problems.push('The random-coefficient correlation/variance matrix is not positive semidefinite.');
 return problems;
}
function randVar(w,G){let out=0;for(let i=0;i<4;i++)for(let j=0;j<4;j++)out+=w[i]*G[i][j]*w[j];return Math.max(0,out);}
function estimateTest(eff,G,pp=state.p,mm=state.m){const groups=groupCells(),n=pp/groups.length,ell=eff.weights;
 const active=groups.map(g=>{let h=[0,0,0,0],sq=0,has=false;for(const ix of g){const w=ell[ix],x=f(C[ix]);for(let j=0;j<4;j++)h[j]+=w*x[j];sq+=w*w;if(Math.abs(w)>1e-14)has=true;}return has?randVar(h,G)+state.residual/mm*sq:null;}).filter(v=>v!==null);
 if(!active.length)return {SE:NaN,df:NaN,type:'Not estimable'};
 const sum=active.reduce((a,v)=>a+v,0),v=sum/(n*blocks()),vmax=Math.max(...active),vmin=Math.min(...active);
 const df=(vmax-vmin<1e-8*Math.max(1,vmax))?active.length*blocks()*(n-1):blocks()*(n-1)*sum*sum/active.reduce((a,z)=>a+z*z,0);
 return {SE:Math.sqrt(v),df,type:vmax-vmin<1e-8*Math.max(1,vmax)?'Exact pooled t':'Welch approximation'};
}
function minEigenSymmetric4(M){let a=M.map(x=>x.slice());for(let iter=0;iter<90;iter++){let p=0,q=1,mx=0;for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)if(Math.abs(a[i][j])>mx){mx=Math.abs(a[i][j]);p=i;q=j;}if(mx<1e-11)break;let theta=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]);let cs=Math.cos(theta),sn=Math.sin(theta); // rotate with [c,-s; s,c] on columns p,q
let app=a[p][p],aqq=a[q][q],apq=a[p][q];
// Jacobi diagonalization chosen for theta = 1/2 atan2(2apq, aqq-app)
// Q = [[cos,sin],[-sin,cos]], yielding zero off diagonal when tan 2theta = 2apq/(aqq-app)
a[p][p]=cs*cs*app-2*sn*cs*apq+sn*sn*aqq;
a[q][q]=sn*sn*app+2*sn*cs*apq+cs*cs*aqq;
a[p][q]=a[q][p]=0;
for(let k=0;k<4;k++)if(k!==p&&k!==q){let ap=a[k][p],aq=a[k][q];a[k][p]=a[p][k]=cs*ap-sn*aq;a[k][q]=a[q][k]=sn*ap+cs*aq;}
}return Math.min(...a.map((x,i)=>x[i]));}

const lanczos=[.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.6150291621406,12.507343278686905,-.13857109526572012,9.984369578019572e-6,1.5056327351493116e-7];
function logGamma(z){if(z<.5)return Math.log(Math.PI)-Math.log(Math.sin(Math.PI*z))-logGamma(1-z);z-=1;let x=lanczos[0];for(let i=1;i<9;i++)x+=lanczos[i]/(z+i);let t=z+7.5;return .5*Math.log(2*Math.PI)+(z+.5)*Math.log(t)-t+Math.log(x);}
function betacf(a,b,x){let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap;if(Math.abs(d)<1e-30)d=1e-30;d=1/d;let h=d;for(let m=1;m<=250;m++){let m2=2*m;let aa=m*(b-m)*x/((qam+m2)*(a+m2));d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;h*=d*c;aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;let del=d*c;h*=del;if(Math.abs(del-1)<5e-13)break;}return h;}
function betai(a,b,x){if(x<=0)return 0;if(x>=1)return 1;let bt=Math.exp(logGamma(a+b)-logGamma(a)-logGamma(b)+a*Math.log(x)+b*Math.log1p(-x));return x<(a+1)/(a+b+2)?bt*betacf(a,b,x)/a:1-bt*betacf(b,a,1-x)/b;}
function studentCdf(t,nu){if(!Number.isFinite(nu)||nu<=0)return NaN;if(t===0)return .5;let x=nu/(nu+t*t),v=.5*betai(nu/2,.5,x);return t>0?1-v:v;}
function invStudent(prob,nu){let lo=0,hi=1;while(studentCdf(hi,nu)<prob&&hi<1e9)hi*=2;for(let i=0;i<52;i++){let mid=(lo+hi)/2;if(studentCdf(mid,nu)<prob)lo=mid;else hi=mid;}return (lo+hi)/2;}
function normalCdf(x){ // Hastings/Abramowitz-Stegun 7.1.26; absolute error below 8e-8
let t=1/(1+.2316419*Math.abs(x));let q=.3989422804014327*Math.exp(-.5*x*x)*t*(.319381530+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>=0?1-q:q;
}
function powerNCT(delta,SE,nu,alpha){if(!(SE>0)||!(nu>0)||!(alpha>0&&alpha<1))return NaN;const lam=Math.abs(delta/SE);if(lam>45)return 1;
const tc=invStudent(1-alpha/2,nu);
if(nu>3000){let z=tc;return Math.max(0,Math.min(1,normalCdf(lam-z)+normalCdf(-lam-z)));}
// Chi-square: Q/2 ~ Gamma(k=nu/2, theta=1).
// Integrate over z=(Q/2-k)/sqrt(k) with composite Simpson quadrature.
const k=nu/2,sd=Math.sqrt(k),z0=-Math.min(k/sd,12),z1=12,N=320,h=(z1-z0)/N,lg=logGamma(k);
let total=0;for(let i=0;i<=N;i++){let z=z0+h*i,x=k+z*sd;if(x<=0)continue;let dens=Math.exp((k-1)*Math.log(x)-x-lg)*sd;let th=tc*Math.sqrt(2*x/nu);let conditional=normalCdf(lam-th)+normalCdf(-lam-th);let weight=i===0||i===N?1:i%2?4:2;total+=weight*dens*conditional;}
return Math.max(0,Math.min(1,total*h/3));
}

/* inherited numerical functions end */
function cnPowerConfig(useMC=false){
 const cell={'-1,-1':state.means.mm,'-1,1':state.means.mp,'1,-1':state.means.pm,'1,1':state.means.pp};
 return {f:2,r:1,family:'P',allocations:{...state.alloc},operation:state.operation,counts:{P:useMC?state.mc.p:state.p,m:useMC?state.mc.m:state.m},
 blocks:isRep()?(useMC?state.mc.b:state.b):1,means:cell,
 sources:[{id:'P',members:['P'],cov:covarianceMatrix()}],residual:state.residual,
 alpha:state.alpha,k2:2,k4:4,
 nsim:Number($('mcNSim').value)||1000,seed:Number($('mcSeed').value)||12345,ci:Number($('mcCI').value)||.95,
 method:($('mcTest').value==='t'?'sa':$('mcTest').value)};
}
function cnContrast(id){return ({A_Bplus:'A|B+',A_Bminus:'A|B−',B_Aplus:'B|A+',B_Aminus:'B|A−'})[id]||id;}
function recompute(){const errors=validateState();
 $('powerIssues').hidden=!errors.length;$('powerIssues').textContent=errors.join(' ');
 if(errors.length){powers=[];renderResults();return;}
 try{const all=CrossNestPower.analyze(cnPowerConfig(),effects.map(e=>cnContrast(e.id)));
 powers=effects.map((e,i)=>({...e,...all.results[i],powers:all.results[i].powers,type:all.results[i].dfType}));
 $('powerIssues').hidden=true;
 }catch(e){powers=[];$('powerIssues').hidden=false;$('powerIssues').textContent=e.message;}
 renderResults();}
function renderResults(){
 CrossNestObservations.render('cnObservationSummary',cnPowerConfig(),{P:state.name});const tbody=$('resultsRows');tbody.innerHTML='';const selected=state.target;for(const row of powers){const tr=document.createElement('tr');if(row.id===selected)tr.classList.add('target');tr.dataset.contrast=row.id;
 tr.innerHTML=`<td>${esc(row.label)}<small>${esc(row.type)}</small></td><td>${fmt(row.delta)}</td><td>${fmt(row.SE)}</td><td>${fmt(row.df,1)}</td><td class="pow">${pct(row.powers[0])}</td><td class="pow">${pct(row.powers[1])}</td><td class="pow">${pct(row.powers[2])}</td>`;tbody.appendChild(tr);
 tr.addEventListener('click',()=>{state.target=row.id;$('targetTest').value=row.id;renderResults();updateMc();});
 }
 $('alphaPowers').textContent='Power at α, α/2, α/4';
 if(!powers.length){tbody.innerHTML='<tr><td colspan="7" class="muted">Check the inputs above to see the analytic power estimates.</td></tr>';}
 const match=powers.find(e=>e.id===selected),box=$('targetSummary');
 if(match){box.innerHTML=`<span class="small">Selected target: <strong>${esc(match.label)}</strong></span><strong class="targetPower">${pct(match.powers[0])}</strong><span class="small">Analytic power at α = ${fmt(state.alpha,4)} · ${esc(match.type)} · df ${fmt(match.df,1)}</span>`;}
 else box.innerHTML='<span class="small">Valid inputs are required before power can be shown.</span>';
}
function updateResults(){if(computing)return;computing=true;try{recompute()}finally{computing=false;}}
function sizeUI(){const solving=state.mode;
 for(const [id,unknown] of [['unitCount','units'],['trialsCount','trials']]){const el=$(id);el.disabled=solving===unknown;el.placeholder=el.disabled?'X':'';el.classList.toggle('masked',el.disabled);}
 $('calculateBtn').textContent=solving==='power'?'Calculate power':solving==='units'?'Find required units':solving==='trials'?'Find required trials':'Find minimum detectable contrast';
}
function calcPowerFor(id,pp=state.p,mm=state.m,mul=1){
 const cfg=cnPowerConfig();cfg.counts.P=pp;cfg.counts.m=mm;
 const x=CrossNestPower.evaluate(CrossNestPower.prepare(cfg),cnContrast(id),state.targetRule==='alpha2'?state.alpha/2:state.targetRule==='alpha4'?state.alpha/4:state.alpha);
 return {SE:x.SE,df:x.df,delta:x.delta*mul,power:mul===1?x.power:StatMath.power(state.targetRule==='alpha2'?state.alpha/2:state.targetRule==='alpha4'?state.alpha/4:state.alpha,x.df,Math.abs(x.delta*mul/x.SE))};
}
function solveMinimum(variable,target,max){const g=ng(),currentP=state.p,currentM=state.m;const steps=variable==='p'?g:1;const start=variable==='p'?2*g:1;
 const at=n=>calcPowerFor(state.target,variable==='p'?n:currentP,variable==='m'?n:currentM).power;
 let hi=start;
 if(at(hi)>=target)return {number:hi,out:at(hi)};
 while(hi<max){hi=Math.min(max,Math.max(hi+steps,Math.ceil((hi*1.6)/steps)*steps));if(at(hi)>=target)break;}
 if(at(hi)<target)throw Error('Target power not reached within the search limit.');
 let lo=start/steps,r=hi/steps;while(lo+1<r){const mid=Math.floor((lo+r)/2);if(at(mid*steps)>=target)r=mid;else lo=mid;}
 return {number:r*steps,out:at(r*steps)};
}
function runCalculator(){const errors=validateState();if(errors.length){$('solverMessage').textContent=errors.join(' ');$('solverMessage').hidden=false;return;}
 try{let result,description;
 if(state.mode==='power'){const z=calcPowerFor(state.target);result=pct(z.power);description=`Analytic power for ${state.target}. df ${fmt(z.df,1)}.`;}
 else if(state.mode==='units'){const z=solveMinimum('p',state.desired,20000);state.p=z.number;$('unitCount').value=z.number;result=z.number+' '+state.name+' units';description=`Estimated power ${pct(z.out)} for ${state.target}.`;}
 else if(state.mode==='trials'){const z=solveMinimum('m',state.desired,5000);state.m=z.number;$('trialsCount').value=z.number;result=z.number+' trials per cell';description=`Estimated power ${pct(z.out)} for ${state.target}.`;}
 else {const sol=CrossNestPower.solve(cnPowerConfig(),cnContrast(state.target),'effect',state.desired,{alpha:state.targetRule==='alpha2'?state.alpha/2:state.targetRule==='alpha4'?state.alpha/4:state.alpha});
 result=fmt(sol.value,3)+' outcome units';description='Minimum absolute contrast at target power; all sample sizes held fixed.';
 }
 $('solverMessage').hidden=false;$('solverMessage').innerHTML=`<strong>${esc(result)}</strong><span>${esc(description)} This remains a development estimate.</span>`;
 syncPlan();
 }catch(err){$('solverMessage').hidden=false;$('solverMessage').textContent=err.message;}
}
function syncPlan(){state.alpha=Number($('alpha').value);state.divisor2=2;state.divisor4=4;state.p=Number($('unitCount').value)||state.p;state.m=Number($('trialsCount').value)||state.m;state.desired=Number($('desired').value);state.target=$('targetTest').value;state.targetRule=$('targetRule').value;state.mode=$('calcMode').value;
 for(const [k,field,val] of [['p','mcP',state.p],['m','mcM',state.m],['b','mcB',blocks()]])if(!state.mc['override'+k.toUpperCase()]){state.mc[k]=val;$(field).value=val;}
 sizeUI();updateDesignLabels();drawOverview();updateResults();updateMc();
}
function validRString(t){return String(t).replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\n/g,' ');}
function makeR(){try{const sc=state.mc.scope;const ids=sc==='all'?CrossNestReadable.allContrasts(2):sc==='factorial'?['A','B','AB']:[cnContrast(state.target)];return CrossNestPower.exportSimr(cnPowerConfig(true),ids);}catch(e){return '# Cannot build R script: '+e.message;}}
function updateMc(){const s=state.mc;s.nsim=Number($('mcNSim').value)||1000;s.seed=Number($('mcSeed').value)||12345;s.ci=Number($('mcCI').value)||.95;s.test=$('mcTest').value;s.scope=$('mcScope').value;
 $('mcDesignCode').textContent=designCode();$('mcCode').value=makeR();$('mcCodeNote').textContent=`Selected contrast: ${effects.find(e=>e.id===state.target).label}. The generated code constructs the mixed model and tests the requested linear contrast.`;
}
async function copyText(txt,status){try{await navigator.clipboard.writeText(txt);status.textContent='Copied to clipboard.';}catch(err){const ta=document.createElement('textarea');ta.value=txt;root.appendChild(ta);ta.select();try{document.execCommand('copy');status.textContent='Copied.';}catch(e){status.textContent='Clipboard unavailable; select and copy the text manually.';}ta.remove();}}
const SAVE_OPEN='----- BEGIN CROSSNEST 2X1 SETTINGS v1 -----';const SAVE_CLOSE='----- END CROSSNEST SETTINGS -----';
function snapshot(){return {format:'crossnest-two-fixed-one-random',version:1,state:{...JSON.parse(JSON.stringify(state)),dfMode:window.CrossNestDfMode?.get()||'reduced'}};}
function summary(){const lines=['CrossNest · 2 fixed factors × 1 random factor',`Design: ${designCode()}`,
 `Random factor P: ${state.name} (${state.p} units)`,`Fixed A: ${state.fixedNames.A}, ${state.alloc.A} (−: ${state.levelNames.A.minus}; +: ${state.levelNames.A.plus})`,`Fixed B: ${state.fixedNames.B}, ${state.alloc.B} (−: ${state.levelNames.B.minus}; +: ${state.levelNames.B.plus})`,
 `Cell means A−B−=${state.means.mm}; A−B+=${state.means.mp}; A+B−=${state.means.pm}; A+B+=${state.means.pp}`,
 `Trials per observed cell: ${state.m}`,`Independent replications: ${blocks()}`,`Residual variance: ${state.residual}`,`Alpha: ${state.alpha}; adjustment divisors: ${state.divisor2}, ${state.divisor4}`,
 'Random-effect variances:'];state.var.forEach((v,i)=>lines.push(`  Var(${coefNames[i]}) = ${v}`));lines.push('Within-P correlations:');pairs.forEach(([i,j],k)=>lines.push(`  Corr(${coefNames[i]}, ${coefNames[j]}) = ${state.corr[k]}`));
 lines.push('Development version — independently validate results.',SAVE_OPEN,JSON.stringify(snapshot(),null,2),SAVE_CLOSE);return lines.join('\n');}
function loadSummary(raw){const s=String(raw);if(s.length>100000)throw Error('Summary is too large.');const st=s.indexOf(SAVE_OPEN),ed=s.indexOf(SAVE_CLOSE);if(st===-1||ed===-1||ed<st)throw Error('No versioned CrossNest 2×1 settings block was found.');
 let obj;try{obj=JSON.parse(s.slice(st+SAVE_OPEN.length,ed));}catch(e){throw Error('Saved settings contain invalid JSON.');}
 if(obj.format!=='crossnest-two-fixed-one-random'||obj.version!==1||typeof obj.state!=='object')throw Error('This is not a supported 2×1 settings block.');
 const z=obj.state;if(!['N','C'].includes(z.alloc?.A)||!['N','C'].includes(z.alloc?.B)||!['complete','replicate','cb','replicate-cb'].includes(z.operation)||typeof z.name!=='string'||z.name.length>80)throw Error('Invalid design settings.');
 if(!Array.isArray(z.var)||z.var.length!==4||z.var.some(v=>!Number.isFinite(v)||v<0)||!Array.isArray(z.corr)||z.corr.length!==6||z.corr.some(v=>!Number.isFinite(v)||Math.abs(v)>1))throw Error('Invalid variance/correlation settings.');
 if(!z.means||Object.values(z.means).length!==4||Object.values(z.means).some(v=>!Number.isFinite(v)))throw Error('Invalid cell means.');
 if(!Number.isInteger(z.p)||z.p<4||z.p>100000||!Number.isInteger(z.m)||z.m<1||z.m>100000||!Number.isInteger(z.b)||z.b<2||z.b>200)throw Error('Invalid sample sizes.');
 if(!(z.alpha>0&&z.alpha<1)||!(z.desired>0&&z.desired<1)||!['power','units','trials','effect'].includes(z.mode)||!effects.some(e=>e.id===z.target))throw Error('Invalid planning options.');
 if(typeof z.fixedNames?.A!=='string'||typeof z.fixedNames?.B!=='string'||z.fixedNames.A.length>80||z.fixedNames.B.length>80||!(z.residual>=0))throw Error('Invalid factor names or residual variance.');
 if(z.levelNames!==undefined&&!['A','B'].every(f=>['minus','plus'].every(k=>typeof z.levelNames?.[f]?.[k]==='string'&&z.levelNames[f][k].length<=60)))throw Error('Invalid fixed-factor level names.');
 if(['cb','replicate-cb'].includes(z.operation)&&z.alloc.A!=='C'&&z.alloc.B!=='C')throw Error('Rotation requires at least two crossed random factors.');
 // All checks above finish before any mutation.
 Object.assign(state,z);window.CrossNestDfMode?.set(z.dfMode,false);state.levelNames=z.levelNames||{A:{minus:'A−',plus:'A+'},B:{minus:'B−',plus:'B+'}};state.mc={...state.mc,...z.mc};
 // Legacy independent blocks are equivalent to more independent P units.
 // Keep b=2 as an unused saved preference because the legacy schema validates b>=2.
 if(['replicate','replicate-cb'].includes(state.operation)){
   const plannedBlocks=Math.max(1,Number(state.b)||1);
   const simulatedBlocks=Math.max(1,Number(state.mc.b)||plannedBlocks);
   state.p*=plannedBlocks;
   state.mc.p*=simulatedBlocks;
 }
 state.operation='complete';state.b=2;state.mc.b=1;state.mc.overrideB=false;
 applyStateToUI();
}
function applyStateToUI(){for(const [id,value] of [['randomName',state.name],['fixedNameA',state.fixedNames.A],['fixedNameB',state.fixedNames.B],['aMinusName',state.levelNames.A.minus],['aPlusName',state.levelNames.A.plus],['bMinusName',state.levelNames.B.minus],['bPlusName',state.levelNames.B.plus],['levelA',state.alloc.A],['levelB',state.alloc.B],['unitCount',state.p],['trialsCount',state.m],['replicationCount',state.b],['alpha',state.alpha],['divisor2',state.divisor2],['divisor4',state.divisor4],['targetTest',state.target],['targetRule',state.targetRule],['desired',state.desired],['calcMode',state.mode],['residualVar',state.residual],['mcNSim',state.mc.nsim],['mcSeed',state.mc.seed],['mcTest',state.mc.test],['mcCI',state.mc.ci],['mcScope',state.mc.scope],['mcP',state.mc.p],['mcM',state.mc.m],['mcB',state.mc.b]])if($(id))$(id).value=value;
 const op=root.querySelector(`input[name="operation"][value="${state.operation}"]`);if(op)op.checked=true;
 $('meanCells').hidden=state.meanMode!=='cells';$('meanEffects').hidden=state.meanMode!=='effects';root.querySelectorAll('[data-mean-mode]').forEach(btn=>btn.classList.toggle('active',btn.dataset.meanMode===state.meanMode));
 window.CrossNestCommonDesign.syncTabButtons(root,'[data-chart]',state.chart,'chart');
 $('variancePanel').hidden=state.randomTab!=='variance';$('correlationPanel').hidden=state.randomTab!=='correlation';root.querySelectorAll('[data-param-tab]').forEach(btn=>btn.classList.toggle('active',btn.dataset.paramTab===state.randomTab));
 sizeUI();allocationUI();syncMeans();
}
function register(){root.querySelectorAll('[data-overlay]').forEach(btn=>btn.addEventListener('click',()=>{state.overlay=btn.dataset.overlay;drawSchematic();}));
 root.querySelectorAll('[data-chart]').forEach(btn=>btn.addEventListener('click',()=>{state.chart=btn.dataset.chart;window.CrossNestCommonDesign.syncTabButtons(root,'[data-chart]',state.chart,'chart');drawChart();}));
 root.querySelectorAll('[data-mean-mode]').forEach(btn=>btn.addEventListener('click',()=>{state.meanMode=btn.dataset.meanMode;root.querySelectorAll('[data-mean-mode]').forEach(b=>b.classList.toggle('active',b===btn));$('meanCells').hidden=state.meanMode!=='cells';$('meanEffects').hidden=state.meanMode!=='effects';syncMeans();}));
 root.querySelectorAll('[data-param-tab]').forEach(btn=>btn.addEventListener('click',()=>{state.randomTab=btn.dataset.paramTab;root.querySelectorAll('[data-param-tab]').forEach(b=>b.classList.toggle('active',b===btn));$('variancePanel').hidden=state.randomTab!=='variance';$('correlationPanel').hidden=state.randomTab!=='correlation';}));
 $('randomName').addEventListener('input',e=>{state.name=e.target.value.trim()||'P';allocationUI();});
 for(const f of ['A','B']){$('fixedName'+f).addEventListener('input',e=>{state.fixedNames[f]=e.target.value.trim()||f;allocationUI();syncMeans();});$('level'+f).addEventListener('change',e=>{state.alloc[f]=e.target.value;state.p=Math.max(ng()*2,Math.ceil(state.p/ng())*ng());$('unitCount').value=state.p;allocationUI();syncPlan();});for(const [kind,id] of [['minus',f.toLowerCase()+'MinusName'],['plus',f.toLowerCase()+'PlusName']])$(id).addEventListener('input',e=>{state.levelNames[f][kind]=e.target.value.slice(0,60);drawSchematic();updateMeanLabels();drawChart();updateMc();});}
 root.querySelectorAll('input[name="operation"]').forEach(el=>el.addEventListener('change',e=>{state.operation=e.target.value;syncOperationEligibility();updateDesignLabels();drawSchematic();syncPlan();}));
 $('replicationCount').addEventListener('input',e=>{state.b=Math.max(2,Math.round(Number(e.target.value)||2));syncPlan();drawSchematic();});
 for(const k of ['mm','mp','pm','pp'])$('cell'+k).addEventListener('input',e=>{if(e.target.value!==''){state.means[k]=Number(e.target.value);syncMeans();}});
 for(const k of ['mu','A','B','AB'])$('mean'+k).addEventListener('input',e=>{if(e.target.value!==''){const c={mu:Number($('meanmu').value),A:Number($('meanA').value),B:Number($('meanB').value),AB:Number($('meanAB').value)};if(Object.values(c).every(Number.isFinite)){fromCoeffs(c.mu,c.A,c.B,c.AB);syncMeans();}}});
 $('residualVar').addEventListener('input',e=>{state.residual=Number(e.target.value);updateResults();updateMc();});
 for(const id of ['unitCount','trialsCount','alpha','divisor2','divisor4','desired','targetRule','targetTest','calcMode'])$(id).addEventListener('change',syncPlan);
 $('calculateBtn').addEventListener('click',runCalculator);
 for(const [key,id] of [['p','mcP'],['m','mcM'],['b','mcB']])$(id).addEventListener('change',()=>{state.mc[key]=Math.round(Number($(id).value)||1);state.mc['override'+key.toUpperCase()]=true;updateMc();});
 $('resetMcSizes').addEventListener('click',()=>{state.mc={...state.mc,p:state.p,m:state.m,b:blocks(),overrideP:false,overrideM:false,overrideB:false};$('mcP').value=state.p;$('mcM').value=state.m;$('mcB').value=blocks();updateMc();});
 for(const id of ['mcNSim','mcSeed','mcTest','mcCI','mcScope'])$(id).addEventListener('change',updateMc);
 $('copyMc').addEventListener('click',()=>copyText($('mcCode').value,$('mcStatus')));
 $('copySummary').addEventListener('click',()=>copyText(summary(),$('copySummaryStatus')));
 $('loadSummary').addEventListener('click',()=>{try{loadSummary($('savedText').value);$('loadStatus').textContent='Saved design restored.';$('loadStatus').style.color='#248267';}catch(e){$('loadStatus').textContent=e.message;$('loadStatus').style.color='#b05047';}});
}
for(const e of effects){const o=document.createElement('option');o.value=e.id;o.textContent=e.label;$('targetTest').appendChild(o);}register();applyStateToUI();
window.__cn21UX={state:()=>JSON.parse(JSON.stringify(state)),designCode,groupCells,calcCoeffs,calcPowerFor,summary,loadSummary};

window.__crossnest21={powerConfig:cnPowerConfig};
})();

