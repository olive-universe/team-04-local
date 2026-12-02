// 부산 면제교육기관 5곳 · 값은 iji/mvp/mvp-scope.md 카드 표(면제교육기관 CSV 22~26행) 글자 그대로
// 화면에서는 [확인 필요] 대신 "확인 중"으로 보인다. 모든 카드의 확인한 날: 2026-12-01
var ORGS = [
  {
    row: 22,
    name: "부산(수영)",
    runner: "부산조종면허시험장",
    license: "일반 2급",
    cost: "80만원",
    badge: "2020년 기준",
    memo: "2020-09-09 답변",
    gov: "국민내일배움카드 지원 2급 146,700원 (약 18~20%) · 2026년부터 국비 과정 연 10회로 축소",
    url: "http://www.jojong.net/",
    linkText: "기관 누리집 열기"
  },
  {
    row: 23,
    name: "부산요트(수영)",
    runner: "부산조종면허시험장",
    license: "요트",
    cost: "확인 중",
    badge: "",
    memo: "원문: \"연합회 안내 85만원 이내\"",
    gov: "국민내일배움카드 지원 요트 163,000원 · 2026년부터 국비 과정 축소",
    url: "http://www.jojong.net/",
    linkText: "기관 누리집 열기"
  },
  {
    row: 24,
    name: "부산(기장)",
    runner: "",
    license: "일반 2급",
    cost: "확인 중",
    badge: "",
    memo: "기관 홈페이지를 아직 못 찾았어요",
    gov: "",
    url: "https://boat.kcg.go.kr/home/custCnter/ntcInfo/infoView4.do",
    linkText: "해경 교육기관 목록 열기"
  },
  {
    row: 25,
    name: "부산(영도)",
    runner: "국립한국해양대학교 평생교육원",
    license: "일반 2급",
    cost: "확인 중",
    badge: "",
    memo: "2025년 공고 본문에 비용이 없어요",
    gov: "",
    url: "https://www.kmou.ac.kr/edu/na/ntt/selectNttInfo.do?nttSn=10366008",
    linkText: "기관 공고 열기"
  },
  {
    row: 26,
    name: "부산요트(영도)",
    runner: "국립한국해양대학교 평생교육원",
    license: "요트",
    cost: "비정기 무료 과정",
    badge: "2021년 기준",
    memo: "2021년 공고",
    gov: "",
    url: "https://www.kmou.ac.kr/edu/na/ntt/selectNttInfo.do?nttSn=10303428",
    linkText: "기관 공고 열기"
  }
];

var CHECKED = "2026-12-01";

function el(tag, className, text) {
  var node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function renderOrg(org) {
  var card = el("article", "org-card");

  // 1. 기관 이름
  card.appendChild(el("h3", "", org.name));
  if (org.runner) card.appendChild(el("p", "runner", org.runner));

  // 2. 면허
  card.appendChild(el("span", "license", org.license));

  // 3. 비용과 기준 연도 (+ 국비지원 원문 한 줄)
  var cost = el("div", "cost");
  cost.appendChild(el("span", "cost-label", "비용 "));
  cost.appendChild(el("span", "cost-main", org.cost));
  if (org.badge) cost.appendChild(el("span", "badge", org.badge));
  if (org.memo) cost.appendChild(el("span", "cost-memo", org.memo));
  if (org.gov) {
    var gov = el("p", "gov");
    gov.appendChild(el("b", "", "국비지원 안내 원문 · "));
    gov.appendChild(document.createTextNode(org.gov));
    cost.appendChild(gov);
  }
  card.appendChild(cost);

  // 4. 누리집 링크 (새 창)
  var link = el("a", "org-link", org.linkText + " ↗");
  link.href = org.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  card.appendChild(link);

  // 5. 출처와 확인한 날
  card.appendChild(el("p", "source",
    "출처: 팀 면제교육기관 조사표 " + org.row + "행 · 확인한 날 " + CHECKED));

  return card;
}

function init() {
  var list = document.getElementById("org-list");
  ORGS.forEach(function (org) { list.appendChild(renderOrg(org)); });

  var target = document.getElementById("orgs");
  document.getElementById("go-orgs").addEventListener("click", function () {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    target.focus({ preventScroll: true });
  });
}

document.addEventListener("DOMContentLoaded", init);
