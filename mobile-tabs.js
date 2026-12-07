/* All mobile tab strips use the same leading-edge alignment. */
'use strict';
(() => {
 const mobile=matchMedia('(max-width:767px)');
 let unlock;
 function align(tab, behavior) {
  if (!mobile.matches) return;
  const strip=tab.closest('[role="tablist"],.product-section-nav');
  if (!strip) return;
  const first = strip.firstElementChild.getBoundingClientRect();
  const last = strip.lastElementChild.getBoundingClientRect();
  const inset = parseFloat(getComputedStyle(strip).paddingLeft);
  if (strip.classList.contains('product-section-nav')) {
   const viewport = strip.getBoundingClientRect();
   const target = tab.getBoundingClientRect();
   const delta = target.left < viewport.left + inset
    ? target.left - viewport.left - inset
    : Math.max(0, target.right - viewport.right + inset);
   if (delta) strip.scrollBy({left: delta, behavior: behavior || 'instant'});
   return;
  }
  if (last.right - first.left + 2 * inset <= strip.clientWidth + 1) {
   strip.style.removeProperty('--last-tab-width');
   strip.scrollTo({left: 0, behavior: 'instant'});
   return;
  }
  strip.style.setProperty('--last-tab-width', `${last.width}px`);
  const left = strip.scrollLeft + tab.getBoundingClientRect().left - strip.getBoundingClientRect().left - inset;
  strip.scrollTo({left,behavior:behavior || (matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth')});
 }
 window.alignMobileTab=align;
 document.addEventListener('click',event=>{
  const tab=event.target.closest('[role="tablist"] > button,.product-section-nav > a');
  if (!tab || !mobile.matches || event.defaultPrevented) return;
  if (tab.closest('.product-section-nav')) {
   window.mobileTabNavigationPending=true;
   clearTimeout(unlock);
   unlock=setTimeout(()=>window.mobileTabNavigationPending=false,1400);
  }
  align(tab);
 });
})();
