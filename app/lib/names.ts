// The nickname a player picks. Checked in the browser for a quick answer and
// again on the server, since other people see it.

export const NAME_MAX = 8;

/** Everyday words that contain a blocked one; taken out before checking. */
const FINE = ["幹部", "幹練", "幹勁", "幹事", "幹線", "幹員", "能幹", "主幹", "骨幹", "樹幹", "才幹", "苦幹", "體操", "操場", "早操", "做操"];

const BLOCKED = [
  "幹", "操你", "操妳", "操他", "操她", "操爆", "干你", "干妳", "肏", "屌", "靠北", "靠杯", "靠悲", "靠腰", "靠夭", "哭夭", "機掰", "機八", "機歪", "雞掰", "雞巴", "雞八", "雞歪",
  "你媽的", "他媽", "她媽", "媽的", "你娘", "恁娘", "林娘", "拎娘", "尼瑪", "草泥馬", "法克", "去死", "找死", "死全家", "自殺", "殺人", "王八", "混蛋", "滾蛋", "廢物", "人渣", "敗類",
  "白痴", "白癡", "智障", "腦殘", "低能", "北七", "神經病", "賤", "婊", "妓", "三小", "殺小", "洨", "懶叫", "懶覺", "屁眼", "吃屎", "狗屎",
  "色情", "做愛", "性交", "性愛", "強姦", "強暴", "輪姦", "陰莖", "陰道", "龜頭", "奶子", "巨乳", "約炮", "約砲", "打炮", "打砲", "傻逼", "傻b", "煞筆", "牛逼", "裝逼",
  "他妈", "你妈", "妈的", "干死", "鸡巴", "贱", "强奸", "白痴", "废物", "脑残",
  "ㄍㄋ", "ㄐㄅ", "ㄐㄐ", "ㄎㄅ", "ㄇㄉ",
  "fuck", "fuk", "fck", "shit", "bitch", "cunt", "nigger", "nigga", "asshole", "pussy", "penis", "vagina", "porn", "whore", "slut", "bastard", "faggot", "rape", "cnm", "nmsl", "wtf", "tmd",
];
/** Names that would pass for the organizers or a real, respected person. */
const RESERVED = ["證嚴", "上人", "官方", "管理員", "客服", "基金會", "admin"];

/** Writes a name plainly, so spaces, symbols, full-width letters and digits-for-letters don't hide a word. */
function plain(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}
const unleet = (text: string) => text.replace(/[013457]/g, (d) => ({ "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t" })[d] ?? d);

export function hasBadWord(text: string): boolean {
  let t = plain(text);
  for (const word of FINE) t = t.replaceAll(word, "|");
  const spelled = unleet(t);
  return BLOCKED.some((w) => t.includes(w) || spelled.includes(w));
}

export const tidyName = (text: string) => text.normalize("NFKC").trim().replace(/\s+/g, " ");

/** Why a name can't be used, in words for the player; null when it is fine. */
export function nameProblem(raw: string): string | null {
  const name = tidyName(raw);
  if (!name) return "幫自己取個名字吧";
  if ([...name].length > NAME_MAX) return `名字最多 ${NAME_MAX} 個字`;
  if (hasBadWord(name)) return "這個名字不太適合，換一個吧";
  if (!/^[\p{Script=Han}\p{Script=Bopomofo}A-Za-z0-9 ・·_-]+$/u.test(name)) return "名字只能用中文、英文和數字";
  if (!/[\p{Script=Han}\p{Script=Bopomofo}A-Za-z]/u.test(name)) return "名字裡要有中文或英文字";
  if ((name.match(/\d/g) ?? []).length > 4) return "請不要放電話或其他號碼";
  if (RESERVED.some((w) => plain(name).includes(w))) return "這個名字保留給主辦單位，換一個吧";
  return null;
}

export const isGoodName = (text: unknown): text is string => typeof text === "string" && text === tidyName(text) && nameProblem(text) === null;
