export interface Question {
  question: string;
  options: string[];
  /** Index into options. */
  answer: number;
  /** Shown after answering. */
  note: string;
}

// 暫用題目，等正式題目提供後直接替換這個清單即可（依序輪流出題）。
export const QUESTIONS: Question[] = [
  {
    question: "慈濟最早是在台灣哪個縣市開始的？",
    options: ["台北", "花蓮", "高雄"],
    answer: 1,
    note: "慈濟 1966 年在花蓮創立。",
  },
  {
    question: "慈濟早期的「竹筒歲月」，大家每天存多少錢幫助人？",
    options: ["五毛錢", "十元", "一百元"],
    answer: 0,
    note: "每天存下五毛買菜錢，小錢也能行大善。",
  },
  {
    question: "下面哪一種可以回收再利用？",
    options: ["用過的衛生紙", "沾滿油的紙盤", "洗乾淨的寶特瓶"],
    answer: 2,
    note: "寶特瓶清洗後回收，可以再製成布料等用品。",
  },
  {
    question: "地震發生時，在室內應該先怎麼做？",
    options: ["搭電梯下樓", "趴下、掩護、穩住", "站在窗邊查看"],
    answer: 1,
    note: "先保護頭頸部，等搖晃停止再移動。",
  },
  {
    question: "哪一種做法最能減少一次性垃圾？",
    options: ["自備環保餐具", "每餐用免洗筷", "飲料多套一個袋子"],
    answer: 0,
    note: "隨身帶環保餐具和杯子，就能少丟很多垃圾。",
  },
  {
    question: "遊戲裡「手捧愛心」的圖案，代表哪一句祝福？",
    options: ["招財進寶", "平步青雲", "愛心傳遞"],
    answer: 2,
    note: "把愛傳出去，祝福就會一直延續。",
  },
];
