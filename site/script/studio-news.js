'use strict';
(() => {
  const news = document.querySelector('[data-home-news]');
  const works = document.querySelector('[data-home-works]');
  const hero = document.querySelector('[data-hero-offer]');
  const archive = document.querySelector('[data-public-news]');
  const firstScreen = document.querySelector('.home-first-screen');
  if (firstScreen && !(window.CSS && CSS.supports('height', '100svh'))) {
    let lastWidth = 0;
    function measureLegacyViewport(force = false) {
      const width = document.documentElement.clientWidth;
      if (!force && width === lastWidth) return;
      lastWidth = width;
      firstScreen.style.setProperty('--home-viewport', `${window.innerHeight}px`);
    }
    measureLegacyViewport(true);
    window.addEventListener('resize', () => measureLegacyViewport());
    window.addEventListener('pageshow', () => measureLegacyViewport(true));
  }
  const dateFormat = new Intl.DateTimeFormat('ru-RU',{dateStyle:'medium',timeZone:'Asia/Krasnoyarsk'});
  const statusLabel = {UPCOMING:'Скоро',ACTIVE:'Действует'};
  const el = (tag,text,cls) => { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(cls)n.className=cls; return n; };
  const href = item => `/news#news-${encodeURIComponent(item.id)}`;
  function validImage(value) { return typeof value==='string' && /^\/site\/(?:img|uploads)\//.test(value) && !/[\\\u0000-\u0020]/.test(value) && !value.includes('..'); }
  function image(value,alt,cls) { if(!validImage(value)) return null; const n=el('img',undefined,cls); n.src=value; n.alt=alt; n.loading='lazy'; n.decoding='async'; return n; }
  function newsMeta(item) { return item.kind==='PROMOTION' ? `Акция · ${statusLabel[item.status]||''} · ${dateFormat.format(new Date(item.startsAt))}` : `Новость · ${dateFormat.format(new Date(item.publishedAt))}`; }
  function media(value, cls, label) {
    const frame=el('div',undefined,cls);
    const fallback=()=>frame.replaceChildren(el('span',label,'studio-media__fallback'));
    const pic=image(value,'');
    if(pic){pic.addEventListener('error',fallback,{once:true});frame.append(pic);}
    else fallback();
    return frame;
  }
  function newsRow(item) {
    const link=el('a',undefined,'studio-update'); link.href=href(item);
    const pic=media(item.imagePath,'studio-update__image','Новости');
    const copy=el('div',undefined,'studio-update__copy'); copy.append(el('small',newsMeta(item)),el('h3',item.title));
    link.append(pic,copy); return link;
  }
  function workCard(item) {
    const link=el('a',undefined,'studio-work-card'); link.href=`/works/${encodeURIComponent(item.slug)}`;
    const pic=media(item.afterImage,'studio-work-card__image','Фото работы');
    const copy=el('div',undefined,'studio-work-card__copy'); copy.append(el('small',item.category||'Работа'),el('h3',item.title));
    link.append(pic,copy);return link;
  }
  function renderNews(items) { news.replaceChildren(...(items.length?items.map(newsRow):[el('p','Скоро здесь появятся новости и специальные предложения.')])); }
  const navigation=document.querySelector('[data-works-navigation]');
  const dots=document.querySelector('[data-works-dots]');
  const counter=document.querySelector('[data-works-counter]');
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let positions=[],activePosition=0,frame=0,drag=null,suppressClick=false;
  function nearestPosition(){
    return positions.reduce((best,left,i)=>Math.abs(left-works.scrollLeft)<Math.abs(positions[best]-works.scrollLeft)?i:best,0);
  }
  function updateNavigation(){
    if(!works||!dots||!counter||!navigation)return;
    activePosition=nearestPosition();
    [...dots.children].forEach((dot,i)=>{if(i===activePosition)dot.setAttribute('aria-current','true');else dot.removeAttribute('aria-current');});
    counter.textContent=`${String(activePosition+1).padStart(2,'0')} / ${String(positions.length).padStart(2,'0')}`;
  }
  function goTo(index){
    if(!positions.length)return;
    const target=Math.max(0,Math.min(index,positions.length-1));
    works.scrollTo({left:positions[target],behavior:reducedMotion.matches?'instant':'smooth'});
  }
  function rebuildNavigation(){
    if(!works||!dots||!navigation)return;
    const cards=[...works.querySelectorAll('.studio-work-card')];
    const max=Math.max(0,works.scrollWidth-works.clientWidth);
    const first=cards[0]?.offsetLeft||0;
    const next=[];
    for(const card of cards){const left=Math.min(max,Math.max(0,card.offsetLeft-first));if(!next.length||left-next[next.length-1]>2)next.push(left);}
    positions=next;
    navigation.hidden=positions.length<2;
    if(dots.children.length!==positions.length){
      dots.replaceChildren(...positions.map((_,i)=>{
        const button=el('button',undefined,'studio-works__dot');button.type='button';button.setAttribute('aria-label',`Позиция ${i+1} из ${positions.length}`);button.addEventListener('click',()=>goTo(i));return button;
      }));
    }
    updateNavigation();
  }
  function renderWorks(items){
    works.replaceChildren(...(items.length?items.map(workCard):[el('p','Новые работы скоро появятся.')]));
    works.scrollLeft=0;rebuildNavigation();
  }
  if(works){
    works.addEventListener('dragstart',event=>event.preventDefault());
    works.addEventListener('pointerdown',event=>{
      if(event.pointerType!=='mouse'||event.button!==0||works.scrollWidth<=works.clientWidth+2)return;
      suppressClick=false;drag={id:event.pointerId,x:event.clientX,left:works.scrollLeft,moved:false};
    });
    works.addEventListener('pointermove',event=>{
      if(!drag||drag.id!==event.pointerId)return;
      const dx=event.clientX-drag.x;
      if(!drag.moved&&Math.abs(dx)<6)return;
      if(!drag.moved){drag.moved=true;works.classList.add('is-dragging');works.setPointerCapture(event.pointerId);}
      event.preventDefault();works.scrollLeft=drag.left-dx;
    });
    function release(event){
      if(!drag||drag.id!==event.pointerId)return;
      const moved=drag.moved;drag=null;
      works.classList.remove('is-dragging');
      if(works.hasPointerCapture(event.pointerId))works.releasePointerCapture(event.pointerId);
      if(moved){suppressClick=true;goTo(nearestPosition());setTimeout(()=>{suppressClick=false;},0);}
    }
    works.addEventListener('pointerup',release);
    works.addEventListener('pointercancel',release);
    works.addEventListener('lostpointercapture',release);
    works.addEventListener('pointerleave',event=>{if(drag&&!drag.moved)release(event);});
    works.addEventListener('click',event=>{if(suppressClick){event.preventDefault();event.stopPropagation();suppressClick=false;}},true);
    works.addEventListener('keydown',event=>{
      if(event.target!==works)return;
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();goTo(nearestPosition()+(event.key==='ArrowRight'?1:-1));}
      else if(event.key==='Home'||event.key==='End'){event.preventDefault();goTo(event.key==='Home'?0:positions.length-1);}
    });
    works.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;updateNavigation();});},{passive:true});
    if('ResizeObserver' in window)new ResizeObserver(rebuildNavigation).observe(works);
    else window.addEventListener('resize',rebuildNavigation);
  }
  let offer=null, serverAt=0, measuredAt=0, loading=false, refreshed=false, lastNews="", lastWorks="";
  const offerViewport=hero?.querySelector('[data-offer-link]');
  const offerTrack=hero?.querySelector('[data-offer-track]');
  const offerGroup=hero?.querySelector('[data-offer-group]');
  const offerItem=hero?.querySelector('[data-offer-item]');
  const offerPause=hero?.querySelector('[data-offer-pause]');
  let offerLayoutWidth=0, offerInView=false;
  function updateOfferClearance(){
    const visible=Boolean(offer && offerInView && !hero.hidden);
    document.body.classList.toggle('has-visible-hero-offer',visible);
    if(visible)document.body.style.setProperty('--hero-offer-clearance',`${hero.offsetHeight}px`);
    else document.body.style.removeProperty('--hero-offer-clearance');
  }
  if(hero && 'IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{offerInView=entry.isIntersecting;updateOfferClearance();}).observe(hero);
  }
  if(hero && 'ResizeObserver' in window)new ResizeObserver(updateOfferClearance).observe(hero);
  function cloneOffer(node) {
    const clone=node.cloneNode(true);
    clone.setAttribute('aria-hidden','true');
    clone.setAttribute('data-offer-clone','');
    return clone;
  }
  function layoutOffer(force=false) {
    if(!offer || !offerViewport || !offerTrack || !offerGroup || !offerItem)return;
    const width=offerViewport.clientWidth;
    if(!force && width===offerLayoutWidth)return;
    offerLayoutWidth=width;
    offerTrack.classList.remove('is-moving');
    offerTrack.querySelectorAll('[data-offer-clone]').forEach(node=>node.remove());
    offerTrack.style.setProperty('--offer-viewport',`${width}px`);
    if(reducedMotion.matches || width<=0)return;
    const itemWidth=offerItem.getBoundingClientRect().width;
    if(!itemWidth)return;
    const copies=Math.max(1,Math.min(8,Math.ceil(width/itemWidth)));
    for(let i=1;i<copies;i++)offerGroup.append(cloneOffer(offerItem));
    const groupWidth=offerGroup.getBoundingClientRect().width;
    offerTrack.append(cloneOffer(offerGroup));
    offerTrack.style.setProperty('--offer-duration',`${groupWidth/48}s`);
    offerTrack.classList.add('is-moving');
  }
  if(offerPause)offerPause.addEventListener('click',()=>{
    const paused=hero.classList.toggle('is-paused');
    offerPause.setAttribute('aria-pressed',String(paused));
    offerPause.setAttribute('aria-label',paused?'Продолжить бегущую строку':'Приостановить бегущую строку');
  });
  if(offerViewport){
    if('ResizeObserver' in window)new ResizeObserver(()=>layoutOffer()).observe(offerViewport);
    else window.addEventListener('resize',()=>layoutOffer());
    reducedMotion.addEventListener('change',()=>layoutOffer(true));
    document.fonts?.ready.then(()=>layoutOffer(true));
  }
  function displayOffer(item) {
    const changed=!offer || !item || offer.id!==item.id || offer.title!==item.title || offer.status!==item.status;
    offer=item;
    if (!hero) return;
    hero.hidden=!item;
    if(!item){offerLayoutWidth=0;updateOfferClearance();return;}
    if(!changed)return;
    offerItem.querySelector('[data-offer-label]').textContent=item.status==='UPCOMING'?'Скоро · специальное предложение':'Акция действует';
    offerItem.querySelector('[data-offer-title]').textContent=item.title;
    offerItem.querySelector('[data-offer-count-label]').textContent=item.status==='UPCOMING'?'До начала акции':'До окончания акции';
    offerViewport.href=href(item);
    layoutOffer(true);
  }
  function tick() {
    if (!offer || !hero) return;
    const now=serverAt+performance.now()-measuredAt;
    const boundary=new Date(offer.status==='UPCOMING'?offer.startsAt:offer.endsAt).getTime();
    const total=Math.max(0,Math.ceil((boundary-now)/1000));
    const parts={days:Math.floor(total/86400),hours:Math.floor(total/3600)%24,minutes:Math.floor(total/60)%60,seconds:total%60};
    for(const [key,value] of Object.entries(parts))hero.querySelectorAll(`[data-count="${key}"]`).forEach(node=>{node.textContent=String(value).padStart(2,'0');});
    if(total===0){
      if(offer.status==='UPCOMING' && new Date(offer.endsAt).getTime()>now){ displayOffer({...offer,status:'ACTIVE'}); tick(); }
      else displayOffer(null);
      loadHome();
    }
  }
  async function loadHome() {
    if(loading) return; loading=true;
    try {
      const response=await fetch('/api/home-content',{cache:'no-store'}); if(!response.ok)throw new Error('Не удалось загрузить данные');
      const data=await response.json(); serverAt=Date.parse(data.serverTime); measuredAt=performance.now();
      const newsKey=JSON.stringify(data.news), worksKey=JSON.stringify(data.works);
      if(newsKey!==lastNews){renderNews(data.news);lastNews=newsKey;}
      if(worksKey!==lastWorks){renderWorks(data.works);lastWorks=worksKey;}
      displayOffer(data.hero); refreshed=true; tick();
    }catch(error){ if(!refreshed){news.replaceChildren(el('p','Не удалось загрузить новости.'));works.replaceChildren(el('p','Не удалось загрузить работы.'));} }
    finally {loading=false;}
  }
  async function loadArchive(){
    try{
      const response=await fetch('/api/news',{cache:'no-store'}); if(!response.ok)throw new Error(); const {items}=await response.json();
      archive.replaceChildren(); if(!items.length)archive.append(el('p','Пока нет опубликованных новостей и акций.'));
      for(const item of items){
        const article=el('article',undefined,'studio-news-article'); article.id=`news-${item.id}`;
        const pic=image(item.imagePath,item.title); if(pic){article.classList.add('has-image');article.append(pic);}
        const copy=el('div'); copy.append(el('small',newsMeta(item)),el('h2',item.title),el('p',item.description));
        if(item.kind==='PROMOTION'){
          copy.append(el('p',`Опубликовано: ${dateFormat.format(new Date(item.publishedAt))}.`));
          copy.append(el('p',`Период акции: ${dateFormat.format(new Date(item.startsAt))} — ${dateFormat.format(new Date(item.endsAt))}.`));
          const book=el('a','Записаться на процедуру','studio-updates__all');book.href='/contacts#contact-form';copy.append(book);
        }
        article.append(copy);archive.append(article);
      }
      if(/^#news-\d+$/.test(location.hash))document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }catch(error){archive.replaceChildren(el('p','Не удалось загрузить публикации. Обновите страницу.'));}
  }
  if(news&&works&&hero){ loadHome();setInterval(tick,1000);setInterval(()=>{if(!document.hidden)loadHome();},30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadHome();}); }
  if(archive)loadArchive();
})();
