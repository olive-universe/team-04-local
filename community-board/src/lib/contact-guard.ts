export interface ContactViolationResult {
  blocked: boolean;
  reason: string | null;
  maskedText: string;
}

const PHONE_REGEX =
  /(?:01[016789]|02|0[3-6][0-9]|070|080|050[0-9])[\s.\-_/]*\d{3,4}[\s.\-_/]*\d{4}/g;

const SPACED_DIGITS_REGEX = /(?:\d[\s.\-_/]*){8,13}/g;

const EMAIL_REGEX =
  /[a-zA-Z0-9._%+-]+[\s]*[@＠(（\[]*(?:at|골뱅이)?[\s]*[\]\s)）]*[a-zA-Z0-9.-]+[\s]*[.．점dot]+[\s]*[a-zA-Z]{2,}/gi;

const MESSENGER_REGEX =
  /(?:카톡|카카오톡|오픈톡|오픈채팅|kakao|kakaotalk|라인|line|텔레그램|telegram|인스타|instagram|insta|디엠|dm|위챗|wechat|왓츠앱|whatsapp)[\s:：=\-_/]*[a-zA-Z0-9_.-]{2,}/gi;

const EXTERNAL_URL_REGEX =
  /(?:https?:\/\/|www\.|open\.kakao\.com\/|t\.me\/|line\.me\/|instagram\.com\/|pf\.kakao\.com\/)\S+/gi;

export function inspectAndMaskContact(input: string): ContactViolationResult {
  let maskedText = input;
  let blocked = false;
  let reason: string | null = null;

  if (EXTERNAL_URL_REGEX.test(input)) {
    blocked = true;
    reason = "외부 링크 및 메신저 초대 URL은 안전거래 보호를 위해 입력할 수 없습니다.";
    maskedText = maskedText.replace(EXTERNAL_URL_REGEX, "[외부링크 차단됨]");
  }

  if (PHONE_REGEX.test(input) || SPACED_DIGITS_REGEX.test(input)) {
    blocked = true;
    reason ??= "휴대폰·유선 전화번호는 직거래 사고 방지를 위해 입력할 수 없습니다.";
    maskedText = maskedText
      .replace(PHONE_REGEX, "[연락처 차단됨]")
      .replace(SPACED_DIGITS_REGEX, (m) =>
        m.replace(/\D/g, "").length >= 8 ? "[숫자연락처 차단됨]" : m,
      );
  }

  if (EMAIL_REGEX.test(input)) {
    blocked = true;
    reason ??= "이메일 주소 대신 플랫폼 내 1:1 안전 메시지함을 이용해 주세요.";
    maskedText = maskedText.replace(EMAIL_REGEX, "[이메일 차단됨]");
  }

  if (MESSENGER_REGEX.test(input)) {
    blocked = true;
    reason ??= "카카오톡·라인·텔레그램·DM 등 외부 메신저 안내 및 ID 공유는 차단됩니다.";
    maskedText = maskedText.replace(MESSENGER_REGEX, "[외부메신저 차단됨]");
  }

  // 마지막 인덱스 잔여 방지용 초기화
  PHONE_REGEX.lastIndex = 0;
  SPACED_DIGITS_REGEX.lastIndex = 0;
  EMAIL_REGEX.lastIndex = 0;
  MESSENGER_REGEX.lastIndex = 0;
  EXTERNAL_URL_REGEX.lastIndex = 0;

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
