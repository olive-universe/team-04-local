export interface ContactViolationResult {
  blocked: boolean;
  reason: string | null;
  maskedText: string;
}

/**
 * 연락처·외부 링크 차단 검사.
 * - 전각 숫자(０１０)는 NFKC로 바꿔서 검사함.
 * - 숫자 사이를 띄운 변형(0 1 0 …)과 한글 숫자(공일공 …)도 잡음.
 * - 연식 나열(2020 2021 …), 큰 금액(100000000원), 영어 문장, admin·waterline 같은 단어는 막지 않도록 좁게 잡음.
 * 완벽한 차단은 아니고 흔한 우회를 줄이는 1차 방어선임.
 */

// 010-1234-5678, 02-123-4567 등 (앞뒤에 다른 숫자가 붙어 있으면 제외)
const PHONE_REGEX =
  /(?<!\d)(?:01[016789]|02|0[3-6][0-9]|070|080|050[0-9])[\s.\-_/]*\d{3,4}[\s.\-_/]*\d{4}(?!\d)/g;

// 한 자리씩 띄운 숫자: 0 1 0 1 2 3 4 5 6 7 8
const SINGLE_SPACED_DIGITS_REGEX = /(?<!\d)(?:\d[\s.\-_/]+){7,}\d(?!\d)/g;

// 구분 없이 이어진 10자리 이상 숫자
const LONG_DIGITS_REGEX = /(?<!\d)\d{10,}(?!\d)/g;

// 공일공 일이삼사 오육칠팔 처럼 한글 숫자만 8개 이상 이어진 경우
const KOREAN_DIGITS_REGEX = /(?:[공영일이삼사오육칠팔구][\s.\-_/]{0,2}){8,}/g;

// 아이디@도메인.com / 아이디 골뱅이 도메인 점 com. 골뱅이·@가 있어야 이메일로 봄
const EMAIL_REGEX =
  /[a-z0-9._%+-]+\s*(?:@|＠|\(at\)|\[at\]|골뱅이)\s*[a-z0-9-]+(?:\s*(?:\.|．|점|\(dot\)|\[dot\])\s*[a-z0-9-]+)+/gi;

// 카톡 abc123, 인스타 abc_12 처럼 이름 뒤에 ID가 붙은 경우
const MESSENGER_REGEX =
  /(?:카톡|카카오톡|오픈톡|오픈채팅|(?<![a-z])kakao(?:talk)?|텔레그램|(?<![a-z])telegram|인스타(?:그램)?|(?<![a-z])instagram|위챗|(?<![a-z])wechat|왓츠앱|(?<![a-z])whatsapp)[\s:：=\-_/]*[a-z0-9_.-]{2,}/gi;

// line·dm·라인·디엠은 일반 단어와 겹치므로 「콜론/등호 + ID」 또는 「숫자가 든 ID」일 때만 차단
const AMBIGUOUS_MESSENGER_REGEX =
  /(?<![a-z])(?:line|dm|라인|디엠)(?:\s*[:：=]\s*[a-z0-9_.-]{2,}|\s+[a-z_.-]*\d[a-z0-9_.-]*)/gi;

const EXTERNAL_URL_REGEX =
  /(?:https?:\/\/|www\.|open\.kakao\.com\/|t\.me\/|line\.me\/|instagram\.com\/|pf\.kakao\.com\/)\S+/gi;

// lastIndex 상태가 남지 않도록 search로 검사함
function hasMatch(re: RegExp, text: string): boolean {
  return text.search(re) !== -1;
}

export function inspectAndMaskContact(input: string): ContactViolationResult {
  const text = input.normalize("NFKC");
  let maskedText = text;
  let blocked = false;
  let reason: string | null = null;

  if (hasMatch(EXTERNAL_URL_REGEX, text)) {
    blocked = true;
    reason = "외부 링크 및 메신저 초대 URL은 안전거래 보호를 위해 입력할 수 없습니다.";
    maskedText = maskedText.replace(EXTERNAL_URL_REGEX, "[외부링크 차단됨]");
  }

  const phoneRegexes = [PHONE_REGEX, SINGLE_SPACED_DIGITS_REGEX, LONG_DIGITS_REGEX, KOREAN_DIGITS_REGEX];
  if (phoneRegexes.some((re) => hasMatch(re, text))) {
    blocked = true;
    reason ??= "휴대폰·유선 전화번호는 직거래 사고 방지를 위해 입력할 수 없습니다.";
    for (const re of phoneRegexes) maskedText = maskedText.replace(re, "[연락처 차단됨]");
  }

  if (hasMatch(EMAIL_REGEX, text)) {
    blocked = true;
    reason ??= "이메일 주소 대신 플랫폼 내 1:1 안전 메시지함을 이용해 주세요.";
    maskedText = maskedText.replace(EMAIL_REGEX, "[이메일 차단됨]");
  }

  if (hasMatch(MESSENGER_REGEX, text) || hasMatch(AMBIGUOUS_MESSENGER_REGEX, text)) {
    blocked = true;
    reason ??= "카카오톡·라인·텔레그램·DM 등 외부 메신저 안내 및 ID 공유는 차단됩니다.";
    maskedText = maskedText
      .replace(MESSENGER_REGEX, "[외부메신저 차단됨]")
      .replace(AMBIGUOUS_MESSENGER_REGEX, "[외부메신저 차단됨]");
  }

  return { blocked, reason, maskedText };
}

export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return "***";
  if (digits.length <= 8) {
    return `${digits.slice(0, 2)}-***-${digits.slice(-2)}`;
  }
  return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
}
