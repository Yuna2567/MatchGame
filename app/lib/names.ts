// The nickname a player picks. Checked in the browser for a quick answer and
// again on the server, since other people see it.
//
// Two passes. Patterns catch Chinese and Taiwanese words along with characters
// that sound the same (北七／八七／靠杯／幹你娘…). The word lists catch other
// languages, written in Latin letters (names can only use Chinese, Bopomofo
// and Latin letters, so kana, hangul and Cyrillic never get this far).

export const NAME_MAX = 8;

/** Everyday words that contain a blocked one; taken out before checking. */
const FINE = [
  "幹部", "幹練", "幹勁", "幹事", "幹線", "幹員", "能幹", "主幹", "骨幹", "樹幹", "才幹", "苦幹", "實幹", "幹活",
  "教練", "睡懶覺", "白木耳", "柏木", "媽媽的", "妈妈的", "小馬的", "體操", "操場", "早操", "做操", "操作", "操心", "情操",
  "dickson", "dickens", "dickins", "fuku", "yoshit", "morishit", "kinoshit", "torpedo", "peacock", "hancock", "cocktail", "cockatoo", "scrap", "sussex", "essex", "shiitake", "scunthorpe", "grape", "drape", "therapy", "analyst", "analog", "reputation", "computation",
];

// Characters that sound alike, for the patterns below.
const GAN = "(?:[幹干贛赣淦尷感趕赶敢肝榦]|gan|kan|ㄍㄢ|ㄍㄋ)";
const YOU = "[你妳您泥尼倪逆擬拎林令恁ㄋ]";
const PATTERNS: RegExp[] = [
  // 幹你娘, 林娘, 恁娘, 操你媽, 你媽的, 他媽的 and what they sound like
  new RegExp(`${GAN}[死爆林令恁老]?${YOU}`, "u"),
  /[幹淦肏屌𨳒𨳊閪撚]/u,
  new RegExp(`(?:[操肏草艸糙曹槽]|cao|ㄘㄠ)(?:[你妳您泥尼倪他她它爆]|ni|ㄋㄧ)`, "u"),
  /[你妳尼泥倪拎恁](?:[媽妈瑪玛]|[娘孃])|[林令][娘孃]/u,
  /^操$|操[爆死機雞]/u,
  /[尼泥]馬/u,
  /[他她它塔踏][媽妈馬马瑪]/u,
  /[媽妈馬马瑪嗎][的滴ㄉ]/u,
  /[恁拎林令][老]?母|[恁拎]祖|[林令]祖[媽妈嬤]/u,
  // 北七, 八七, 87
  /[北背杯被悲貝贝倍輩辈百白][七柒漆7]/u,
  /[八捌巴叭扒爸8][七柒漆7]/u,
  // 白痴, 白癡, 白目, 智障, 腦殘, 低能
  /[白百柏拜][痴癡痴吃目木]/u,
  /[智知志至治制][障仗杖漲]/u,
  /[腦脑惱恼瑙][殘残包弱洞癱]/u,
  /[低弱][能智]/u,
  // 靠杯, 靠北, 靠腰, 靠爸, 靠母, 哭爸, 哭夭
  /[靠銬拷烤考犒尻哭摳扣叩][杯北悲背盃被貝倍爸爸巴八腰夭妖邀么吆母木]/u,
  // 機掰, 雞掰, 雞巴, 雞歪
  /[機机雞鸡激擊击積积基姬几幾g][掰擺摆拜敗败歪八巴叭芭吧8]/u,
  // 三小, 殺小, 蝦小, 啥小, 洨
  /[三殺杀啥沙煞蝦虾鯊][小洨]/u,
  /洨/u,
  // 懶叫, 懶覺, 懶趴, 卵葩
  /[懶懒覽览攬欖爛烂卵ㄌ][叫覺觉較教趴葩啪]/u,
  // 王八, 龜兒子, 龜孫, 混蛋, 滾蛋, 雜種, 畜生
  /[王忘][八巴][蛋旦]?/u,
  /[龜龟][兒儿孫孙公]/u,
  /[混渾滾滚壞坏笨蠢][蛋旦]/u,
  /[雜杂][種种碎]|狗[雜杂娘日屎腿]|[畜][生牲]|禽[獸兽]/u,
  // 賤, 婊, 妓, 破麻, 蕩婦
  /[賤贱婊妓娼嫖]|破[麻媽妈]|[蕩荡]婦|[騷骚][貨货包屄]|公車女|綠茶婊/u,
  // 去死, 死全家, 自殺, 殺人
  /[去找該该快][死屎]|死[全你妳光好爸媽]|[自殺杀][殺杀人]|[吃食呷][屎賽塞]|狗屁|放屁|屁[眼股]/u,
  /[廢废][物人柴材]|人渣|[敗败][類类]|垃[圾及]|神[經经]病|瘋子|疯子|[蠢笨][豬猪貨货驢]|死[豬猪肥]|[豬猪][頭头八]/u,
  // sexual
  /色情|[做作坐][愛爱]|性[交愛爱侵奴器慾欲感]|[強强][姦奸暴]|[輪轮誘诱迷][姦奸]|[姦]|[陰阴][莖茎道唇毛部]|[龜龟][頭头]|[奶乃][子頭头]|[巨爆大]乳|乳[頭头交房]|[約约打][炮砲泡]|口交|肛|自慰|手淫|淫|[屄屌鸡]|[下]體|裸|情色|援交|賣淫|[雞鸡][雞鸡]/u,
  /[傻煞沙殺杀啥][逼比屄筆笔b]|[牛裝装][逼屄]|[二2]逼/u,
  // Cantonese
  /[仆扑撲][街]|冚[家]|[戇戆][鳩鸠居]|[𨶙]|[lL]撚|[鳩柒][屎頭头]/u,
  // borrowed: バカ, クソ, 씨발, fuck
  /[八巴叭][嘎格軋噶]|馬鹿|[西希洗系][八巴叭]|[法發发][克客科]|[謝谢雪血][特]/u,
  // Bopomofo
  /ㄍㄋ|ㄍㄢ|ㄐㄅ|ㄐㄧㄅ|ㄐㄐ|ㄎㄅ|ㄎㄠㄅ|ㄎㄠㄧ|ㄇㄉ|ㄊㄇ|ㄈㄎ|ㄅㄑ|ㄅㄟㄑ|ㄅㄔ|ㄓㄓ|ㄋㄇ|ㄙㄅ|ㄘㄠ|ㄋㄧㄤ/u,
];

/** Blocked wherever they appear in the Latin letters of a name. */
const LATIN = [
  // English
  "fuck", "fuk", "fck", "fvck", "phuck", "fuq", "shit", "sh1t", "bitch", "biatch", "beotch", "cunt", "nigger", "nigga", "niga", "asshole", "arsehole", "jackass", "dumbass", "badass",
  "pussy", "penis", "vagina", "porn", "whore", "slut", "bastard", "faggot", "fagot", "retard", "rapist", "cock", "dick", "dildo", "wank", "twat", "bollock", "blowjob", "handjob", "boobs", "titties", "horny", "motherf", "crap", "pedo", "nazi", "hitler", "killyou",
  // Mandarin and Taiwanese in Latin letters
  "caonima", "caoni", "tamade", "nimade", "nmsl", "cnm", "shabi", "shabee", "wangba", "biaozi", "jianren", "zhizhang", "naocan", "gouri", "goupi",
  "ganlin", "ganni", "kanlin", "kaobei", "kaobeh", "kaobe", "khaobei", "kaopei", "kaoyao", "kaoyau", "kaoiau", "kaobu", "jibai", "jiba", "jeebai", "gibai", "chibai", "cheebye", "beiqi", "beichi", "baichi", "paktsi", "pakchi", "sansiao", "sanxiao", "siasiao", "lanjiao", "lanpa", "diulei", "dllm", "pukgai", "pokgai", "hamgacan", "hamkachan",
  // Japanese, Korean
  "bakayaro", "bakayarou", "kuso", "chinko", "chinpo", "manko", "kichigai", "shineyo", "ssibal", "sibal", "shibal", "sshibal", "gaesaekki", "gaesekki", "byungsin", "byeongsin", "jiral", "michinnom",
  // Spanish, Portuguese, French, Italian
  "puta", "puto", "mierda", "pendejo", "cabron", "joder", "culero", "chinga", "maricon", "caralho", "porra", "buceta", "merde", "putain", "salope", "connard", "connasse", "encule", "niquetamere", "cazzo", "stronzo", "vaffanculo", "puttana", "minchia",
  // German, Dutch, Polish, Russian, Turkish
  "scheiss", "arschloch", "fotze", "wichser", "schlampe", "ficken", "kanker", "klootzak", "kurwa", "pierdol", "chuj", "blyat", "blyad", "pizda", "pizdec", "mudak", "siktir", "orospu",
  // Indonesian, Malay, Filipino, Vietnamese, Thai
  "anjing", "bangsat", "kontol", "memek", "goblok", "jancok", "jancuk", "pantek", "pukimak", "putangina", "tangina", "gago", "tarantado", "punyeta", "ditme", "dumamay", "vailon", "choche", "yedmae", "yetmae", "aisat", "kuay",
  // Hindi, Urdu, Arabic, Persian
  "madarchod", "bhenchod", "behenchod", "chutiya", "bhosdi", "gaandu", "sharmuta", "sharmoota", "kosomak", "kosomk", "koskesh",
];
/** Names stop at NAME_MAX letters, so a long word counts from its first seven. */
const LATIN_STEMS = LATIN.map((w) => w.slice(0, 7));
/** Short ones, blocked only when they are the whole of the Latin letters. */
const WHOLE = [
  "ass", "arse", "sex", "cum", "tit", "tits", "boob", "fag", "homo", "anal", "anus", "rape", "damn", "piss", "slag", "wtf", "stfu", "gtfo", "kys", "milf",
  "gan", "gnn", "gy", "jb", "sb", "md", "tmd", "nm", "gg8", "g8", "lp", "diu", "on9", "dnlm", "baka", "aho", "suka", "huy", "hure", "fick", "foda", "pute", "culo", "babi", "puki", "gandu", "dmm", "dcm", "vcl", "vkl", "clgt", "fu", "fk", "fuc", "kuss", "amk",
];
/** Names that would pass for the organizers or a real, respected person. */
const RESERVED = ["證嚴", "证严", "上人", "官方", "管理員", "客服", "基金會", "慈濟功德會", "admin", "official"];

/** Writes a name plainly, so spaces, symbols, full-width letters and accents don't hide a word. */
function plain(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ˊˇˋ˙]/g, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "6": "g", "7": "t", "8": "b", "9": "g" };
const unleet = (text: string) => text.replace(/[0-9]/g, (d) => LEET[d] ?? d);
/** fuuuck → fuck */
const squeeze = (text: string) => text.replace(/([a-z])\1+/g, "$1");

/** Takes the everyday words out of plain text, so they aren't mistaken for what they contain. */
const dropFine = (t: string) => FINE.reduce((left, word) => left.replaceAll(word, "|"), t);
const badPattern = (t: string) => PATTERNS.some((p) => p.test(t));
/** Checks Latin letters and digits: as written, read as leet, and with repeats squeezed. */
function badLatin(t: string): boolean {
  const latin = t.replace(/[^a-z0-9]/g, "");
  const forms = new Set([latin, unleet(latin), latin.replace(/1/g, "l"), latin.replace(/[0-9]/g, "")].flatMap((f) => [f, squeeze(f)]));
  for (const f of forms) if (f && (WHOLE.includes(f) || LATIN_STEMS.some((w) => f.includes(w)))) return true;
  return false;
}

export function hasBadWord(text: string): boolean {
  const t = dropFine(plain(text));
  return badPattern(t) || badLatin(t);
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

// ---------------------------------------------------------------- 打字聊天

/** Chinese characters in one line; two letters or digits count as one. */
export const CHAT_MAX = 12;
const chatLength = (text: string) => [...text].reduce((n, c) => n + (c.charCodeAt(0) < 0x2e80 ? 0.5 : 1), 0);
/** Trimmed; full-width letters and digits become plain ones, other punctuation stays as typed. */
export const tidyChat = (text: string) =>
  text
    .replace(/[０-９Ａ-Ｚａ-ｚ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .trim()
    .replace(/\s+/g, " ");
/** Ordinary sentences the name rules would trip over. */
const CHAT_FINE = ["三小時", "愛心", "謝謝特別", "撿垃圾", "垃圾分類", "垃圾桶", "丟垃圾"];
/** Asking for contact details or money, impersonating, and picking on people. */
const CHAT_NO: RegExp[] = [
  /[加家佳咖][我個一]?[賴赖]|賴[我你]|私訊|私聊|微信|電話|手機號|地址|住哪|住址|密碼|帳號|身分證|幾歲|約[你我會]|見面|照片/u,
  /賺錢|投資|借錢|借我|匯款|轉帳|貸款|中獎|領獎|領錢|股票|博弈|賭|[騙詐]|點數卡/u,
  /官方|客服|管理員|工作人員|主辦/u,
  /醜|胖子|肥|笨|蠢|閉嘴|滾開|噁心|討厭|去旁邊|沒人要|滾$|爛/u,
  /神棍|邪教|斂財|假慈悲|選舉|政黨|投票給/u,
];

/** English words that aren't for this island, matched whole. */
const CHAT_NO_WORDS = new Set(
  (
    "stupid idiot idiots moron dumb ugly fat loser hate kill killed killer die dead suicide murder sexy sexual nude nudes naked suck sucks sucker hell bullshit bs shut xxx drugs weed kb kbb kp mlgb nmd rnm cnmd tnnd sm av 3p ons lmfao ffs omfg effing freaking " +
    // Ways to take the talk elsewhere, and money
    "line lineid ig insta instagram fb facebook messenger wechat weixin whatsapp telegram tg discord snapchat twitter tiktok threads email gmail hotmail yahoo phone cellphone address password passwd http https www com net tw money cash bitcoin crypto casino bet gambling " +
    "admin official staff"
  ).split(" ")
);
/** Two ordinary words that only look bad once the space is gone. */
const CHAT_FINE_PAIRS = /\b(push|wish|finish|wash|fish|crash|smash|brush|this|has|his|yes|is|was|as|lets) (it|hit|hits)\b/g;
/** Numbers people use as insults or for sex, unless they count something. */
const SLANG_NUMBER = /(?<!\d)(?:(?:87)+|38|748|7414|250|69|1069|5278)(?!\d|\s*(?:分|點|秒|號|關|個|次|人|歲|%|points?|pts))/i;

/**
 * Why a typed line can't be sent, in words for the player; null when it is
 * fine. Chinese, English and digits are allowed, but no links, accounts or
 * long numbers. English is checked word by word and again with the gaps
 * closed (f u c k). No list catches everything, so readers can also stop
 * seeing a person's words.
 */
export function chatProblem(raw: string): string | null {
  const text = tidyChat(raw);
  if (!text) return "先打幾個字吧";
  if (chatLength(text) > CHAT_MAX) return `最多 ${CHAT_MAX} 個中文字，或 ${CHAT_MAX * 2} 個英文字母`;
  if (!/^[\p{Script=Han}A-Za-z0-9，。！？、：～,.!?~:%'’\- ]+$/u.test(text)) return "只能打中文、英文和數字";
  if (!/[\p{Script=Han}A-Za-z0-9]/u.test(text)) return "先打幾個字吧";
  const no = "換句話說說看";
  const low = text.toLowerCase().replace(/[’']/g, "");
  const words = low.match(/[a-z0-9]+/g) ?? [];

  // Phone numbers, accounts and links.
  const digits = (low.match(/\d/g) ?? []).length;
  const t = plain(text);
  const numerals = /[零〇一二三四五六七八九十百壹貳參肆伍陸柒捌玖兩]{4,}/u;
  if (digits > 4 || numerals.test(t) || (digits > 0 && /[\d零〇一二三四五六七八九壹貳參肆伍陸柒捌玖]{5,}/u.test(t))) return "請不要放電話或其他號碼";
  if (/[a-z0-9]\.[a-z]/.test(low) || words.some((w) => /[a-z]/.test(w) && (w.match(/\d/g) ?? []).length >= 3)) return "請不要放帳號或網址";

  // Latin letters and digits.
  if (SLANG_NUMBER.test(low)) return no;
  if (words.some((w) => CHAT_NO_WORDS.has(w) || CHAT_NO_WORDS.has(unleet(w)) || badLatin(dropFine(w)))) return no;
  // Spelled out one letter at a time.
  if (CHAT_NO_WORDS.has((low.match(/(?<![a-z0-9])[a-z0-9](?![a-z0-9])/g) ?? []).join(""))) return no;
  if (words.length > 1 && badLatin(dropFine((low.replace(CHAT_FINE_PAIRS, "|").match(/[a-z0-9|]+/g) ?? []).join("")))) return no;

  // Chinese, with whole English words and plain numbers out of the way.
  const chinese = low
    .replace(/[a-z]{3,}/g, (w) => (/^(gan|kan|cao)$/.test(w) ? w : "|"))
    .replace(/(?<!\d)\d{2,}/g, "|");
  let rest = chinese.replace(/[^\p{L}\p{N}|]/gu, "");
  for (const word of CHAT_FINE) rest = rest.replaceAll(word, "");
  if (badPattern(dropFine(rest)) || CHAT_NO.some((p) => p.test(rest))) return no;
  return null;
}
export const isGoodChat = (text: unknown): text is string => typeof text === "string" && text === tidyChat(text) && chatProblem(text) === null;
