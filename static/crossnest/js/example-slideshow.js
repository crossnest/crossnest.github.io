/* Image-based slideshow; contents supplied by Django from static slide files. */
(function () {
  "use strict";
  const app = document.querySelector(".cn-slide-app");
  const dataNode = document.getElementById("cn-slide-data");
  if (!app || !dataNode) return;
  let slides;
  try { slides = JSON.parse(dataNode.textContent); } catch (_) { return; }
  if (!slides.length) return;
  const image = document.getElementById("cn-slide-image");
  const counter = document.getElementById("cn-slide-count");
  const prev = document.getElementById("cn-slide-prev");
  const next = document.getElementById("cn-slide-next");
  const progress = document.getElementById("cn-slide-progress-fill");
  const thumbs = document.getElementById("cn-slide-thumbnails");
  const full = document.getElementById("cn-slide-fullscreen");
  let index = Math.max(0, Math.min(slides.length-1, (Number((location.hash.match(/^#slide-(\d+)$/)||[])[1])||1)-1));
  const buttons = slides.map((slide,i)=>{
    const b=document.createElement("button");b.className="cn-slide-thumbnail";b.type="button";
    b.setAttribute("aria-label",`Go to slide ${i+1}`);
    const im=document.createElement("img");im.src=slide.src;im.loading="lazy";im.alt="";
    const txt=document.createElement("span");txt.textContent=String(i+1);
    b.append(im,txt);b.addEventListener("click",()=>go(i));thumbs.appendChild(b);return b;
  });
  function go(target){
    index = Math.max(0,Math.min(slides.length-1,target));
    image.src=slides[index].src;
    image.alt=`Slide ${index+1} of ${slides.length}`;
    counter.textContent=`Slide ${index+1} of ${slides.length}`;
    prev.disabled=index===0;next.disabled=index===slides.length-1;
    progress.style.width=((index+1)/slides.length*100)+"%";
    buttons.forEach((b,i)=>b.setAttribute("aria-current",i===index?'true':'false'));
    buttons[index].scrollIntoView({block:"nearest",inline:"nearest"});
    if(history.replaceState)history.replaceState(null,"",`#slide-${index+1}`);
  }
  prev.addEventListener("click",()=>go(index-1));next.addEventListener("click",()=>go(index+1));
  full.addEventListener("click",()=>{if(document.fullscreenElement)document.exitFullscreen();else app.requestFullscreen?.();});
  document.addEventListener("keydown",e=>{
    if(!document.getElementById("cn-slideshow"))return;
    if(e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
    if(e.key==="ArrowLeft") {e.preventDefault();go(index-1);}
    if(e.key==="ArrowRight"){e.preventDefault();go(index+1);}
  });
  let touchStart=null;
  image.addEventListener("touchstart",e=>{touchStart=e.changedTouches[0].screenX;},{passive:true});
  image.addEventListener("touchend",e=>{if(touchStart===null)return;const dx=e.changedTouches[0].screenX-touchStart;touchStart=null;if(Math.abs(dx)>55)go(index+(dx<0?1:-1));},{passive:true});
  window.addEventListener("hashchange",()=>{const n=Number((location.hash.match(/^#slide-(\d+)$/)||[])[1]);if(n>0&&n<=slides.length)go(n-1);});
  go(index);
})();
