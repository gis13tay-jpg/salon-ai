/**
 * フォローメッセージ テンプレート生成
 *
 * MVP: テンプレートベース実装
 * 将来: generateMessage(scenario, data) のインターフェースを保ったまま
 *       OpenAI API に差し替え可能な設計
 */

export type MessageScenario =
  | "long_absence"     // 長期未来店フォロー（危険度高）
  | "regular_follow"   // 通常フォロー（注意レベル）
  | "product_suggest"  // 物販提案
  | "birthday"         // 誕生日（将来拡張用）

export type MessageData = {
  customerName: string
  daysSince?: number
  avgCycleDays?: number
  overdueDays?: number
  productName?: string    // 将来: 具体的な商品名
}

/** 今の季節に合わせたひと言を返す */
function getSeasonNote(): string {
  const m = new Date().getMonth() + 1
  if (m >= 3  && m <= 5)  return "季節の変わり目はお肌が揺らぎやすい時期ですので"
  if (m >= 6  && m <= 8)  return "紫外線が強い季節が続いておりますので"
  if (m >= 9  && m <= 11) return "秋の乾燥が気になる季節ですので"
  return "乾燥が続く季節ですので"
}

/**
 * メッセージを生成して返す
 *
 * ★ このシグネチャを保持することで、将来 OpenAI API 版に差し替えやすくする
 *
 * @param scenario  メッセージの種類
 * @param data      顧客情報・メタデータ
 * @returns         完成したメッセージ文字列
 */
export function generateMessage(
  scenario: MessageScenario,
  data: MessageData,
): string {
  const firstName = data.customerName  // フルネーム or 名前のみ
  const seasonNote = getSeasonNote()

  switch (scenario) {

    // 長期未来店（危険度 高）
    case "long_absence":
      return `${firstName}様

こんにちは、いつもありがとうございます。

前回のご来店から少しお日にちが空いておりますが、
その後お肌の調子はいかがでしょうか？

${seasonNote}、
よろしければ一度メンテナンスにいらしてくださいね。

ご都合の良い日があればお気軽にご連絡ください。
スタッフ一同、${firstName}様のご来店をお待ちしております。`

    // 通常フォロー（注意レベル）
    case "regular_follow":
      return `${firstName}様

こんにちは、いつもありがとうございます。

前回ご来店いただいてから${data.daysSince ? `${data.daysSince}日` : "しばらく"}経ちましたね。
お肌の調子はいかがですか？

定期的なケアを続けることで、より効果を実感していただけます。
近々のご都合はいかがでしょうか？

またのご来店をお待ちしております。`

    // 物販提案
    case "product_suggest":
      return `${firstName}様

こんにちは、いつもありがとうございます。

${seasonNote}、ご自宅でのホームケアも大切な時期です。
${firstName}様のお肌に合ったケアアイテムをご紹介したいと思っております。

次回ご来店の際にお声がけいただければ、
いくつかおすすめをご提案させていただきます。

ご不明な点がありましたら、お気軽にご連絡ください。`

    // 誕生日（将来拡張用）
    case "birthday":
      return `${firstName}様

お誕生日おめでとうございます🎂

いつもご来店いただき、誠にありがとうございます。
${firstName}様の特別な日に、お祝いのご連絡をさせていただきました。

誕生日特典をご用意しております。
ぜひこの機会にご利用くださいませ。

スタッフ一同、心よりお待ちしております。`

    default:
      return `${firstName}様

こんにちは、いつもありがとうございます。

近々のご来店はいかがでしょうか？
スタッフ一同、${firstName}様のご来店をお待ちしております。`
  }
}
