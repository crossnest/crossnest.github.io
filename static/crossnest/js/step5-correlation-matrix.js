/* CrossNest Step 5: one matrix UI for all nine calculators, preserving native engines. */
(function(){'use strict';
 const root=document.getElementById('cnStep5');
 if(!root)return;
 const host=root.querySelector('#cnStep5MatrixUI');
 const selector=root.querySelector('#cn5MatrixSource');
 const toolbar=root.querySelector('#cn5SourceToolbar');
 const matrix=root.querySelector('#cn5MatrixTable');
 const engine=root.dataset.engine;
 const nativeViewId={generic:'randomCorrelations',special12:'correlationPanel',special21:'correlationPanel',special33:'correlationView'}[engine];
 const nativeView=root.querySelector('#'+nativeViewId);
 if(!host||!selector||!matrix||!nativeView)return;
 const nativeSource=root.querySelector('#corSource');
 const names={generic:null,special33:null,special21:['Intercept','A','B','A×B'],special12:['Intercept','A']};
 const pairs21=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
 let selected='',lastSource='',lastInputs=[],rendering=false,pending=false;
 const $=id=>root.querySelector('#'+id);
 function getSources(){
   if(nativeSource){return [...nativeSource.options].map(o=>({id:o.value,label:o.textContent.trim()}));}
   if(engine==='special12'){
     const out=[];
     root.querySelectorAll('#correlationRows input[data-correlation]').forEach(input=>{
       const id=input.dataset.correlation.split('|')[0];
       const label=input.closest('.corrRow')?.querySelector('label')?.textContent?.trim()||id;
       const match=label.match(/^ρ\((.*?):\s*Intercept/);
       if(!out.some(s=>s.id===id))out.push({id,label:match?match[1]+' ('+id+')':id});
     });
     return out;
   }
   return [{id:'P',label:'P'}];
 }
 function nativeItems(source){
   if(engine==='special21'){
     return {effects:names.special21,items:pairs21.map(([i,j],k)=>{
       const input=$('corr'+k);
       return input?{i:i>j?i:j,j:i>j?j:i,input,inactive:!!input.closest('.inactive')}:null;
     }).filter(Boolean)};
   }
   if(engine==='special12'){
     const input=[...root.querySelectorAll('#correlationRows input[data-correlation]')].find(el=>el.dataset.correlation===source+'|0A');
     return {effects:names.special12,items:input?[{i:1,j:0,input,inactive:!!input.closest('.inactive')}]:[]};
   }
   const container=$(engine==='special33'?'corTableScroll':'correlationMatrix');
   const table=container?.querySelector('table');
   if(!table)return {effects:[],items:[]};
   const effects=[...table.querySelectorAll('thead tr th')].slice(1).map(el=>el.textContent.trim().replace(/^Int\.$/i,'Intercept'));
   const items=[];
   [...table.querySelectorAll('tbody tr')].forEach((row,i)=>{
     [...row.querySelectorAll('td')].forEach((td,j)=>{
       const input=td.querySelector('input[type="number"]');
       if(input)items.push({i,j,input,inactive:td.classList.contains('off')||td.classList.contains('inactive')||td.classList.contains('void')});
     });
   });
   return {effects,items};
 }
 function setVisibility(){
   const active=!nativeView.hidden;
   if(host.hidden===active){host.hidden=!active;}
   if(active)requestRender();
 }
 function requestRender(){if(pending)return;pending=true;setTimeout(()=>{pending=false;render();},0);}
 function render(){
   if(rendering)return;
   rendering=true;
   try{
     const options=getSources();
     if(!options.length){matrix.replaceChildren();host.hidden=true;return;}
     let source=(nativeSource?.value&&options.some(o=>o.id===nativeSource.value))?nativeSource.value:selected;
     if(!options.some(o=>o.id===source))source=options[0].id;
     selected=source;
     const changed=selector.options.length!==options.length||options.some((o,i)=>selector.options[i]?.value!==o.id||selector.options[i]?.textContent!==o.label);
     if(changed){selector.replaceChildren();options.forEach(o=>{const node=document.createElement('option');node.value=o.id;node.textContent=o.label;selector.append(node);});}
     if(selector.value!==source)selector.value=source;
     toolbar.hidden=options.length===1;
     const {effects,items}=nativeItems(source);
     if(!effects.length){matrix.replaceChildren();return;}
     const refs=items.map(item=>item.input);
     // Retain input focus while typing. Rebuild only when native engine recreated its controls.
     const signature=source+'|'+effects.join('|');
     if(signature===lastSource&&refs.length===lastInputs.length&&refs.every((r,i)=>r===lastInputs[i])){
       matrix.querySelectorAll('input[data-correlation-proxy]').forEach(proxy=>{
         const native=items[Number(proxy.dataset.index)];
         if(native){proxy.closest('td')?.classList.toggle('cn5-inactive',native.inactive);
           if(document.activeElement!==proxy&&proxy.value!==native.input.value)proxy.value=native.input.value;}
       });
       return;
     }
     lastSource=signature;lastInputs=refs;
     const head=document.createElement('thead'),hr=document.createElement('tr');
     const blank=document.createElement('th');blank.scope='col';blank.textContent='ρ';hr.append(blank);
     effects.forEach(e=>{const th=document.createElement('th');th.scope='col';th.textContent=e;hr.append(th);});head.append(hr);
     const body=document.createElement('tbody');
     for(let i=0;i<effects.length;i++){
       const tr=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=effects[i];tr.append(th);
       for(let j=0;j<effects.length;j++){
         const td=document.createElement('td');
         if(i===j){td.className='cn5-diagonal';td.textContent='1';}
         else if(j>i){td.className='cn5-upper';td.textContent='—';}
         else{
           const index=items.findIndex(item=>item.i===i&&item.j===j);
           if(index<0){td.className='cn5-upper';td.textContent='—';}
           else{
             const item=items[index];td.classList.toggle('cn5-inactive',item.inactive);
             const proxy=document.createElement('input');proxy.type='number';proxy.step='any';proxy.min='-1';proxy.max='1';proxy.value=item.input.value;
             proxy.dataset.correlationProxy='1';proxy.dataset.index=String(index);
             proxy.setAttribute('aria-label','Correlation of '+effects[i]+' with '+effects[j]+' in '+source);
             proxy.addEventListener('input',()=>{
               const v=Number(proxy.value),valid=proxy.value!==''&&Number.isFinite(v)&&v>=-1&&v<=1;
               proxy.setAttribute('aria-invalid',String(!valid));
               if(!valid)return;
               if(!item.input.isConnected){requestRender();return;}
               item.input.value=proxy.value;
               item.input.dispatchEvent(new Event('input',{bubbles:true}));
               item.input.dispatchEvent(new Event('change',{bubbles:true}));
             });
             td.append(proxy);
           }
         }
         tr.append(td);
       }
       body.append(tr);
     }
     matrix.replaceChildren(head,body);
   }finally{rendering=false;}
 }
 selector.addEventListener('change',()=>{
   selected=selector.value;
   if(nativeSource&&nativeSource.value!==selected){nativeSource.value=selected;nativeSource.dispatchEvent(new Event('change',{bubbles:true}));}
   lastSource='';requestRender();
 });
 // All calculator engines update their own native controls. Watch only those controls
 // to avoid a matrix-render/MutationObserver feedback loop.
 for(const id of ['corSource','correlationMatrix','corTableScroll','corrRows','correlationRows']){
   const element=$(id);if(element){
     new MutationObserver(requestRender).observe(element,{childList:true,subtree:true});
   }
 }
 new MutationObserver(setVisibility).observe(nativeView,{attributes:true,attributeFilter:['hidden']});
 root.querySelectorAll('[data-cn-step5-tab]').forEach(tab=>tab.addEventListener('click',()=>setTimeout(setVisibility,0)));
 document.addEventListener('change',event=>{
   if(event.target?.closest?.('#cnStep5')&&!event.target?.closest?.('#cnStep5MatrixUI'))requestRender();
 });
 setVisibility();requestRender();
 window.CrossNestCorrelationMatrix={refresh:requestRender};
})();
