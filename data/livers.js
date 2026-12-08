/* 架空のサンプルライバー。実在の人物・配信者とは関係ありません。
   gender: f=女性 / m=男性 / o=その他・非公開（どちらの希望でも中立）。
   a は配信スタイルの軸（0〜1。左の端が0、右の端が1）:
   calm 落ち着き→にぎやか / len 長時間→短時間 / freq 毎日→気が向いた時 / plan 計画的→突発的 / time 夜型→昼型 /
   dist 見守り→掛け合い / sns 配信内だけ→SNSでも絡む / collab ほぼソロ→コラボ多め / event あまり出ない→毎回全力 /
   body やらない→体当たり好き / sens 健全→きわどい話題も
   days: よく配信する曜日（0=月 1=火 2=水 3=木 4=金 5=土 6=日 7=不定期） */
window.OSHI_SAMPLE_LIVERS = [
  {
    id: "s1",
    name: "ねむねむもちこ",
    sample: true,
    gender: "f",
    tagline: "夜ふけのおしゃべりと子守歌",
    g: [0.55, 0, 0.05, 0.4],
    t: [0.9, 0.1, 0.5, 0.95, 0.7, 0, 0.8, 0],
    a: { len: 0.25, plan: 0.4, calm: 0.1, dist: 0.35, time: 0.05, sns: 0.4, sens: 0.1, collab: 0.3, event: 0.3, freq: 0.3, body: 0.1 },
    days: [4, 5, 6]
  },
  {
    id: "s2",
    name: "トマト丸",
    sample: true,
    gender: "m",
    tagline: "全力ゲーム実況",
    g: [0.15, 0.75, 0.1, 0],
    t: [0.1, 0.9, 0.9, 0.1, 0.3, 0.2, 0, 0.8],
    a: { len: 0.3, plan: 0.6, calm: 0.95, dist: 0.9, time: 0.6, sns: 0.7, sens: 0.5, collab: 0.8, event: 0.7, freq: 0.1, body: 0.8 },
    days: [0, 1, 2, 3, 4, 5, 6]
  },
  {
    id: "s3",
    name: "夜ふかしハーブ茶",
    sample: true,
    gender: "f",
    tagline: "ゆったり夜の雑談",
    g: [0.85, 0.05, 0.1, 0],
    t: [0.8, 0, 0.4, 0.8, 0.2, 0.1, 0.95, 0],
    a: { len: 0.15, plan: 0.5, calm: 0.1, dist: 0.3, time: 0.05, sns: 0.3, sens: 0.55, collab: 0.2, event: 0.2, freq: 0.15, body: 0.05 },
    days: [0, 2, 4, 7]
  },
  {
    id: "s4",
    name: "きらめきカナリヤ",
    sample: true,
    gender: "f",
    tagline: "きらきら歌ってみた",
    g: [0.15, 0, 0.05, 0.8],
    t: [0.3, 0.3, 0.7, 0.7, 0.95, 0.1, 0.3, 0.2],
    a: { len: 0.7, plan: 0.15, calm: 0.45, dist: 0.5, time: 0.6, sns: 0.6, sens: 0.1, collab: 0.5, event: 0.6, freq: 0.5, body: 0.2 },
    days: [5, 6]
  },
  {
    id: "s5",
    name: "ソラ・テスト",
    sample: true,
    gender: "o",
    tagline: "低音ボイスの歌とゲーム",
    g: [0.1, 0.4, 0, 0.5],
    t: [0, 0.2, 0.3, 0, 0, 0.95, 0.6, 0.6],
    a: { len: 0.6, plan: 0.3, calm: 0.35, dist: 0.4, time: 0.15, sns: 0.5, sens: 0.4, collab: 0.6, event: 0.5, freq: 0.7, body: 0.3 },
    days: [7]
  },
  {
    id: "s6",
    name: "わいわいぽん太",
    sample: true,
    gender: "m",
    tagline: "毎週なにかやる企画屋さん",
    g: [0.15, 0.1, 0.7, 0.05],
    t: [0, 0.9, 0.9, 0, 0.3, 0.1, 0, 0.7],
    a: { len: 0.5, plan: 0.1, calm: 0.9, dist: 0.95, time: 0.7, sns: 0.85, sens: 0.3, collab: 0.9, event: 0.95, freq: 0.25, body: 0.95 },
    days: [2, 5]
  },
  {
    id: "s7",
    name: "コタツねこ",
    sample: true,
    gender: "f",
    tagline: "ほっこり雑談と手作り企画",
    g: [0.5, 0.05, 0.4, 0.05],
    t: [0.9, 0.2, 0.6, 0.8, 0.85, 0, 0.6, 0],
    a: { len: 0.4, plan: 0.3, calm: 0.25, dist: 0.6, time: 0.45, sns: 0.55, sens: 0.05, collab: 0.4, event: 0.5, freq: 0.45, body: 0.5 },
    days: [0, 1, 2, 3, 4]
  },
  {
    id: "s8",
    name: "ナイト丸",
    sample: true,
    gender: "m",
    tagline: "ストイックに攻略",
    g: [0.1, 0.85, 0.05, 0],
    t: [0, 0.1, 0.1, 0, 0, 0.9, 0.7, 0.85],
    a: { len: 0.1, plan: 0.35, calm: 0.55, dist: 0.3, time: 0.2, sns: 0.2, sens: 0.6, collab: 0.3, event: 0.4, freq: 0.6, body: 0.15 },
    days: [1, 3, 5, 7]
  }
];
