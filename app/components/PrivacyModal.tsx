"use client";

import type { ReactNode } from "react";
import { CAMPAIGN } from "../lib/campaign";

function Fill({ value, label }: { value: string | null; label: string }) {
  return value ? <>{value}</> : <mark className="bg-amber-50 font-bold text-slate-900">〔待填：{label}〕</mark>;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mt-5 mb-1.5 text-base font-bold text-slate-800">{title}</h3>
      <div className="space-y-1.5">{children}</div>
    </section>
  );
}

export default function PrivacyModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-xl"
      >
        <div className="overflow-y-auto p-5 text-left text-sm leading-relaxed text-slate-700">
          <h2 id="privacy-title" className="text-center text-xl font-extrabold text-slate-800">
            個資與活動說明
          </h2>

          <Section title="一、個人資料蒐集告知">
            <p>依《個人資料保護法》第 8 條，向您說明以下事項：</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>蒐集單位：<Fill value={CAMPAIGN.organizer} label="單位全名" /></li>
              <li>蒐集目的：製作遊戲排行榜、確認獎勵資格、聯絡得獎者與寄送獎勵。</li>
              <li>資料類別：姓名、Email，以及破關數、分數與登錄時間。</li>
              <li>利用期間：<Fill value={CAMPAIGN.retention} label="保存期限" />，期滿刪除。</li>
              <li>利用地區：<Fill value={CAMPAIGN.region} label="存放與利用地區" /></li>
              <li>利用對象及方式：僅由蒐集單位及受其委託處理資料的廠商，在上述目的內使用，不會出售，也不會用於寄送其他宣傳。</li>
              <li>
                您的權利：可以查詢、閱覽、索取複本、補充、更正，或要求停止使用及刪除。您可以在排行榜按「刪除我的資料」，或聯絡
                <Fill value={CAMPAIGN.contact} label="聯絡方式" />。
              </li>
              <li>不提供的影響：您可以自由選擇是否提供。不提供仍可完整遊玩，但無法列入排行榜，也無法取得實體獎勵。</li>
            </ul>
          </Section>

          <Section title="二、授權說明">
            <p>勾選同意後，您授權蒐集單位在上述目的內使用您的資料，並在排行榜公開您的破關數、分數，以及遮蔽部分文字的姓名（例如「王○明」）。Email 不會公開。</p>
            <p>登錄後，同一個瀏覽器之後若有更好的成績，會自動更新到排行榜。</p>
            <p>未滿 18 歲者，請先由法定代理人閱讀並同意本說明，再登錄資料。</p>
          </Section>

          <Section title="三、活動與免責說明">
            <ul className="list-disc space-y-1 pl-5">
              <li>獎勵內容與資格：<Fill value={CAMPAIGN.reward} label="獎勵、條件、名額、領取方式" /></li>
              <li>請填寫真實且可聯絡的資料。資料有誤而無法聯絡時，可能無法領取獎勵。</li>
              <li>以程式、竄改資料等不正當方式取得的成績，蒐集單位得於查證後取消其排名與獎勵資格。</li>
              <li>遊戲可能因網路、裝置或維護而中斷，進度與成績可能因此遺失。</li>
              <li>獎勵影片由 YouTube 播放，觀看時適用 YouTube 的服務條款與隱私權政策。</li>
              <li>「功德分數」為遊戲計分名稱，不代表捐款或任何實際權益。</li>
            </ul>
          </Section>
        </div>
        <div className="border-t border-slate-200 p-4">
          <button
            onClick={onClose}
            className="w-full rounded-full bg-sky-700 py-2.5 font-bold text-white transition hover:bg-sky-800 active:scale-95"
          >
            我知道了
          </button>
        </div>
      </div>
    </div>
  );
}
