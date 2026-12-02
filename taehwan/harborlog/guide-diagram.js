/* 하버로그 가이드: 점검 순서 그림 (개념도)
 * 선외기 보트의 선미 쪽을 단순화한 SVG 그림에 번호를 붙여 보여 준다.
 * 실제 선박의 도면이 아니며, 부품의 모양과 위치는 배마다 다르다. 외부 라이브러리 없이 동작한다. */
(() => {
  'use strict';
  const root = document.getElementById('v3');
  if (!root) return;
  const $ = s => root.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = $('#v3-svg'), pinsEl = $('#v3-hs'), stepsEl = $('#v3-steps'), detailEl = $('#v3-detail');

  /* pin: 그림 안 좌표, view: 이 단계에서 확대해 보여 줄 영역 [x, y, 너비] (비율 16:9) */
  const STEPS = [
    { key: 'hull', t: '선체', group: 'hull', pin: [72, 244], view: [0, 120, 400],
      where: '선체 바깥 전체를 한 바퀴 돌며 봅니다. 특히 뱃머리와 바닥 쪽을 눈여겨보세요.',
      look: '균열, 충격 흔적, 큰 보수 자국이 있는지 봅니다. 바닥을 밟았을 때 물렁하거나 꺼지는 곳이 있으면 침수를 의심합니다.' },
    { key: 'transom', t: '트랜섬(선미판)', group: 'hull', pin: [253, 250], view: [150, 140, 240],
      where: '엔진이 걸려 있는 배 뒤쪽의 판입니다. 엔진을 잡아 주는 부분이라 하중이 몰립니다.',
      look: '균열, 엔진 장착부의 들뜸이나 흔들림, 볼트 주변에 물이 스며든 흔적이 없는지 봅니다.' },
    { key: 'cowl', t: '엔진 덮개', group: 'eng', pin: [338, 124], view: [215, 60, 250],
      where: '덮개를 열고 안쪽을 봅니다. 배선과 호스가 모여 있는 곳입니다.',
      look: '배선 부식, 임시로 이어 붙인 흔적, 오일 번짐이 없는지 확인합니다.',
      warn: '육상에 올려진 배는 냉각수 없이 시동을 걸지 마세요. 짧은 시간에도 냉각수 펌프의 임펠러가 손상될 수 있습니다.' },
    { key: 'gearcase', t: '기어케이스', group: 'eng', pin: [350, 316], view: [262, 252, 210],
      where: '엔진 아래쪽, 프로펠러 바로 앞의 둥근 부분입니다.',
      look: '기어오일이 새거나, 오일이 우유처럼 뿌옇게 보이면(물이 섞인 신호일 수 있음) 정비사에게 확인합니다. 균열과 충격 자국도 봅니다.' },
    { key: 'propeller', t: '프로펠러', group: 'eng', pin: [436, 296], view: [335, 252, 150],
      where: '배를 앞으로 밀어 주는 날개입니다.',
      look: '날이 휘거나 깨지지 않았는지, 축을 잡고 흔들었을 때 헐겁지 않은지 봅니다. 낚싯줄이나 로프가 감긴 흔적도 확인합니다.' },
    { key: 'anode', t: '아연판(방식 아연)', group: 'eng', pin: [392, 352], view: [315, 262, 160],
      where: '바닷물에서 금속이 부식되지 않게 대신 닳는 소모품입니다. 엔진 하부에 붙어 있습니다.',
      look: '닳은 정도를 봅니다. 거의 다 닳았거나 페인트가 칠해져 있으면 제 역할을 하는지 확인이 필요합니다.' },
    { key: 'fuel', t: '연료 호스', group: 'eng', pin: [170, 212], view: [40, 100, 280],
      where: '연료통에서 엔진까지 이어지는 호스입니다. 연결부를 따라가며 봅니다.',
      look: '갈라짐, 굳음, 연결부 풀림, 연료 냄새가 있는지 확인합니다.' },
    { key: 'battery', t: '배터리', group: 'gear', pin: [132, 160], view: [60, 100, 220],
      where: '배터리 상자 안의 배터리와 연결 단자입니다.',
      look: '단자 부식, 고정 상태, 충전 상태를 확인합니다.' },
    { key: 'impeller', t: '냉각수 펌프 임펠러', group: 'eng', pin: [338, 282], view: [235, 170, 240], inner: true,
      where: '엔진 하부 안쪽에 있어 겉에서는 보이지 않습니다. 내부 보기에서만 도식으로 보여 줍니다.',
      look: '직접 열어 보기는 어려워서, 마지막으로 교체한 시기를 정비 영수증으로 확인합니다.',
      warn: '임펠러는 물 없이 돌리면 쉽게 상합니다. 육상 매물에서 시동을 걸어 보라는 말에는 정비사와 상의하세요.' },
  ];
  const FULL = [0, 20, 640];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  /* 번호 핀과 단계 버튼 */
  const pins = STEPS.map((s, i) => {
    const b = el('button', 'v3__pin', String(i + 1)); b.type = 'button';
    b.setAttribute('aria-label', `${i + 1}. ${s.t}`); b.dataset.name = s.t; b.addEventListener('click', () => select(i));
    pinsEl.appendChild(b); return b;
  });
  stepsEl.replaceChildren(...STEPS.map((s, i) => {
    const b = el('button', 'v3__chip'); b.type = 'button';
    b.append(el('i', '', String(i + 1)), el('span', '', s.t));
    b.addEventListener('click', () => select(i)); return b;
  }));

  /* 확대 이동 */
  let cur = FULL.slice(), goal = FULL.slice(), raf = 0;
  function paint() {
    const [x, y, w] = cur, h = w * 9 / 16;
    svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
    pins.forEach((p, i) => {
      const [px, py] = STEPS[i].pin;
      const lp = (px - x) / w * 100; p.classList.toggle('flip', lp > 58); p.style.left = lp + '%'; p.style.top = ((py - y) / h * 100) + '%';
      p.hidden = STEPS[i].inner && !inner;
    });
  }
  function tween() {
    cancelAnimationFrame(raf);
    if (reduce) { cur = goal.slice(); return paint(); }
    const step = () => {
      cur = cur.map((v, i) => v + (goal[i] - v) * 0.16); paint();
      if (cur.some((v, i) => Math.abs(goal[i] - v) > 0.4)) raf = requestAnimationFrame(step); else { cur = goal.slice(); paint(); }
    };
    raf = requestAnimationFrame(step);
  }

  /* 내부 보기 */
  let inner = false, forced = false, current = 0;
  const xBtn = $('#v3-x');
  function setInner(on) { inner = on; svg.classList.toggle('v3-in', on); xBtn.setAttribute('aria-pressed', String(on)); paint(); }
  xBtn.addEventListener('click', () => { forced = false; setInner(!inner); });
  $('#v3-all').addEventListener('click', () => { current = -1; if (forced) { forced = false; setInner(false); } mark(null); goal = FULL.slice(); tween(); renderDetail(); });

  function mark(key) {
    svg.classList.toggle('v3-sel', !!key);
    svg.querySelectorAll('[data-k]').forEach(n => n.classList.toggle('hl', n.dataset.k === key));
    pins.forEach((p, i) => p.classList.toggle('on', STEPS[i].key === key));
    stepsEl.querySelectorAll('.v3__chip').forEach((c, i) => c.classList.toggle('on', STEPS[i].key === key));
  }
  function renderDetail() {
    if (current < 0) {
      detailEl.replaceChildren(el('div', 'v3__n', '전체 보기'), el('h4', '', '번호를 눌러 보세요'),
        el('p', '', '그림의 번호나 아래 버튼을 누르면 그 부품을 확대하고, 무엇을 보는지 알려 드립니다.'), el('p', '', NOTE));
      return;
    }
    const s = STEPS[current];
    const p1 = el('p'), p2 = el('p');
    p1.append(el('b', '', '어디를 보나요 '), document.createTextNode(s.where));
    p2.append(el('b', '', '이런 모양이면 확인하세요 '), document.createTextNode(s.look));
    const kids = [el('div', 'v3__n', `${current + 1} / ${STEPS.length}`), el('h4', '', s.t), p1, p2];
    if (s.warn) { const w = el('div', 'v3__warn'); w.append(el('b', '', '주의 '), document.createTextNode(s.warn)); kids.push(w); }
    detailEl.replaceChildren(...kids);
  }
  const NOTE = '일반적인 개념도입니다. 실제 부품의 모양과 위치는 모델마다 다르고, 이 그림은 선박의 상태를 판단하거나 보증하지 않습니다.';

  function select(i) {
    if (window.hlEvent) window.hlEvent('diagram');
    current = (i + STEPS.length) % STEPS.length;
    const s = STEPS[current];
    if (s.inner) { forced = true; setInner(true); } else if (forced) { forced = false; setInner(false); }
    goal = s.view.slice(); mark(s.key); renderDetail(); tween();
    const on = stepsEl.querySelector('.on'); if (on) stepsEl.scrollTo({ left: on.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
  }
  $('#v3-prev').addEventListener('click', () => select(current < 0 ? STEPS.length - 1 : current - 1));
  $('#v3-next').addEventListener('click', () => select(current < 0 ? 0 : current + 1));
  $('#v3-cl').addEventListener('click', () => {            // 이 부품과 관련된 글 체크리스트를 연다
    const g = current < 0 ? 'hull' : STEPS[current].group;
    const ul = document.querySelector(`ul[data-group="${g}"]`), d = ul && ul.closest('details');
    if (!d) return; d.open = true; d.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  });
  current = -1; paint(); renderDetail();
})();
