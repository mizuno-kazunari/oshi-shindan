/* 推しライバー診断 — スコア計算・共通描画（リスナー／ライバーで共有） */
(function (global) {
  var GK = ["za", "ga", "ki", "ut"];
  var GN = ["雑談", "ゲーム", "企画", "歌"];
  var TK = ["ma", "ni", "ta", "iy", "kw", "kk", "oc", "ex"];
  var TN = ["まったり", "にぎやか", "楽しい", "癒される", "カワイイ", "カッコいい", "落ち着く", "興奮する"];
  var TW = ["まったり", "にぎやか", "楽しい", "癒し", "カワイイ", "カッコいい", "落ち着き", "ドキドキ"];
  var OPP = [[0, 1], [0, 7], [6, 1], [6, 7]];
  var GFRAG = [
    "おしゃべりでゆっくり距離を縮める",
    "ゲームをいっしょに楽しむ",
    "企画やイベントでみんなを巻き込む",
    "歌で気持ちを届ける"
  ];
  var TLIVER = [
    "ゆるっとした空気が心地よくて、のんびり過ごせる場所になっています。",
    "いつもにぎやかで、コメント欄もわいわい盛り上がります。",
    "「楽しい！」がまっすぐ伝わって、見ている人も自然と笑顔になります。",
    "聞いているだけでほっとする、癒しの時間をつくれます。",
    "しぐさや言葉のかわいさで、思わず応援したくなります。",
    "ちょっとクールなかっこよさで、ファンをぐっと引き寄せます。",
    "落ち着いた空気で、安心して過ごせる居場所です。",
    "ドキドキする展開で、見ている人の心拍数まで上げてしまいます。"
  ];
  var TLISTEN = [
    "ゆるっとした空気の中で、のんびり過ごしたい気分です。",
    "わいわいにぎやかな空気で、元気をもらいたい気分です。",
    "とにかく笑って楽しみたい気分です。",
    "ほっと癒されたい気分です。",
    "かわいい姿に心が動くタイプです。",
    "かっこいい姿に憧れるタイプです。",
    "落ち着ける居場所を探している気分です。",
    "ハラハラ・ドキドキする展開を求めています。"
  ];

  var AXES = [
    { key: "calm", name: "雰囲気", left: "落ち着き", right: "にぎやか" },
    { key: "len", name: "配信の長さ", left: "長時間", right: "短時間" },
    { key: "freq", name: "配信頻度", left: "毎日", right: "気が向いた時" },
    { key: "plan", name: "計画性", left: "計画的", right: "突発的" },
    { key: "time", name: "時間帯", left: "夜型", right: "昼型" },
    { key: "dist", name: "コメントの距離感", left: "見守り", right: "掛け合い" },
    { key: "sns", name: "配信外・SNSの絡み", left: "配信内だけ", right: "SNSでも絡む" },
    { key: "collab", name: "コラボ", left: "ほぼソロ", right: "コラボ多め" },
    { key: "event", name: "イベント参加", left: "あまり出ない", right: "毎回全力" },
    { key: "body", name: "体を張った企画", left: "やらない", right: "体当たり好き" },
    { key: "sens", name: "健全さ", left: "健全", right: "きわどい話題も" }
  ];
  var W_GENRE = 0.36, W_TAG = 0.22, W_AXIS = 0.32, W_DAY = 0.10;
  var DAYS = ["月", "火", "水", "木", "金", "土", "日"];
  var GENDER_PENALTY = 0.25;
  var GENDER_PREF_TEXT = { f: "女性ライバー", m: "男性ライバー", x: "こだわらない" };

  var LS_KEY = "oshi-shindan-added-v1";

  function order(arr) {
    return arr.map(function (_, i) { return i; }).sort(function (a, b) { return arr[b] - arr[a]; });
  }

  function score(answers, questions) {
    var gr = GK.map(function () { return 0; });
    var tr = TK.map(function () { return 0; });
    var as = {}, an = {}, gv = null, days = null;
    answers.forEach(function (a, qi) {
      var q = questions[qi];
      if (q.kind === "bipolar") {
        as[q.axis] = (as[q.axis] || 0) + a / 4;
        an[q.axis] = (an[q.axis] || 0) + 1;
        return;
      }
      if (q.kind === "days") {
        if (Array.isArray(a)) days = normalizeDays(a);
        return;
      }
      if (q.kind === "gender") {
        gv = q.opts[a].v;
        return;
      }
      var gsrc, tsrc, factor = 1;
      if (q.kind === "scale") {
        factor = a / 4;
        gsrc = q.g || {};
        tsrc = q.t || {};
      } else {
        var opt = q.opts[a];
        gsrc = opt.g;
        tsrc = opt.t;
      }
      GK.forEach(function (k, i) { gr[i] += (gsrc[k] || 0) * factor; });
      TK.forEach(function (k, i) { tr[i] += (tsrc[k] || 0) * factor; });
    });
    var gs = gr.reduce(function (s, v) { return s + v; }, 0) || 1;
    var tm = Math.max.apply(null, tr) || 1;
    var ax = {};
    AXES.forEach(function (x) { if (an[x.key]) ax[x.key] = as[x.key] / an[x.key]; });
    return {
      g: gr.map(function (v) { return v / gs; }),
      t: tr.map(function (v) { return v / tm; }),
      a: ax,
      gv: gv,
      days: days
    };
  }
  var TYPE_CELLS = [
    [
      { name: "おふとん茶会", listen: "おふとんにくるまって、ゆるいおしゃべりを聞くのがいちばんしっくりくるタイプ。毎日の小さい話に、ほっとする。", liver: "おふとんにくるまれるような、ゆるいおしゃべりが得意なタイプ。毎日の小さい話で、場をあたためられる。" },
      { name: "井戸端わいわい", listen: "おしゃべりが重なるほど楽しくなるタイプ。一人で聞くより、みんなの声が聞こえる席が好き。", liver: "おしゃべりが重なるほど場が明るくなるタイプ。みんなの声が届く、井戸端のような席をつくれる。" },
      { name: "くすっと談話室", listen: "まじめな話の合間の、くすっと笑える一言がたまらないタイプ。気楽な会話で機嫌がなおる。", liver: "まじめな話の合間に、くすっと笑える一言を置けるタイプ。気楽な会話で、場の機嫌を整えられる。" },
      { name: "温みの夜話", listen: "聞くだけで肩の力が抜ける、やさしい夜話が好きなタイプ。叱られず、受け止められたい。", liver: "聞くだけで肩の力が抜ける、やさしい夜話を届けられるタイプ。受け止める力で、居場所になれる。" },
      { name: "甘やかし雑談", listen: "ちょっと甘えたくなる雑談が好きなタイプ。かわいい言葉のキャッチボールに弱い。", liver: "ちょっと甘えたくなる雑談が得意なタイプ。かわいい言葉のキャッチボールで、距離を縮められる。" },
      { name: "深夜ラジオ低音", listen: "夜に低めの声で語られる話に、ぐっと引き込まれるタイプ。かっこいい落ち着きに憧れる。", liver: "夜に低めの声で語るのが似合うタイプ。かっこいい落ち着きで、ラジオのような余韻を残せる。" },
      { name: "灯りのお茶室", listen: "明かりの小さな部屋で、静かに話を聞いていたいタイプ。急かされない時間が宝物。", liver: "明かりの小さな部屋のような、静かな話が得意なタイプ。急かさない時間を、丁寧につくれる。" },
      { name: "本音スパーク", listen: "雑談の途中で本音が飛び出す瞬間に、いちばん燃えるタイプ。予想外の熱さに弱い。", liver: "雑談の途中で本音が飛び出す瞬間をつくれるタイプ。予想外の熱さで、場に火をつけられる。" }
    ],
    [
      { name: "ソファ実況", listen: "ソファに沈みながら、ゲームの様子をのんびり見たいタイプ。勝敗より、横にいる感じが大事。", liver: "ソファに沈むような、のんびり実況が得意なタイプ。勝敗より、一緒にいる感じを大切にできる。" },
      { name: "盤面わいわい", listen: "盤面をみんなで騒いで見るのが楽しいタイプ。コメントが飛び交うほど加速する。", liver: "盤面をみんなで騒げる実況が得意なタイプ。コメントが飛び交うほど、場を加速させられる。" },
      { name: "爆笑プレイ", listen: "うまくいっても失敗しても、笑いに変わるゲームが好きなタイプ。結果より顔がほころぶこと。", liver: "うまくいっても失敗しても、笑いに変えられるタイプ。結果より、顔がほころぶ時間をつくれる。" },
      { name: "ほのぼの冒険", listen: "激しい勝負より、散歩みたいに進むゲームが心地よいタイプ。穏やかな応援をしたくなる。", liver: "散歩みたいに進むゲーム実況が似合うタイプ。穏やかな冒険で、やさしい応援を集められる。" },
      { name: "あわてんぼう挑戦", listen: "慌てている姿に、思わず応援したくなるタイプ。失敗のかわいさが推す理由になる。", liver: "慌てる姿も含めて愛される挑戦が得意なタイプ。失敗のかわいさが、推す理由になりやすい。" },
      { name: "クール攻略", listen: "冷静に攻略していく姿を、じっと見ていたいタイプ。無駄のない判断に惹かれる。", liver: "冷静に攻略していく姿が映えるタイプ。無駄のない判断で、見る人の視線を集められる。" },
      { name: "集中卓", listen: "静かに集中している盤面を、邪魔せず見守りたいタイプ。熱量は内に秘めてほしい。", liver: "静かで集中した卓をつくれるタイプ。熱量を内に秘めつつ、見守りたくなる空気を出せる。" },
      { name: "勝負どきスパーク", listen: "ここぞの勝負で、心臓が跳ねるのがたまらないタイプ。クライマックスを一緒に乗り越えたい。", liver: "ここぞの勝負で場を熱くできるタイプ。クライマックスを、一緒に乗り越える体験にできる。" }
    ],
    [
      { name: "ゆるホーム企画", listen: "家のような安心感のなかで、小さな企画に参加したいタイプ。派手さより、続きのある楽しさ。", liver: "家のような安心感のなかで、小さな企画を回せるタイプ。派手さより、続きのある楽しさを置ける。" },
      { name: "お祭り司会", listen: "祭りのような進行に、自然と声を出したくなるタイプ。場の中心で一緒に騒ぎたい。", liver: "祭りのような進行を仕切れるタイプ。場の中心で、一緒に騒ぎたくなる熱量をつくれる。" },
      { name: "いたずら企画屋", listen: "予想を外してくる企画に、笑いと好奇心が動き出すタイプ。次のネタが気になって仕方ない。", liver: "予想を外す企画で、笑いと好奇心を動かせるタイプ。次のネタが気になる余韻を残せる。" },
      { name: "みんなでほっこり企画", listen: "参加したあとに、あったかい気持ちが残る企画が好きなタイプ。競争より、一緒に作る感じ。", liver: "参加したあとにあったかい気持ちが残る企画が得意なタイプ。競争より、一緒に作る形を取れる。" },
      { name: "あざとチャレンジ", listen: "ちょっとあざとい挑戦や罰ゲームに、応援したくなるタイプ。照れのかわいさが武器。", liver: "ちょっとあざとい挑戦が映えるタイプ。照れのかわいさを、企画の味にできる。" },
      { name: "仕切るリーダー", listen: "しっかり進行してくれる人についていきたいタイプ。迷わず乗れる案内が好き。", liver: "しっかり進行して、人を乗せられるタイプ。迷わない案内で、企画の軸になれる。" },
      { name: "ていねい進行", listen: "焦らせない、ていねいな進行に安心できるタイプ。ルールがやわらかく伝わると嬉しい。", liver: "焦らせない、ていねいな進行が得意なタイプ。やわらかくルールを伝えて、安心して参加してもらえる。" },
      { name: "本番ハラハラ", listen: "本番直前のドキドキごと、一緒に味わいたいタイプ。準備の先の一発が見もの。", liver: "本番直前のドキドキを、見せ場にできるタイプ。準備の先の一発で、場をぐっと掴める。" }
    ],
    [
      { name: "おやすみ歌枠", listen: "おやすみ前に、やさしい歌声をかけてもらいたいタイプ。眠りへの橋渡しがほしい。", liver: "おやすみ前にやさしい歌声を届けられるタイプ。眠りへの橋渡しになる、夜の歌枠が似合う。" },
      { name: "リクエスト祭り", listen: "みんなの曲が次々に流れる盛り上がりが好きなタイプ。自分の一曲も混ざったら最高。", liver: "みんなの曲を次々に乗せて盛り上げられるタイプ。リクエストの祭りを、喜びの場にできる。" },
      { name: "笑顔のライブ", listen: "歌っている顔が楽しそうだと、こっちまで笑ってしまうタイプ。上手さより、場の明るさ。", liver: "歌っている楽しさが顔に出るタイプ。上手さだけでなく、場の明るさでライブにできる。" },
      { name: "耳を休める歌声", listen: "目を閉じて、声だけに浸りたいタイプ。言葉より先に、音でほぐされたい。", liver: "目を閉じて聴きたくなる歌声を届けられるタイプ。言葉より先に、音で場をほぐせる。" },
      { name: "きらめきソング", listen: "かわいくきらめく歌声に、心を持っていかれるタイプ。甘い一曲が記憶に残る。", liver: "かわいくきらめく歌声が持ち味のタイプ。甘い一曲を、記憶に残る形で届けられる。" },
      { name: "スポットライト歌い手", listen: "ステージの光を浴びて歌う姿に、見入ってしまうタイプ。かっこよさと表現力に弱い。", liver: "ステージの光を浴びる歌い手が似合うタイプ。かっこよさと表現力で、視線を一箇所に集められる。" },
      { name: "目を閉じて聴く", listen: "静かに、一曲と向き合う時間が欲しいタイプ。聴くことに集中できる余白が大事。", liver: "静かに一曲と向き合う時間をつくれるタイプ。聴くことに集中できる余白を、丁寧に守れる。" },
      { name: "サビで鳥肌", listen: "サビで鳥肌が立つような一曲が欲しいタイプ。ここぞの熱量に、胸を借りたい。", liver: "サビで鳥肌が立つような一曲を置けるタイプ。ここぞの熱量で、胸に残る瞬間をつくれる。" }
    ]
  ];

  var TAG_STREAM = [
    "のんびりした空気が、居やすい配信の土台になります。",
    "コメントが飛び交う熱量で、場が前に進みます。",
    "見ていて自然と笑顔になる時間が、武器になります。",
    "聞いているだけでほっとする安心感を、届けられます。",
    "かわいい瞬間が、推したくなるきっかけになります。",
    "見どころのあるかっこよさで、視線を集められます。",
    "落ち着いて見続けられる、安定した場をつくれます。",
    "展開のドキドキで、最後まで目が離せなくなります。"
  ];

  function typeInfo(p, mode) {
    var go = order(p.g);
    var mix = p.g[go[1]] >= p.g[go[0]] * 0.75;
    var t1 = order(p.t)[0];
    var t2 = order(p.t).slice(1).find(function (i) {
      return !OPP.some(function (pr) {
        return (pr[0] === t1 && pr[1] === i) || (pr[1] === t1 && pr[0] === i);
      });
    });
    if (t2 == null) t2 = order(p.t)[1];
    var cell = TYPE_CELLS[go[0]][t1];
    var name = cell.name;
    if (mix) name += "＋" + GN[go[1]];
    var body = mode === "liver" ? cell.liver : cell.listen;
    var extra = mix ? GN[go[1]] + "の風味も混ざった、ちょっと欲張りな一面があります。" : "";
    var sub = "とくに「" + TN[t1] + "」と「" + TN[t2] + "」の気配が強めです。";
    return { name: name, desc: body + extra + sub, catch: body, genre: go[0], tag: t1, tag2: t2, mix: mix };
  }

  function archetype(gi, ti) {
    var g = [0.08, 0.08, 0.08, 0.08];
    g[gi] = 0.76;
    var t = [0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12];
    t[ti] = 1;
    return { g: g, t: t, gi: gi, ti: ti, name: TYPE_CELLS[gi][ti].name, listen: TYPE_CELLS[gi][ti].listen };
  }

  function bestListenerTypes(prof, n) {
    n = n || 3;
    var list = [];
    var gi, ti;
    for (gi = 0; gi < 4; gi++) {
      for (ti = 0; ti < 8; ti++) {
        var a = archetype(gi, ti);
        list.push({ name: a.name, listen: a.listen, s: compat(prof, a), gi: gi, ti: ti });
      }
    }
    list.sort(function (a, b) { return b.s - a.s; });
    return list.slice(0, n);
  }

  function streamTips(prof) {
    var go = order(prof.g);
    var a = prof.a || {};
    var tips = [];
    var gTips = [
      "今日食べたもの、のような小さな話から入ると、雑談が自然に伸びやすいです。",
      "勝負の前後に一言だけ実況を足したり、同じゲームをシリーズにすると追いかけやすくなります。",
      "週に一つ、名前のある小さなコーナーを決めておくと、「次も見よう」につながります。",
      "始まりか終わりに、いつもの一曲を置くと、歌のある時間の合図になります。"
    ];
    tips.push(gTips[go[0]]);
    if (typeof a.time === "number" && a.time < 0.35) {
      tips.push("夜ふけの時間帯が味方です。「寝落ちしても大丈夫」と一言あると、枕元の定位置になりやすいです。");
    } else if (typeof a.time === "number" && a.time > 0.65) {
      tips.push("朝や昼の明るい時間が合っています。「ながら見歓迎」と伝えると、家事や作業のお供になれます。");
    } else if (typeof a.len === "number" && a.len < 0.35) {
      tips.push("長時間が得意なので、途中から来た人に「いまここまで話したよ」と一言まとめを挟むと入りやすいです。");
    } else if (typeof a.len === "number" && a.len > 0.65) {
      tips.push("短めの枠が合っています。始めに「今日のテーマ」を一言伝えると、短くても満足感が出ます。");
    } else if (prof.t[0] + prof.t[6] >= prof.t[1] + prof.t[7]) {
      tips.push("静かな時間に、ゆっくり話す枠を置くと、落ち着いて見たい人の居場所になりやすいです。");
    } else {
      tips.push("始めて5分のうちに、場が動く小さな仕掛け（質問や勝負の導入）があると、熱量が続きやすいです。");
    }
    if (typeof a.dist === "number" && a.dist > 0.65) {
      tips.push("掛け合いが持ち味です。ときどき二択の質問を投げると、コメント欄が一緒に走り出します。");
    } else if (typeof a.dist === "number" && a.dist < 0.35) {
      tips.push("見守りスタイルが合っています。数が多くなくても、名前を呼んで一つ拾うと、そこが居場所になります。");
    } else if (prof.t[3] + prof.t[0] >= prof.t[1] + prof.t[2]) {
      tips.push("コメントは数が多くなくても、名前を呼んで一つ拾うと、そこが居場所になります。");
    } else {
      tips.push("掛け合いになりそうな一言を、たまに投げるだけで、コメント欄が一緒に走り出します。");
    }
    return tips.slice(0, 3);
  }
  function growthPoints(prof) {
    var go = order(prof.g);
    var to = order(prof.t);
    var a = prof.a || {};
    var weakG = go[go.length - 1];
    var weakT = to[to.length - 1];
    var points = [];
    var gGrow = [
      "勝負や企画の合間に、今日の雑談を2分置くと、人となりが伝わりやすいかも。",
      "週1で短いゲームコーナーを足すと、熱量の波ができて視線が集まりやすいかも。",
      "たまに二択の質問を置くだけでも、参加の入り口ができます。",
      "エンディングに一曲だけ足すと、余韻が残って新しい人とも出会いやすいかも。"
    ];
    if (prof.g[weakG] < 0.22) points.push(gGrow[weakG]);
    if (prof.t[1] > 0.7 && prof.t[0] < 0.4) {
      points.push("週に一度、ゆるい回を混ぜると、いつもついてくる人の居場所にもなります。");
    } else if (prof.t[7] > 0.7 && prof.t[6] < 0.4) {
      points.push("盛り上がったあと、30秒だけ余韻を置くと、残る人が増えそうです。");
    } else if (prof.t[5] > 0.7 && prof.t[3] < 0.4) {
      points.push("たまにすき間の笑う顔を見せると、かっこよさの隣に親しみが足されます。");
    } else {
      var tGrow = [
        "たまにテンポを落とす回を挟むと、まったり好きの人にも届きやすいかも。",
        "ときどき、みんなで声を出すコーナーを足すと、にぎやかさが新しい味になります。",
        "短いお題で笑う時間を置くと、楽しさがより伝わりやすいかも。",
        "おやすみ前の一言をていねいにすると、癒しの余韻が残りやすいかも。",
        "ちょっとした仕草や短いチャレンジを足すと、かわいさの窓口が増えます。",
        "「ここから本気」と予告する場面を一つ置くと、かっこよさが際立ちます。",
        "静かな時間を意図して残すと、落ち着いて見たい人の居場所になります。",
        "ここぞの山を、予告してから迎えるとドキドキが伝わりやすいかも。"
      ];
      points.push(tGrow[weakT]);
    }
    if (typeof a.plan === "number" && a.plan > 0.65) {
      points.push("週に一度だけ、曜日と時間を決めた枠を作ると、待っていてくれる人が増えそうです。");
    } else if (typeof a.plan === "number" && a.plan < 0.35) {
      points.push("たまに予告なしの短い配信を挟むと、ふらっと来た人との新しい出会いが生まれるかも。");
    } else if (typeof a.len === "number" && a.len < 0.35) {
      points.push("長い枠の中に「ここだけ見てもOK」の短い見どころを置くと、途中から来た人も入りやすいかも。");
    } else if (typeof a.len === "number" && a.len > 0.65) {
      points.push("月に一度、少し長めの枠を作ると、じっくり付き合いたい人の居場所になりそうです。");
    } else if (typeof a.collab === "number" && a.collab < 0.35) {
      points.push("月に一度、短いゲスト回を挟むと、新しいリスナーが流れてきやすいかも。");
    } else if (typeof a.sns === "number" && a.sns < 0.35) {
      points.push("配信の外でも、近況を一言だけ置くと、次の配信を待つ気持ちが育ちそうです。");
    }
    return points.slice(0, 3);
  }
  function topStrengthTags(prof, n) {
    n = n || 3;
    return order(prof.t).slice(0, n).map(function (i) {
      return { i: i, name: TN[i], meaning: TAG_STREAM[i], value: prof.t[i] };
    });
  }

  function liverShareText(info, prof, listeners, tips, growth) {
    var lines = [];
    lines.push("【あなたはこんなライバー】");
    lines.push(info.name);
    lines.push(info.catch);
    lines.push("");
    lines.push("ジャンル：" + order(prof.g).map(function (i) { return GN[i] + " " + pct(prof.g[i]) + "%"; }).join(" / "));
    lines.push("得意タグ：" + topStrengthTags(prof, 3).map(function (x) { return x.name; }).join("、"));
    var axes = AXES.filter(function (x) { return typeof prof.a[x.key] === "number"; })
      .sort(function (p, q) { return Math.abs(prof.a[q.key] - 0.5) - Math.abs(prof.a[p.key] - 0.5); })
      .slice(0, 5)
      .map(function (x) { return x.name + "＝" + axisWord(x, prof.a[x.key]); });
    if (axes.length) lines.push("配信スタイル：" + axes.join("、"));
    lines.push("よく配信する曜日：" + (prof.days ? (daysText(prof.days) || "未回答") : "未回答"));
    lines.push("合いそうなリスナー：" + listeners.map(function (x) { return x.name; }).join("、"));
    lines.push("ヒント：" + tips.join("／"));
    lines.push("伸ばせそうなポイント：" + growth.join("／"));
    lines.push("");
    lines.push("#17Vライバーの推し診断");
    lines.push("※試作版・サンプルデータでの結果です");
    return lines.join("\n");
  }

  function axisMeterHtml(a, only) {
    return AXES.filter(function (x) { return typeof a[x.key] === "number"; }).map(function (x) {
      var v = a[x.key];
      return '<div class="axis-row"><div class="axis-name">' + escapeHtml(x.name) + '</div>' +
        '<div class="axis-track"><span class="axis-dot" style="left:' + Math.round(v * 100) + '%"></span></div>' +
        '<div class="axis-ends"><span>' + escapeHtml(x.left) + '</span><span class="axis-word">' + escapeHtml(axisWord(x, v)) + '</span><span>' + escapeHtml(x.right) + '</span></div></div>';
    }).join("");
  }
  function axisCloseness(a, b) {
    var sum = 0, n = 0;
    a = a || {}; b = b || {};
    AXES.forEach(function (x) {
      if (typeof a[x.key] === "number" && typeof b[x.key] === "number") {
        sum += 1 - Math.abs(a[x.key] - b[x.key]);
        n++;
      }
    });
    return n ? sum / n : null;
  }

  function compat(a, b) {
    var gm = a.g.reduce(function (s, v, i) { return s + Math.min(v, b.g[i]); }, 0);
    var dot = a.t.reduce(function (s, v, i) { return s + v * b.t[i]; }, 0);
    var na = Math.sqrt(a.t.reduce(function (s, v) { return s + v * v; }, 0));
    var nb = Math.sqrt(b.t.reduce(function (s, v) { return s + v * v; }, 0));
    var cs = na && nb ? dot / (na * nb) : 0;
    var ac = axisCloseness(a.a, b.a);
    var ds = dayOverlap(a, b);
    var num = W_GENRE * gm + W_TAG * cs;
    var den = W_GENRE + W_TAG;
    if (ac !== null) { num += W_AXIS * ac; den += W_AXIS; }
    if (ds !== null) { num += W_DAY * ds; den += W_DAY; }
    return num / den;
  }


  /* 曜日。days は 0=月 … 6=日 の配列。7 は「不定期」。
     比較には月〜日だけ使い、「不定期」だけ・未回答は中立。 */
  function normalizeDays(sel) {
    var out = { d: [], irregular: false };
    (sel || []).forEach(function (v) {
      v = Number(v);
      if (v === 7) out.irregular = true;
      else if (v >= 0 && v <= 6 && out.d.indexOf(v) < 0) out.d.push(v);
    });
    out.d.sort(function (a, b) { return a - b; });
    return out;
  }

  function daysFromLiver(liver) {
    if (!liver || !Array.isArray(liver.days)) return null;
    return normalizeDays(liver.days);
  }

  function dayOverlap(prof, liver) {
    var a = prof && prof.days, b = daysFromLiver(liver);
    if (!a || !b || !a.d.length || !b.d.length) return null;
    var inter = a.d.filter(function (x) { return b.d.indexOf(x) >= 0; });
    return inter.length / a.d.length;
  }

  function daysText(dd, possessive) {
    if (!dd) return "";
    var names = dd.d.map(function (i) { return DAYS[i]; });
    var s = names.join("・");
    if (dd.irregular) s = s ? s + "（＋不定期）" : "不定期";
    return s;
  }

  function dayNote(prof, liver, role) {
    var a = prof && prof.days, b = daysFromLiver(liver);
    if (!a) return "";
    if (!b) return "このライバーさんの配信曜日はまだ登録されていないので、曜日は中立にしています。";
    if (!a.d.length && a.irregular) return "「不定期」を選んだので、曜日は中立にしています。";
    if (!b.d.length && b.irregular) return "このライバーさんは「不定期」なので、曜日は中立にしています。";
    if (!a.d.length || !b.d.length) return "";
    var inter = a.d.filter(function (x) { return b.d.indexOf(x) >= 0; }).map(function (i) { return DAYS[i]; });
    var note;
    if (inter.length === a.d.length) {
      note = inter.join("・") + "によく配信していて、見に行きやすい曜日とぴったり重なっています。";
    } else if (inter.length > 0) {
      note = inter.join("・") + "によく配信していて、見に行きやすい曜日と重なっています。";
    } else {
      note = "よく配信するのは" + b.d.map(function (i) { return DAYS[i]; }).join("・") + "で、見に行きやすい曜日とは重なっていません。";
    }
    if (b.irregular && inter.length > 0) note += "不定期の配信もあります。";
    return note;
  }

  function liverDaysLine(prof) {
    var dd = prof && prof.days;
    if (!dd) return "曜日は答えていないので、曜日の一致は中立にしています。";
    if (!dd.d.length) {
      return dd.irregular
        ? "よく配信する曜日は「不定期」です。曜日の一致は中立にして、ほかの項目でおすすめします。"
        : "曜日は選ばれていないので、曜日の一致は中立にしています。";
    }
    var names = dd.d.map(function (i) { return DAYS[i]; }).join("・");
    var s = "よく配信するのは " + names + " です。";
    if (dd.irregular) s += "不定期の配信もあります。";
    s += "見に行きやすい曜日がここに重なるリスナーさんと、曜日の相性が上がります。";
    return s;
  }

  function genderMismatch(pref, liver) {
    var g = pref && pref.gv;
    var lg = liver && liver.gender;
    if (!g || g === "x" || !lg || lg === "x" || lg === "o") return false;
    return g !== lg;
  }

  function matchScore(prof, liver) {
    var s = compat(prof, liver);
    var mm = genderMismatch(prof, liver);
    if (mm) s = Math.max(0, s - GENDER_PENALTY);
    return { s: s, mismatch: mm };
  }

  function rankLivers(prof, livers) {
    return livers.map(function (l) {
      var m = matchScore(prof, l);
      return { l: l, s: m.s, mismatch: m.mismatch };
    }).sort(function (a, b) {
      if (a.mismatch !== b.mismatch) return a.mismatch ? 1 : -1;
      return b.s - a.s;
    });
  }

  function axisWord(x, v) {
    if (v < 0.35) return x.left + "寄り";
    if (v > 0.65) return x.right + "寄り";
    return "どちらもOK（中間）";
  }
  function reason(a, b) {
    var mins = a.g.map(function (v, i) { return Math.min(v, b.g[i]); });
    var gi = order(mins)[0];
    var tmins = a.t.map(function (v, i) { return Math.min(v, b.t[i]); });
    var tags = order(tmins).slice(0, 2).filter(function (i) { return tmins[i] > 0.3; }).map(function (i) {
      return "「" + TN[i] + "」";
    });
    var gtxt = mins[gi] >= 0.2
      ? "「" + GN[gi] + "」のジャンルがぴったり"
      : "ジャンルは少し違うけれど新しい出会いになりそう";
    var out = tags.length > 0 ? gtxt + "。" + tags.join("") + "の雰囲気も近いです。" : gtxt + "です。";
    var hits = [];
    AXES.forEach(function (x) {
      var av = a.a && a.a[x.key], bv = b.a && b.a[x.key];
      if (typeof av !== "number" || typeof bv !== "number") return;
      var d = Math.abs(av - bv);
      if (d <= 0.25 && Math.abs(av - 0.5) >= 0.2) hits.push({ x: x, d: d, v: (av + bv) / 2 });
    });
    hits = hits.filter(function (h) { return axisWord(h.x, h.v).indexOf("中間") < 0; });
    hits.sort(function (p, q) { return p.d - q.d; });
    if (hits.length) {
      out += "配信スタイルは" + hits.slice(0, 2).map(function (h) {
        return "「" + h.x.name + "：" + axisWord(h.x, h.v) + "」";
      }).join("") + "が重なります。";
    }
    return out;
  }

  function reasonWithDays(a, b) {
    var out = reason(a, b);
    var note = dayNote(a, b);
    return note ? out + note : out;
  }
  function loadAdded() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return [];
      var list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function saveAdded(list) {
    localStorage.setItem(LS_KEY, JSON.stringify(list));
  }

  function allLivers() {
    var samples = (global.OSHI_SAMPLE_LIVERS || []).map(function (l) {
      return Object.assign({}, l);
    });
    return samples.concat(loadAdded());
  }

  function pickQuestions(course) {
    var all = global.OSHI_QUESTIONS || [];
    if (course === "quick") {
      return (global.OSHI_QUICK_INDEXES || []).map(function (i) { return all[i]; });
    }
    return all.slice();
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function pct(n) { return Math.round(n * 100); }

  function meterHtml(labels, values) {
    var idx = order(values);
    return idx.map(function (i) {
      var v = pct(values[i]);
      return '<div class="meter-row"><span class="name">' + escapeHtml(labels[i]) +
        '</span><div class="meter-track"><span style="width:' + v + '%"></span></div>' +
        '<span class="val">' + v + '%</span></div>';
    }).join("");
  }

  function progressHtml(step, total) {
    var w = Math.round((step / total) * 100);
    return '<div class="progress-wrap"><div class="progress-meta"><span>質問</span>' +
      '<span class="count">' + step + " / " + total + "</span></div>" +
      '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + total +
      '" aria-valuenow="' + step + '"><span style="width:' + w + '%"></span></div></div>';
  }

  function showToast(msg) {
    var el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.classList.remove("show"); }, 1800);
  }

  function copyText(text) {
    function ok() { showToast("コピーしたよ！💖"); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok).catch(function () {
        fallbackCopy(text) ? ok() : showToast("コピーできなかったみたい…");
      });
    } else {
      fallbackCopy(text) ? ok() : showToast("コピーできなかったみたい…");
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }

  function formatLiverJson(liver) {
    function arr(a) {
      return "[ " + a.map(function (n) { return Number(n).toFixed(3); }).join(", ") + " ]";
    }
    var ax = AXES.filter(function (x) { return liver.a && typeof liver.a[x.key] === "number"; }).map(function (x) {
      return x.key + ": " + Number(liver.a[x.key]).toFixed(3);
    });
    return [
      "  {",
      '    id: ' + JSON.stringify(liver.id) + ",",
      '    name: ' + JSON.stringify(liver.name) + ",",
      "    sample: false,",
      '    gender: ' + JSON.stringify(liver.gender || "o") + ",",
      '    tagline: ' + JSON.stringify(liver.tagline) + ",",
      "    g: " + arr(liver.g) + ",",
      "    t: " + arr(liver.t) + ",",
      "    a: { " + ax.join(", ") + " },",
      "    days: " + JSON.stringify(liver.days || []),
      "  },"
    ].join("\n");
  }
  function footerHtml() {
    return '<p class="footer">17LIVE公式のサービスではありません。登場するライバーは架空のサンプルです。<br>答えた内容はこの端末の中だけに使い、外部には送りません。</p>';
  }


  function questionBodyHtml(q, role, selected) {
    var text = role === "liver" ? q.liver : q.listener;
    var html = '<p class="q-text">' + escapeHtml(text) + "</p>";
    if (q.kind === "bipolar") {
      var labels = (role === "liver" && q.liverLabels) ? q.liverLabels : q.labels;
      html += '<p class="scale-lead">いちばん近いところを選んでね</p>';
      html += '<div class="bi-poles"><span>1 ' + escapeHtml(labels[0]) + '</span><span>5 ' + escapeHtml(labels[4]) + '</span></div>';
      html += '<div class="bi-list">';
      labels.forEach(function (lb, i) {
        html += '<button type="button" class="bi-pill bi-' + (i + 1) + '" data-act="choose" data-i="' + i + '">' +
          '<span class="bi-num">' + (i + 1) + '</span><span class="bi-label">' + escapeHtml(lb) + '</span></button>';
      });
      html += '</div>';
      return html;
    }
    if (q.kind === "days") {
      var sel = Array.isArray(selected) ? selected : [];
      html += '<p class="scale-lead">当てはまるものを、いくつでも選んでね</p>';
      html += '<div class="day-grid">';
      q.labels.forEach(function (lb, i) {
        var on = sel.indexOf(i) >= 0;
        html += '<button type="button" class="day-chip' + (i === 7 ? " irreg" : "") + (on ? " on" : "") +
          '" data-act="toggle-day" data-i="' + i + '" aria-pressed="' + (on ? "true" : "false") + '">' +
          '<span class="day-check" aria-hidden="true">' + (on ? "✓" : "") + "</span>" +
          '<span class="day-label">' + escapeHtml(lb) + "</span></button>";
      });
      html += "</div>";
      html += '<button type="button" class="btn btn-block" data-act="days-next"' + (sel.length ? "" : " disabled") + ">次へ 🍊</button>";
      return html;
    }
    if (q.kind === "scale") {
      html += '<p class="scale-lead">どれくらい当てはまる？</p>';
      html += '<div class="scale-row">';
      var i;
      for (i = 0; i < 5; i++) {
        var aria = (i + 1) + (i === 0 ? "、全然" : i === 4 ? "、とても" : "");
        html += '<button type="button" class="scale-dot" data-act="choose" data-i="' + i + '" aria-label="' + aria + '">' + (i + 1) + "</button>";
      }
      html += '</div><div class="scale-ends"><span>1 全然</span><span>5 とても</span></div>';
      return html;
    }
    var pair = "";
    html += '<div class="option-list' + pair + '">';
    q.opts.forEach(function (op, i) {
      var label = role === "liver" ? op.liver : op.listener;
      html += '<button type="button" class="option" data-act="choose" data-i="' + i + '">' +
        '<span class="mark">' + "ABCD".charAt(i) + "</span>" +
        '<span class="label">' + escapeHtml(label) + "</span></button>";
    });
    html += "</div>";
    return html;
  }

  global.OSHI = {
    GK: GK, GN: GN, TK: TK, TN: TN, TW: TW,
    LS_KEY: LS_KEY,
    order: order,
    score: score,
    typeInfo: typeInfo,
    TYPE_CELLS: TYPE_CELLS,
    bestListenerTypes: bestListenerTypes,
    streamTips: streamTips,
    growthPoints: growthPoints,
    topStrengthTags: topStrengthTags,
    liverShareText: liverShareText,
    compat: compat,
    matchScore: matchScore,
    rankLivers: rankLivers,
    genderMismatch: genderMismatch,
    GENDER_PREF_TEXT: GENDER_PREF_TEXT,
    GENDER_PENALTY: GENDER_PENALTY,
    AXES: AXES,
    axisWord: axisWord,
    axisMeterHtml: axisMeterHtml,
    axisCloseness: axisCloseness,
    W_GENRE: W_GENRE, W_TAG: W_TAG, W_AXIS: W_AXIS, W_DAY: W_DAY,
    DAYS: DAYS,
    normalizeDays: normalizeDays,
    dayOverlap: dayOverlap,
    dayNote: dayNote,
    liverDaysLine: liverDaysLine,
    daysText: daysText,
    reasonWithDays: reasonWithDays,
    reason: reason,
    loadAdded: loadAdded,
    saveAdded: saveAdded,
    allLivers: allLivers,
    pickQuestions: pickQuestions,
    escapeHtml: escapeHtml,
    pct: pct,
    meterHtml: meterHtml,
    progressHtml: progressHtml,
    showToast: showToast,
    copyText: copyText,
    formatLiverJson: formatLiverJson,
    footerHtml: footerHtml,
    questionBodyHtml: questionBodyHtml
  };
})(window);
