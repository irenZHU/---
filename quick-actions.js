document.querySelector('.quick-action-top')?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
});

// Stop above the footer credits instead of covering the agency link.
(() => {
  const actions = document.querySelector('.quick-actions');
  const credits = document.querySelector('.footer__bottom');
  if (!actions || !credits) return;
  let scheduled = false;
  const update = () => {
    scheduled = false;
    const topButton=actions.querySelector('.quick-action-top');
    if(topButton)topButton.hidden=window.scrollY<window.innerHeight;
    const bottom = parseFloat(getComputedStyle(actions).bottom) || 0;
    const offset = Math.min(0, credits.getBoundingClientRect().top - 20 - (window.innerHeight - bottom));
    actions.style.transform = `translateY(${offset}px)`;
  };
  const schedule = () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(document.body);
  update();
})();

// On touch screens each trigger toggles its information pill, without navigation.
(() => {
 const buttons=[...document.querySelectorAll('.quick-action-chat,.quick-action-bonus')];
 const desktop=matchMedia('(hover:hover) and (pointer:fine) and (min-width:768px)');
 const close=except=>buttons.forEach(button=>{
  if(button===except)return;
  button.classList.remove('is-expanded');button.setAttribute('aria-expanded','false');
 });
 buttons.forEach(button=>button.addEventListener('click',()=>{
  if(desktop.matches)return;
  const expanded=!button.classList.contains('is-expanded');
  close();button.classList.toggle('is-expanded',expanded);button.setAttribute('aria-expanded',String(expanded));
 }));
 document.addEventListener('click',event=>{if(!buttons.some(button=>button.contains(event.target)))close();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape')close();});
 desktop.addEventListener('change',()=>close());
})();
