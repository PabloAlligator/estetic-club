'use strict';

const WORKS_API_URL = '/api/works?status=published';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const lerp = (start, end, progress) => start + (end - start) * progress;

const mixColor = (from, to, progress) =>
  from.map((channel, index) => Math.round(lerp(channel, to[index], progress)));

document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initSmoothAnchorScroll();
  initWorksHero();
  initWorksExperience();
  initWorksFlowBackground();
  initWorksCatalog();
});

function initHeader() {
  const header = document.querySelector('[data-header]');
  const burger = document.querySelector('[data-burger]');
  const mobileMenu = document.querySelector('[data-mobile-menu]');

  if (!header || !burger || !mobileMenu) return;

  let lastScrollY = window.scrollY;
  let isTicking = false;
  let touchStartY = 0;

  function updateHeader() {
    const currentScrollY = window.scrollY;
    const isScrolled = currentScrollY > 24;
    const isScrollingDown = currentScrollY > lastScrollY;
    const isMenuOpen = header.classList.contains('is-menu-open');

    header.classList.toggle('is-scrolled', isScrolled);

    if (currentScrollY > 140 && isScrollingDown && !isMenuOpen) {
      header.classList.add('is-hidden');
    } else {
      header.classList.remove('is-hidden');
    }

    lastScrollY = Math.max(currentScrollY, 0);
    isTicking = false;
  }

  function requestHeaderUpdate() {
    if (isTicking) return;

    window.requestAnimationFrame(updateHeader);
    isTicking = true;
  }

  function openMobileMenu() {
    header.classList.add('is-menu-open');
    document.body.classList.add('is-lock');

    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');

    header.classList.remove('is-hidden');
  }

  function closeMobileMenu() {
    header.classList.remove('is-menu-open');
    document.body.classList.remove('is-lock');

    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
  }

  function toggleMobileMenu() {
    const isOpen = header.classList.contains('is-menu-open');

    if (isOpen) {
      closeMobileMenu();
      return;
    }

    openMobileMenu();
  }

  function closeMenuAfterScrollIntent() {
    if (!header.classList.contains('is-menu-open')) return;

    closeMobileMenu();

    if (window.scrollY > 140) {
      header.classList.add('is-hidden');
    }
  }

  burger.addEventListener('click', toggleMobileMenu);

  mobileMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMobileMenu);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMobileMenu();
    }
  });

  window.addEventListener('scroll', requestHeaderUpdate, {
    passive: true,
  });

  window.addEventListener('wheel', closeMenuAfterScrollIntent, {
    passive: true,
  });

  document.addEventListener(
    'touchstart',
    (event) => {
      if (!header.classList.contains('is-menu-open')) return;
      if (event.target.closest('[data-burger]')) return;

      touchStartY = event.touches[0].clientY;
    },
    {
      passive: true,
    }
  );

  document.addEventListener(
    'touchmove',
    (event) => {
      if (!header.classList.contains('is-menu-open')) return;
      if (event.target.closest('[data-burger]')) return;

      const currentY = event.touches[0].clientY;
      const diff = Math.abs(currentY - touchStartY);

      if (diff > 12) {
        closeMenuAfterScrollIntent();
      }
    },
    {
      passive: true,
    }
  );

  updateHeader();
}

function initSmoothAnchorScroll() {
  const header = document.querySelector('[data-header]');
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  const getHeaderOffset = () => {
    if (!header) return 24;

    const headerHeight = header.getBoundingClientRect().height;

    return headerHeight + 28;
  };

  const closeMobileMenu = () => {
    if (!header) return;

    const burger = header.querySelector('[data-burger]');

    header.classList.remove('is-menu-open');
    document.body.classList.remove('is-lock');

    if (burger) {
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Открыть меню');
    }
  };

  const scrollToTarget = (target, shouldUpdateHash = true) => {
    if (!target) return;

    const targetTop =
      target.getBoundingClientRect().top +
      window.pageYOffset -
      getHeaderOffset();

    closeMobileMenu();

    window.scrollTo({
      top: Math.max(targetTop, 0),
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });

    if (shouldUpdateHash && target.id) {
      window.history.pushState(null, '', `#${target.id}`);
    }
  };

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');

    if (!link) return;

    const href = link.getAttribute('href');

    if (!href || href === '#') return;

    let url;

    try {
      url = new URL(href, window.location.href);
    } catch {
      return;
    }

    if (!url.hash) return;

    const isSamePage =
      url.origin === window.location.origin &&
      url.pathname === window.location.pathname;

    if (!isSamePage) return;

    const targetId = decodeURIComponent(url.hash.slice(1));
    const target = document.getElementById(targetId);

    if (!target) return;

    event.preventDefault();

    scrollToTarget(target);
  });

  if (window.location.hash) {
    const targetId = decodeURIComponent(window.location.hash.slice(1));
    const target = document.getElementById(targetId);

    if (!target) return;

    window.setTimeout(() => {
      scrollToTarget(target, false);
    }, 120);
  }
}

function initWorksHero() {
  const hero = document.querySelector('.js-works-hero');

  if (!hero) return;

  const revealItems = hero.querySelectorAll('.js-works-hero-reveal');
  const heroImage = hero.querySelector('.works-hero__media img');

  const showFallback = () => {
    revealItems.forEach((item) => {
      item.style.opacity = '1';
      item.style.transform = 'translateY(0)';
      item.style.filter = 'blur(0)';
    });

    if (heroImage) {
      heroImage.style.transform = 'scale(1.02)';
    }
  };

  if (!window.gsap) {
    showFallback();
    return;
  }

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (prefersReducedMotion) {
    showFallback();
    return;
  }

  gsap.set(revealItems, {
    y: 42,
    autoAlpha: 0,
    filter: 'blur(16px)',
  });

  if (heroImage) {
    gsap.set(heroImage, {
      scale: 1.08,
      transformOrigin: 'center center',
    });
  }

  const timeline = gsap.timeline({
    defaults: {
      ease: 'power3.out',
    },
  });

  timeline.to(revealItems, {
    y: 0,
    autoAlpha: 1,
    filter: 'blur(0px)',
    duration: 1.08,
    stagger: 0.12,
    delay: 0.1,
    clearProps: 'filter',
  });

  if (heroImage) {
    timeline.to(
      heroImage,
      {
        scale: 1.02,
        duration: 1.8,
        ease: 'power2.out',
      },
      0
    );
  }
}

function initWorksExperience() {
  const section = document.querySelector('.js-works-experience');

  if (!section) return;
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
    return;
  }

  const topLines = section.querySelectorAll('.js-works-experience-top');
  const smallWords = section.querySelectorAll('.js-works-experience-small');
  const text = section.querySelector('.js-works-experience-text');
  const bottom = section.querySelector('.js-works-experience-bottom');
  const image = section.querySelector('.works-experience__visual img');

  if (!topLines.length || !smallWords.length || !text || !bottom || !image) {
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top 68%',
      end: 'bottom 42%',
      toggleActions: 'play none none reverse',
    },
  });

  timeline
    .to(topLines, {
      y: 0,
      opacity: 1,
      filter: 'blur(0px)',
      duration: 1.05,
      stagger: 0.16,
      ease: 'power3.out',
    })
    .to(
      smallWords,
      {
        y: 0,
        opacity: 1,
        filter: 'blur(0px)',
        duration: 0.85,
        stagger: 0.08,
        ease: 'power3.out',
      },
      '-=0.68'
    )
    .to(
      text,
      {
        y: 0,
        opacity: 1,
        filter: 'blur(0px)',
        duration: 0.9,
        ease: 'power3.out',
      },
      '-=0.42'
    )
    .to(
      bottom,
      {
        y: 0,
        opacity: 1,
        filter: 'blur(0px)',
        duration: 1,
        ease: 'power3.out',
      },
      '-=0.5'
    );

  gsap.fromTo(
    image,
    {
      scale: 1.035,
    },
    {
      scale: 1,
      duration: 1.4,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: section,
        start: 'top 74%',
        toggleActions: 'play none none reverse',
      },
    }
  );
}

function initWorksFlowBackground() {
  const wrapper = document.querySelector('[data-works-flow]');
  const whiteSection = document.querySelector('[data-works-white-section]');

  if (!wrapper || !whiteSection) return;

  const brownColor = [121, 96, 70]; // #796046
  const whiteColor = [251, 247, 240]; // #fbf7f0

  let lastColor = '';

  function getScrollProgress(element, startRatio = 0.95, endRatio = 0.34) {
    const rect = element.getBoundingClientRect();
    const windowHeight = window.innerHeight;

    const start = windowHeight * startRatio;
    const end = windowHeight * endRatio;

    return clamp((start - rect.top) / (start - end), 0, 1);
  }

  function updateBackground() {
    const progress = getScrollProgress(whiteSection, 0.98, 0.42);
    const currentColor = mixColor(brownColor, whiteColor, progress);
    const [r, g, b] = currentColor;

    const nextColor = `rgb(${r}, ${g}, ${b})`;

    if (nextColor !== lastColor) {
      wrapper.style.setProperty('--works-scene-bg', nextColor);
      lastColor = nextColor;
    }

    requestAnimationFrame(updateBackground);
  }

  updateBackground();
}

// ренедер каталога работ

function initWorksCatalog() {
  const section = document.querySelector('[data-works-section]');
  if (!section) return;
  const gallery = section.querySelector('[data-works-gallery]');
  const stage = section.querySelector('[data-works-grid]');
  const empty = section.querySelector('[data-works-empty]');
  const filters = [...section.querySelectorAll('[data-work-filter]')];
  if (!gallery || !stage || !empty) return;
  let works = [], activeFilter = 'all', loaded = false;
  const arc = createWorksArc(gallery, stage);
  function render() {
    const items = activeFilter === 'all' ? works : works.filter(work => work.categorySlug === activeFilter);
    gallery.hidden = !items.length;
    empty.hidden = Boolean(items.length);
    empty.textContent = 'Работ в этой категории пока нет.';
    arc.setItems(items);
  }
  filters.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.workFilter === activeFilter));
    button.addEventListener('click', () => {
      activeFilter = button.dataset.workFilter || 'all';
      filters.forEach(item => {
        item.classList.toggle('is-active', item === button);
        item.setAttribute('aria-pressed', String(item === button));
      });
      if (loaded) render();
    });
  });
  empty.hidden = false;
  empty.textContent = 'Загружаем работы…';
  fetch(WORKS_API_URL, {headers: {Accept: 'application/json'}})
    .then(response => {
      if (!response.ok) throw new Error(`Works API error: ${response.status}`);
      return response.json();
    })
    .then(payload => {
      works = normalizeWorks(payload).filter(work => work.isPublished !== false);
      loaded = true;
      render();
    })
    .catch(error => {
      console.error(error);
      gallery.hidden = true;
      empty.hidden = false;
      empty.textContent = 'Не получилось загрузить работы. Обновите страницу.';
      arc.setItems([]);
    });
}

// Concave, cylindrical photo ribbon. Each tile is a real work, not a clone.
function createWorksArc(root, stage) {
  const category = root.querySelector('[data-arc-category]');
  const title = root.querySelector('[data-arc-title]');
  const count = root.querySelector('[data-arc-count]');
  const pause = root.querySelector('[data-arc-pause]');
  const range = root.querySelector('[data-arc-range]');
  const live = root.querySelector('[data-arc-live]');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let works = [], cards = [], position = 0, target = 0, selected = -1;
  let radius = 1, step = 1, cardWidth = 1, frame = 0, lastTime = 0;
  let visible = false, hovered = false, focused = false, paused = motion.matches;
  let drag = null, suppressClickUntil = 0, resumeAt = 0, direction = 1;
  const mod = (x, n) => ((x % n) + n) % n;
  const looping = () => works.length >= 5;
  const limit = value => looping() ? value : clamp(value, 0, Math.max(0, works.length - 1));
  const indexAt = value => works.length ? mod(Math.round(value), works.length) : 0;
  const linkFor = work => `/works/${encodeURIComponent(work.slug)}`;
  const format = number => String(number).padStart(2, '0');
  const autoAllowed = () => visible && !document.hidden && !paused && !motion.matches && !hovered && !focused && !drag && works.length >= 3 && performance.now() >= resumeAt;
  function syncPause() {
    pause.hidden = works.length < 3 || motion.matches;
    pause.setAttribute('aria-pressed', String(paused));
    pause.setAttribute('aria-label', paused ? 'Запустить движение галереи' : 'Приостановить движение галереи');
  }
  function select(index, announce = false) {
    if (!works.length || index === selected && !announce) return;
    selected = index;
    const work = works[index];
    category.textContent = work.category;
    title.textContent = work.title;
    title.href = linkFor(work);
    count.textContent = `${format(index + 1)} / ${format(works.length)}`;
    if (document.activeElement !== range) range.value = String(index + 1);
    range.setAttribute('aria-valuetext', `${index + 1} из ${works.length}: ${work.title}`);
    cards.forEach((card, i) => { card.tabIndex = i === index ? 0 : -1; });
    if (announce) live.textContent = `${index + 1} из ${works.length}: ${work.title}`;
  }
  function measure() {
    const width = stage.clientWidth;
    if (!width || !works.length) return;
    const mobile = width < 600;
    cardWidth = mobile ? clamp(width * .36, 108, 172) : clamp(width * .105, 108, 200);
    if (works.length < 3) cardWidth = Math.min(width * .62, mobile ? 220 : 300);
    radius = width * (mobile ? .53 : .40);
    step = (cardWidth + (mobile ? 12 : 16)) / radius;
    if (looping()) step = Math.max(step, 2.40 / works.length);
    const cardHeight = cardWidth * 1.28;
    stage.style.setProperty('--arc-width', `${cardWidth}px`);
    stage.style.setProperty('--arc-height', `${cardHeight}px`);
    stage.style.setProperty('--arc-stage-height', `${Math.ceil(cardHeight * (works.length === 1 ? 1.12 : mobile ? 1.84 : 2.14))}px`);
    stage.style.setProperty('--arc-perspective', `${width * (mobile ? .92 : .49)}px`);
    draw();
  }
  function draw() {
    if (!works.length) return;
    const n = works.length;
    cards.forEach((card, i) => {
      const delta = looping() ? mod(i - position + n / 2, n) - n / 2 : i - position;
      const angle = delta * step;
      const show = Math.abs(angle) <= 1.20 || n === 1;
      card.style.visibility = show ? 'visible' : 'hidden';
      card.setAttribute('aria-hidden', String(!show));
      if (!show) return;
      const x = radius * Math.sin(angle);
      const z = radius * (1 - Math.cos(angle));
      card.style.transform = `translate3d(-50%,-50%,0) translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${(-angle * 180 / Math.PI).toFixed(2)}deg)`;
    });
    select(indexAt(position));
  }
  function wake() {
    if (!frame && visible && works.length && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function tick(time) {
    frame = 0;
    const dt = lastTime ? Math.min((time - lastTime) / 1000, .05) : 0;
    lastTime = time;
    const automatic = autoAllowed();
    if (automatic) {
      target += direction * dt * .34;
      if (!looping() && (target >= works.length - 1 || target <= 0)) {
        target = limit(target);
        direction *= -1;
      }
    }
    if (motion.matches) position = target;
    else position += (target - position) * (1 - Math.exp(-dt * (drag ? 23 : 12)));
    if (Math.abs(target - position) < .001) position = target;
    if (looping() && Math.abs(position) > works.length * 20) {
      const shift = Math.trunc(position / works.length) * works.length;
      position -= shift; target -= shift;
    }
    draw();
    if (visible && !document.hidden && (automatic || drag || Math.abs(target-position) > .001)) wake();
    else lastTime = 0;
  }
  let resumeTimer = 0;
  function manual() {
    resumeAt = performance.now() + 2800;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(wake, 2820);
  }
  function moveTo(value, announce = true) {
    manual();
    target = limit(value);
    if (motion.matches || !visible) { position = target; draw(); }
    if (announce) {
      const i = indexAt(target);
      live.textContent = `${i + 1} из ${works.length}: ${works[i].title}`;
    }
    wake();
  }
  function setItems(items) {
    clearTimeout(resumeTimer);
    if (frame) cancelAnimationFrame(frame);
    frame = 0; lastTime = 0;
    if (drag && stage.hasPointerCapture?.(drag.id)) stage.releasePointerCapture(drag.id);
    drag = null; stage.classList.remove('is-dragging');
    works = items; cards = []; selected = -1; direction = 1;
    position = target = items.length > 1 && items.length < 5 ? (items.length - 1) / 2 : 0;
    resumeAt = 0; stage.replaceChildren(); live.textContent = '';
    range.max = String(Math.max(1, items.length)); range.disabled = items.length < 2;
    root.classList.toggle('is-single', items.length === 1);
    syncPause();
    items.forEach((work, index) => {
      const card = document.createElement('a');
      card.className = 'works-arc__card'; card.href = linkFor(work);
      card.setAttribute('aria-label', `Смотреть работу: ${work.title}`);
      card.draggable = false; card.tabIndex = -1;
      const image = document.createElement('img');
      image.alt = work.title; image.draggable = false;
      const fallback = document.createElement('span');
      fallback.className = 'works-arc__placeholder'; fallback.textContent = 'Фото работы';
      const sources = [...new Set([work.afterImage, work.heroImage, ...work.gallery].filter(Boolean))];
      let sourceIndex = 0;
      function nextImage() {
        if (sourceIndex >= sources.length) { image.hidden = true; return; }
        const source = sources[sourceIndex++];
        if (window.KulturaImage?.apply) window.KulturaImage.apply(image, source, {sizes: '(max-width: 600px) 55vw, 23vw', loading: index < 8 ? 'eager' : 'lazy', fallbackWidth: 1200, fallbackHeight: 1500});
        else image.src = source;
      }
      image.addEventListener('error', nextImage);
      card.append(fallback, image); cards.push(card); stage.append(card); nextImage();
    });
    measure(); wake();
  }
  stage.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') hovered = true; });
  stage.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') { hovered = false; wake(); } });
  root.addEventListener('focusin', event => { focused = event.target !== pause; if (!focused) wake(); });
  root.addEventListener('focusout', event => { if (event.target === range && works.length) range.value = String(indexAt(position) + 1); if (!root.contains(event.relatedTarget)) { focused = false; wake(); } });
  stage.addEventListener('dragstart', event => event.preventDefault());
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || works.length < 2) return;
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY,start:position,lastX:event.clientX,lastT:performance.now(),velocity:0,moved:false};
    target = position;
  });
  stage.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; wake(); return; }
      if (Math.abs(dx) < 7) return;
      drag.moved = true; stage.setPointerCapture?.(event.pointerId); stage.classList.add('is-dragging');
    }
    const now = performance.now();
    if (now > drag.lastT) drag.velocity = (event.clientX - drag.lastX) / (now - drag.lastT);
    drag.lastX = event.clientX; drag.lastT = now;
    target = limit(drag.start - dx / (radius * step));
    if (motion.matches) {position=target;draw();} else wake();
    if (event.cancelable) event.preventDefault();
  });
  function endDrag(event, cancelled = false) {
    if (!drag || event.pointerId !== drag.id) return;
    const current = drag; drag = null; stage.classList.remove('is-dragging');
    if (stage.hasPointerCapture?.(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (current.moved) {
      suppressClickUntil = performance.now() + 350;
      const velocity = !cancelled && performance.now() - current.lastT < 100 ? current.velocity : 0;
      moveTo(Math.round(target - clamp(velocity * 210 / (radius * step), -2.5, 2.5)));
    } else wake();
  }
  window.addEventListener('pointerup', event => endDrag(event));
  window.addEventListener('pointercancel', event => endDrag(event,true));
  stage.addEventListener('lostpointercapture', event => endDrag(event,true));
  stage.addEventListener('click', event => { if (performance.now() < suppressClickUntil && event.detail !== 0) {event.preventDefault();event.stopPropagation();} }, true);
  stage.addEventListener('wheel', event => {
    const dx = event.shiftKey && Math.abs(event.deltaX) < Math.abs(event.deltaY) ? event.deltaY : event.deltaX;
    if (works.length < 2 || !dx || (!event.shiftKey && Math.abs(dx) <= Math.abs(event.deltaY))) return;
    event.preventDefault(); moveTo(target + dx * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientWidth : 1) / (radius * step), false);
  }, {passive:false});
  stage.addEventListener('keydown', event => {
    if (!works.length) return;
    let next;
    if (event.key === 'ArrowRight') next = Math.round(target) + 1;
    if (event.key === 'ArrowLeft') next = Math.round(target) - 1;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = works.length - 1;
    if (next === undefined) return;
    event.preventDefault(); stage.focus({preventScroll:true}); moveTo(next);
  });
  range.addEventListener('input', () => {
    if (!works.length) return;
    const index = Number(range.value) - 1;
    const next = looping() ? target + mod(index - target + works.length / 2, works.length) - works.length / 2 : index;
    moveTo(next);
  });
  pause.addEventListener('click', () => { paused = !paused; syncPause(); if (!paused) {resumeAt=0;wake();} });
  motion.addEventListener('change', () => {paused=motion.matches;syncPause();position=target;draw();wake();});
  document.addEventListener('visibilitychange', () => { if (document.hidden && frame) {cancelAnimationFrame(frame);frame=0;lastTime=0;} else wake(); });
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (!visible && frame) {cancelAnimationFrame(frame);frame=0;lastTime=0;}
    if (visible) {measure();wake();}
  }, {threshold:.05}).observe(stage);
  new ResizeObserver(measure).observe(stage);
  return {setItems};
}

function normalizeWorks(payload) {
  const rawWorks = Array.isArray(payload)
    ? payload
    : payload.works || payload.items || payload.data || [];

  return rawWorks
    .map((work) => {
      const slug = work.slug || work.id || '';
      const title = work.title || work.name || 'Работа Этика волос';

      return {
        id: work.id || slug,
        slug,
        title,
        excerpt:
          work.excerpt ||
          work.description ||
          'Результат бережной работы с волосами.',
        category: work.category || 'Работа',
        categorySlug:
          work.categorySlug ||
          work.category_slug ||
          normalizeWorkCategorySlug(work.category || ''),
        beforeImage:
          work.beforeImage ||
          work.before_image ||
          '/site/img/works/work-before-placeholder.webp',
        afterImage:
          work.afterImage ||
          work.after_image || '',
        heroImage: work.heroImage || work.hero_image || '',
        gallery: (Array.isArray(work.gallery) ? work.gallery : []).map(item => typeof item === 'string' ? item : item?.imagePath).filter(Boolean).concat((Array.isArray(work.images) ? work.images : []).map(item => item?.imagePath).filter(Boolean)),
        technique: work.technique || '',
        duration: work.duration || '',
        isPublished:
          work.isPublished ??
          work.is_published ??
          work.published ??
          true,
      };
    })
    .filter((work) => work.slug);
}

function normalizeWorkCategorySlug(value) {
  const normalizedValue = String(value).trim().toLowerCase();

  const categories = {
    аиртач: 'airtouch',
    airtouch: 'airtouch',
    'air touch': 'airtouch',

    'тотал блонд': 'total-blond',
    'total blond': 'total-blond',
    blond: 'total-blond',

    шатуш: 'shatush',
    shatush: 'shatush',

    тонирование: 'toning',
    toning: 'toning',

    'работа с сединой': 'gray-hair',
    седина: 'gray-hair',
    gray: 'gray-hair',
    'gray hair': 'gray-hair',

    восстановление: 'recovery',
    recovery: 'recovery',

    уход: 'care',
    care: 'care',

    реконструкция: 'reconstruction',
    reconstruction: 'reconstruction',
  };

  return categories[normalizedValue] || normalizedValue || 'airtouch';
}

