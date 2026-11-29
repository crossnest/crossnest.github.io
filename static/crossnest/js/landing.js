(function(){'use strict';
  const root=document.getElementById('crossnest'); if(!root)return;
  const state={fixed:2,random:2};
  const destinations={'1x1':root.getAttribute('data-link-11')||'','1x2':root.getAttribute('data-link-12')||'','1x3':root.getAttribute('data-link-13')||'','2x1':root.getAttribute('data-link-21')||'','2x2':root.getAttribute('data-link-22')||'','2x3':root.getAttribute('data-link-23')||'','3x1':root.getAttribute('data-link-31')||'','3x2':root.getAttribute('data-link-32')||'','3x3':root.getAttribute('data-link-33')||''};
  const available=new Set(['1x1','1x2','1x3','2x1','2x2','2x3','3x1','3x2','3x3']);
  function configCode(f,r){return `${f}x${r}`;}
  function selectionText(f,r){return `${f} fixed × ${r} random`;}
  function render(){
    const code=configCode(state.fixed,state.random);
    document.querySelectorAll('#crossnest .numChoice').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.count)===state[btn.dataset.kind])));
    document.getElementById('cn-selection').textContent=selectionText(state.fixed,state.random);
    document.getElementById('cn-condition-count').textContent=`${2**state.fixed} condition cells`;
    const dest=destinations[code]||'';
    const open=document.getElementById('cn-open');
    open.hidden=!dest;
    if(dest){open.href=dest;open.textContent='Open calculator';open.appendChild(document.createTextNode(' →'));}
    else{open.removeAttribute('href');}
  }
  document.querySelectorAll('#crossnest .numChoice').forEach(btn=>btn.addEventListener('click',()=>{state[btn.dataset.kind]=Number(btn.dataset.count);render();}));
  render();
  window.__crossnestLanding={getState:()=>({...state}),setState:(f,r)=>{if(![1,2,3].includes(f)||![1,2,3].includes(r))return;state.fixed=f;state.random=r;render();}};
})();
