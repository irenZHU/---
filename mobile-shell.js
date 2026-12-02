/* One shared mobile shell for the AUTOMAT and saw catalog pages. */
(() => {
 const mobile=matchMedia('(max-width:767px)');
 const toggle=document.querySelector('.menu-toggle');
 const menu=document.getElementById('mobile-shell-menu');
 const header=document.querySelector('.header');
 header.querySelectorAll('.header-tools button').forEach(button=>button.setAttribute('aria-label',button.querySelector('small')?.textContent.trim()||button.dataset.dialog));
 const inertTargets=[document.querySelector('main'),document.querySelector('footer'),document.querySelector('.quick-actions'),document.querySelector('.product-buybar')].filter(Boolean);
 let opened=false;
 function setOpen(value,returnFocus=false) {
  opened=value;
  menu.hidden=!value;
  toggle.setAttribute('aria-expanded',String(value));
  toggle.setAttribute('aria-label',value?'Закрыть меню':'Открыть меню');
  document.documentElement.classList.toggle('mobile-shell-open',value);
  inertTargets.forEach(el=>el.inert=value);
  if(returnFocus)toggle.focus();
 }
 toggle.addEventListener('click',()=>{if(mobile.matches)setOpen(!opened);});
 menu.addEventListener('click',e=>{if(e.target.closest('[data-dialog]')||e.target.closest('a:not(.mobile-menu__item_parent > a)'))setOpen(false);});
 header.querySelectorAll('.header-tools button,.header > .contact-button').forEach(el=>el.addEventListener('click',()=>{if(opened)setOpen(false);}));
 document.addEventListener('keydown',e=>{
  if(!opened)return;
  if(e.key==='Escape'){e.preventDefault();setOpen(false,true);}
  if(e.key==='Tab'){
   const focusable=[...header.querySelectorAll('a,button,input')].filter(el=>el.getClientRects().length&&!el.disabled);
   const first=focusable[0],last=focusable.at(-1);
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
 });
 const parents=[...document.querySelectorAll('.mobile-menu__item_parent,.footer__nav-item_parent')];
 parents.forEach((parent,i)=>{
  const trigger=parent.querySelector(':scope > a'),list=parent.querySelector('ul');
  list.id=`mobile-shell-group-${i}`;
  trigger.addEventListener('click',e=>{
   if(!mobile.matches)return;
   e.preventDefault();
   const expanded=trigger.getAttribute('aria-expanded')!=='true';
   trigger.setAttribute('aria-expanded',String(expanded));
   parent.classList.toggle(parent.classList.contains('mobile-menu__item_parent')?'active':'is-expanded',expanded);
  });
  trigger.addEventListener('keydown',e=>{if(mobile.matches&&e.key===' '){e.preventDefault();trigger.click();}});
 });
 function updateMode(){
  setOpen(false);
  toggle.setAttribute('aria-controls',mobile.matches?'mobile-shell-menu':'navigation');
  parents.forEach(parent=>{
   const trigger=parent.querySelector(':scope > a'),list=parent.querySelector('ul');
   parent.classList.remove('active','is-expanded');
   if(mobile.matches){trigger.setAttribute('role','button');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls',list.id);}
   else ['role','aria-expanded','aria-controls'].forEach(a=>trigger.removeAttribute(a));
  });
 }
 mobile.addEventListener('change',updateMode);updateMode();
})();
