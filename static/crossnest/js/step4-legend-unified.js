/* CrossNest Step 4: common colored legend on all nine calculator pages. */
(function(){'use strict';
 const root=document.querySelector('.cn-step4');if(!root)return;
 const legend=root.querySelector('#cnStep4Legend');if(!legend)return;
 const native=root.querySelector('#legendB,#cn33GraphLegend,#graphLegend');
 if(!native)return;
 const colors=['#2a75c6','#cf8342'];
 let prev='';
 function update(){
   const labels=[...native.querySelectorAll('span')].map(el=>el.textContent.trim()).filter(Boolean);
   const active=[...root.querySelectorAll('[data-chart]')].find(el=>el.classList.contains('active')||el.getAttribute('aria-selected')==='true');
   const mode=active?.dataset.chart||'line';
   const signature=mode+'|'+labels.join('|');if(signature===prev)return;prev=signature;
   legend.replaceChildren();
   if(labels.length<2){legend.hidden=true;return;}
   legend.hidden=false;legend.dataset.chartStyle=mode;
   labels.slice(0,2).forEach((label,i)=>{
     const item=document.createElement('span');item.className='cn4-series-item';
     const swatch=document.createElement('i');swatch.className='cn4-series-swatch';swatch.style.setProperty('--cn4-series-color',colors[i]);swatch.setAttribute('aria-hidden','true');
     const text=document.createElement('span');text.textContent=label;
     item.append(swatch,text);legend.append(item);
   });
 }
 let waiting=false;
 function requestUpdate(){if(waiting)return;waiting=true;setTimeout(()=>{waiting=false;update();},0);}
 new MutationObserver(requestUpdate).observe(native,{childList:true,subtree:true,characterData:true});
 root.addEventListener('click',event=>{if(event.target.closest('[data-chart]'))setTimeout(requestUpdate,0);});
 root.addEventListener('input',requestUpdate);
 update();setTimeout(update,0);
 window.CrossNestStep4Legend={refresh:requestUpdate};
})();
