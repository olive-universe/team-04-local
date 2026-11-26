import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // 1. 기존 관리자 계정 조회 또는 기본 운영자 프로필 생성
  let adminUser = await prisma.user.findFirst({
    where: { isAdmin: true },
  });

  if (!adminUser) {
    adminUser = await prisma.user.upsert({
      where: { id: "marine-admin-seed" },
      create: {
        id: "marine-admin-seed",
        nickname: "마린딜러 운영팀",
        isAdmin: true,
        isVerifiedDealer: true,
        companyName: "마린딜러 공식",
      },
      update: { isAdmin: true },
    });
  }

  const initialPosts = [
    {
      category: "contract",
      title: "[필독] 중고 요트·보트 잔금 전 동력수상레저기구 등록원부 및 압류·저당 확인법",
      content: `중고 보트나 요트를 개인 간 또는 딜러를 통해 매수하실 때 잔금 지급 전 반드시 확인해야 할 핵심 서류 3가지입니다.

1. 동력수상레저기구 등록원부 (갑부 · 을부)
- 시·군·구청 또는 수상레저종합정보시스템에서 발급 가능하며, 현재 등록된 소유자와 판매자의 신분증이 일치하는지 대조하세요.
- 을부에 선박저당권이나 압류 내역이 남아 있다면 잔금과 동시에 말소 조건을 계약서에 명시해야 합니다.

2. 선박안전기술공단(KOMSA) 검사증서
- 정기검사 및 중간검사 유효기간이 지나지 않았는지, 선체에 장착된 선외기·선내기 마력수가 검사증서와 동일한지 명판을 직접 확인하세요.

3. 안전검사필증 및 보험 가입 여부
- 수상레저안전법에 따른 기구보험 가입 증권을 확인하시고, 인도 당일 양도증명서·인감증명서(또는 본인서명사실확인서)를 수령하시면 명의이전이 완료됩니다.`,
      hasSpecSheet: true,
      japanSourceUrl: null,
      japanPriceManYen: null,
      vesselLengthFt: null,
    },
    {
      category: "japan_import",
      title: "[일본 직수입 분석] 야마하 UF-27 피싱크루저 (27ft · 선외기 225마력) 국내 반입 예상가 분석",
      content: `일본 규슈(후쿠오카 인근) 마리나에 출품된 야마하(YAMAHA) UF-27 모델의 현지 출품가 기준 국내 반입 총비용 분석입니다.

■ 선박 주요 제원 요약
- 선종: 야마하 UF-27 (워크어라운드 피싱 보트)
- 전장: 27피트 (약 8.2m) / 선실 캐빈 및 화장실 구비
- 엔진: 야마하 4스트로크 225마력 (현지 가동시간 약 680시간 표기)

■ 국내 반입 시 체크포인트
- 위 계산표의 금액은 RORO/컨테이너 해상운송비와 관세(8%)·부가세(10%), KOMSA 신규 안전검사 대행료를 모두 포함한 보수적 추정치입니다.
- 선적 전 현지 선저(선체 하부) 따개비 상태와 엔진 압축압력 점검 영상 확인을 권장하며, 수입 대행이 필요하신 분은 인증 마린딜러에게 댓글로 문의해 주세요.`,
      hasSpecSheet: true,
      japanSourceUrl: "https://www.boatworld.jp/",
      japanPriceManYen: 290,
      vesselLengthFt: 27,
    },
    {
      category: "inspection",
      title: "[검수 가이드] 선외기 중고 보트 시운전 시 현장에서 꼭 봐야 할 5가지 체크리스트",
      content: `마리나에서 매물을 직접 보실 때 사진만으로는 알기 어려운 현장 점검 포인트입니다.

1. 냉간 시동성: 판매자에게 미리 시동을 걸어두지 말아 달라고 요청한 뒤, 차가운 상태에서 일발 시동이 걸리는지 확인하세요.
2. 냉각수(검수수) 배출 압력: 시동 직후 엔진 옆구리에서 냉각수가 힘차게 뿜어져 나오는지 반드시 육안 확인하세요.
3. 틸트·트림 유압 실린더: 선외기를 끝까지 올리고 내릴 때 유압유 누유나 소음이 없는지 살펴보세요.
4. 선체 트랜섬(선외기 거치대) 크랙 여부: 무거운 선외기가 매달리는 뒤판에 실금이나 수리 흔적이 있는지 확인하세요.
5. 계기판 가동시간(Hour) 및 경고등: 시운전 중 알피엠(RPM)이 정상 최고 회전수까지 부드럽게 올라가는지 체크하세요.`,
      hasSpecSheet: true,
      japanSourceUrl: null,
      japanPriceManYen: null,
      vesselLengthFt: null,
    },
  ];

  for (const post of initialPosts) {
    const exists = await prisma.boardPost.findFirst({
      where: { title: post.title },
    });

    if (!exists) {
      await prisma.boardPost.create({
        data: {
          authorId: adminUser.id,
          category: post.category,
          title: post.title,
          content: post.content,
          hasSpecSheet: post.hasSpecSheet,
          japanSourceUrl: post.japanSourceUrl,
          japanPriceManYen: post.japanPriceManYen,
          vesselLengthFt: post.vesselLengthFt,
        },
      });
      console.log("등록 완료:", post.title);
    } else {
      console.log("이미 존재함(건너뜀):", post.title);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
