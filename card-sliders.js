'use strict';
(() => {
 const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
// Local, accessible carousels for the imported client sections.
const clientSliders = $$('[data-client-slider]');
const clientMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
const clientSlideStep = track => track.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap);
function activeClientTrack(section) {
 return $('.client-slider,[data-card-track]', $('[data-client-panel]:not([hidden])', section) || section);
}
function updateClientSlider(section) {
 if(section.refreshPreparationSlider){section.refreshPreparationSlider();return;}
 const track = activeClientTrack(section);
 if (!track?.firstElementChild) return;
 const step = clientSlideStep(track);
 const max = Math.max(0, track.scrollWidth - track.clientWidth);
 const pages = Math.ceil(max / step) + 1;
 const page = max > 0 && track.scrollLeft >= max - 2 ? pages - 1 : Math.min(pages - 1, Math.round(track.scrollLeft / step));
 const previous=$('[data-client-step="-1"]',section), next=$('[data-client-step="1"]',section);
 if(previous) previous.disabled=track.scrollLeft<=1;
 if(next) next.disabled=track.scrollLeft>=max-1;
 const pagination = track.nextElementSibling;
 if (!pagination?.classList.contains('client-pagination')) return;
 if (pagination.children.length !== pages) {
  pagination.replaceChildren(...Array.from({length: pages}, (_, i) => {
   const button = document.createElement('button');
   button.type = 'button'; button.setAttribute('aria-label', 'Слайд ' + (i + 1));
   button.addEventListener('click', () => track.scrollTo({left: Math.min(i * clientSlideStep(track), track.scrollWidth - track.clientWidth), behavior: clientMotion()}));
   return button;
  }));
 }
 pagination.hidden = pages <= 1;
 [...pagination.children].forEach((button, i) => button.setAttribute('aria-current', String(i === page)));
}
function setupPreparationSlider(section){
 const track=$('.preparation-steps,.customer-track',section), cards=[...track.children], pagination=$('.client-pagination',section);
 let index=0, lastWide=null;
 const isWide=()=>matchMedia('(min-width:1200px)').matches;
 function mark(){[...pagination.children].forEach((dot,i)=>dot.setAttribute('aria-current',String(i===index)));}
 function go(next){
  index=(next+cards.length)%cards.length;
  if(isWide()){
   track.append(...cards.slice(index),...cards.slice(0,index));track.scrollLeft=0;
  }else track.scrollTo({left:Math.min(index*clientSlideStep(track),track.scrollWidth-track.clientWidth),behavior:clientMotion()});
  mark();
 }
 pagination.replaceChildren(...cards.map((card,i)=>{const dot=document.createElement('button');dot.type='button';dot.setAttribute('aria-label',`Карточка ${i+1}: ${$('h3',card).textContent}`);dot.addEventListener('click',()=>go(i));return dot;}));
 pagination.hidden=false;
 $$('[data-client-step]',section).forEach(button=>{button.disabled=false;button.addEventListener('click',()=>go(index+Number(button.dataset.clientStep)));});
 track.addEventListener('scroll',()=>{if(isWide())return;const max=track.scrollWidth-track.clientWidth;index=track.scrollLeft>=max-2?cards.length-1:Math.min(cards.length-1,Math.round(track.scrollLeft/clientSlideStep(track)));mark();},{passive:true});
 track.addEventListener('keydown',event=>{if(event.target!==track||!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();go(index+(event.key==='ArrowRight'?1:-1));});
 section.refreshPreparationSlider=()=>{
  const wide=isWide();
  if(wide!==lastWide){lastWide=wide;if(!wide)track.append(...cards);go(index);}
  pagination.hidden=false;mark();
 };
 new ResizeObserver(section.refreshPreparationSlider).observe(section);section.refreshPreparationSlider();
}
clientSliders.forEach(section => {
 if(['preparation','our-clients'].includes(section.id)){setupPreparationSlider(section);return;}
 $$('[data-client-step]', section).forEach(button => button.addEventListener('click', () => {
  const track = activeClientTrack(section);
  track.scrollBy({left: Number(button.dataset.clientStep) * clientSlideStep(track), behavior: clientMotion()});
 }));
 $$('.client-slider,[data-card-track]', section).forEach(track => track.addEventListener('scroll', () => updateClientSlider(section), {passive: true}));
 new ResizeObserver(() => updateClientSlider(section)).observe(section);
 updateClientSlider(section);
});
window.updateClientSlider=updateClientSlider;
window.clientMotion=clientMotion;
})();
