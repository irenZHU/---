'use strict';
// Shared equipment header controls and the same local cart used by the product/catalog pages.
const dialog=document.querySelector('#dialog'), content=dialog.querySelector('.dialog-content');
const contact=`<h2>Связаться с Кром</h2><p>Специалист поможет подобрать пилы, уточнить наличие и условия покупки.</p><p><a href="tel:88005005920">8 (800) 500-59-20</a><br>Пн–пт, 05:00–18:00 (МСК)</p><p><a href="mailto:sales@krom-stanki.ru?subject=Подбор%20комплекта%20пил">sales@krom-stanki.ru</a></p>`;
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const formatPrice=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
function open(html){content.innerHTML=html;if(!dialog.open)dialog.showModal();}
document.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
let cart=[];
function loadCart(){try{const value=JSON.parse(localStorage.getItem('krom-cart')||'[]');cart=Array.isArray(value)?value.filter(p=>p&&typeof p.name==='string'&&Number.isFinite(p.price)&&Number.isInteger(p.quantity)&&p.quantity>0):[];}catch{cart=[];}}
function refreshBadge(){const count=cart.reduce((sum,p)=>sum+p.quantity,0),badge=document.querySelector('.cart-count');badge.hidden=!count;badge.textContent=count;}
function cartChanged(){refreshBadge();window.dispatchEvent(new Event('krom-cart-changed'));}
function saveCart(){try{localStorage.setItem('krom-cart',JSON.stringify(cart));}catch{}cartChanged();}
function hasItems(items){return items.length>0&&items.every(p=>cart.some(item=>item.name===p.title&&item.quantity>0));}
function showCart(){
 const total=cart.reduce((sum,p)=>sum+p.price*p.quantity,0);
 const details=cart.map(p=>p.name+' — '+p.quantity+' шт. — '+formatPrice(p.price*p.quantity)).join('\n');
 const orderUrl='mailto:sales@krom-stanki.ru?subject='+encodeURIComponent('Заказ пил КРОМ')+'&body='+encodeURIComponent(details+'\nИтого: '+formatPrice(total));
 open('<h2>Корзина</h2>'+(cart.length?cart.map((p,i)=>'<div class="promo-cart-row"><p><strong>'+escapeText(p.name)+'</strong><br>'+p.quantity+' шт. · '+formatPrice(p.price*p.quantity)+'</p><button type="button" class="text-link" data-cart-remove="'+i+'">Убрать</button></div>').join('')+'<p><strong>Итого: '+formatPrice(total)+'</strong></p><a class="button" href="'+escapeText(orderUrl)+'">Уточнить заказ у менеджера</a>':'<p>В корзине пока нет товаров.</p><a class="button" href="saws.html">Выбрать пилы</a>'));
}
loadCart();refreshBadge();
window.KromPromo={
 hasItems,
 addProducts(items){
  loadCart();
  if(items.some(p=>(cart.find(item=>item.name===p.title)?.quantity||0)+1>p.stock))return {ok:false};
  items.forEach(p=>{const existing=cart.find(item=>item.name===p.title);if(existing)existing.quantity++;else cart.push({name:p.title,price:p.price,quantity:1});});
  saveCart();return {ok:true};
 },
 viewCart:showCart
};
const { products } = JSON.parse(document.querySelector('#picker-data').textContent);
const toast = document.querySelector('.toast');
let toastTimer;
function showPromoToast(message) {
 toast.textContent = message;
 toast.hidden = false;
 clearTimeout(toastTimer);
 toastTimer = setTimeout(() => { toast.hidden = true; }, 3500);
}

const seriesShowcase = document.querySelector('.saw-series');
if (seriesShowcase) {
 function loadSelection(key) {
  try {
   const entries = JSON.parse(localStorage.getItem(key) || '[]');
   return new Set(Array.isArray(entries) ? entries : []);
  } catch {
   return new Set();
  }
 }

 function updateSelection(key, product, selected) {
  const entries = loadSelection(key);
  if (selected) entries.add(product);
  else entries.delete(product);
  try { localStorage.setItem(key, JSON.stringify([...entries])); } catch {}
 }

 const favoriteKey = 'krom-favorite-products';
 const compareKey = 'krom-compare-products';
 for (const button of seriesShowcase.querySelectorAll('[data-favorite]')) {
  button.setAttribute('aria-pressed', String(loadSelection(favoriteKey).has(button.dataset.favorite)));
  button.addEventListener('click', () => {
   const selected = button.getAttribute('aria-pressed') !== 'true';
   updateSelection(favoriteKey, button.dataset.favorite, selected);
   button.setAttribute('aria-pressed', String(selected));
   showPromoToast(selected ? 'Товар добавлен в избранное' : 'Товар убран из избранного');
  });
 }
 for (const input of seriesShowcase.querySelectorAll('[data-client-compare]')) {
  input.checked = loadSelection(compareKey).has(input.dataset.clientCompare);
  input.addEventListener('change', () => {
   updateSelection(compareKey, input.dataset.clientCompare, input.checked);
   showPromoToast(input.checked ? 'Товар сохранён для сравнения' : 'Товар убран из сравнения');
  });
 }

 seriesShowcase.addEventListener('click', event => {
  const button = event.target.closest('[data-add]');
  if (!button) return;

  const link = button.closest('.client-product-card').querySelector('.client-product-image');
  const product = products.find(item => item.url === link.href);
  if (!product) return;

  const {ok} = window.KromPromo.addProducts([product]);
  showPromoToast(ok ? 'Пила добавлена в корзину' : 'Доступное количество уже в корзине');
 });
}

const readyKits = document.querySelector('.saw-kits');
if (readyKits) {
 const tabs = Array.from(readyKits.querySelectorAll('[role="tab"]'));
 const tablist = readyKits.querySelector('[role="tablist"]');
 const productById = new Map(products.map(product => [product.id, product]));
 const kitButtons = new Map(Array.from(readyKits.querySelectorAll('[data-kit-products]'), button => [
  button, button.dataset.kitProducts.split(' ').map(id => productById.get(id))
 ]));

 for (const tab of tabs) {
  tab.addEventListener('click', () => {
   for (const candidate of tabs) {
    const selected = candidate === tab;
    candidate.setAttribute('aria-selected', String(selected));
    candidate.tabIndex = selected ? 0 : -1;
    document.getElementById(candidate.getAttribute('aria-controls')).hidden = !selected;
   }
  });
 }
 tablist.addEventListener('keydown', event => {
  const current = tabs.indexOf(event.target);
  if (current === -1) return;
  const targets = {
   ArrowLeft: (current + tabs.length - 1) % tabs.length,
   ArrowRight: (current + 1) % tabs.length,
   Home: 0,
   End: tabs.length - 1,
  };
  const next = targets[event.key];
  if (next === undefined) return;
  event.preventDefault();
  tabs[next].click();
  tabs[next].focus();
 });

 function updateKitButtons() {
  for (const [button, items] of kitButtons) {
   const inCart = window.KromPromo.hasItems(items);
   const action = inCart ? 'В корзине' : 'В корзину';
   button.textContent = inCart ? action + ' ✓' : action;
   button.setAttribute('aria-label', action + ' ' + items[0].series);
  }
 }

 for (const [button, items] of kitButtons) {
  button.addEventListener('click', () => {
   if (window.KromPromo.hasItems(items)) {
    window.KromPromo.viewCart();
    return;
   }
   const { ok } = window.KromPromo.addProducts(items);
   const success = items.length > 1 || items[0].kind === 'kit' ? 'Комплект добавлен в корзину' : 'Пила добавлена в корзину';
   showPromoToast(ok ? success : 'Доступное количество уже в корзине');
  });
 }
 window.addEventListener('krom-cart-changed', updateKitButtons);
 updateKitButtons();
}
window.addEventListener('storage',e=>{if(e.key==='krom-cart'){loadCart();cartChanged();}});
document.addEventListener('click',e=>{
 const remove=e.target.closest('[data-cart-remove]');if(remove){cart.splice(Number(remove.dataset.cartRemove),1);saveCart();showCart();return;}
 const action=e.target.closest('[data-dialog]');if(!action)return;
 switch(action.dataset.dialog){
  case 'selection':case 'contact':e.preventDefault();open(contact);break;
  case 'search':location.href='saws.html#catalog';break;
  case 'account':open('<h2>Личный кабинет</h2><p>Личный кабинет доступен на сайте КРОМ.</p><a class="button" href="https://krom-stanki.ru/">Перейти на сайт КРОМ</a>');break;
  case 'cart':showCart();break;
  default:open(contact);
 }
});
const sharedHeader = document.querySelector('.header');
const sharedCrumbs = document.querySelector('.breadcrumbs');
const promoHero = document.querySelector('.promo-hero');

function updateHeaderSurface() {
 const heroBottom = promoHero.getBoundingClientRect().bottom;
 const headerBottom = sharedHeader.getBoundingClientRect().bottom;
 sharedHeader.classList.toggle('is-scrolled', heroBottom <= headerBottom);
}

// Keep the picker offsets in sync with the sticky header and breadcrumbs.
function fitShell() {
 const headerHeight = sharedHeader.getBoundingClientRect().height;
 const shellHeight = headerHeight + sharedCrumbs.getBoundingClientRect().height;
 document.documentElement.style.setProperty('--promo-shell-height', `${shellHeight}px`);
 document.documentElement.style.setProperty('--picker-sticky-top', `${headerHeight + 16}px`);
 updateHeaderSurface();
}

const shellObserver = new ResizeObserver(fitShell);
shellObserver.observe(sharedHeader);
shellObserver.observe(sharedCrumbs);
shellObserver.observe(promoHero);
window.addEventListener('scroll', updateHeaderSurface, { passive: true });
window.addEventListener('pageshow', updateHeaderSurface);
fitShell();

window.KromPromo.scrollToPicker=()=>{const heading=document.querySelector('.picker-heading');if(!heading)return;const top=heading.getBoundingClientRect().top+scrollY-sharedHeader.getBoundingClientRect().height-16;window.scrollTo({top,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});};
document.querySelector('.hero-actions a[href="#pick"]')?.addEventListener('click',e=>{e.preventDefault();window.KromPromo.scrollToPicker();(document.querySelector('#picker-panel .picker-step.is-current .picker-step-title')||document.querySelector('#picker-panel [data-picker-edit]'))?.focus({preventScroll:true});});

const anatomy = document.querySelector('.saw-anatomy-disk');
if (anatomy) {
 document.addEventListener('click', event => {
  const openCallout = anatomy.querySelector('.saw-anatomy-callout[open]');
  if (openCallout && (!openCallout.contains(event.target) || !event.target.closest('.saw-anatomy-pin, .saw-anatomy-popover'))) {
   openCallout.open = false;
  }
 });
 anatomy.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const openCallout = anatomy.querySelector('.saw-anatomy-callout[open]');
  if (!openCallout) return;
  openCallout.open = false;
  openCallout.querySelector('summary').focus({ preventScroll: true });
 });
}

{

const compareStage = document.getElementById('sawCompareStage');
const compareRange = document.getElementById('compareRange');
if (compareStage && compareRange) {
 const beforeImg = document.getElementById('compareBeforeImg');
 const afterImg = document.getElementById('compareAfterImg');
 const beforeLabel = document.getElementById('compareBeforeLabel');
 const afterLabel = document.getElementById('compareAfterLabel');
 const modeBtns = [...document.querySelectorAll('[data-proof-mode]')];

 const PROOF_MODES = {
  edge: {
   beforeSrc: 'assets/saws/cut-chipped.png',
   beforeAlt: 'Сколы ламината при распиле без подрезной пилы',
   afterSrc: 'assets/saws/cut-clean.png',
   afterAlt: 'Чистая нижняя кромка ЛДСП 16 мм после пары пил КРОМ',
   beforeText: 'Без подрезки · сколы ламината',
   afterText: 'Пара КРОМ · чистый рез'
  },
  teeth: {
   beforeSrc: 'assets/saws/teeth-diamond-macro.jpg',
   beforeAlt: 'Макросъемка алмазных зубьев DIAMOND PCD',
   afterSrc: 'assets/saws/teeth-antiscol-macro.jpg',
   afterAlt: 'Макросъемка зубьев-фрез ANTISCOL и S-пазов',
   beforeText: 'DIAMOND Z 96 · алмаз PCD',
   afterText: 'ANTISCOL Z 72 · зуб-фреза'
  }
 };

 const setSplit = pct => {
  const val = Math.max(0, Math.min(100, Number(pct)));
  compareStage.style.setProperty('--split', val + '%');
  compareRange.value = String(Math.round(val));
 };

 compareRange.addEventListener('input', () => setSplit(compareRange.value));

 modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
   const m = PROOF_MODES[btn.dataset.proofMode];
   if (!m) return;
   modeBtns.forEach(b => {
    const active = b === btn;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-pressed', String(active));
   });
   beforeImg.src = m.beforeSrc;
   beforeImg.alt = m.beforeAlt;
   afterImg.src = m.afterSrc;
   afterImg.alt = m.afterAlt;
   beforeLabel.textContent = m.beforeText;
   afterLabel.textContent = m.afterText;
   setSplit(50);
  });
 });
}

}
