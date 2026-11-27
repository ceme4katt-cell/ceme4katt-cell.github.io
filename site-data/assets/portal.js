(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = value => String(value || '').toLocaleLowerCase('ru-RU').replace(/ё/g,'е').replace(/[^a-zа-я0-9\s-]/gi,' ').replace(/\s+/g,' ').trim();
  const storage = {
    get(key, fallback) {try {const v = localStorage.getItem('sinoteka-v5:'+key); return v === null ? fallback : JSON.parse(v);} catch {return fallback;}},
    set(key, value) {try {localStorage.setItem('sinoteka-v5:'+key, JSON.stringify(value)); return true;} catch {return false;}},
    remove(key) {try {localStorage.removeItem('sinoteka-v5:'+key);} catch {}}
  };
  const download = (name,text) => {const blob = new Blob([text],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);};
  const saved = () => {const v=storage.get('saved',[]);return Array.isArray(v)?v.filter(x=>typeof x==='string' && /^\/(article|guides)\/[a-z0-9-]+\/$/.test(x)):[];};
  $$('.mobile-menu nav a').forEach(a=>a.addEventListener('click',()=>a.closest('details').removeAttribute('open')));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')$$('.mobile-menu[open]').forEach(x=>x.removeAttribute('open'));});
  $$('[data-print]').forEach(b=>b.addEventListener('click',()=>window.print()));
  $$('[data-copy-link]').forEach(b=>b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname);b.textContent='Ссылка скопирована';}catch{b.textContent='Скопируйте адрес из строки браузера';}}));
  $$('[data-save-article]').forEach(b=>{
    const update=()=>{const on=saved().includes(b.dataset.saveArticle);b.setAttribute('aria-pressed',String(on));b.textContent=on?'Сохранено · убрать':'Сохранить в этом браузере';};update();
    b.addEventListener('click',()=>{const values=saved();const u=b.dataset.saveArticle;const ok=storage.set('saved',values.includes(u)?values.filter(x=>x!==u):[...values,u]);if(ok)update();else b.textContent='Сохранение в браузере недоступно';});
  });
  if($('[data-article]')){const bar=document.createElement('div');bar.className='reading-progress';bar.setAttribute('aria-hidden','true');document.body.append(bar);let queued=false;const update=()=>{bar.style.width=Math.min(100,Math.max(0,100*window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)))+'%';queued=false;};addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(update);}},{passive:true});update();}
  if ($('.reading-chapter')) {
    const openChapter = () => {
      const chapter = document.getElementById(location.hash.slice(1));
      if (!chapter?.classList.contains('reading-chapter')) return;
      chapter.open = true;
      chapter.scrollIntoView({ block: 'start' });
    };
    openChapter();
    addEventListener('hashchange', openChapter);
    let folded = [];
    addEventListener('beforeprint', () => {
      folded = $$('[data-article] details:not([open])');
      folded.forEach(chapter => { chapter.open = true; });
    });
    addEventListener('afterprint', () => {
      folded.forEach(chapter => { chapter.open = false; });
      folded = [];
    });
  }

  // Search uses one local index. All article pages and category links are also present in HTML.
  const searchForm=$('[data-search-form]');
  if(searchForm){
    const results=$('[data-search-results]'),status=$('[data-search-status]'),pages=$('[data-search-pagination]');
    const q=$('[name=q]',searchForm),cat=$('[name=category]',searchForm),type=$('[name=type]',searchForm),savedButton=$('[data-saved-only]');
    const params=new URLSearchParams(location.search);q.value=params.get('q')||'';cat.value=params.get('category')||'';type.value=params.get('type')||'';
    const filters = $('.search-filters', searchForm);
    if (filters && (cat.value || type.value)) filters.open = true;
    let index=[],loaded=false,searchChanged=false,savedOnly=params.get('saved')==='1',currentPage=Number(params.get('p'))||Number(location.pathname.match(/\/page\/(\d+)\//)?.[1])||1;
    const updateSaved=()=>{savedButton.setAttribute('aria-pressed',String(savedOnly));savedButton.textContent=savedOnly?'Показать все материалы':'Мои сохранённые';};updateSaved();
    const {tokens,score}=window.SinotekaLogic;
    const render=(writeURL=true)=>{
      if(!loaded){searchChanged=true;status.textContent='Загружаем поиск…';return;}
      const words=tokens(q.value),bookmarks=saved();let entries=index.map(e=>({e,n:score(e,words)})).filter(({e,n})=>n>=0 && (!cat.value||e.category===cat.value) && (!type.value||e.type===type.value) && (!savedOnly||bookmarks.includes(e.url)));
      if(!words.length&&!cat.value&&!type.value&&!savedOnly)entries=entries.filter(x=>x.e.type==='Ответ');
      entries.sort((a,b)=>b.n-a.n);const total=entries.length,pageCount=Math.max(1,Math.ceil(total/25));currentPage=Math.min(Math.max(1,currentPage),pageCount);
      const visible=entries.slice((currentPage-1)*25,currentPage*25);
      status.textContent=savedOnly?`Сохранено: ${total} · страница ${currentPage} из ${pageCount}`:`Найдено: ${total} · страница ${currentPage} из ${pageCount}`;
      results.innerHTML=visible.length?visible.map(({e})=>`<article class="result-card"><span class="tag">${escapeHTML(e.category_name||e.type)}</span><h2><a href="${escapeHTML(e.url)}">${escapeHTML(e.title)}</a></h2><details class="result-excerpt"><summary>Коротко о материале</summary><div><p>${escapeHTML(e.description)}</p><a class="read" href="${escapeHTML(e.url)}">${escapeHTML(e.type==='Услуга'?'Состав услуги':'Открыть материал')} →</a></div></details></article>`).join(''):'<div class="empty-state"><h2>По такому запросу ничего не найдено</h2><p>Попробуйте одно ключевое слово, другой раздел или сбросьте фильтры. Сохранённые статьи появляются здесь после нажатия кнопки в самой статье.</p><a class="text-link" href="/contacts/">Задать вопрос Синотеке →</a></div>';
      pages.innerHTML='';for(let n=1;n<=pageCount;n++){const b=document.createElement('button');b.type='button';b.textContent=n;if(n===currentPage)b.setAttribute('aria-current','page');b.addEventListener('click',()=>{currentPage=n;render();results.scrollIntoView({block:'start',behavior:'auto'});});pages.append(b);}
      updateSaved();if(writeURL){const p=new URLSearchParams();if(q.value.trim())p.set('q',q.value.trim());if(cat.value)p.set('category',cat.value);if(type.value)p.set('type',type.value);if(savedOnly)p.set('saved','1');if(currentPage>1)p.set('p',String(currentPage));history.replaceState(null,'','/encyclopedia/'+(p.toString()?'?'+p.toString():''));}
    };
    fetch('/search-index.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{if(!Array.isArray(data))throw Error();index=data;loaded=true;if(location.search||searchChanged)render(false);}).catch(()=>{status.textContent='Поиск временно недоступен. Все материалы открываются через разделы и номера страниц ниже.';});
    searchForm.addEventListener('submit',e=>{e.preventDefault();currentPage=1;render();});
    [cat,type].forEach(el=>el.addEventListener('change',()=>{currentPage=1;render();}));
    let debounce;q.addEventListener('input',()=>{clearTimeout(debounce);debounce=setTimeout(()=>{currentPage=1;render();},180);});
    $('[data-search-reset]').addEventListener('click',()=>{searchForm.reset();savedOnly=false;currentPage=1;render();});
    savedButton.addEventListener('click',()=>{savedOnly=!savedOnly;currentPage=1;render();});
  }
  $$('[data-service-filter]').forEach(b=>b.addEventListener('click',()=>{let count=0;$$('[data-service-filter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});$$('[data-service-stage]').forEach(x=>{x.hidden=b.dataset.serviceFilter!=='all'&&x.dataset.serviceStage!==b.dataset.serviceFilter;if(!x.hidden)count++;});$('[data-service-count]').textContent='Показано услуг: '+count;}));
  const universitySearch=$('[data-university-search]');if(universitySearch){const input=$('input',universitySearch);const render=()=>{let count=0;const query=norm(input.value);$$('[data-university]').forEach(x=>{x.hidden=!norm(x.dataset.university).includes(query);if(!x.hidden)count++;});$('[data-university-status]').textContent=count?'Найдено вузов: '+count:'Нет совпадений. Попробуйте название города или другой вариант названия.';};universitySearch.addEventListener('submit',e=>{e.preventDefault();render();});input.addEventListener('input',render);render();}
  const faqSearch=$('[data-faq-search]');if(faqSearch){const input=$('input',faqSearch);const render=()=>{let count=0;const query=norm(input.value);$$('[data-faq-item]').forEach(x=>{x.hidden=!norm(x.textContent).includes(query);if(!x.hidden)count++;});$$('.faq-group').forEach(g=>g.hidden=$$('[data-faq-item]',g).every(x=>x.hidden));$('[data-faq-status]').textContent=count?'Найдено вопросов: '+count:'Нет совпадений. Попробуйте другое слово или задайте вопрос Синотеке.';};faqSearch.addEventListener('submit',e=>{e.preventDefault();render();});input.addEventListener('input',render);render();}
  const compareButtons = $$('[data-add-compare]');
  const slots = [0, 1, 2];
  const readComparison = () => {
    const data = storage.get('compare', {});
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  };
  const showComparedUniversities = () => {
    const data = readComparison();
    compareButtons.forEach(button => {
      const included = slots.some(slot => data['link-' + slot] === button.dataset.url);
      button.classList.toggle('in-comparison', included);
      button.textContent = included ? 'В сравнении' : 'Добавить к сравнению';
    });
  };
  if (compareButtons.length) {
    showComparedUniversities();
    addEventListener('pageshow', showComparedUniversities);
  }
  compareButtons.forEach(button => button.addEventListener('click', () => {
    const data = readComparison();
    const feedback = $('[data-compare-feedback]', button.closest('article'));
    const link = '<a class="text-link" href="/tools/compare/">Открыть сравнение →</a>';
    if (slots.some(slot => data['link-' + slot] === button.dataset.url)) {
      feedback.innerHTML = 'Уже добавлено. ' + link;
      return;
    }
    const slot = slots.find(index => !data['program-' + index] && !data['link-' + index]);
    if (slot === undefined) {
      feedback.textContent = 'В сравнении уже три варианта. Удалите один в таблице, чтобы добавить новый.';
      return;
    }
    Object.keys(data).filter(key => key.endsWith('-' + slot)).forEach(key => delete data[key]);
    data['program-' + slot] = button.dataset.name;
    data['link-' + slot] = button.dataset.url;
    data['campus-' + slot] = button.dataset.city + ' — уточните точный кампус';
    if (storage.set('compare', data)) {
      feedback.innerHTML = 'Добавлено. ' + link;
      showComparedUniversities();
    } else {
      feedback.textContent = 'Сохранение недоступно. Откройте таблицу сравнения и впишите вуз вручную.';
    }
  }));

  const routeForm=$('[data-route-form]');
  if(routeForm){routeForm.addEventListener('submit',e=>{e.preventDefault();const v=Object.fromEntries(new FormData(routeForm));const steps=[];let service='route';
    const link=(u,t)=>`<a class="text-link" href="${u}">${t} →</a>`;
    if(v.stage==='choose'){steps.push(['Сформулируйте учебную цель',v.goal==='language'?'Определите длительность курса и нужный результат: разговорный язык, HSK или подготовка к высшему образованию.':'Сравните программы по содержанию, квалификации, языку и требованиям, а не только по рейтингу.',link('/category/pathways/','Форматы обучения')]);steps.push(['Сравните три программы','Запишите кампус, язык, дедлайн и обязательные документы. Пустые поля превратите в вопросы приёмной комиссии.',link('/tools/compare/','Таблица сравнения')]);steps.push(['Проверьте полный бюджет','Учтите обучение, проживание, разовые расходы и резерв. Отдельно посчитайте сценарий без гранта.',link('/tools/budget/','Калькулятор бюджета')]);service='university';}
    if(v.stage==='apply'||v.stage==='choose'){steps.push(['Сверьте документы и экзамены',v.goal==='bachelor'?'Проверьте требования к языку и CSCA именно для своей программы и набора. Не все вузы применяют одинаковый набор экзаменов.':(v.goal==='master'||v.goal==='phd')?'Уточните требования к учебному или исследовательскому плану, рекомендациям и согласованию руководителя.':'Откройте актуальный перечень документов выбранного курса. Для начинающей группы и стипендии требования могут различаться.',link('/category/documents/','Документы для поступления')]);steps.push(['Подайте завершённую заявку','Перейдите в кабинет с официального сайта, проверьте файлы и сохраните номер заявления и статус после отправки.',link('/guides/','Подробные инструкции')]);if(v.stage==='apply')service='application';}
    if(v.funding==='yes'&&v.stage!=='china'){steps.push(['Отделите конкурс на стипендию от зачисления','Уточните вид конкурса, покрытие расходов, отдельные кабинеты и сроки. Предварительное согласие вуза не означает присуждение гранта.',link('/category/scholarships/','Стипендии')]);}
    if(v.stage==='admitted'){steps.push(['Проверьте письмо о зачислении','Сверьте программу, даты, оплату, покрытие гранта и условия проживания. Подтвердите место по правилам вуза.',link('/category/admissions/','После подачи')]);steps.push(['Подготовьте учебную визу','Получите учебные документы от вуза и откройте правила центра по месту подачи. X1 и X2 различаются по длительности и действиям после въезда.',link('/category/visa/','Виза и статус')]);steps.push(['Организуйте заселение и первые дни','Подтвердите время приезда, адрес, регистрацию проживания, страховку, связь и доступ к деньгам.',link('/category/arrival/','Первые дни в Китае')]);service='visa';}
    if(v.stage==='china'){steps.push(['Проверьте свой статус и обязательные процедуры','Сопоставьте сроки регистрации адреса, учебного ВНЖ и университетской регистрации. При неопределённости начните с международного отдела.',link('/category/visa/','Пребывание и документы')]);steps.push(['Настройте повседневную жизнь','Уточните условия жилья, страховку, порядок платежей и контакты помощи. Сохраните резервный способ связи с семьёй.',link('/category/arrival/','Быт и первые недели')]);steps.push(['Разберитесь с академическими правилами','Проверьте посещаемость, контрольные даты и условия стипендии. Работу или стажировку согласовывайте отдельно от учебного расписания.',link('/category/academics/','Правила учёбы')]);service='first-days';}
    if(v.age==='minor'){steps.unshift(['Сначала уточните условия для несовершеннолетнего','До оплаты подтвердите у вуза возраст допуска, требования к представителю, проживанию и документам родителей.',link('/services/minor/','Разобрать условия для несовершеннолетнего')]);}
    if(v.role==='parent'){steps.push(['Согласуйте семейный план','Обсудите связь, финансовый запас и действия при проблеме. Для совершеннолетнего студента согласуйте, какие личные сведения он готов передавать семье.',link('/parents/','Материалы для родителей')]);}
    $('[data-route-output]').innerHTML='<h2>Ваш порядок действий</h2><ol class="steps">'+steps.map(s=>`<li><h3>${s[0]}</h3><p>${s[1]}</p>${s[2]}</li>`).join('')+'</ol><div class="actions"><a class="button jade" href="/services/'+service+'/">Подключить помощь →</a><a class="button" href="/tools/checklist/">Отмечать шаги в чек-листе</a></div>';});}

  const budgetForm=$('[data-budget-form]');
  if(budgetForm){
    const inputs=$$('input',budgetForm);const prior=storage.get('budget',{});inputs.forEach(i=>{if(prior&&Object.prototype.hasOwnProperty.call(prior,i.name)&&Number.isFinite(Number(prior[i.name])))i.value=prior[i.name];});let exportText='';
    const money=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0}).format(n);
    const calc=()=>{if(!budgetForm.checkValidity()){$('[data-budget-output]').innerHTML='<p>Проверьте введённые суммы: они должны быть неотрицательными, а период — целым числом от 1 до 120 месяцев.</p>';exportText='Расчёт не завершён: исправьте значения в форме.';return;}const raw=Object.fromEntries(inputs.map(i=>[i.name,i.value]));const {input:v,monthly,expenses,reserve,grant,total}=window.SinotekaLogic.budget(raw);const rateLabel=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4}).format(v.rate);const pairs=[['Обучение',v.tuition],['Жизнь за '+v.months+' мес.',monthly*v.months],['Разовые расходы',v.oneoff],['Резерв',reserve],['Подтверждённые выплаты',-grant]];
      $('[data-budget-output]').innerHTML=`<p class="budget-total">${money(total)} ¥</p><p>Необходимо предусмотреть на весь период</p><ul class="budget-breakdown">${pairs.map(([t,n])=>`<li><span>${t}</span><strong>${money(n)} ¥</strong></li>`).join('')}</ul>${v.rate>0?`<p><strong>≈ ${money(total*v.rate)} ₽</strong><br><span class="small muted">По введённому вами курсу ${rateLabel} ₽/¥</span></p>`:''}<p class="small muted">До поступления стипендии нужен отдельный запас: сроки выплат не учитываются в итоговом вычитании.</p>`;
      if(!storage.set('budget',v)){const note=document.createElement('p');note.className='field-help';note.textContent='Сохранение в браузере недоступно. Скачайте расчёт, чтобы не потерять его.';$('[data-budget-output]').append(note);}exportText='Синотека — расчёт бюджета\nДата: '+new Date().toLocaleDateString('ru-RU')+'\nПериод: '+v.months+' мес.\n'+pairs.map(([t,n])=>t+': '+money(n)+' ¥').join('\n')+'\nИтого: '+money(total)+' ¥\n'+(v.rate?'По курсу '+v.rate+' ₽/¥: '+money(total*v.rate)+' ₽\n':'')+'\nРасчёт по введённым данным, не предложение университета.\nhttps://sinoteka.ru/tools/budget/';};
    inputs.forEach(i=>i.addEventListener('input',calc));budgetForm.addEventListener('submit',e=>{e.preventDefault();if(budgetForm.reportValidity())calc();});$('[data-budget-reset]').addEventListener('click',()=>{budgetForm.reset();storage.remove('budget');calc();});$('[data-budget-export]').addEventListener('click',()=>download('Sinoteka-budget.txt',exportText));calc();
  }
  const checklist=$('[data-checklist]');
  if(checklist){let data=storage.get('checklist',{});if(!data||typeof data!=='object')data={};const checks=$$('[data-check-id]');checks.forEach(c=>c.checked=!!data[c.dataset.checkId]);const date=$('[data-check-date]'),notes=$('[data-check-notes]');date.value=typeof data.date==='string'?data.date:'';notes.value=typeof data.notes==='string'?data.notes:'';
    const update=()=>{let n=0;checks.forEach(c=>{data[c.dataset.checkId]=c.checked;if(c.checked)n++;});data.date=date.value;data.notes=notes.value;const ok=storage.set('checklist',data);$('[data-check-status]').textContent=`Готово ${n} из ${checks.length}`+(ok?'':' · Сохранение недоступно, скачайте список');$('progress').value=n;};checks.forEach(c=>c.addEventListener('change',update));[date,notes].forEach(x=>x.addEventListener('input',update));
    $('[data-check-reset]').addEventListener('click',()=>{if(confirm('Снять все отметки? Дедлайн и заметки сохранятся.')){checks.forEach(c=>c.checked=false);update();}});$('[data-check-export]').addEventListener('click',()=>{download('Sinoteka-checklist.txt','Синотека — мой чек-лист\n\n'+checks.map(c=>(c.checked?'[✓] ':'[ ] ')+c.parentElement.textContent.trim()).join('\n')+'\n\nДедлайн: '+date.value+'\nЗаметки: '+notes.value+'\n\nhttps://sinoteka.ru/tools/checklist/');});update();
  }
  if($('[data-compare]')){let data=storage.get('compare',{});if(!data||typeof data!=='object')data={};const inputs=$$('[data-compare-key]');inputs.forEach(i=>{i.value=typeof data[i.dataset.compareKey]==='string'?data[i.dataset.compareKey]:'';i.addEventListener('input',()=>{data[i.dataset.compareKey]=i.value;const ok=storage.set('compare',data);$('[data-compare-status]').textContent=ok?'Сохранено на этом устройстве.':'Сохранение в браузере недоступно. Скачайте сравнение.';});});$$('[data-compare-clear]').forEach(b=>b.addEventListener('click',()=>{const slot=b.dataset.compareClear;inputs.filter(i=>i.dataset.compareKey.endsWith('-'+slot)).forEach(i=>{i.value='';delete data[i.dataset.compareKey];});const ok=storage.set('compare',data);$('[data-compare-status]').textContent=ok?'Вариант '+(Number(slot)+1)+' очищен. Другие варианты сохранены.':'Вариант очищен на экране; сохранение в браузере недоступно.';}));$('[data-compare-reset]').addEventListener('click',()=>{if(confirm('Удалить введённые условия трёх программ?')){inputs.forEach(i=>i.value='');data={};storage.remove('compare');$('[data-compare-status]').textContent='Таблица очищена.';}});$('[data-compare-export]').addEventListener('click',()=>{const rows=$$('.compare-table tr');const text=rows.map(r=>$$('th,td',r).map(c=>$('input',c)?.value??c.textContent.trim()).join(' | ')).join('\n');download('Sinoteka-compare.txt','Синотека — сравнение программ\n\n'+text+'\n\nhttps://sinoteka.ru/tools/compare/');});}

  // Forms use server CSRF, strict server validation and durable private storage.
  $$('[data-contact-form]').forEach(form=>{
    const selection=$('[data-service-select]',form);const requested=new URLSearchParams(location.search).get('service');if(selection&&requested&&[...selection.options].some(o=>o.value===requested))selection.value=requested;
    form.addEventListener('submit',async e=>{e.preventDefault();$$('[aria-invalid]',form).forEach(x=>x.removeAttribute('aria-invalid'));if(!form.reportValidity())return;const status=$('.form-message',form),button=$('[type=submit]',form);button.disabled=true;status.classList.remove('error');status.textContent='Отправляем заявку…';let postStarted=false;const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),20000);
      try{const tokenResponse=await fetch('/api/token.php',{credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'Accept':'application/json'}});const token=await tokenResponse.json();if(!tokenResponse.ok||!token.ok||!token.csrf)throw Error((token.message||'Не удалось подготовить защищённую отправку.')+(token.retry_after?' Повторите через '+Math.ceil(token.retry_after/60)+' мин.':''));const payload=Object.fromEntries(new FormData(form));payload.csrf=token.csrf;payload.consent=$('[name=consent]',form).checked;payload.page=location.pathname+location.search;payload.traffic_source=(window.SinotekaAnalytics&&window.SinotekaAnalytics.source())||'';postStarted=true;const response=await fetch('/api/contact.php',{method:'POST',credentials:'same-origin',signal:controller.signal,headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload)});const result=await response.json();if(response.status!==201||result.ok!==true||result.status!=='stored'){let detail='';if(result.fields&&typeof result.fields==='object'){let first=null;for(const [field,message] of Object.entries(result.fields)){const input=form.elements.namedItem(field);if(input&&typeof input.setAttribute==='function'){input.setAttribute('aria-invalid','true');first=first||input;}detail+=String(message)+' ';}first?.focus();}throw Error((result.message||'Заявка не подтверждена сервером.')+(detail?' '+detail.trim():''));}status.textContent='Заявка принята. Номер: '+result.request_id+'. Сохраните его, если захотите уточнить статус. Мы свяжемся по указанному контакту.';form.reset();
      }catch(err){status.classList.add('error');status.textContent=(err.name==='AbortError'?'Не удалось дождаться подтверждения. Если заявка успела сохраниться, мы увидим её.':(err instanceof SyntaxError?'Сервис заявок сейчас недоступен.':err instanceof TypeError?(postStarted?'Связь прервалась. Запись могла сохраниться; уточните статус по контактам ниже.':'Нет связи с сервисом заявок. Проверьте интернет или напишите напрямую.'):err.message))+' Вы можете написать напрямую: info@sinoteka.ru или Telegram @EXPERTSINOTEKA.';}finally{clearTimeout(timer);button.disabled=false;}
    });
  });
})();
