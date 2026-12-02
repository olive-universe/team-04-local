(() => {
  'use strict';
  const button = document.querySelector('[data-menu-toggle]');
  const nav = document.querySelector('[data-main-nav]');
  if (button && nav) {
    const close = () => { button.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); button.textContent = '메뉴'; };
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open); button.textContent = open ? '닫기' : '메뉴';
    });
    nav.addEventListener('click', event => { if (event.target.closest('a')) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') { close(); button.focus(); } });
    document.addEventListener('click', event => { if (!event.target.closest('.site-header')) close(); });
    matchMedia('(min-width:781px)').addEventListener('change', close);
  }
  const checks = [...document.querySelectorAll('[data-license-check]')];
  const status = document.querySelector('[data-check-status]');
  const key = 'harborlog-license-2-checklist-v1';
  const routeKey = 'harborlog-license-2-route-v1';
  const routeLabels = { all: '두 경로', exam: '시험 경로', exempt: '면제교육 경로' };
  const validRoute = value => Object.hasOwn(routeLabels, value);
  let route = 'all';
  let storageAvailable = true;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) checks.forEach(c => { c.checked = saved.includes(c.value); });
    const savedRoute = localStorage.getItem(routeKey);
    if (validRoute(savedRoute)) route = savedRoute;
  } catch { storageAvailable = false; }
  const requestedRoute = new URLSearchParams(location.search).get('route');
  if (validRoute(requestedRoute)) route = requestedRoute;
  const activeChecks = () => checks.filter(c => route === 'all' || c.closest('[data-check-route]')?.dataset.checkRoute === route);
  const routeButtons = [...document.querySelectorAll('[data-route-filter]')];
  const reset = document.querySelector('[data-check-reset]');
  if (reset && checks.length) reset.hidden = false;
  const officialGrid = document.querySelector('.official-grid');
  const officialCards = [...document.querySelectorAll('[data-official-route]')];
  const update = () => {
    const active = activeChecks();
    if (status) status.textContent = routeLabels[route] + ' · ' + active.filter(c => c.checked).length + ' / ' + active.length + '개 확인' + (storageAvailable ? '' : ' · 현재 브라우저에서는 저장되지 않습니다.');
    routeButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.routeFilter === route)));
    document.querySelectorAll('[data-check-route]').forEach(panel => { panel.hidden = route !== 'all' && panel.dataset.checkRoute !== route; });
    document.querySelector('[data-check-grid]')?.classList.toggle('is-filtered', route !== 'all');
    const prepareTitle = document.getElementById('prepare-title');
    if (prepareTitle) prepareTitle.textContent = route === 'all' ? '준비할 항목을 체크하세요.' : route === 'exam' ? '시험 경로 준비물.' : '면제교육 등록 전 확인할 것.';
    const prepareIntro = document.querySelector('[data-prepare-intro]');
    if (prepareIntro) prepareIntro.textContent = route === 'all' ? '경로를 고르면 해당 항목만 보입니다. 경로는 언제든 바꿀 수 있습니다.' : '아직 확인하지 못한 항목은 다음 단계의 공식 안내에서 확인하세요.';
    const nextOfficial = document.querySelector('[data-next-official]');
    if (nextOfficial) nextOfficial.textContent = route === 'all' ? '다음: 공식 안내 확인' : routeLabels[route] + ' 공식 안내 보기';
    const officialTitle = document.getElementById('official-title');
    if (officialTitle) officialTitle.textContent = route === 'all' ? '공식 안내에서 최종 확인하세요.' : routeLabels[route] + '의 공식 안내.';
    officialCards.forEach(card => {
      card.hidden = route !== 'all' && card.dataset.officialRoute !== route;
      card.classList.toggle('is-selected', route === card.dataset.officialRoute);
    });
    officialGrid?.classList.toggle('is-filtered', route !== 'all');
    if (reset) reset.textContent = route === 'all' ? '전체 체크 초기화' : '이 경로 체크 초기화';
  };
  const save = () => { try { localStorage.setItem(key, JSON.stringify(checks.filter(c => c.checked).map(c => c.value))); } catch { storageAvailable = false; } update(); };
  checks.forEach(c => c.addEventListener('change', save));
  reset?.addEventListener('click', () => { activeChecks().forEach(c => { c.checked = false; }); save(); });
  if (routeButtons.length) {
    document.querySelector('[data-route-controls]').hidden = false;
    if (validRoute(requestedRoute)) {
      try { localStorage.setItem(routeKey, route); } catch { storageAvailable = false; }
    }
    routeButtons.forEach(b => b.addEventListener('click', () => {
      if (!validRoute(b.dataset.routeFilter)) return;
      route = b.dataset.routeFilter;
      try { localStorage.setItem(routeKey, route); } catch { storageAvailable = false; }
      const url = new URL(location.href);
      if (route === 'all') url.searchParams.delete('route'); else url.searchParams.set('route', route);
      try { history.replaceState(null, '', url); } catch { /* Some file: browsers restrict URL updates. */ }
      update();
    }));
  }
  update();
  // Keep existing links to folded sections usable on load and within the page.
  const expandFragment = hash => {
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return null; }
    const target = document.getElementById(id);
    if (!target) return null;
    let detail = target.closest('details');
    let expanded = false;
    while (detail) {
      if (!detail.open) { detail.open = true; expanded = true; }
      detail = detail.parentElement?.closest('details');
    }
    return expanded ? target : null;
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank') return;
    const url = new URL(link.href);
    if (url.origin === location.origin && url.pathname === location.pathname && url.search === location.search && url.hash) expandFragment(url.hash);
  });
  const revealLinkedDetail = () => {
    const target = expandFragment(location.hash);
    if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant', block: 'start' }));
  };
  window.addEventListener('hashchange', revealLinkedDetail);
  revealLinkedDetail();
  document.querySelectorAll('.mvp-flow li, .home-focus .container > *, .secondary-reading .container > *, .official-card, .caution-item, .check-column').forEach((el, i) => el.classList.add('reveal'));
  document.querySelectorAll('.mvp-flow').forEach(list => [...list.children].forEach((li, i) => { li.style.transitionDelay = (i * 80) + 'ms'; }));
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.remove('reveal-pending'); observer.unobserve(entry.target); } }), { threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(el => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('reveal-pending'); observer.observe(el); } });
  }
  const toc = [...document.querySelectorAll('[data-article-toc] a')];
  if (toc.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => { entries.forEach(entry => { if (entry.isIntersecting) toc.forEach(a => { if (a.hash === '#' + entry.target.id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }); }); }, { rootMargin: '-145px 0px -60% 0px', threshold: 0 });
    toc.forEach(a => { const section = document.getElementById(a.hash.slice(1)); if (section) observer.observe(section); });
  }
})();

/* 모바일 하단 고정 버튼: 홈에서는 첫 화면을 지나면 "비교하기", 설명서에서는 지금 단계의 "다음" 으로 이어 줌 */
(() => {
  'use strict';
  const mq = matchMedia('(max-width:780px)');
  const hero = document.querySelector('.hero');
  const sections = ['compare', 'prepare', 'official', 'sources'].map(id => document.getElementById(id)).filter(Boolean);
  if (!hero && sections.length < 3) return;
  const lic = (document.querySelector('a[href*="license-2"]')?.getAttribute('href') || '/license-2').split('#')[0].split('?')[0];
  const bar = document.createElement('nav');
  bar.className = 'sticky-cta'; bar.setAttribute('aria-label', '다음 단계'); bar.hidden = true;
  const link = document.createElement('a'); link.className = 'button'; bar.appendChild(link); document.body.appendChild(bar);
  const steps = { compare: ['다음: 준비물 체크', '#prepare'], prepare: ['다음: 공식 안내 확인', '#official'], official: ['출처와 확인 범위 보기', '#sources'] };
  const visible = el => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
  let frame = 0;
  const update = () => {
    frame = 0;
    let show = false, label = '', href = '';
    if (hero) {
      const duplicate = [...document.querySelectorAll('.route-peek .button, .home-focus .button')].some(visible);
      show = hero.getBoundingClientRect().bottom < 0 && !duplicate;
      label = '시험·면제교육 비교하기'; href = lic + '#compare';
    } else {
      let current = null;
      sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.5) current = s.id; });
      const step = steps[current];
      if (step) { show = true; label = step[0]; href = step[1]; }
    }
    show = show && mq.matches;
    bar.hidden = !show;
    document.body.classList.toggle('has-sticky-cta', show);
    if (show) { if (link.textContent !== label) link.textContent = label; if (link.getAttribute('href') !== href) link.setAttribute('href', href); }
  };
  const request = () => { if (!frame) frame = requestAnimationFrame(update); };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  mq.addEventListener('change', request);
  update();
})();
