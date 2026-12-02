/* All mobile tab strips use the same leading-edge alignment. */
'use strict';
(() => {
 const mobile=matchMedia('(max-width:767px)');
 let unlock;
 function align(tab, behavior) {
  if (!mobile.matches) return;
  const strip=tab.closest('[role="tablist"],.product-section-nav');
  if (!strip) return;
  const last=strip.lastElementChild;
  strip.style.setProperty('--last-tab-width',`${last.getBoundingClientRect().width}px`);
  const left=strip.scrollLeft+tab.getBoundingClientRect().left-strip.getBoundingClientRect().left-parseFloat(getComputedStyle(strip).paddingLeft);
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
