import Link from "next/link";
export default function V3Privacy(){
  return <main className="v3-main v3-narrow"><h1>診断データの取り扱い</h1>
    <section className="v3-band"><h2>診断結果の作成と保存</h2><p>診断回答と任意の会社属性を、経営分析・診断文の作成のためOpenAI APIへ送信します。会社名・氏名・メールアドレスは送信せず、診断応答の保存をオフにしてリクエストします。標準設定では、不正利用監視のために送信内容が通常最大30日保持される場合があります。回答・診断結果は当社のデータベースに保存され、受検したブラウザで再閲覧できます。再閲覧に必要なCookieの有効期間は90日です。</p></section>
    <section className="v3-band"><h2>面談を希望する場合</h2><p>会社名・氏名・メールアドレスを診断結果に紐づけ、面談対応に使用します。予約は外部の日程調整サービスで行います。予約時は同じメールアドレスを使用してください。</p></section>
    <p className="v3-gap"><a href="https://www.t-rails.com/privacy">Two railsのプライバシーポリシー</a></p>
    <p className="v3-gap"><a href="https://www.t-rails.com/contact">運営者へのお問い合わせ</a></p><Link className="v3-btn v3-secondary v3-gap" href="/v3">診断トップに戻る</Link>
  </main>;
}
