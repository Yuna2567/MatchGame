// Facts the privacy notice must state. Only the organizer can supply these.
// While any is null, sign-up stays closed on the production site.
export const CAMPAIGN: Record<"organizer" | "contact" | "retention" | "region" | "reward", string | null> = {
  /** 蒐集個資的單位全名 */
  organizer: null,
  /** 個資相關問題的聯絡方式（電話或 email） */
  contact: null,
  /** 資料保存到什麼時候，例如「活動結束後 6 個月」 */
  retention: null,
  /** 資料存放與利用的地區 */
  region: null,
  /** 獎勵內容、得獎條件、名額與領取方式 */
  reward: null,
};

export const CAMPAIGN_READY = Object.values(CAMPAIGN).every((v) => v !== null);

// Saved with each entry as a record of what was agreed to. Change it whenever
// the notice in PrivacyModal or the values above change.
export const CONSENT_VERSION = "draft-1";
