'use strict';
(() => {
 const root=document.querySelector('#pick');if(!root)return;
 const data=JSON.parse(document.querySelector('#picker-data').textContent);
 const products=new Map(data.products.map(p=>[p.id,p]));
 const preset=products.get(new URLSearchParams(location.search).get('main'));
 const state=preset?.kind==='main' && !preset.withoutScoring && Number.isFinite(preset.cut)
  ? {machine:preset.machine,mainId:preset.id,subId:null,step:'scoring'}
  : {machine:null,mainId:null,subId:null,step:'machine'};
 const panel=root.querySelector('#picker-panel'),summary=root.querySelector('#picker-summary-items'),total=root.querySelector('#picker-summary-total'),feedback=root.querySelector('#picker-feedback');
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const t=(key,vars={})=>String(data.copy[key]??'').replace(/\{(\w+)\}/g,(_,k)=>vars[k]??'');
 const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
 const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
 const main=()=>products.get(state.mainId),sub=()=>products.get(state.subId);
 const special=p=>p?.kind==='kit'||p?.withoutScoring;
 const fits=(m,s)=>!!(m&&s&&s.kind==='scoring'&&m.machine===s.machine&&s.range&&Number.isFinite(m.cut)&&m.cut>=s.range[0]&&m.cut<=s.range[1]);
 const ready=()=>!!(main()&&main().machine===state.machine&&(special(main())||fits(main(),sub())));
 const selected=()=>[main(),!special(main())&&sub()].filter(Boolean);
 const matches=()=>data.products.filter(p=>fits(main(),p)).sort((a,b)=>Number(b.series===main().series)-Number(a.series===main().series)||a.price-b.price);
 const machineName=()=>data.machines.find(m=>m.id===state.machine)?.name;
 const description=p=>p.kind==='kit'?t('kitDimensions'):t(p.kind==='scoring'?'scoringSpec':'mainSpec',{diameter:p.diameter,bore:p.bore,teeth:p.teeth,kerf:p.kerf});
 const details=p=>`<a class="support-link picker-product-details" href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="${esc(t('details',{series:p.series}))}"><span class="support-link-label"><span>${esc(t('productDetails'))}</span></span>${arrow}</a>`;
 function announce(text){feedback.textContent=text||'';feedback.classList.toggle('is-visible',[t('scoringReset'),t('stockLimit')].includes(text));}
 function productOption(p,name){
  const checked=(name==='main'?state.mainId:state.subId)===p.id;
  const title=p.kind==='kit'?t('kitMain'):p.series;
  const sameSeries=name==='scoring'&&p.series===main().series;
  const diamond=p.material==='Алмаз PCD';
  return `<label class="picker-radio-option picker-product-option ${checked?'is-selected':''} ${p.stock<=0?'is-unavailable':''}">
    <input type="radio" name="${name}" value="${esc(p.id)}" ${checked?'checked':''} ${p.stock<=0?'disabled':''}>
    <img class="picker-option-image${p.kind==='kit'?' picker-option-image-kit':''}" src="${esc(p.image)}" width="94" height="80" alt="">
    <span class="picker-option-copy">
      <span class="picker-option-heading">
        <strong>${esc(title)}</strong>
        <small class="picker-option-material" aria-label="${esc(p.material)}">${esc(diamond?t('materialDiamondTag'):t('materialCarbideTag'))}</small>
      </span>
      <span class="picker-option-specs">
        <small>${esc(p.kind==='kit'?t('kitDimensions'):t('optionDimensions',p))}</small>
        ${p.kind==='kit'?'':`<small>${esc(t(name==='scoring'?'optionScoring':'optionKerf',p))}</small>`}
      </span>
    </span>
    <span class="picker-option-cost">
      ${sameSeries?`<small class="picker-same-series">${esc(t('sameSeries'))}</small>`:''}
      ${p.stock<=0?`<small class="picker-option-stock">${esc(t('unavailable'))}</small>`:''}
      <b class="picker-option-price">${money(p.price)}</b>
    </span>
  </label>`;
 }
 function scoringField(primary, scoring){
  const contact=`<a class="picker-engineer-link" href="#contacts" data-dialog="contact" aria-haspopup="dialog">${esc(t('engineer'))}</a>`;
  if(special(primary)){
   const isKit=primary.kind==='kit';
   return `<div class="picker-resolved">
     <p><strong>${esc(t(isKit?'scoringInKit':'scoringNotNeeded'))}</strong></p>
     <p>${esc(t(isKit?'kitNote':'singleNote'))}</p>
     ${isKit?'':contact}
   </div>`;
  }

  const options=matches();
  const missingRange=data.products.find(p=>p.kind==='scoring'&&p.machine===primary.machine&&!p.range);
  return `<fieldset class="picker-field" aria-labelledby="picker-step-title-scoring" aria-describedby="picker-kerf-hint">
    <p class="picker-field-intro" id="picker-kerf-hint">${esc(t('scoringKerfOnly',primary))}</p>
    ${options.length
      ? `<div class="picker-scoring-choices">${options.map(p=>productOption(p,'scoring')).join('')}</div>`
      : `<div class="picker-resolved"><p>${esc(t('noMatches'))}</p>${missingRange?'':contact}</div>`}
    ${missingRange?`<p class="picker-field-note">${esc(t('unknownScoring',missingRange))} ${contact}</p>`:''}
  </fieldset>
  ${scoring?details(scoring):''}`;
 }
 function renderStep({id, number, title, value, meta, product, editLabel, content}, expanded, current){
  const done=!expanded&&!!value;
  const canCollapse=expanded&&state.step===id&&!!value;
  const heading=done?value:title;
  return `<li class="picker-step${expanded?' is-open':''}${current?' is-current':''}"${current?' aria-current="step"':''}>
    <div class="picker-step-header">
      <span class="picker-step-marker${value?' is-selected':''}" aria-hidden="true">${value?'':number}</span>
      ${value?`<span class="picker-step-status">${esc(t('completed'))}</span>`:''}
      ${done&&product?`<img class="picker-step-image" src="${esc(product.image)}" width="40" height="32" alt="">`:''}
      <div class="picker-step-label">
        <h3 class="picker-step-title" id="picker-step-title-${id}"${expanded?' tabindex="-1"':''}>${esc(heading)}</h3>
        ${done?`<p>${esc(meta)}</p>`:''}
      </div>
      ${done||canCollapse?`<button type="button" class="support-link picker-step-edit" data-picker-edit="${id}" aria-expanded="${expanded}" aria-label="${esc(canCollapse?t('collapseStep'):editLabel)}"><span class="support-link-label"><span>${esc(t(canCollapse?'collapseStep':'edit'))}</span></span></button>`:''}
    </div>
    ${expanded?`<div class="picker-step-body">${content()}</div>`:''}
  </li>`;
 }
 function renderForm(){
  const primary=main(), scoring=sub();
  const primaryTitle=state.machine==='unit'?'formMainUnit':'formMain';
  const machineContent=()=>{
   const machines=data.machines.map(machine=>`<label class="picker-radio-option picker-machine-option ${state.machine===machine.id?'is-selected':''}">
     <input type="radio" name="machine" value="${esc(machine.id)}" ${state.machine===machine.id?'checked':''}>
     <span class="picker-option-copy"><strong>${esc(machine.name)}</strong><small>${esc(machine.description)}</small></span>
   </label>`).join('');
   return `<fieldset class="picker-field" aria-labelledby="picker-step-title-machine">
     <div class="picker-machine-choices">${machines}</div>
   </fieldset>`;
  };
  const mainContent=()=>{
   const options=data.products.filter(p=>p.machine===state.machine&&['main','kit'].includes(p.kind)).sort((a,b)=>a.price-b.price);
   return `<fieldset class="picker-field" aria-labelledby="picker-step-title-main">
     <div class="picker-main-choices">${options.map(p=>productOption(p,'main')).join('')}</div>
   </fieldset>`;
  };
  const productName=p=>p?.kind==='kit'?t('kitMain'):p?.series;
  const productMeta=p=>p?description(p)+' · '+money(p.price):'';

  // Keep the radio group in place while its dependent choices open below it.
  const next=state.step==='machine'&&state.machine?'main':state.step==='main'&&primary?'scoring':null;
  const steps=[
    {
     id:'machine',number:1,title:t('formMachine'),value:machineName(),meta:t('machineLabel'),
     editLabel:t('ariaEditMachine'),content:machineContent,
    },
    {
     id:'main',number:2,title:t(primaryTitle),value:productName(primary),meta:productMeta(primary),product:primary,
     editLabel:t('ariaEditMain'),content:mainContent,
    },
    {
     id:'scoring',number:3,title:t('formScoring'),
     value:special(primary)?t(primary.kind==='kit'?'scoringInKit':'scoringNotNeeded'):productName(scoring),
     meta:special(primary)?t('scoringLabel'):productMeta(scoring),product:scoring,
     editLabel:t('ariaEditScoring'),
     content:()=>scoringField(primary,scoring),
    },
  ];
  panel.innerHTML=`<ol class="picker-steps">${steps.map(step=>renderStep(step,step.id===state.step||step.id===next,step.id===(next||state.step))).join('')}</ol>`;
 }
 function summaryRow(label,p){
  if(!p){
   return `<div class="picker-summary-row is-empty"><small>${esc(t(label))}</small><span>${esc(t('emptyProduct'))}</span></div>`;
  }
  return `<div class="picker-summary-row">
    <img src="${esc(p.image)}" width="48" height="48" alt="">
    <div>
      <small>${esc(t(label))}</small>
      <strong>${esc(p.kind==='kit'?t('kitMain'):p.series)}</strong>
      <p>${esc(description(p))}</p>
    </div>
    <b class="picker-summary-price">${money(p.price)}</b>
  </div>`;
 }
 function renderSummary(){
  const primary=main(),scoring=sub(),complete=ready(),items=selected();
  const isKit=primary?.kind==='kit';
  const isSingle=primary?.withoutScoring;
  root.querySelector('#picker-summary-title').textContent=t(isSingle?'summarySingle':'summaryKit');
  const status=root.querySelector('#picker-summary-status');
  status.hidden=!complete;
  status.textContent=complete?t(isSingle?'readySingle':'ready'):'';
  const machine=state.machine
   ? `<div class="picker-summary-machine">
      <span><small>${esc(t('machineLabel'))}</small><strong>${esc(machineName())}</strong></span>
    </div>`
   : `<div class="picker-summary-machine is-empty"><small>${esc(t('machineLabel'))}</small><span>${esc(t('emptyMachine'))}</span></div>`;
  const scoringRow=special(primary)
   ? `<div class="picker-summary-special">
      <small>${esc(t('scoringLabel'))}</small>
      <strong>${esc(t(isKit?'inKit':'notRequired'))}</strong>
    </div>`
   : summaryRow('scoringLabel',scoring);
  summary.innerHTML=machine+summaryRow(isKit?'kitLabel':'mainLabel',primary)+scoringRow;

  const value=items.reduce((sum,p)=>sum+p.price,0);
  const inCart=complete&&window.KromPromo.hasItems(items);
  const stockBlocked=complete&&!inCart&&items.some(p=>p.stock<=0);
  const action=inCart?'viewCart':stockBlocked?'unavailable':isSingle?'addSingle':'add';
  const productLink=primary
   ? `<a class="picker-summary-link" href="${esc(primary.url)}" target="_blank" rel="noopener">
      <span>${esc(t(isKit?'summaryKitDetails':'summarySawDetails',{series:primary.series}))}</span>
      ${arrow}
    </a>`
   : '';
  total.innerHTML=`<div class="picker-total">
      <span>${esc(t(primary&&!complete?'partial':'total'))}</span>
      <strong>${money(value)}</strong>
    </div>
    <button type="button" class="button picker-add" data-picker-add ${!complete||stockBlocked?'disabled':''}>${esc(t(action))}</button>
    ${productLink}
    ${complete?`<p class="picker-compatibility">${esc(t('compatibility'))}</p>`:''}`;
 }

 function render(focus){
  renderForm();renderSummary();
  if(focus)panel.querySelector(`input[name="${focus.name}"][value="${focus.value}"]`)?.focus({preventScroll:true});
 }
 function focusStep(step){
  const title=panel.querySelector(`#picker-step-title-${step}`);
  if(!title)return;
  title.focus({preventScroll:true});
  title.scrollIntoView({block:'nearest',behavior:'instant'});
 }
 root.addEventListener('change',e=>{
  const input=e.target;if(!input.matches('input[type=radio]'))return;
  const value=input.value;let message='';
  if(input.name==='machine'){
   if(state.machine&&state.machine!==value){state.mainId=null;state.subId=null;message=t('machineChanged');}else message=t('machineStepSelected');
   state.machine=value;
   state.step='machine';
  }else if(input.name==='main'){
   const previousSub=sub();state.mainId=value;
   state.step='main';
   if(special(main())){state.subId=null;message=t(main().kind==='kit'?'kitNote':'singleSummary');}
   else if(previousSub){if(fits(main(),previousSub))message=t('scoringSaved');else{state.subId=null;message=t('scoringReset');}}
   else message=t('mainStepSelected');
  }else if(input.name==='scoring'){state.subId=value;message=t('scoringStepSelected');}
  render({name:input.name,value});announce(message);
 });
 root.addEventListener('click',e=>{
  const edit=e.target.closest('[data-picker-edit]');
  if(edit){
   const step=edit.dataset.pickerEdit;
   const collapsed=edit.getAttribute('aria-expanded')==='true';
   const following={machine:'main',main:'scoring',scoring:'complete'};
   state.step=collapsed?following[step]:step;
   renderForm();
   if(state.step==='complete'){
    panel.querySelector(`[data-picker-edit="${step}"]`)?.focus({preventScroll:true});
   }else{
    focusStep(state.step);
   }
   return;
  }
  if(e.target.closest('[data-picker-add]')){
   if(!ready()){announce(t('notSelected'));return;}
   if(window.KromPromo.hasItems(selected())){window.KromPromo.viewCart();return;}
   const result=window.KromPromo.addProducts(selected());
   if(result.ok){
    state.step='complete';
    renderForm();
   }
   announce(result.ok?t(main().withoutScoring?'addedSingle':'added'):t('stockLimit'));
   root.querySelector('[data-picker-add]')?.focus({preventScroll:true});
  }
 });
 window.addEventListener('krom-cart-changed',renderSummary);
 render();
})();
