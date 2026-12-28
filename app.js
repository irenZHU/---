'use strict';
const $ = (s,root=document)=>root.querySelector(s);
const $$ = (s,root=document)=>[...root.querySelectorAll(s)];
const dialog=$('#dialog'), content=$('.dialog-content');
const productModel = document.body.dataset.productModel || 'HITCOM VK-10GM';
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cart=[], compared=false;
try {cart=JSON.parse(localStorage.getItem('krom-cart')||'[]');if(!Array.isArray(cart))cart=[];compared=localStorage.getItem('krom-compare')==='true';}catch{}
const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
function updateBuybar(){
 const bar=$('.product-buybar');if(!bar || !$('[data-add]',bar))return;
 const inCart=cart.some(p=>p.name==='KROM AUTOMAT 2.0 MAX'&&p.quantity>0);
 $('[data-add]',bar).hidden=inCart;
 $('[data-dialog="cart"]',bar).hidden=!inCart;
 bar.classList.toggle('is-in-cart',inCart);
}
function save(){updateBuybar();try{localStorage.setItem('krom-cart',JSON.stringify(cart));localStorage.setItem('krom-compare',String(compared));}catch{} const count=cart.reduce((a,b)=>a+b.quantity,0);$('.cart-count').hidden=!count;$('.cart-count').textContent=count;const compareInput=$('#compare-product');if(compareInput)compareInput.checked=compared;}
save();
let toastTimer;
function toast(message){const el=$('.toast');el.textContent=message;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3500);}
function open(html,zoom=false){content.innerHTML=html;dialog.classList.toggle('zoom-dialog',zoom);if(!dialog.open)dialog.showModal();}
function openZoom(images, start=0) {
 const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
 open(`<div class="zoom-stage" tabindex="0" role="region" aria-label="Фотографии оборудования"><img alt="" draggable="false"></div><div class="zoom-navigation"><button class="gallery-step gallery-step-prev" type="button" data-zoom-step="-1" aria-label="Предыдущее фото">${arrow}</button><span class="zoom-counter" aria-live="polite"></span><button class="gallery-step" type="button" data-zoom-step="1" aria-label="Следующее фото">${arrow}</button><div class="hero-scale-controls construction-scale-controls" aria-label="Масштаб изображения"><button type="button" data-hero-scale="out" aria-label="Уменьшить">−</button><button type="button" data-hero-scale="reset" aria-label="Сбросить масштаб">100%</button><button type="button" data-hero-scale="in" aria-label="Увеличить">+</button></div></div>`,true);
 const stage=$('.zoom-stage',content), image=$('img',stage);
 let current=start, scale=1, x=0, y=0, gesture=null, pinch=null;
 const pointers=new Map();
 function paint(){
  const box=stage.getBoundingClientRect();
  const fit=Math.min(box.width/(image.naturalWidth||box.width),box.height/(image.naturalHeight||box.height));
  const limitX=Math.max(0,((image.naturalWidth||box.width)*fit*scale-box.width)/2);
  const limitY=Math.max(0,((image.naturalHeight||box.height)*fit*scale-box.height)/2);
  x=Math.max(-limitX,Math.min(limitX,x));y=Math.max(-limitY,Math.min(limitY,y));
  image.style.transform=`translate(${x}px,${y}px) scale(${scale})`;
  $('[data-hero-scale="reset"]',content).textContent=`${Math.round(scale*100)}%`;
  $('[data-hero-scale="out"]',content).disabled=scale<=1;
  $('[data-hero-scale="in"]',content).disabled=scale>=4;
  stage.classList.toggle('is-enlarged',scale>1);
 }
 function zoomTo(value,clientX,clientY){
  const next=Math.max(1,Math.min(4,value)),box=stage.getBoundingClientRect();
  const px=(clientX??box.left+box.width/2)-box.left-box.width/2;
  const py=(clientY??box.top+box.height/2)-box.top-box.height/2;
  x=px-(px-x)*next/scale;y=py-(py-y)*next/scale;scale=next;paint();
 }
 function go(index){
  current=(index+images.length)%images.length;scale=1;x=0;y=0;gesture=null;pinch=null;pointers.clear();
  image.src=images[current].src;image.alt=images[current].alt||'Фото оборудования';
  $('.zoom-counter',content).textContent=`${current+1} из ${images.length}`;paint();
 }
 $$('[data-zoom-step]',content).forEach(button=>button.addEventListener('click',()=>go(current+Number(button.dataset.zoomStep))));
 $$('[data-hero-scale]',content).forEach(button=>button.addEventListener('click',()=>zoomTo(button.dataset.heroScale==='reset'?1:scale+(button.dataset.heroScale==='in'?.5:-.5))));
 image.addEventListener('load',paint);
 stage.addEventListener('wheel',event=>{event.preventDefault();zoomTo(scale*Math.exp(-event.deltaY*.002),event.clientX,event.clientY);},{passive:false});
 stage.addEventListener('dblclick',event=>zoomTo(scale>1?1:2,event.clientX,event.clientY));
 stage.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();go(current+(event.key==='ArrowRight'?1:-1));}});
 stage.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});stage.setPointerCapture(event.pointerId);
  if(pointers.size===1)gesture={x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,panned:scale>1};
  if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),scale};gesture=null;}
 });
 stage.addEventListener('pointermove',event=>{
  if(!pointers.has(event.pointerId))return;
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(pointers.size===2&&pinch){const [a,b]=[...pointers.values()];zoomTo(pinch.scale*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,pinch.distance),(a.x+b.x)/2,(a.y+b.y)/2);}
  else if(gesture&&scale>1){x+=event.clientX-gesture.lastX;y+=event.clientY-gesture.lastY;gesture.lastX=event.clientX;gesture.lastY=event.clientY;gesture.panned=true;paint();}
 });
 stage.addEventListener('pointerup',event=>{
  pointers.delete(event.pointerId);if(pinch){pinch=null;gesture=null;return;}if(!gesture)return;
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y,panned=gesture.panned;gesture=null;
  if(!panned&&Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3)go(current+(dx<0?1:-1));
 });
 stage.addEventListener('pointercancel',()=>{gesture=null;pinch=null;pointers.clear();});
 const observer=new ResizeObserver(paint);observer.observe(stage);
 dialog.addEventListener('close',()=>observer.disconnect(),{once:true});
 go(start);requestAnimationFrame(()=>stage.focus({preventScroll:true}));
}
$('.dialog-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
const contact=`<h2>Связаться с Кром</h2><p>Специалист поможет подобрать оборудование, уточнить комплектацию, наличие и условия покупки.</p><p><a href="tel:88005005920">8 (800) 500-59-20</a><br>Пн–пт, 05:00–18:00 (МСК)</p><p><a href="mailto:sales@krom-stanki.ru?subject=KROM%20AUTOMAT%202.0%20max">sales@krom-stanki.ru</a></p>`;
function renderCart(){open(`<h2>Корзина</h2>${cart.length?`<ul>${cart.map((p,i)=>`<li><div><b>${escapeHTML(p.name)}</b><p>${p.quantity} × ${money(p.price)}</p></div><button data-remove="${i}" aria-label="Удалить ${escapeHTML(p.name)}">Удалить</button></li>`).join('')}</ul><p><b>Итого: ${money(cart.reduce((a,p)=>a+p.quantity*p.price,0))}</b></p><p>Для оформления заказа свяжитесь с менеджером. Корзина сохранена в этом браузере.</p><a class="button" href="mailto:sales@krom-stanki.ru?subject=Заказ%20оборудования&body=${encodeURIComponent(cart.map(p=>`${p.name} — ${p.quantity} шт.`).join('\n'))}">Написать менеджеру</a>`:'<p>В корзине пока нет товаров.</p>'}`);}
function show(type){
 if(type==='cart'){renderCart();return;}
 if(type==='contact'){open(contact);return;}
 if(type==='supply'){open('<h2>Уточнить поставку VK-10GM</h2><p>Компрессора сейчас нет в наличии. Свяжитесь с менеджером КРОМ, чтобы уточнить срок поставки, комплектацию и актуальную цену.</p><p><a href="tel:88005005920">8 (800) 500-59-20</a><br>Пн–пт, 05:00–18:00 (МСК)</p><a class="button" href="mailto:sales@krom-stanki.ru?subject=Поставка%20HITCOM%20VK-10GM">Написать менеджеру</a>');return;}
 if(type==='product-delivery'){open('<h2>Оплата и доставка VK-10GM</h2><p>Срок поставки, способы оплаты и стоимость доставки в ваш город уточните у менеджера КРОМ.</p><p>Ресивер, осушитель, фильтрация и монтажные элементы подбираются отдельно.</p><a class="button" href="tel:88005005920">8 (800) 500-59-20</a>');return;}

 if(type==='finance'){open(`<h2>Рассрочка и кредитование</h2><p>Вы можете оформить покупку в рассрочку/кредит онлайн или воспользоваться предложениями лизинговых компаний.</p><p>Подробные условия и расчёт платежей уточняйте у менеджера.</p><p><a href="tel:88005005920">8 (800) 500-59-20</a></p>`);return;}
 if(type==='compare'){open(`<h2>Сравнение</h2>${compared?'<p><b>KROM AUTOMAT 2.0 max</b></p><p>Станок добавлен в сравнение. Для сравнения с другой моделью потребуется каталог.</p><button class="button" data-uncompare>Убрать из сравнения</button>':'<p>Отметьте «Сравнить» в карточке станка, чтобы сохранить его в списке.</p>'}`);return;}
 if(type==='video'){open('<h2>Обзор HITCOM VK-10GM</h2><div class="equipment-video-player"><iframe src="https://dzen.ru/embed/ozEY46cwJAAA?from_block=partner&amp;from=zen&amp;mute=0&amp;autoplay=0&amp;tv=0" title="Обзор HITCOM VK-10GM" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe></div><p><a href="https://dzen.ru/video/watch/6a1d59dc0ef69d1ad5e5c8a6" target="_blank" rel="noopener">Смотреть на Дзен</a></p>');return;}
 if(type==='bonus'){open('<h2>Как работает кэшбек?</h2>'+$('#bonus-tooltip p').outerHTML);return;}
 if(type==='search'){open('<h2>Поиск по странице</h2><form id="search-form"><label for="search-input">Название раздела или характеристика</label><input id="search-input" type="search" required placeholder="Например, характеристики"><button class="button">Найти</button><p role="status" id="search-status"></p></form>');return;}
 if(type==='account'){open('<h2>Личный кабинет</h2><p>Вход в личный кабинет будет доступен после подключения страницы к сайту Кром.</p><p>По вопросам заказа: <a href="tel:88005005920">8 (800) 500-59-20</a>.</p>');return;}
 if(type==='privacy'||type==='consent'){open('<h2>'+ (type==='privacy'?'Политика конфиденциальности':'Согласие на обработку персональных данных')+'</h2><p>Текст документа в макете отсутствует. Актуальную редакцию можно запросить по адресу <a href="mailto:sales@krom-stanki.ru">sales@krom-stanki.ru</a>.</p>');}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-dialog]');if(b)show(b.dataset.dialog);
 const add=e.target.closest('[data-add]');if(add){const name=add.dataset.add,p=cart.find(p=>p.name===name);if(p)p.quantity++;else cart.push({name,price:Number(add.dataset.price),quantity:1});save();toast(name+' — добавлен в корзину');}
 const remove=e.target.closest('[data-remove]');if(remove){cart.splice(Number(remove.dataset.remove),1);save();renderCart();}
 if(e.target.closest('[data-uncompare]')){compared=false;save();show('compare');}
 const social=e.target.closest('[data-social]');if(social)open(`<h2>${escapeHTML(social.dataset.social)}</h2><p>Ссылка на страницу Кром в этой соцсети не указана в исходном макете.</p><a href="mailto:sales@krom-stanki.ru">Запросить ссылку у Кром</a>`);
 const info=e.target.closest('[data-product-info]');if(info)open(`<h2>${escapeHTML(info.dataset.productInfo)}</h2><p>Уточните характеристики, наличие и совместимость у специалиста.</p><a href="tel:88005005920">8 (800) 500-59-20</a>`);
 const photo=e.target.closest('[data-dialog="photo"]');if(photo)open(`<img src="${photo.dataset.photo}" alt="Фото станка из отзыва">`,true);
});
$('#compare-product')?.addEventListener('change',e=>{compared=e.target.checked;save();toast(compared?'Станок добавлен в сравнение':'Станок убран из сравнения');});
$('.menu-toggle').addEventListener('click',e=>{if(matchMedia('(max-width:767px)').matches)return;const state=e.currentTarget.getAttribute('aria-expanded')!=='true';e.currentTarget.setAttribute('aria-expanded',state);$('#navigation').classList.toggle('is-open',state);});
$$('#navigation a').forEach(a=>a.addEventListener('click',()=>{$('#navigation').classList.remove('is-open');$('.menu-toggle').setAttribute('aria-expanded','false');}));
const gallery=$('.main-product-image');
const gallerySources=$$('[data-gallery]').map(button => button.dataset.fullSrc || $('img', button).getAttribute('src'));
$$('[data-gallery]').forEach(b=>b.addEventListener('click',()=>{const i=Number(b.dataset.gallery);$$('[data-gallery]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});gallery.src=gallerySources[i];gallery.alt=$('img',b).alt;}));
$$('[data-gallery-step]').forEach(button => button.addEventListener('click', () => {
 const current = Number($('.thumbnail.active').dataset.gallery);
 const next = (current + Number(button.dataset.galleryStep) + gallerySources.length) % gallerySources.length;
 const thumb = $(`[data-gallery="${next}"]`);
 thumb.click();
 const strip = $('.thumbnails');
 const thumbBox = thumb.getBoundingClientRect(), stripBox = strip.getBoundingClientRect();
 strip.scrollBy({left: thumbBox.left - stripBox.left - (strip.clientWidth - thumbBox.width) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
}));
const mainZoomButton=$('.zoom-button');
let mainGalleryGesture=null, suppressMainZoomUntil=0;
mainZoomButton.addEventListener('pointerdown',event=>{
 if(event.pointerType==='mouse'&&event.button!==0)return;
 suppressMainZoomUntil=0;
 mainGalleryGesture={x:event.clientX,y:event.clientY,id:event.pointerId};
 mainZoomButton.setPointerCapture(event.pointerId);
 mainZoomButton.classList.add('is-dragging');
});
mainZoomButton.addEventListener('dragstart',event=>event.preventDefault());
mainZoomButton.addEventListener('pointerup',event=>{
 mainZoomButton.classList.remove('is-dragging');
 if(!mainGalleryGesture||mainGalleryGesture.id!==event.pointerId)return;
 const dx=event.clientX-mainGalleryGesture.x,dy=event.clientY-mainGalleryGesture.y;
 mainGalleryGesture=null;
 if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy)*1.3)return;
 suppressMainZoomUntil=Date.now()+500;
 $(`[data-gallery-step="${dx<0?1:-1}"]`).click();
});
mainZoomButton.addEventListener('pointercancel',()=>{mainGalleryGesture=null;mainZoomButton.classList.remove('is-dragging');});
$('.hero-zoom-control').addEventListener('click',()=>{
 openZoom(gallerySources.map((src,i)=>({src,alt:$(`[data-gallery="${i}"] img`).alt})),Number($('.thumbnail.active').dataset.gallery));
});
mainZoomButton.addEventListener('click',()=>{
 if(!matchMedia('(max-width:767px)').matches||Date.now()<suppressMainZoomUntil)return;
 openZoom(gallerySources.map((src,i)=>({src,alt:$(`[data-gallery="${i}"] img`).alt})),Number($('.thumbnail.active').dataset.gallery));
});
function activateTab(buttons,index){buttons.forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;});}
$$('.preparation-steps > li').forEach(card => {
 const button = $('.preparation-toggle', card);
 const title = $('h3', card).textContent;
 const summary = $('.preparation-summary', card);
 const detail = $('.preparation-detail', card);
 let pinned = false;
 let hovered = false;

 function render() {
  const expanded = pinned || hovered;
  button.setAttribute('aria-expanded', String(expanded));
  button.setAttribute('aria-label', `${pinned ? 'Свернуть требования' : 'Посмотреть требования'}: ${title}`);
  card.classList.toggle('is-showing-details', expanded);
  summary.hidden = expanded;
  detail.hidden = !expanded;
 }

 card.addEventListener('pointerenter', event => {
  if (event.pointerType !== 'mouse' || !matchMedia('(hover:hover)').matches) return;
  hovered = true;
  render();
 });
 card.addEventListener('pointerleave', () => {
  hovered = false;
  render();
 });
 card.addEventListener('click', event => {
  if (!event.target.closest('button, a') && !getSelection()?.toString()) button.click();
 });
 button.addEventListener('click', () => {
  pinned = !pinned;
  if (!pinned) hovered = false;
  render();
 });
});
const preparationSection = $('#preparation');
if (preparationSection) {
 const track = $('.preparation-steps', preparationSection);
 let measuredWidth = -1;
 function alignPreparation(force = false) {
  const width = track.getBoundingClientRect().width;
  if (!force && Math.abs(width - measuredWidth) < .5) return;
  measuredWidth = width;
  preparationSection.style.setProperty('--preparation-description-height', '0px');
  const height = Math.max(...$$('.preparation-steps > li > p', preparationSection).map(p => p.getBoundingClientRect().height));
  preparationSection.style.setProperty('--preparation-description-height', `${height}px`);
  const card = track.firstElementChild;
  preparationSection.style.setProperty('--preparation-heading-height', `${card.getBoundingClientRect().height + parseFloat(getComputedStyle(track).paddingTop)}px`);
 }
 new ResizeObserver(() => alignPreparation()).observe(track);
 document.fonts.ready.then(() => alignPreparation(true));
 alignPreparation(true);
}
$$('[data-related]').forEach(button => button.addEventListener('click', () => {
 const index = Number(button.dataset.related);
 const section=button.closest('.client-related');
 activateTab($$('[data-related]',section), index);
 $$('[data-client-panel]',section).forEach((panel, i) => panel.hidden = i !== index);
 updateClientSlider(section);

}));
function loadProductSet(key) {
 try { const value = JSON.parse(localStorage.getItem(key) || '[]'); return new Set(Array.isArray(value) ? value : []); } catch { return new Set(); }
}
const clientFavorites = loadProductSet('krom-favorite-products');
const clientCompared = loadProductSet('krom-compare-products');
function saveProductSet(key, set) { try { localStorage.setItem(key, JSON.stringify([...set])); } catch {} }
$$('[data-favorite]').forEach(button => {
 button.setAttribute('aria-pressed', String(clientFavorites.has(button.dataset.favorite)));
 button.addEventListener('click', () => {
  const key = button.dataset.favorite;
  clientFavorites.has(key) ? clientFavorites.delete(key) : clientFavorites.add(key);
  button.setAttribute('aria-pressed', String(clientFavorites.has(key)));
  saveProductSet('krom-favorite-products', clientFavorites);
  toast(clientFavorites.has(key) ? 'Товар добавлен в избранное' : 'Товар убран из избранного');
 });
});
$$('[data-client-compare]').forEach(input => {
 input.checked = clientCompared.has(input.dataset.clientCompare);
 input.addEventListener('change', () => {
  input.checked ? clientCompared.add(input.dataset.clientCompare) : clientCompared.delete(input.dataset.clientCompare);
  saveProductSet('krom-compare-products', clientCompared);
  toast(input.checked ? 'Товар сохранён для сравнения' : 'Товар убран из сравнения');
 });
});
$$('[role=tablist]').forEach(list=>list.addEventListener('keydown',e=>{const tabs=$$('[role=tab]',list),i=tabs.indexOf(document.activeElement);if(i<0)return;let next;if(e.key==='ArrowRight')next=(i+1)%tabs.length;if(e.key==='ArrowLeft')next=(i-1+tabs.length)%tabs.length;if(e.key==='Home')next=0;if(e.key==='End')next=tabs.length-1;if(next!==undefined){e.preventDefault();tabs[next].click();tabs[next].focus();}}));
$$('[data-slide]').forEach(b=>b.addEventListener('click',()=>{const list=$(`[data-carousel="${b.dataset.slide}"]`);if(list.hidden)return;const dir=Number(b.dataset.direction);if(list.scrollWidth>list.clientWidth+1){list.scrollBy({left:dir*(list.firstElementChild.clientWidth+20),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}else{if(dir>0)list.append(list.firstElementChild);else list.prepend(list.lastElementChild);}}));
document.addEventListener('submit',e=>{if(e.target.id!=='search-form')return;e.preventDefault();const term=$('#search-input').value.trim().toLocaleLowerCase('ru');const match=$$('main h1, main h2, main h3, main dt').find(el=>el.textContent.toLocaleLowerCase('ru').includes(term));if(match){dialog.close();match.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});match.tabIndex=-1;match.focus({preventScroll:true});}else $('#search-status').textContent='На странице ничего не найдено. Попробуйте другое слово.';});

const stickyHeader = $('.header');
function updateHeaderSurface() {
  stickyHeader.classList.toggle('is-scrolled', window.scrollY > 8);
}
window.addEventListener('scroll', updateHeaderSurface, { passive: true });
window.addEventListener('pageshow', updateHeaderSurface);
updateHeaderSurface();

const productSectionLinks = $$('.product-section-nav a[href^="#"]');
const sectionNavigation = $('.product-section-nav');
const sectionNavigationSlot=document.createElement('div');
sectionNavigationSlot.className='product-section-nav-slot';
sectionNavigation.before(sectionNavigationSlot);
sectionNavigationSlot.append(sectionNavigation);
const productSections = productSectionLinks.map(link => ({ link, section: document.getElementById(link.hash.slice(1)) })).filter(item => item.section);
let activeProductSectionLink = null;
let sectionNavigationFrame = 0;
function updateProductSectionLink() {
  // Track the section underneath the sticky header and navigation, without changing the URL.
  const mobile = matchMedia('(max-width: 767px)').matches;
  const navigationHeight = mobile ? sectionNavigation.getBoundingClientRect().height : 0;
  const readingLine = stickyHeader.getBoundingClientRect().height + navigationHeight + 24;
  let current = productSections[0];
  for (const item of [...productSections].sort((a,b)=>a.section.getBoundingClientRect().top-b.section.getBoundingClientRect().top)) {
    if (item.section.getBoundingClientRect().top <= readingLine) current = item;
    else break;
  }
  if (!current || activeProductSectionLink === current.link) return;
  activeProductSectionLink = current.link;
  productSectionLinks.forEach(link => {
    if (link === current.link) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  if (mobile) {
    if (!window.mobileTabNavigationPending) window.alignMobileTab(current.link, 'instant');
    return;
  }
  // Reveal the active tab in the horizontal strip without scrolling the page.
  const navRect = sectionNavigation.getBoundingClientRect();
  const linkRect = current.link.getBoundingClientRect();
  if (linkRect.left < navRect.left || linkRect.right > navRect.right) {
    sectionNavigation.scrollTo({ left: sectionNavigation.scrollLeft + linkRect.left - navRect.left - (navRect.width - linkRect.width) / 2, behavior: 'instant' });
  }
}
function scheduleSectionNavigationUpdate() {
  if (sectionNavigationFrame) return;
  sectionNavigationFrame = requestAnimationFrame(() => {
    sectionNavigationFrame = 0;
    updateSectionNavigationSurface();
    updateProductSectionLink();
  });
}
function measureStickyNavigation() {
  document.documentElement.style.setProperty('--header-height', `${stickyHeader.getBoundingClientRect().height}px`);
  document.documentElement.style.setProperty('--section-tabs-height', `${sectionNavigation.getBoundingClientRect().height}px`);
  scheduleSectionNavigationUpdate();
}
function updateSectionNavigationSurface() {
  const docked = matchMedia('(min-width: 768px)').matches && window.scrollY > 8;
  sectionNavigation.classList.toggle('is-stuck',docked);
  document.body.classList.toggle('has-bottom-section-nav',docked);
}
window.addEventListener('scroll', scheduleSectionNavigationUpdate, { passive: true });
window.addEventListener('pageshow', scheduleSectionNavigationUpdate);
window.addEventListener('hashchange', scheduleSectionNavigationUpdate);
window.addEventListener('resize', scheduleSectionNavigationUpdate);
const stickyNavigationObserver = new ResizeObserver(measureStickyNavigation);
stickyNavigationObserver.observe(stickyHeader);
stickyNavigationObserver.observe(sectionNavigation);
const sectionContentObserver = new ResizeObserver(scheduleSectionNavigationUpdate);
sectionContentObserver.observe($('.product-content-container'));
productSections.forEach(({ section }) => sectionContentObserver.observe(section));
measureStickyNavigation();

// Inline cashback explanation: hover, keyboard focus, and touch toggle.
$$('.product-bonus').forEach(bonusGroup => {
const bonusHelp = $('.bonus-help',bonusGroup);
const bonusTooltip = $('.bonus-tooltip',bonusGroup);
if (!bonusHelp || !bonusTooltip) return;
  let bonusPinned = false;
  function setBonusOpen(isOpen) {
    bonusTooltip.hidden = !isOpen;
    bonusHelp.setAttribute('aria-expanded', String(isOpen));
  }
  bonusHelp.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'touch') setBonusOpen(true);
  });
  bonusHelp.addEventListener('focus', () => setBonusOpen(true));
  bonusHelp.addEventListener('click', () => {
    bonusPinned = !bonusPinned;
    setBonusOpen(bonusPinned);
  });
  bonusGroup.addEventListener('pointerleave', () => {
    if (!bonusPinned && document.activeElement !== bonusHelp) setBonusOpen(false);
  });
  bonusHelp.addEventListener('blur', () => {
    if (!bonusPinned) setBonusOpen(false);
  });
  document.addEventListener('click', e => {
    if (!bonusGroup.contains(e.target)) {
      bonusPinned = false;
      setBonusOpen(false);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      bonusPinned = false;
      setBonusOpen(false);
    }
  });
});

const constructionDataElement = $('#construction-data');
if (constructionDataElement) {
  const groups = JSON.parse(constructionDataElement.textContent);
  const constructionModel = constructionDataElement.closest('.construction').dataset.model || productModel;
  const tabs = $$('[data-construction-tab]');
  const panel = $('#construction-panel');
  const photo = $('.construction-photo img');
  const error = $('.construction-error');
  const tabStrip = $('.construction-tabs');
  const tabNav = $('.construction-tab-nav');
  const tabScrollButton = $('[data-tab-scroll]');
  let tabScrollDirection = 1;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function updateTabOverflow() {
    const overflow = tabStrip.scrollWidth > tabNav.clientWidth + 1;
    tabNav.classList.toggle('has-overflow', overflow);
    tabScrollButton.hidden = !overflow;
    const left = overflow && tabStrip.scrollLeft > 1;
    const right = overflow && tabStrip.scrollLeft < tabStrip.scrollWidth - tabStrip.clientWidth - 1;
    tabStrip.classList.toggle('can-scroll-left', left);
    tabStrip.classList.toggle('can-scroll-right', right);
    if (!left) tabScrollDirection = 1;
    else if (!right) tabScrollDirection = -1;
    tabScrollButton.dataset.tabScroll = String(tabScrollDirection);
    tabScrollButton.classList.toggle('gallery-step-prev', tabScrollDirection < 0);
    tabScrollButton.setAttribute('aria-label', tabScrollDirection < 0 ? 'Прокрутить табы влево' : 'Прокрутить табы вправо');
  }
  tabStrip.addEventListener('scroll', updateTabOverflow, {passive: true});
  new ResizeObserver(updateTabOverflow).observe(tabNav);
  document.fonts.ready.then(updateTabOverflow);
  tabScrollButton.addEventListener('click', () => {
    tabStrip.scrollBy({left: tabScrollDirection * tabStrip.clientWidth * .7, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
  });
  let tabDrag = null, suppressTabClick = false;
  tabStrip.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !tabNav.classList.contains('has-overflow')) return;
    suppressTabClick = false;
    tabDrag = {id: event.pointerId, x: event.clientX, scroll: tabStrip.scrollLeft, moved: false};
  });
  tabStrip.addEventListener('pointermove', event => {
    if (!tabDrag || event.pointerId !== tabDrag.id) return;
    const delta = event.clientX - tabDrag.x;
    if (!tabDrag.moved && Math.abs(delta) < 5) return;
    tabDrag.moved = true;
    tabStrip.setPointerCapture(event.pointerId);
    tabStrip.classList.add('is-dragging');
    tabStrip.scrollLeft = tabDrag.scroll - delta;
    event.preventDefault();
  });
  function finishTabDrag() {
    if (!tabDrag) return;
    suppressTabClick = tabDrag.moved;
    if (tabStrip.hasPointerCapture(tabDrag.id)) tabStrip.releasePointerCapture(tabDrag.id);
    tabDrag = null;
    tabStrip.classList.remove('is-dragging');
  }
  window.addEventListener('pointerup', finishTabDrag);
  window.addEventListener('pointercancel', finishTabDrag);
  tabStrip.addEventListener('click', event => {
    if (!suppressTabClick || event.detail === 0) return;
    suppressTabClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  updateTabOverflow();
  let groupIndex = 0, photoIndex = 0;
  function renderConstruction() {
    const group = groups[groupIndex];
    panel.dataset.photoFit = groupIndex === 0 ? 'contain' : 'cover';
    activateTab(tabs, groupIndex);
    panel.setAttribute('aria-labelledby', tabs[groupIndex].id);
    $('.construction-node-label').textContent = group.label;
    $('.construction-description h3').textContent = group.title;
    $('.construction-photo-description').textContent = group.text;
    $('.construction-position').setAttribute('aria-label', `Узел ${groupIndex + 1} из ${groups.length}`);
    $('.construction-position strong').textContent = groupIndex + 1;
    $('.construction-position span').textContent = `/ ${groups.length}`;
    $$('.construction-progress i').forEach((item, index) => item.classList.toggle('active', index === groupIndex));
    const article = $('.construction-article');
    article.hidden = !group.articleUrl;
    if (group.articleUrl) {
      article.href = group.articleUrl;
      article.setAttribute('aria-label', group.articleTitle);
    } else article.removeAttribute('href');
    const single = group.images.length === 1;
    $$('[data-construction-step]').forEach(button => button.hidden = groups.length === 1 && single);
    const counter = $('.construction-photo-count');
    counter.hidden = false;
    counter.textContent = `${photoIndex + 1} из ${group.images.length}`;
    const thumbnails = $('.construction-thumbnails');
    if (thumbnails.dataset.group !== String(groupIndex)) {
      thumbnails.innerHTML = group.images.map((src, index) => `<button class="thumbnail" data-construction-photo="${index}" aria-label="${escapeHTML(group.title)} — фото ${index + 1}" aria-pressed="false"><img src="${escapeHTML(src)}" alt="" loading="lazy"></button>`).join('');
      thumbnails.dataset.group = String(groupIndex);
      thumbnails.scrollLeft = 0;
    }
    $$('[data-construction-photo]').forEach((button, index) => {
      button.classList.toggle('active', index === photoIndex);
      button.setAttribute('aria-pressed', String(index === photoIndex));
    });
    const selected = thumbnails.querySelector('.active');
    if (selected) {
      const box = selected.getBoundingClientRect(), stripBox = thumbnails.getBoundingClientRect();
      thumbnails.scrollBy({left: box.left - stripBox.left - (thumbnails.clientWidth - box.width) / 2, behavior: 'instant'});
    }
    error.hidden = true;
    photo.hidden = false;
    photo.alt = `${constructionModel} — ${group.title}, фото ${photoIndex + 1}`;
    photo.src = group.images[photoIndex];
    const tab = tabs[groupIndex], list = $('.construction-tabs');
    const box = tab.getBoundingClientRect(), listBox = list.getBoundingClientRect();
    if (!matchMedia('(max-width:767px)').matches && (box.left < listBox.left || box.right > listBox.right)) {
      list.scrollBy({left: box.left - listBox.left - (list.clientWidth - box.width) / 2, behavior: 'instant'});
    }
  }
  tabs.forEach((tab, index) => tab.addEventListener('click', () => {
    groupIndex = index;
    photoIndex = 0;
    renderConstruction();
    const list = $('.construction-tabs'), box = tab.getBoundingClientRect(), listBox = list.getBoundingClientRect();
    if (!matchMedia('(max-width:767px)').matches) list.scrollBy({left: box.left - listBox.left - (list.clientWidth - box.width) / 2, behavior: 'instant'});
  }));
  $('.construction-thumbnails').addEventListener('click', event => {
    const button = event.target.closest('[data-construction-photo]');
    if (!button) return;
    photoIndex = Number(button.dataset.constructionPhoto);
    renderConstruction();
  });
  function stepConstruction(direction) {
    photoIndex += direction;
    if (photoIndex >= groups[groupIndex].images.length) {
      groupIndex = (groupIndex + 1) % groups.length;
      photoIndex = 0;
    } else if (photoIndex < 0) {
      groupIndex = (groupIndex - 1 + groups.length) % groups.length;
      photoIndex = groups[groupIndex].images.length - 1;
    }
    renderConstruction();
    if (matchMedia('(max-width:767px)').matches) window.alignMobileTab(tabs[groupIndex]);
  }
  $$('[data-construction-step]').forEach(button => button.addEventListener('click', () => stepConstruction(Number(button.dataset.constructionStep))));
  let suppressZoomUntil=0;
  [$('.construction-photo'),$('.construction-copy')].forEach(surface=>{
    let gesture=null;
    surface.addEventListener('pointerdown',event=>{
      if(event.pointerType!=='touch'||event.target.closest('a,.bonus-help'))return;
      gesture={x:event.clientX,y:event.clientY,id:event.pointerId};
      surface.setPointerCapture(event.pointerId);
    });
    surface.addEventListener('pointerup',event=>{
      if(!gesture||gesture.id!==event.pointerId)return;
      const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
      gesture=null;
      if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy)*1.3)return;
      suppressZoomUntil=Date.now()+500;
      stepConstruction(dx<0?1:-1);
    });
    surface.addEventListener('pointercancel',()=>gesture=null);
  });
  photo.addEventListener('load', () => { error.hidden = true; photo.hidden = false; });
  photo.addEventListener('error', () => { photo.hidden = true; error.hidden = false; });
  $('[data-construction-retry]').addEventListener('click', () => {
    error.hidden = true;
    photo.src = groups[groupIndex].images[photoIndex] + '?retry=' + Date.now();
  });
  const fullDialog=document.createElement('dialog');
  fullDialog.className='construction-fullscreen';
  fullDialog.setAttribute('aria-label','Фотографии узлов AUTOMAT 2.0 MAX');
  fullDialog.innerHTML=`<button type="button" class="construction-fullscreen-close" aria-label="Закрыть"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button><div class="construction-fullscreen-image"><img alt="" draggable="false"></div><div class="construction-fullscreen-controls"><button type="button" class="gallery-step gallery-step-prev" data-full-step="-1" aria-label="Предыдущее фото">${$('[data-construction-step="-1"]').innerHTML}</button><span aria-live="polite"></span><button type="button" class="gallery-step" data-full-step="1" aria-label="Следующее фото">${$('[data-construction-step="1"]').innerHTML}</button><div class="construction-scale-controls" aria-label="Масштаб изображения"><button type="button" data-scale="out" aria-label="Уменьшить">−</button><button type="button" data-scale="reset" aria-label="Сбросить масштаб">100%</button><button type="button" data-scale="in" aria-label="Увеличить">+</button></div></div><div class="construction-fullscreen-tabs" role="tablist" aria-label="Узлы станка">${groups.map((group,index)=>`<button type="button" role="tab" data-full-tab="${index}">${escapeHTML(group.label)}</button>`).join('')}</div>`;
  document.body.append(fullDialog);
  const fullHeader=document.createElement('div');
  fullHeader.className='construction-fullscreen-header';
  fullDialog.insertBefore(fullHeader,$('.construction-fullscreen-image',fullDialog));
  fullHeader.append($('.construction-fullscreen-tabs',fullDialog),$('.construction-fullscreen-close',fullDialog));
  const fullImage=$('.construction-fullscreen-image img',fullDialog);
  function renderFullscreen(){
    resetFullScale();
    const group=groups[groupIndex];
    fullImage.src=group.images[photoIndex];fullImage.alt=`${group.title} — фото ${photoIndex+1}`;
    $('.construction-fullscreen-controls span',fullDialog).textContent=`${photoIndex+1} из ${group.images.length}`;
    $$('[data-full-tab]',fullDialog).forEach((tab,index)=>{tab.setAttribute('aria-selected',String(index===groupIndex));tab.tabIndex=index===groupIndex?0:-1;});
    $(`[data-full-tab="${groupIndex}"]`,fullDialog).scrollIntoView({block:'nearest',inline:'nearest'});
  }
  $('.construction-fullscreen-close',fullDialog).addEventListener('click',()=>fullDialog.close());
  $$('[data-full-step]',fullDialog).forEach(button=>button.addEventListener('click',()=>{stepConstruction(Number(button.dataset.fullStep));renderFullscreen();}));
  $$('[data-full-tab]',fullDialog).forEach(tab=>tab.addEventListener('click',()=>{groupIndex=Number(tab.dataset.fullTab);photoIndex=0;renderConstruction();renderFullscreen();}));
  fullDialog.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)&&!event.target.closest('[role="tablist"]')){event.preventDefault();stepConstruction(event.key==='ArrowRight'?1:-1);renderFullscreen();}});
  const fullSurface=$('.construction-fullscreen-image',fullDialog);
  let fullScale=1, fullX=0, fullY=0, fullGesture=null, pinch=null;
  const pointers=new Map();
  function paintFullScale(){
    const box=fullSurface.getBoundingClientRect();
    const ratio=Math.min(box.width/(fullImage.naturalWidth||box.width),box.height/(fullImage.naturalHeight||box.height));
    const limitX=Math.max(0,((fullImage.naturalWidth||box.width)*ratio*fullScale-box.width)/2);
    const limitY=Math.max(0,((fullImage.naturalHeight||box.height)*ratio*fullScale-box.height)/2);
    fullX=Math.max(-limitX,Math.min(limitX,fullX));fullY=Math.max(-limitY,Math.min(limitY,fullY));
    fullImage.style.transform=`translate(${fullX}px,${fullY}px) scale(${fullScale})`;
    fullSurface.classList.toggle('is-enlarged',fullScale>1);
    $('[data-scale="reset"]',fullDialog).textContent=`${Math.round(fullScale*100)}%`;
    $('[data-scale="out"]',fullDialog).disabled=fullScale<=1;
    $('[data-scale="in"]',fullDialog).disabled=fullScale>=4;
  }
  function resetFullScale(){fullScale=1;fullX=0;fullY=0;fullGesture=null;pinch=null;pointers.clear();paintFullScale();}
  function scaleFullTo(value,x,y){
    const next=Math.max(1,Math.min(4,value));
    const box=fullSurface.getBoundingClientRect();
    const px=(x??(box.left+box.width/2))-box.left-box.width/2;
    const py=(y??(box.top+box.height/2))-box.top-box.height/2;
    fullX=px-(px-fullX)*next/fullScale;fullY=py-(py-fullY)*next/fullScale;
    fullScale=next;paintFullScale();
  }
  $$('[data-scale]',fullDialog).forEach(button=>button.addEventListener('click',()=>{
    if(button.dataset.scale==='reset')resetFullScale();
    else scaleFullTo(fullScale+(button.dataset.scale==='in'?.5:-.5));
  }));
  fullImage.addEventListener('load',paintFullScale);
  window.addEventListener('resize',()=>{if(fullDialog.open)paintFullScale();});
  fullSurface.addEventListener('wheel',event=>{event.preventDefault();scaleFullTo(fullScale*Math.exp(-event.deltaY*.002),event.clientX,event.clientY);},{passive:false});
  fullSurface.addEventListener('dblclick',event=>{scaleFullTo(fullScale>1?1:2,event.clientX,event.clientY);});
  fullSurface.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});fullSurface.setPointerCapture(event.pointerId);
    if(pointers.size===1)fullGesture={x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,panned:fullScale>1};
    if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),scale:fullScale};fullGesture=null;}
  });
  fullSurface.addEventListener('pointermove',event=>{
    if(!pointers.has(event.pointerId))return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pointers.size===2&&pinch){const [a,b]=[...pointers.values()];scaleFullTo(pinch.scale*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,pinch.distance),(a.x+b.x)/2,(a.y+b.y)/2);}
    else if(fullGesture&&fullScale>1){fullX+=event.clientX-fullGesture.lastX;fullY+=event.clientY-fullGesture.lastY;fullGesture.lastX=event.clientX;fullGesture.lastY=event.clientY;fullGesture.panned=true;paintFullScale();}
  });
  fullSurface.addEventListener('pointerup',event=>{
    pointers.delete(event.pointerId);
    if(pinch){pinch=null;fullGesture=null;return;}
    if(!fullGesture)return;
    const gesture=fullGesture;fullGesture=null;
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    if(!gesture.panned&&Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3){stepConstruction(dx<0?1:-1);renderFullscreen();}
  });
  fullSurface.addEventListener('pointercancel',()=>{pointers.clear();pinch=null;fullGesture=null;});
  function zoomConstruction() {
    if (Date.now()<suppressZoomUntil||!photo.complete||!photo.naturalWidth||photo.hidden)return;
    fullDialog.showModal();renderFullscreen();
  }
  $('.construction-photo').addEventListener('click', zoomConstruction);
  $('.construction-fullscreen-button').addEventListener('click', zoomConstruction);
}

const videoPlatforms = JSON.parse($('#video-platform-data').textContent);
const videoTabs = $$('[data-video-platform]');
const videoTopics = $$('.equipment-video-topic');
videoTabs.forEach((tab, index) => tab.addEventListener('click', () => {
  if (tab.getAttribute('aria-selected') === 'true') return;
  const platform = videoPlatforms[index];
  activateTab(videoTabs, index);
  const panel = $('#equipment-video-panel');
  panel.setAttribute('aria-labelledby', tab.id);
  videoTopics.forEach((topic, topicIndex) => { topic.dataset.active = String(topicIndex === index); });
  const player = $('.equipment-video-player', panel);
  player.replaceChildren();
  if (platform.embedUrl) {
    const frame = document.createElement('iframe');
    frame.src = platform.embedUrl;
    frame.title = `AUTOMAT 2.0 MAX — ${platform.name}`;
    frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    player.append(frame);
  } else {
    const poster = document.createElement('img');
    poster.className = 'equipment-video-poster';
    poster.src = platform.poster;
    poster.alt = `AUTOMAT 2.0 MAX — ${platform.name}`;
    player.append(poster);
    const play=document.createElement('button');
    play.type='button';play.className='equipment-video-play';play.setAttribute('aria-label','Воспроизвести видео');
    play.innerHTML='<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7Z"/></svg>';
    player.append(play);
  }
}));
$('.equipment-video-player').addEventListener('click',event=>{
 if(event.target.closest('.equipment-video-play'))toast('Видео скоро появится');
});
$$('[data-video-step]').forEach(button=>button.addEventListener('click',()=>{
 const active=videoTabs.findIndex(tab=>tab.getAttribute('aria-selected')==='true');
 const next=(active+Number(button.dataset.videoStep)+videoTabs.length)%videoTabs.length;
 videoTabs[next].click();
 const strip=$('.equipment-video-tabs');
 const tab=videoTabs[next],box=tab.getBoundingClientRect(),bounds=strip.getBoundingClientRect();
 if(box.left<bounds.left||box.right>bounds.right)strip.scrollBy({left:box.left-bounds.left,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
}));
dialog.addEventListener('close', () => $$('iframe', content).forEach(frame => frame.remove()));

const detailsTabs = $$('[data-details-tab]');
function selectDetails(index) {
  activateTab(detailsTabs, index);
  detailsTabs.forEach((tab, i) => {
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    panel.hidden = i !== index;
    panel.inert = i !== index;
  });
  if(index===1)window.collapseSpecifications?.();
}
detailsTabs.forEach((tab, index) => tab.addEventListener('click', () => selectDetails(index)));
$$('a[href="#specs"]').forEach(link => link.addEventListener('click', () => selectDetails(0)));
window.addEventListener('hashchange', () => { if (location.hash === '#specs') selectDetails(0); });

// Fit the collapsed specifications to the description; expand the remainder on demand.
(() => {
 const panel=$('#details-specifications'), description=$('#details-description');
 const list=$('.equipment-specifications-list'), more=$('.equipment-specifications-more');
 const rows=[...list.children];
 let expanded=false, visibleCount=rows.length, scheduled=0;
 function fit(){
  scheduled=0;
  const desktop=matchMedia('(min-width:768px)').matches;
  rows.forEach(row=>row.hidden=false);
  list.classList.toggle('is-expanded',expanded);
  more.hidden=false;
  more.setAttribute('aria-expanded',String(expanded));
  $('.support-link-label > span',more).textContent=expanded?'Свернуть':'Показать ещё';
  panel.style.minHeight='';
  if(expanded){more.hidden=visibleCount>=rows.length;return;}
  if(!desktop)visibleCount=Math.min(6,rows.length);
  else {
   const target=description.getBoundingClientRect().height;
   const start=list.getBoundingClientRect().top;
   const available=target-(start-panel.getBoundingClientRect().top)-more.getBoundingClientRect().height-16;
   const columns=getComputedStyle(list).gridTemplateColumns.split(' ').length;
   visibleCount=0;
   for(let i=0;i<rows.length;i+=columns){
    const group=rows.slice(i,i+columns);
    if(Math.max(...group.map(row=>row.getBoundingClientRect().bottom))-start>available)break;
    visibleCount=i+group.length;
   }
   visibleCount=Math.min(rows.length,Math.max(columns*2,visibleCount));
   panel.style.minHeight=`${target}px`;
  }
  rows.forEach((row,i)=>row.hidden=i>=visibleCount);
  more.hidden=visibleCount>=rows.length;
 }
 function schedule(){if(!scheduled)scheduled=requestAnimationFrame(fit);}
 more.addEventListener('click',()=>{expanded=!expanded;fit();});
 window.collapseSpecifications=()=>{expanded=false;fit();};
 new ResizeObserver(schedule).observe($('.equipment-description'));
 window.addEventListener('resize',schedule);
 document.fonts.ready.then(schedule);
 schedule();
})();

// Smooth exclusive FAQ: animate both the newly opened and previous answer.
(() => {
 const items=$$('.faq-rebuilt details');
 const running=new WeakMap();
 const targets=new WeakMap();
 function setExpanded(item,expanded){
  const start=item.getBoundingClientRect().height;
  running.get(item)?.cancel();
  targets.set(item,expanded);
  item.style.height='';
  item.open=true;
  const end=expanded?item.getBoundingClientRect().height:$('summary',item).getBoundingClientRect().height+1;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){item.open=expanded;return;}
  item.style.overflow='hidden';
  const animation=item.animate([{height:`${start}px`},{height:`${end}px`}],{duration:400,easing:'cubic-bezier(.22,1,.36,1)'});
  running.set(item,animation);
  animation.onfinish=()=>{item.open=expanded;item.style.overflow='';running.delete(item);};
 }
 items.forEach(item=>{
  item.removeAttribute('name');
  targets.set(item,item.open);
  $('summary',item).addEventListener('click',event=>{
   event.preventDefault();
   const expanded=!targets.get(item);
   if(expanded)items.filter(other=>other!==item&&targets.get(other)).forEach(other=>setExpanded(other,false));
   setExpanded(item,expanded);
  });
 });
})();

// Customer cards reuse the existing gallery and dialog components.
const customerData=$('#customer-reviews-data');
if(customerData){
 const reviews=JSON.parse(customerData.textContent).cards;
 $('#our-clients').addEventListener('click',event=>{
  const card=event.target.closest('[data-customer-index]');if(!card)return;
  const review=reviews[Number(card.dataset.customerIndex)],media=event.target.closest('[data-customer-media]');
  if(media){const index=Number(media.dataset.customerMedia);if(index===0){toast('Видео скоро появится');return;}openZoom(review.media.slice(1).map(src=>({src,alt:review.model})),index-1);}
  if(event.target.closest('[data-customer-open]'))open(`<h2>${escapeHTML(review.name)}</h2><p>${escapeHTML(review.region)} · ${escapeHTML(review.industry)}</p><p>${escapeHTML(review.text)}</p><p>Модель: ${escapeHTML(review.model)}</p>`);
 });
}

document.querySelector('.description-more')?.addEventListener('click', event => {
  const button = event.currentTarget;
  const expand = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(expand));
  button.querySelector('.support-link-label span').textContent = expand ? 'Свернуть' : 'Показать ещё';
  if (!expand) button.scrollIntoView({ block: 'nearest' });
});
