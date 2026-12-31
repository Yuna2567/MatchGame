// 靜思語, copied word for word from Tzu Chi's own pages. Never reword one, and
// add new ones only from a page or book that quotes 證嚴上人 directly.

/** 慈濟加拿大, marked there 「恭錄自證嚴上人《靜思語》」. */
const CANADA = "https://tzuchi.ca/zh-hant/zh-hant-master-cheng-yen/jing-si-aphorisms/";
/** 慈濟人文志業, 「靜思語二十年」. */
const TWENTY = "https://web.tzuchiculture.org.tw/?mp=1127";
/** 大愛 證嚴上人法音集, 「靜思語。三十載」: the lines volunteers named as their favourites. */
const THIRTY = "https://tcmaster.daai.tv/2019/09/01/靜思語。三十載/";

export const JINGSI_WORDS: { text: string; from: string }[] = [
  { text: "一個人的快樂，不是因為他擁有的多，而是因為他計較得少。", from: CANADA },
  { text: "把握時間，珍惜空間，人與人之間要感恩、尊重、愛。", from: CANADA },
  { text: "要原諒一個無心傷害人的人，不能做一個輕易就被別人傷害的人。", from: CANADA },
  { text: "生命的字典，不要有難字；面對困難，要堅定信心努力克服。", from: CANADA },
  { text: "美滿的人生，不在物質、權勢、名利及地位，而在人與人之間的關愛與情誼。", from: CANADA },
  { text: "不要小看自己，人有無限的可能。", from: TWENTY },
  { text: "理直氣要和，得理要饒人", from: TWENTY },
  { text: "前腳走，後腳放", from: TWENTY },
  { text: "口說一句好話，如口出蓮花；口說一句壞話，如口吐毒蛇。", from: THIRTY },
  { text: "知福，惜福，再造福。", from: THIRTY },
  { text: "生氣就是拿別人的過錯懲罰自己", from: THIRTY },
  { text: "分秒不空過，步步踏實做。", from: THIRTY },
  { text: "時時好心就是時時好日", from: THIRTY },
  { text: "屋寬不如心寬。", from: THIRTY },
  { text: "人與人之間能彼此感恩就是福", from: THIRTY },
  { text: "紛亂的心田，開不出智慧的花朵。", from: THIRTY },
  { text: "寧靜最美，安定最樂。", from: THIRTY },
  { text: "說你所做，做你所說。", from: THIRTY },
  { text: "原諒別人就是善待自己", from: THIRTY },
  { text: "青山無所爭，福田用心耕。", from: THIRTY },
  { text: "對的事，做就對了。", from: THIRTY },
  { text: "時時感恩，處處感恩，人人感恩，事事感恩。", from: THIRTY },
];
