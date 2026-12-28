'use strict';
(() => {
 const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
 const products=JSON.parse($('#saws-data').textContent), byId=new Map(products.map(p=>[p.id,p]));
 const money=n=>new Intl.NumberFormat('ru-RU').format(Number(String(n).replace(',','.')))+' ₽';
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
 const form=$('#saws-filters'), grid=$('#saws-grid'), cards=$$('[data-card]',grid), search=$('#saw-search');
 const isDrills = document.body.classList.contains('drills-page');
 const compareKey = isDrills ? 'krom-drills-compare' : 'krom-saws-compare';
 const compareTitle = isDrills ? 'Сравнение свёрл' : 'Сравнение пил';
 const dialog=$('#saw-dialog'), content=$('#saw-dialog-content');
 let cart=[], compare=new Set(), currentProduct=null, photoIndex=0, toastTimer;
 try { const value=JSON.parse(localStorage.getItem('krom-cart')||'[]');cart=Array.isArray(value)?value.filter(x=>x&&typeof x.name==='string'&&Number.isFinite(x.price)&&x.quantity>0):[];compare=new Set(JSON.parse(localStorage.getItem(compareKey)||'[]').filter(id=>byId.has(id))); } catch {}
 const toast=message=>{clearTimeout(toastTimer);$('.toast').textContent=message;$('.toast').hidden=false;toastTimer=setTimeout(()=>$('.toast').hidden=true,3200);};
 function saveCart(){try{localStorage.setItem('krom-cart',JSON.stringify(cart));}catch{}const count=cart.reduce((sum,p)=>sum+p.quantity,0);$('.cart-count').hidden=count===0;$('.cart-count').textContent=count;}
 function saveCompare() {
  const bar = $('.saws-compare-bar');
  if (!bar) return;
  try { localStorage.setItem(compareKey, JSON.stringify([...compare])); } catch {}
  $$('[data-compare]').forEach(input => input.checked = compare.has(input.dataset.compare));
  $('#compare-count', bar).textContent = compare.size;
  bar.hidden = !compare.size;
 }
 const quick = $('.saw-quick-filters');
 const catalogProducts = cards.map(card => byId.get(card.dataset.card));
 const details = form && Object.fromEntries(Object.entries({construction: 'Тип', diameter: 'Диаметр'}).map(([key, characteristic]) => [
  key, {
   inputs: $$(`[name=${key}]`, form),
   trigger: $(`[data-filter-toggle="${key}"]`, form),
   values: new Map(catalogProducts.map(product => {
    const diameter = product.picker.diameter;
    const values = key === 'diameter' && diameter
     ? diameter.split('/').map(value => value.trim() + ' мм')
     : product.characteristics.filter(item => item.title === characteristic).map(item => item.value);
    return [product.id, values];
   }))
  }
 ]));
 const quickOptions = $$('[data-quick-option]', quick);
 const quickKeys = [...new Set(quickOptions.map(button => button.dataset.quickOption))];
 const resetQuick = $('[data-reset-quick]', quick);
 function selectQuickOption(key, value) {
  const group = quickOptions.filter(button => button.dataset.quickOption === key);
  const selected = group.find(button => button.value === value) || group[0];
  group.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
 }
 const initialParams = new URLSearchParams(location.search);
 quickKeys.forEach(key => selectQuickOption(key, initialParams.get(key)));
 function clearQuick() {
  quickKeys.forEach(key => selectQuickOption(key, ''));
 }
 document.addEventListener('click', event => {
  const option = event.target.closest('[data-quick-option]');
  if (quickOptions.includes(option)) {
   const pressed = option.getAttribute('aria-pressed') === 'true';
   selectQuickOption(option.dataset.quickOption, pressed ? '' : option.value);
   updateFilters();
  } else if (event.target.closest('[data-reset-quick]')) {
   const previous = quickOptions.find(button => button.value && button.getAttribute('aria-pressed') === 'true');
   clearQuick();
   updateFilters();
   previous?.focus();
  }
 });
 function updateFilters(){
  const active = quickOptions.filter(button => button.value && button.getAttribute('aria-pressed') === 'true');
  const values = Object.fromEntries(active.map(button => [button.dataset.quickOption, button.value]));
  resetQuick.hidden = active.length === 0;
  renderQuickChips(active);
  const params = new URLSearchParams(location.search);
  quickKeys.forEach(key => values[key] ? params.set(key, values[key]) : params.delete(key));
  if (location.protocol !== 'file:') history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '') + location.hash);
  if (!form) {
   renderResults(product => Object.entries(values).every(([key, value]) => String(product[key]) === value));
   return;
  }
  const matchesQuick = ({picker}) => {
   const {machine, kind, material} = values;
   const productMaterial = picker.material === 'Алмаз PCD' ? 'pcd' : picker.material ? 'tct' : '';
   return (!machine || picker.machine === machine) && (!kind || picker.kind === kind)
    && (!material || (material === 'anti' ? picker.series === 'ANTISCOL' : material === productMaterial));
  };
  const matchingProducts = catalogProducts.filter(matchesQuick);
  const selected = Object.fromEntries(Object.entries(details).map(([key, detail]) => {
   const available = new Set(matchingProducts.flatMap(product => detail.values.get(product.id)));
   const selectedValues = detail.inputs.filter(input => {
    const relevant = available.has(input.value);
    input.closest('.saw-filter-option').hidden = !relevant;
    input.disabled = !relevant;
    if (!relevant) input.checked = false;
    return input.checked;
   }).map(input => input.value);
   detail.trigger.disabled = detail.inputs.every(input => input.disabled);
   if (detail.trigger.disabled) {
    detail.trigger.setAttribute('aria-expanded', 'false');
    document.getElementById(detail.trigger.getAttribute('aria-controls')).hidden = true;
   }
   return [key, selectedValues];
  }));
  const prices = matchingProducts.map(product => Number(product.price));
  form.elements.min.placeholder = prices.length ? money(Math.min(...prices)).replace(/ ₽$/, '') : '';
  form.elements.max.placeholder = prices.length ? money(Math.max(...prices)).replace(/ ₽$/, '') : '';
  const min=form.elements.min.value===''?0:Number(form.elements.min.value), max=form.elements.max.value===''?Infinity:Number(form.elements.max.value);
  const normalize=s=>s.replace(/\s+/g,' ').trim().toLocaleLowerCase('ru');
  const query=normalize(search.value);
  function matchesDetails(product) {
   return Object.entries(selected).every(([key, values]) => {
    if (!values.length) return true;
    return details[key].values.get(product.id).some(value => values.includes(value));
   });
  }
  const match=p=>matchesQuick(p)&&Number(p.price)>=min&&Number(p.price)<=max&&(!query||normalize(p.title+' '+p.description+' '+p.characteristics.map(x=>x.value).join(' ')).includes(query))&&matchesDetails(p);
  renderResults(match);
  const chips = Object.entries(selected).flatMap(([key, values]) => values.map(value => ({
   key, value, label: key === 'construction' ? `Конструкция: ${value.split(', ', 2)[1]}` : value
  })));
  if(form.elements.min.value)chips.push({key:'min',value:'',label:'От '+money(min)});
  if(form.elements.max.value)chips.push({key:'max',value:'',label:'До '+money(max)});
  const badge=$('.saws-filter-badge');badge.hidden=!chips.length;badge.textContent=chips.length;
  const chipButtons = chips.map(c=>`<button type="button" data-clear-filter="${c.key}" data-value="${esc(c.value)}" aria-label="Убрать фильтр: ${esc(c.label)}">${esc(c.label)}<span aria-hidden="true">×</span></button>`).join('');
  const resetButton = chips.length || query
    ? '<button type="button" class="filter-clear-all" data-reset-all aria-label="Сбросить всё">Сбросить всё</button>'
    : '';
  $('#active-filters').innerHTML = chipButtons + resetButton;
  $$('[data-filter-toggle]').forEach(button=>{const key=button.dataset.filterToggle;const n=key==='price'?Number(!!(form.elements.min.value||form.elements.max.value)):selected[key].length;button.classList.toggle('is-selected',n>0);$('[data-filter-count]',button).textContent=n?' · '+n:'';});
 }
 function renderResults(match) {
  cards.forEach(card => { card.hidden = !match(byId.get(card.dataset.card)); });
  $$('.saw-series-group', grid).forEach(group => {
   group.hidden = !$('[data-card]:not([hidden])', group);
  });
  const count=cards.filter(card=>!card.hidden).length;
  $('.saws-empty').hidden = count>0;
  applyButton.textContent='Показать товары: '+count;
 }
 // A single form is moved into the mobile drawer, preserving desktop filtering.
 let filterDrawer=$('#saws-filter-drawer'), filterButton=$('.saws-filter-button');
 const mobileFilters=matchMedia('(max-width:767px)');
 const groups=$('.saw-quick-groups',quick);
 const mobileSummary=document.createElement('div');
 mobileSummary.className='mobile-filter-summary';
 mobileSummary.innerHTML='<div class="mobile-filter-chips"></div>';
 quick.append(mobileSummary);
 const quickFieldsets=$$('fieldset',groups);
 const compactKeys=quickKeys.slice(1);
 if (!filterDrawer) {
  quick.insertAdjacentHTML('afterend', '<dialog id="saws-filter-drawer" aria-labelledby="saws-filter-title"><header class="saws-filter-drawer-head"><h2 id="saws-filter-title">Фильтры</h2><button type="button" class="menu-toggle" data-filter-drawer-close aria-label="Закрыть фильтры" aria-expanded="true"><span class="menu-toggle-lines" aria-hidden="true"><i></i><i></i><i></i></span></button></header><div class="saws-filter-drawer-body"></div><footer class="saws-filter-drawer-footer"><button type="button" class="saw-link" data-reset-quick>Сбросить всё</button><button type="button" class="button">Показать товары</button></footer></dialog>');
  mobileSummary.insertAdjacentHTML('afterbegin','<button type="button" class="saws-filter-button" aria-haspopup="dialog" aria-controls="saws-filter-drawer" aria-expanded="false" aria-label="Открыть фильтры"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 7h5m5 0h8M3 17h10m5 0h3"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/></svg></button>');
  filterDrawer=$('#saws-filter-drawer');
  filterButton=$('.saws-filter-button');
 }
 const drawerBody=$('.saws-filter-drawer-body',filterDrawer);
 const applyButton=$('.saws-filter-drawer-footer .button',filterDrawer);
 const formHome=document.createComment('desktop filters');
 form?.before(formHome);
 let filterSnapshot=[], quickSnapshot=[];
 const filterInputs=()=>form ? $$('input',form) : [];
 function renderQuickChips(active){
  $('.mobile-filter-chips',mobileSummary).replaceChildren(...active.filter(b=>compactKeys.includes(b.dataset.quickOption)).map(option=>{
   const chip=document.createElement('button');
   chip.type='button';
   chip.textContent=option.textContent.trim()+' ×';
   chip.setAttribute('aria-label','Убрать фильтр: '+option.textContent.trim());
   chip.addEventListener('click',()=>{selectQuickOption(option.dataset.quickOption,'');updateFilters();filterButton.focus();});
   return chip;
  }));
 }
 function closeFilterDrawer(apply=false){
  if(!filterDrawer.open)return;
  if(!apply){
   filterSnapshot.forEach(({input,value,checked})=>{input.value=value;input.checked=checked;});
   quickSnapshot.forEach(([key,value])=>selectQuickOption(key,value));
  }
  filterDrawer.close();
  filterButton.setAttribute('aria-expanded','false');
  if(mobileFilters.matches)placeFilters();
  updateFilters();
 }
 function placeFilters(){
  if(!mobileFilters.matches){
   closeFilterDrawer();
   groups.append(...quickFieldsets);
   if(form){formHome.after(form);closeFilters();}
  }else{
   if(!filterDrawer.open)groups.append(quickFieldsets[0]);
   drawerBody.prepend(...quickFieldsets.slice(filterDrawer.open?0:1));
   if(form)drawerBody.append(form);
  }
 }
 filterButton.addEventListener('click',()=>{
  if(!mobileFilters.matches)return;
  filterSnapshot=filterInputs().map(input=>({input,value:input.value,checked:input.checked}));
  quickSnapshot=quickKeys.map(key=>[key,quickOptions.find(b=>b.dataset.quickOption===key&&b.getAttribute('aria-pressed')==='true')?.value]);
  closeFilters();
  filterDrawer.showModal();
  filterButton.setAttribute('aria-expanded','true');
  placeFilters();
  const heading=$('#saws-filter-title',filterDrawer);
  heading.tabIndex=-1;
  heading.focus({preventScroll:true});
 });
 $('[data-filter-drawer-close]',filterDrawer).addEventListener('click',()=>closeFilterDrawer());
 filterDrawer.addEventListener('cancel',e=>{e.preventDefault();closeFilterDrawer();});
 filterDrawer.addEventListener('click',e=>{
  if(e.target===filterDrawer&&e.clientX>filterDrawer.getBoundingClientRect().right)closeFilterDrawer();
 });
 mobileFilters.addEventListener('change',placeFilters);
 placeFilters();
 if(!form)applyButton.addEventListener('click',()=>closeFilterDrawer(true));
 if(form){
  form.addEventListener('input',e=>{if(e.target.type==='number')updateFilters();});
  form.addEventListener('change',updateFilters);
  form.addEventListener('submit',e=>{e.preventDefault();if(filterDrawer.open)closeFilterDrawer(true);else{updateFilters();closeFilters();}});
  form.addEventListener('reset',()=>setTimeout(()=>{if(filterDrawer.open)clearQuick();updateFilters();},0));
  search.addEventListener('input',updateFilters);
 }
 function openDialog(markup,title){content.innerHTML=markup;dialog.setAttribute('aria-label',title);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;}
 function closeProductHash(){if(location.hash.startsWith('#product-'))history.replaceState(null,'',location.pathname+location.search);}
 dialog.addEventListener('close',()=>{closeProductHash();currentProduct=null;});
 $('.saw-dialog-close',dialog).addEventListener('click',()=>dialog.close());
 [dialog].forEach(el=>el.addEventListener('click',event=>{if(event.target!==el)return;const r=el.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)el.close();}));
 function quantity(p){return `<div class="saw-quantity" role="group" aria-label="Количество"><button type="button" data-qty="-1" aria-label="Уменьшить количество">−</button><input type="number" min="1" max="${esc(p.quantity ?? 9999)}" value="1" inputmode="numeric" aria-label="Количество"><button type="button" data-qty="1" aria-label="Увеличить количество">+</button></div>`;}
 // Only the client's text formatting is retained; scripts and attributes are never inserted.
 function safeDescription(raw){const doc=new DOMParser().parseFromString(raw,'text/html');const allowed=new Set(['P','BR','UL','OL','LI','STRONG','B','EM','I']);function clean(node){if(node.nodeType===Node.TEXT_NODE)return esc(node.textContent);if(node.nodeType!==Node.ELEMENT_NODE)return '';if(['SCRIPT','STYLE','IFRAME','OBJECT'].includes(node.tagName))return '';const inner=[...node.childNodes].map(clean).join('');return allowed.has(node.tagName)?`<${node.tagName.toLowerCase()}>${inner}${node.tagName==='BR'?'':`</${node.tagName.toLowerCase()}>`}`:inner;}return [...doc.body.childNodes].map(clean).join('');}
 function showProduct(id){const p=byId.get(id);if(!p)return;currentProduct=p;photoIndex=0;history.replaceState(null,'','#product-'+id);
  const thumbs=p.images.map((src,i)=>`<button type="button" data-photo="${i}" aria-label="Фото ${i+1}" aria-pressed="${i===0}"><img src="${src}" alt="" loading="lazy"></button>`).join('');
  openDialog(`<div class="saw-detail-grid"><div class="saw-detail-gallery"><img class="saw-detail-photo" src="${p.images[0]}" alt="${esc(p.imageAlt || p.title+' — фото 1')}">${p.images.length > 1 ? `<div class="saw-detail-preview"><button class="gallery-step gallery-step-prev" data-photo-step="-1" aria-label="Предыдущее фото">${arrow}</button><div class="saw-detail-thumbs">${thumbs}</div><button class="gallery-step" data-photo-step="1" aria-label="Следующее фото">${arrow}</button></div>` : ''}</div><div class="saw-detail-summary">${p.quantity === null || Number(p.quantity) > 0 ? '' : '<span class="tag tag_order">Под заказ</span>'}<h2>${esc(p.title)}</h2><p>${esc(p.description)}</p><div class="saw-price">${money(p.price)}${p.oldPrice?'<del>'+money(p.oldPrice)+'</del>':''}</div><div class="saw-buy-row">${quantity(p)}<button class="button" data-buy="${id}">В корзину</button></div><a class="support-link" href="https://krom-stanki.ru/delivery" target="_blank" rel="noopener"><span class="support-link-label"><span>Оплата и доставка</span></span>${arrow}</a></div></div><div class="saw-detail-body"><div><h3>Описание</h3><div class="saw-description">${safeDescription(p.detailsHtml)}</div>${isDrills ? `<a class="support-link" href="${esc(p.url)}"><span class="support-link-label"><span>Карточка на сайте КРОМ</span></span>${arrow}</a>` : ''}</div><div><h3>Характеристики</h3><dl class="saw-specs">${p.characteristics.map(x=>`<div><dt>${esc(x.title)}</dt><dd>${esc(x.value)}</dd></div>`).join('')||'<p>Подробности уточните у менеджера.</p>'}</dl></div></div>`,p.title);
 }
 function selectPhoto(i){if(!currentProduct)return;photoIndex=(i+currentProduct.images.length)%currentProduct.images.length;$('.saw-detail-photo').src=currentProduct.images[photoIndex];$('.saw-detail-photo').alt=currentProduct.title+' — фото '+(photoIndex+1);$$('[data-photo]').forEach(x=>x.setAttribute('aria-pressed',String(Number(x.dataset.photo)===photoIndex)));const thumb=$(`[data-photo="${photoIndex}"]`);thumb.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});}
 function showCart(){openDialog(`<div class="saw-simple-dialog"><h2>Корзина</h2>${cart.length?`<ul class="saw-cart-list">${cart.map((p,i)=>`<li><div><strong>${esc(p.name)}</strong><p>${p.quantity} × ${money(p.price)}</p></div><button data-remove="${i}">Удалить</button></li>`).join('')}</ul><p class="saw-cart-total">Итого: ${money(cart.reduce((sum,p)=>sum+p.price*p.quantity,0))}</p><p>Для оформления заказа отправьте список менеджеру. Корзина сохранена в этом браузере.</p><a class="button" href="mailto:sales@krom-stanki.ru?subject=${encodeURIComponent(isDrills ? 'Заказ свёрл KROM' : 'Заказ пил KROM')}&body=${encodeURIComponent(cart.map(p=>`${p.name}: ${p.quantity} шт., ${money(p.price)} за шт.`).join('\n'))}">Отправить список менеджеру</a>`:'<p>В корзине пока нет товаров. Выберите товар и нажмите «В корзину».</p>'}</div>`,'Корзина');}
 function showComparison(){const list=[...compare].map(id=>byId.get(id));const keys=[...new Set(list.flatMap(p=>p.characteristics.map(x=>x.title)))];openDialog(`<div class="saw-simple-dialog"><h2>${compareTitle}</h2><div class="saw-comparison"><table><thead><tr><th>Параметр</th>${list.map(p=>`<th>${esc(p.title)}</th>`).join('')}</tr></thead><tbody><tr><th>Цена</th>${list.map(p=>`<td>${money(p.price)}</td>`).join('')}</tr>${keys.map(key=>`<tr><th>${esc(key)}</th>${list.map(p=>`<td>${p.characteristics.filter(x=>x.title===key).map(x=>esc(x.value)).join(' / ')||'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`,compareTitle);}
 function contact(){openDialog('<div class="saw-simple-dialog"><h2>Связаться с КРОМ</h2><p>'+(isDrills ? 'Поможем подобрать сверло для вашего станка.' : 'Поможем подобрать пилы для вашего оборудования и уточнить наличие, оплату и доставку.')+'</p><p><a class="saw-link" href="tel:88005005920">8 (800) 500-59-20</a><br><a class="saw-link" href="mailto:sales@krom-stanki.ru">sales@krom-stanki.ru</a></p></div>','Связаться с КРОМ');}
 function closeFilters(except=null){$$('[data-filter-toggle]').forEach(button=>{if(button===except)return;button.setAttribute('aria-expanded','false');document.getElementById(button.getAttribute('aria-controls')).hidden=true;});}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const open=$('[data-filter-toggle][aria-expanded=true]');if(open){closeFilters();open.focus();}}});
 document.addEventListener('click',e=>{
  const toggle=e.target.closest('[data-filter-toggle]');if(toggle){const open=toggle.getAttribute('aria-expanded')!=='true';closeFilters(toggle);toggle.setAttribute('aria-expanded',String(open));document.getElementById(toggle.getAttribute('aria-controls')).hidden=!open;return;}
  if (!e.target.closest('.saw-filter, .saws-filter-button')) closeFilters();
  const reset=e.target.closest('[data-reset-filter]');if(reset){const key=reset.dataset.resetFilter;if(key==='price'){form.elements.min.value='';form.elements.max.value='';}else $$('input[type=checkbox]',form).filter(x=>x.name===key).forEach(x=>x.checked=false);if(!filterDrawer.open)updateFilters();return;}

  const series = e.target.closest('.saw-series-more');
  if (series) {
   const drawer = document.getElementById(series.getAttribute('aria-controls'));
   drawer.showModal();
   return;
  }
  if (e.target.matches('.saw-series-drawer')) {
   const bounds = e.target.getBoundingClientRect();
   if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) e.target.close();
   return;
  }
  const detail=e.target.closest('[data-detail]');if(detail){e.preventDefault();showProduct(detail.dataset.detail);return;}
  const quantityStep = e.target.closest('[data-qty]');
  if (quantityStep) {
   const input = $('input', quantityStep.closest('.saw-quantity'));
   const current = Number(input.value) || Number(input.min);
   setQuantity(input, current + Number(quantityStep.dataset.qty));
   return;
  }
  const buy=e.target.closest('[data-buy]');
  if (buy) {
   const input = buy.closest('.saw-buy-row')?.querySelector('input');
   addToCart(buy.dataset.buy, Math.max(1, Math.floor(Number(input?.value) || 1)));
   return;
  }
  const remove=e.target.closest('[data-remove]');if(remove){cart.splice(Number(remove.dataset.remove),1);saveCart();showCart();return;}
  const chip=e.target.closest('[data-clear-filter]');if(chip){if(['min','max'].includes(chip.dataset.clearFilter))form.elements[chip.dataset.clearFilter].value='';else $$('input',form).filter(x=>x.name===chip.dataset.clearFilter&&x.value===chip.dataset.value).forEach(x=>x.checked=false);updateFilters();return;}
  if (e.target.closest('[data-reset-all]')) {
   form?.reset();
   clearQuick();
   if (search) search.value = '';
   updateFilters();
   (search || quickOptions[0]).focus();
  }
  if(e.target.closest('[data-show-compare]'))showComparison();
  if(e.target.closest('[data-clear-compare]')){compare.clear();saveCompare();}
  const photo=e.target.closest('[data-photo]');if(photo)selectPhoto(Number(photo.dataset.photo));
  const step=e.target.closest('[data-photo-step]');if(step)selectPhoto(photoIndex+Number(step.dataset.photoStep));
  const action=e.target.closest('[data-dialog]');if(action){switch(action.dataset.dialog){case'cart':showCart();break;case'search':$('#catalog').scrollIntoView();(search || quickOptions[0]).focus({preventScroll:true});break;case'account':openDialog('<div class="saw-simple-dialog"><h2>Личный кабинет</h2><p>Личный кабинет доступен на сайте КРОМ.</p><a class="button" href="https://krom-stanki.ru/">Перейти на сайт КРОМ</a></div>','Личный кабинет');break;case'bonus':openDialog('<div class="saw-simple-dialog"><h2>Бонусы КРОМ</h2><p>Условия начисления и использования бонусов уточните у менеджера.</p><a class="button" href="tel:88005005920">8 (800) 500-59-20</a></div>','Бонусы КРОМ');break;default:contact();}}
 });
 function addToCart(id, requestedQuantity) {
  const product = byId.get(id);
  const existing = cart.find(item => item.name === product.title);
  const max = product.quantity === null ? 9999 : Number(product.quantity);
  if (max <= 0) { contact(); return; }
  const quantity = Math.min(requestedQuantity, max - (existing?.quantity || 0));
  if (quantity <= 0) { toast('В корзине уже всё доступное количество этого товара'); return; }
  if (existing) existing.quantity += quantity;
  else cart.push({name: product.title, price: Number(product.price), quantity});
  saveCart();
  toast('Добавлено в корзину: ' + quantity + ' шт.');
 }
 function setQuantity(input, value) {
  input.value = Math.max(Number(input.min), Math.min(Number(input.max) || 999, Math.floor(value)));
 }
 grid.addEventListener('submit', event => {
  const order = event.target.closest('[data-saw-order], [data-drill-order]');
  if (!order) return;
  event.preventDefault();
  const id = order.dataset.sawOrder ?? order.dataset.drillOrder;
  const input = order.elements.quantity;
  const quantity = input?.valueAsNumber ?? 1;
  if (quantity === 0) {
   toast('Укажите количество от 1');
   input.focus();
   return;
  }
  addToCart(id, quantity);
 });
 document.addEventListener('change',e=>{if(e.target.matches('[data-compare]')){const id=e.target.dataset.compare;if(e.target.checked)compare.add(id);else compare.delete(id);saveCompare();}if(e.target.matches('.saw-quantity input'))setQuantity(e.target, Number(e.target.value) || Number(e.target.min));});
 $('.menu-toggle').addEventListener('click',e=>{if(matchMedia('(max-width:767px)').matches)return;const expanded=e.currentTarget.getAttribute('aria-expanded')!=='true';e.currentTarget.setAttribute('aria-expanded',expanded);$('#navigation').classList.toggle('is-open',expanded);});
 $$('#navigation a').forEach(a=>a.addEventListener('click',()=>{$('#navigation').classList.remove('is-open');$('.menu-toggle').setAttribute('aria-expanded','false');}));
 const header=$('.header');new ResizeObserver(()=>document.documentElement.style.setProperty('--header-height',header.getBoundingClientRect().height+'px')).observe(header);const onScroll=()=>header.classList.toggle('is-scrolled',scrollY>8);addEventListener('scroll',onScroll,{passive:true});onScroll();
 saveCart();saveCompare();updateFilters();if(location.hash.startsWith('#product-'))showProduct(location.hash.slice(9));
})();
