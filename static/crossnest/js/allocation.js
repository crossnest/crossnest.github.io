/* Shared allocation synchronization for every CrossNest fixed × random page. */
(function(w){'use strict';
const isRep=operation=>operation==='replicate'||operation==='replicate-cb'||operation==='repcb';
const isCB=operation=>operation==='cb'||operation==='replicate-cb'||operation==='repcb';
function sync(root, settings){
 if(!root)throw Error('CrossNest allocation include missing');
 const mode=settings.operation==='repcb'?'replicate-cb':settings.operation;
 const eligible=Boolean(settings.eligible);
 const symbol=settings.symbol||'P';
 const displayCodes={complete:symbol,replicate:`R(${symbol})`,cb:`Rotation(${symbol})`,'replicate-cb':`R(Rotation(${symbol}))`};
 const note= isCB(mode)?'Rotated treatment assignments are distributed across eligible random-unit combinations.' : isRep(mode)?'Independent repetitions use new random-unit samples in each block.' : 'All eligible random-unit combinations are included.';
 root.querySelectorAll('input[name="operation"]').forEach(input=>{
   const blocked=isCB(input.value)&&!eligible;
   input.disabled=blocked;
   input.checked=mode===input.value;
   input.closest('label').title=blocked?(settings.disabledReason||'Rotation is unavailable for the selected N/C allocation.') : '';
   const code=input.closest('label').querySelector('.cn-alloc-code');if(code)code.textContent=displayCodes[input.value];
 });
 const rep=root.querySelector('#cnAllocationRepBox'); rep.hidden=!isRep(mode);
 const cb=root.querySelector('#cnAllocationSchemeBox'); cb.hidden=!(settings.showScheme&&isCB(mode));
 const count=root.querySelector('#replicationCount');
 const limit=Math.max(2,Number(settings.maxBlocks)||1000);
 count.max=String(limit);
 // Do not clobber a partially entered number while the input has focus.
 if(document.activeElement!==count&&Number.isFinite(Number(settings.blocks))){count.value=String(Math.max(2,Math.min(limit,Math.round(Number(settings.blocks)))));}
 root.querySelector('#cnAllocationNote').textContent=note;
}
w.CrossNestAllocation={sync,isRep,isCB};
})(window);
