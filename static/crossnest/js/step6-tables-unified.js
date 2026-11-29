/* CrossNest v0.1 — 29 November 2026.
 * One visual contract for all nine Section 6 contrast tables.
 * Engines remain responsible for numerical estimates and row click handlers.
 */
(function(){
 'use strict';
 const root=document.getElementById('cnStep6');
 if(!root)return;
 const engine=root.dataset.engine;
 const fixed=Number(root.dataset.fixed)||Number(document.querySelector('[data-fixed-count]')?.dataset.fixedCount)||({special21:2,special12:1,special33:3}[engine]||1);
 const right=root.querySelector('.cn6-right');
 const table=right?.querySelector('table');
 const tbody=table?.tBodies?.[0];
 if(!tbody)return;
 table.classList.add('cn6-results-table');
 const headings=['Contrast','Expected δ','SE','df','Power α','Power α/2','Power α/4'];
 const groupTitles={main:'Main effects',interaction:'Factorial interactions',simple2:'Simple two-way interactions',simple:'Simple effects'};
 const factorialMap=new Map();
 if(window.CrossNestFixedUI?.[fixed]?.contrasts){
  for(const c of window.CrossNestFixedUI[fixed].contrasts()){
   const g=c.group==='factorial'?(c.id.length===1?'main':'interaction'):c.group;
   factorialMap.set(c.id,g);
  }
 }
 function byId(id){
  if(!id)return null;
  if(factorialMap.has(id))return factorialMap.get(id);
  if(/^[ABC]$/.test(id))return 'main';
  if(/^(AB|AC|BC|ABC)$/.test(id))return 'interaction';
  return id.includes('|')||id.includes('_')?'simple':null;
 }
 function nativeGroup(name){
  const lower=(name||'').toLowerCase();
  if(lower.includes('simple two')||lower.includes('simple interaction'))return 'simple2';
  if(lower.includes('simple effect'))return 'simple';
  if(lower.includes('factorial interaction'))return 'interaction';
  if(lower.includes('main effect'))return 'main';
  return null;
 }
 let observer=null,updating=false,pending=false;
 function render(){
  pending=false;
  if(updating)return;
  updating=true;
  observer?.disconnect();
  try{
   const heads=table.tHead?.rows?.[0]?.cells;
   if(heads?.length===7)headings.forEach((txt,i)=>{if(heads[i].textContent!==txt)heads[i].textContent=txt;});
   // Collect engine rows before removing their original section headings.
   let current='main';const data=[];
   for(const tr of [...tbody.rows]){
    if(tr.classList.contains('cn6-group-row')){tr.remove();continue;}
    if(tr.classList.contains('resultGroup')){
     current=nativeGroup(tr.textContent)||current;
     tr.remove();continue;
    }
    if(tr.cells.length!==7){tr.classList.remove('cn6-data-row');continue;}
    const id=tr.dataset.contrast||'';
    let group=byId(id)||tr.dataset.cnGroup||current;
    if(engine==='special21'){
     // This engine keeps its historical contrast IDs and ordering.
     const rowIndex=data.length;group=rowIndex<2?'main':rowIndex===2?'interaction':'simple';
    }else if(engine==='special12'){group='main';}
    tr.dataset.cnGroup=group;
    tr.classList.add('cn6-data-row');
    const selected=tr.classList.contains('selected')||tr.classList.contains('target')||tr.classList.contains('targetRow')||
       (engine==='special12'&&data.length===0);
    tr.classList.toggle('cn6-selected-row',selected);
    const first=tr.cells[0];
    if(first){first.classList.add('cn6-contrast-label');}
    data.push(tr);current=group;
   }
   // A 3F design always presents main effects, factorial interactions,
   // simple two-way interactions, then simple effects (same as 3F × 3R).
   if(fixed===3){
    const order=['main','interaction','simple2','simple'];
    const sorted=data.slice().sort((a,b)=>order.indexOf(a.dataset.cnGroup)-order.indexOf(b.dataset.cnGroup));
    for(const tr of sorted)tbody.appendChild(tr);
    data.splice(0,data.length,...sorted);
   }
   // One set of section headings, independent of which engine built the rows.
   let previous=null;
   for(const tr of data){
    if(tr.hidden)continue;
    const group=tr.dataset.cnGroup||'main';
    if(group!==previous){
     const heading=document.createElement('tr');
     heading.className='cn6-group-row';heading.dataset.cnGroup=group;
     const cell=document.createElement('th');cell.colSpan=7;cell.scope='rowgroup';cell.textContent=groupTitles[group]||group;
     heading.appendChild(cell);tbody.insertBefore(heading,tr);previous=group;
    }
   }
  }finally{updating=false;observer?.observe(tbody,{childList:true});}
 }
 function schedule(){if(pending||updating)return;pending=true;queueMicrotask(render);}
 observer=new MutationObserver(schedule);
 observer.observe(tbody,{childList:true});
 // Filters in the engines may just toggle hidden rows rather than recreate them.
 const filters=right.querySelector('.resultFilters');
 filters?.addEventListener('click',()=>queueMicrotask(schedule));
 render();
 // User-visible k divisors are fixed, not adjustable. A loaded legacy design
 // may still carry old saved values; the calculation configurations now force 2/4.
 window.CrossNestContrastTableUI={refresh:schedule};
})();
