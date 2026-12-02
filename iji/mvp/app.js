// 요트·보트 조종면허 길 찾기 v1 · 데이터는 ./assets/sample.json 에서 읽는다 (화면에 결과를 고정하지 않음)
// 손님이 면허 · 길 · 동네를 바꿀 때마다 결과 카드와 '왜 나왔나' 근거를 다시 그린다.
// 맞는 항목이 없으면 조건이 가장 많이 맞는 항목을 안내 문구와 함께 보여 준다.

var DATA_URL = "./assets/sample.json";
var state = { license: "any", path: "any", area: "any" };
var DATA = null;
var events = []; // data-flow.md 표 3 events 모양. 누가 했는지 칸 없음, 새로고침하면 사라짐

var LABEL = { license: "면허", path: "길", area: "동네" };
var PATH_NAME = { exam: "시험 길", edu: "면제교육 길" };

function el(tag, className, text) {
  var node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/* ---------- 조건 맞추기 ---------- */

function checks(item) {
  var c = item.conditions;
  return {
    license: state.license === "any" || c.license.indexOf(state.license) !== -1,
    path: state.path === "any" || c.path === state.path,
    area: state.area === "any" || c.area.indexOf(state.area) !== -1
  };
}

// 점수: 면허 3 · 길 2 · 동네 1 (면허가 가장 바꾸기 어려운 조건이라서 [가정])
function score(ok) {
  return (ok.license ? 3 : 0) + (ok.path ? 2 : 0) + (ok.area ? 1 : 0);
}

function findResults() {
  var scored = DATA.guide_items.map(function (item) {
    var ok = checks(item);
    return { item: item, ok: ok, score: score(ok) };
  });
  var exact = scored.filter(function (s) { return s.score === 6; });
  if (exact.length) return { exact: true, list: exact };

  var best = Math.max.apply(null, scored.map(function (s) { return s.score; }));
  return { exact: false, list: scored.filter(function (s) { return s.score === best; }) };
}

function optionLabel(key, value) {
  var q = DATA.questions.filter(function (x) { return x.key === key; })[0];
  var o = q.options.filter(function (x) { return x.value === value; })[0];
  return o ? o.label : value;
}

/* ---------- 그리기 ---------- */

function renderReason(entry) {
  var item = entry.item;
  var box = el("div", "reason");
  box.appendChild(el("p", "reason-title", "왜 이 결과가 나왔나요"));

  var ul = el("ul", "reason-list");
  ["license", "path", "area"].forEach(function (key) {
    if (state[key] === "any") return;
    var have;
    if (key === "license") have = item.conditions.license.join(" · ");
    if (key === "path") have = PATH_NAME[item.conditions.path];
    if (key === "area") have = item.conditions.area.join(" · ");
    var li = el("li", entry.ok[key] ? "is-ok" : "is-miss");
    li.appendChild(el("span", "mark", entry.ok[key] ? "맞음" : "다름"));
    li.appendChild(document.createTextNode(
      LABEL[key] + ": 고른 것 " + optionLabel(key, state[key]) + " → 이곳 " + have));
    ul.appendChild(li);
  });
  if (ul.children.length) box.appendChild(ul);

  box.appendChild(el("p", "reason-src", item.reason));
  if (item.notice) box.appendChild(el("p", "reason-notice", item.notice));
  return box;
}

function renderCard(entry) {
  var item = entry.item;
  var card = el("article", "org-card");
  var head = el("div", "card-head");
  var main = el("div", "card-main");
  card.appendChild(head);
  card.appendChild(main);

  head.appendChild(el("p", "item-step", item.step));
  head.appendChild(el("h3", "", item.title));
  if (item.body) head.appendChild(el("p", "runner", item.body));
  head.appendChild(el("span", "license", item.conditions.license.join(" · ")));

  var cost = el("div", "cost");
  cost.appendChild(el("span", "cost-label", "비용 "));
  cost.appendChild(el("span", "cost-main", item.cost));
  if (item.badge) cost.appendChild(el("span", "badge", item.badge));
  if (item.memo) cost.appendChild(el("span", "cost-memo", item.memo));
  if (item.gov) {
    var gov = el("p", "gov");
    gov.appendChild(el("b", "", "국비지원 안내 원문 · "));
    gov.appendChild(document.createTextNode(item.gov));
    cost.appendChild(gov);
  }
  main.appendChild(cost);

  // 다음 일정 · 비용에 든 것 · 신청 대상 (sample.json details)
  if (item.details && item.details.length) {
    var dl = el("dl", "details");
    item.details.forEach(function (d) {
      var row = el("div");
      row.appendChild(el("dt", "", d.label));
      row.appendChild(el("dd", "", d.text));
      dl.appendChild(row);
    });
    main.appendChild(dl);
  }

  // 연락 전에 물어볼 말 (질문 예시, 사실 아님)
  if (item.ask && item.ask.length) {
    var ask = el("div", "ask");
    ask.appendChild(el("p", "ask-title", "연락 전에 물어볼 말"));
    var ol = el("ul", "ask-list");
    item.ask.forEach(function (q) { ol.appendChild(el("li", "", q)); });
    ask.appendChild(ol);
    main.appendChild(ask);
  }

  main.appendChild(renderReason(entry));

  if (item.source_url) {
    var link = el("a", "org-link", item.link_text + " ↗");
    link.href = item.source_url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    main.appendChild(link);
  }

  var src = "출처: " + item.source_label;
  if (item.checked_on) src += " · 확인한 날 " + item.checked_on;
  main.appendChild(el("p", "source", src));
  return card;
}

function render() {
  var result = findResults();
  var list = document.getElementById("org-list");
  var notice = document.getElementById("result-notice");
  list.textContent = "";

  if (result.exact) {
    notice.className = "result-notice";
    notice.textContent = "고른 조건에 맞는 곳이 " + result.list.length + "곳 있어요.";
  } else {
    var missing = ["license", "path", "area"].filter(function (k) {
      return !result.list[0].ok[k];
    }).map(function (k) { return LABEL[k]; });
    notice.className = "result-notice is-near";
    notice.textContent = "고른 조건에 딱 맞는 곳은 없어요. " + missing.join(" · ") +
      " 조건만 다른, 가장 가까운 곳 " + result.list.length + "곳을 보여 드려요.";
  }

  document.getElementById("result-summary").textContent = summaryLine(result.list);
  result.list.forEach(function (entry) { list.appendChild(renderCard(entry)); });
}

// 결과 요약 한 줄: 순위를 매기지 않고 '가격 확인 · 확인 중 · 다음 일정 있음'만 센다
function summaryLine(list) {
  var known = 0, unknown = 0, next = 0;
  list.forEach(function (e) {
    if (e.item.cost.indexOf("확인 중") !== -1) unknown++; else known++;
    (e.item.details || []).forEach(function (d) {
      if (d.label === "다음 일정" && d.text.indexOf("확인 중") !== 0) next++;
    });
  });
  return "가격이 확인된 곳 " + known + " · 가격 확인 중 " + unknown + " · 다음 일정이 공지된 곳 " + next;
}

function renderQuestions() {
  var form = document.getElementById("finder");
  DATA.questions.forEach(function (q) {
    var fs = el("fieldset", "q");
    fs.appendChild(el("legend", "", q.label));
    var row = el("div", "q-options");
    q.options.forEach(function (o) {
      var label = el("label", "opt");
      var input = el("input");
      input.type = "radio";
      input.name = q.key;
      input.value = o.value;
      if (o.value === state[q.key]) input.checked = true;
      label.appendChild(input);
      label.appendChild(el("span", "", o.label));
      row.appendChild(label);
    });
    fs.appendChild(row);
    form.appendChild(fs);
  });

  form.addEventListener("change", function (e) {
    if (!e.target.name) return;
    state[e.target.name] = e.target.value;
    events.push({
      id: "e-" + String(events.length + 1).padStart(3, "0"),
      at: new Date().toISOString().slice(0, 16),
      action: "choose",
      category: e.target.name,
      target_id: e.target.value
    });
    render();
  });
}

function renderMarket() {
  var m = DATA.meta.market;
  var p = document.getElementById("market-note");
  if (!m || !p) return;
  p.textContent = "참고: 해양경찰청 조종면허 현황 2025년 '부산' 칸은 " + m.busan_new_licenses_2025 +
    "명, 전국은 " + m.national_new_licenses_2025 + "명이에요. 부산 칸이 면허를 내준 곳 기준인지 사는 곳 기준인지는 확인 중이에요.";
}

function showLoadError() {
  document.getElementById("finder").hidden = true;
  document.getElementById("load-error").hidden = false;
}

/* ---------- 시작 ---------- */

function init() {
  var target = document.getElementById("orgs");
  document.getElementById("go-orgs").addEventListener("click", function () {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    target.focus({ preventScroll: true });
  });

  fetch(DATA_URL)
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      DATA = data;
      renderQuestions();
      renderMarket();
      render();
    })
    .catch(showLoadError);
}

document.addEventListener("DOMContentLoaded", init);
