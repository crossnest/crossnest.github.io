/* CrossNest v0.1: accessible, nonintrusive calculator navigation. */
(function(){
  'use strict';
  const menu=document.getElementById('cn-calculator-menu');
  if(!menu)return;
  for(const link of menu.querySelectorAll('.cn-nav-menu-grid a')){
    if(link.getAttribute('href')===window.location.pathname)link.setAttribute('aria-current','page');
  }
  document.addEventListener('click',event=>{if(menu.open&&!menu.contains(event.target))menu.open=false;});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary')?.focus();}});
})();
