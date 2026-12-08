'use strict';
(() => {
  const labels = { DRAFT:'Черновик', SCHEDULED:'Ожидает публикации', UPCOMING:'Анонс опубликован · скоро начало', ACTIVE:'Опубликована', ENDED:'Завершена' };
  const localFormat = new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Krasnoyarsk', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23' });
  const toLocal = value => localFormat.format(new Date(value)).replace(' ', 'T');
  const toUtc = value => new Date(`${value}:00+07:00`).toISOString();
  const node = (tag, text, cls) => { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; if (cls) el.className = cls; return el; };
  window.initAdminNews = async ({requestJson, csrfToken, redirectToLogin}) => {
    const form = document.querySelector('[data-news-form]');
    const fields = form.querySelector('fieldset');
    const list = document.querySelector('[data-news-list]');
    const message = document.querySelector('[data-news-message]');
    const preview = document.querySelector('[data-news-preview]');
    const input = name => form.elements.namedItem(name);
    let token = csrfToken;
    let editId = null, imagePath = '', objectUrl = '', busy = false;
    const write = async (url, method, body, isFile = false, retry = true) => {
      const headers = { 'X-CSRF-Token': token };
      if (body && !isFile) headers['Content-Type'] = 'application/json';
      const {response,data} = await requestJson(url,{method,headers,body: body ? (isFile ? body : JSON.stringify(body)) : undefined});
      if (response.status === 401) { redirectToLogin(); throw new Error('Войдите заново.'); }
      if (retry && response.status === 403 && data?.message === 'CSRF-проверка не пройдена') {
        const renewed = await requestJson('/admin/api/auth/csrf');
        if (renewed.response.ok && renewed.data?.csrfToken) { token = renewed.data.csrfToken; return write(url, method, body, isFile, false); }
      }
      if (!response.ok) throw new Error(data?.message || `Ошибка сервера (${response.status}).`);
      return data;
    };
    function updateSaveLabel() {
      const button = form.querySelector('[data-news-save]');
      button.textContent = !input('isPublished').checked ? 'Сохранить черновик' : input('publishedAt').value && Date.parse(`${input('publishedAt').value}:00+07:00`) > Date.now() ? 'Запланировать публикацию' : 'Опубликовать';
    }
    function updateType() {
      const promo = input('kind').value === 'PROMOTION';
      form.querySelector('[data-promotion-dates]').hidden = !promo;
      form.querySelector('[data-news-hero-field]').hidden = !promo;
      for (const name of ['startsAt','endsAt']) { input(name).required = promo; input(name).disabled = !promo; }
      updateSaveLabel();
    }
    function showImage() {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = input('image').files[0] ? URL.createObjectURL(input('image').files[0]) : '';
      const source = objectUrl || imagePath;
      preview.hidden = !source;
      if (source) preview.src = source; else preview.removeAttribute('src');
    }
    function open(item) {
      if (busy) return;
      form.reset(); editId = item?.id ?? null; imagePath = item?.imagePath || '';
      input('kind').value = item?.kind || 'NEWS'; input('title').value = item?.title || '';
      input('description').value = item?.description || '';
      input('publishedAt').value = toLocal(item?.publishedAt || new Date());
      input('startsAt').value = item?.kind === 'PROMOTION' ? toLocal(item.startsAt) : '';
      input('endsAt').value = item?.endsAt ? toLocal(item.endsAt) : '';
      input('isPublished').checked = item ? !!item.isPublished : true; input('showInHero').checked = item ? !!item.showInHero : true;
      form.querySelector('[data-news-form-title]').textContent = item ? 'Редактирование публикации' : 'Новая публикация';
      updateType(); showImage(); form.hidden = false; form.scrollIntoView({block:'start'}); input('title').focus();
    }
    function close() { form.hidden = true; form.reset(); imagePath = ''; editId = null; showImage(); }
    function setBusy(value) { busy = value; fields.disabled = value; document.querySelector('[data-news-new]').disabled = value; list.querySelectorAll('button').forEach(button => button.disabled = value); }
    async function load() {
      try {
        const {response,data} = await requestJson('/admin/api/news');
        if (response.status === 401) return redirectToLogin();
        if (!response.ok) throw new Error(data?.message || 'Не удалось загрузить публикации.');
        list.replaceChildren();
        if (!data.items.length) list.append(node('p','Пока нет публикаций. Создайте первую новость или акцию.'));
        for (const item of data.items) {
          const card = node('article',undefined,'studio-news-admin__card'); const copy = node('div');
          const dateText = value => toLocal(value).replace('T',' ');
          const status = item.kind === 'PROMOTION' && item.status === 'ACTIVE' ? 'Акция действует' : labels[item.status];
          copy.append(node('small',`${item.kind === 'PROMOTION' ? 'Акция' : 'Новость'} · ${status}${item.showInHero ? ' · Hero' : ''}`,'studio-news-admin__status'),node('h3',item.title),node('p',`Публикация: ${dateText(item.publishedAt)} (Абакан)`));
          if (item.kind === 'PROMOTION') copy.append(node('p',`Период акции: ${dateText(item.startsAt)} — ${dateText(item.endsAt)} (Абакан)`));
          const actions = node('div',undefined,'studio-news-actions');
          const edit = node('button','Изменить','admin-button'); edit.type='button'; edit.addEventListener('click',()=>open(item));
          const remove = node('button','Удалить','admin-button'); remove.type='button'; remove.addEventListener('click', async()=>{
            if (busy || !window.confirm(`Удалить «${item.title}»?`)) return;
            setBusy(true); message.textContent='';
            try { await write(`/admin/api/news/${item.id}`,'DELETE'); if (editId===item.id) close(); message.textContent='Публикация удалена.'; await load(); }
            catch(error) { message.textContent=error.message; } finally {setBusy(false);}
          });
          actions.append(edit,remove); card.append(copy,actions); list.append(card);
        }
      } catch(error) { list.replaceChildren(node('p',error.message)); }
    }
    form.querySelector('[data-news-publish-now]').addEventListener('click',()=>{ input('publishedAt').value=toLocal(new Date()); input('isPublished').checked=true; updateSaveLabel(); });
    input('kind').addEventListener('change',updateType); input('publishedAt').addEventListener('input',updateSaveLabel); input('isPublished').addEventListener('change',updateSaveLabel); input('image').addEventListener('change',showImage);
    form.querySelector('[data-news-remove-image]').addEventListener('click',()=>{ imagePath=''; input('image').value=''; showImage(); });
    document.querySelector('[data-news-new]').addEventListener('click',()=>open()); form.querySelector('[data-news-cancel]').addEventListener('click',close);
    form.addEventListener('submit',async event=>{
      event.preventDefault(); if(busy) return; message.textContent='';
      const promo=input('kind').value==='PROMOTION';
      if (promo && input('endsAt').value <= input('startsAt').value) { message.textContent='Окончание должно быть позже начала акции.'; return; }
      if (promo && input('publishedAt').value >= input('endsAt').value) { message.textContent='Дата публикации должна быть раньше окончания акции.'; return; }
      setBusy(true);
      try {
        const body = { kind:input('kind').value,title:input('title').value.trim(),description:input('description').value.trim(),publishedAt:toUtc(input('publishedAt').value),startsAt:toUtc(input(promo?'startsAt':'publishedAt').value),endsAt:promo?toUtc(input('endsAt').value):null,isPublished:input('isPublished').checked,showInHero:promo&&input('showInHero').checked,imagePath };
        if (input('image').files[0]) {
          if (input('image').files[0].size > 12*1024*1024) throw new Error('Размер изображения не должен превышать 12 МБ.');
          const data = new FormData(); data.append('image',input('image').files[0]);
          const uploaded=await write('/admin/api/uploads/news-image','POST',data,true); imagePath=uploaded.image.path; body.imagePath=imagePath; input('image').value=''; showImage();
        }
        await write(editId ? `/admin/api/news/${editId}`:'/admin/api/news',editId?'PATCH':'POST',body);
        close(); message.textContent='Публикация сохранена.'; await load();
      } catch(error) { message.textContent=error.message; } finally {setBusy(false);}
    });
    await load();
  };
})();
