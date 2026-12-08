/* ライバー診断（招待コードつき・試作）
 *
 * コードは下の定数だけ変えれば更新できます。
 * これは本格的なセキュリティではありません。値は公開されるJSに平文で入ります。
 * 本当に関係者だけに見せたいときは、Cloudflare Access などのサーバー側認証を使ってください。
 */
(function () {
  var INVITE_CODE = "orange2027";

  var O = window.OSHI;
  var GATE_KEY = "oshi-shindan-liver-gate";
  var state = {
    unlocked: sessionStorage.getItem(GATE_KEY) === "1",
    view: "home", // home | quiz | result
    course: "full",
    answers: [],
    daySel: [],
    nick: "",
    added: false,
    gateError: false
  };

  var app = document.getElementById("app");

  function questions() {
    return O.pickQuestions(state.course);
  }

  function alreadyAdded() {
    var sig = state.course + ":" + state.answers.join(",");
    return O.loadAdded().some(function (l) { return l._sig === sig; });
  }

  function tryUnlock(code) {
    var ok = String(code || "").trim().toLowerCase() === INVITE_CODE.toLowerCase();
    state.gateError = !ok;
    if (ok) {
      state.unlocked = true;
      sessionStorage.setItem(GATE_KEY, "1");
    }
    render();
  }

  function start(course) {
    state.course = course;
    state.answers = [];
    state.daySel = [];
    state.added = false;
    state.nick = "";
    state.view = "quiz";
    render();
    window.scrollTo(0, 0);
  }

  function choose(i) {
    state.answers.push(i);
    if (state.answers.length >= questions().length) state.view = "result";
    render();
    window.scrollTo(0, 0);
  }

  function back() {
    if (state.answers.length === 0) state.view = "home";
    else {
      var popped = state.answers.pop();
      state.daySel = Array.isArray(popped) ? popped.slice() : [];
      state.view = "quiz";
    }
    render();
    window.scrollTo(0, 0);
  }

  function abort() {
    state.answers = [];
    state.daySel = [];
    state.added = false;
    state.view = "home";
    render();
    window.scrollTo(0, 0);
  }

  function currentLiver() {
    var prof = O.score(state.answers, questions());
    var info = O.typeInfo(prof, "liver");
    var name = (state.nick || "").trim().slice(0, 16) || "あなた";
    return {
      id: "custom-" + Date.now().toString(36),
      name: name,
      sample: false,
      tagline: info.name,
      g: prof.g,
      t: prof.t,
      a: prof.a,
      days: prof.days ? prof.days.d.concat(prof.days.irregular ? [7] : []) : [],
      gender: prof.gv === "f" || prof.gv === "m" ? prof.gv : "o",
      _sig: state.course + ":" + state.answers.join(",")
    };
  }

  function addLiver() {
    if (alreadyAdded() || state.added) {
      O.showToast("もう追加してあるよ");
      return;
    }
    var liver = currentLiver();
    var list = O.loadAdded();
    list.push(liver);
    O.saveAdded(list);
    state.added = true;
    render();
    O.showToast("診断に追加したよ！✨");
  }

  function renderGate() {
    app.innerHTML =
      '<div class="gate"><div class="card">' +
        '<div class="lock">🍊</div>' +
        "<h1 style=\"font-size:1.4rem;color:var(--orange-deep);margin:0 0 8px\">ライバー診断</h1>" +
        "<p>関係者向けの試作ページです。招待コードを入力してください。</p>" +
        '<div class="field"><label for="invite">招待コード</label>' +
        '<input id="invite" type="text" inputmode="text" autocomplete="off" placeholder="コードを入力"></div>' +
        '<button type="button" class="btn btn-block" data-act="unlock">入室する</button>' +
        '<p class="err" id="gate-err">' + (state.gateError ? "コードが違うみたい…もう一度お願いね" : "") + "</p>" +
        '<p style="margin-top:16px;font-size:0.8rem;color:var(--text-soft)">この確認は本格的なセキュリティではありません。詳しくは README を見てください。</p>' +
      "</div></div>" +
      O.footerHtml();
    var input = document.getElementById("invite");
    if (input) {
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") tryUnlock(input.value);
      });
      setTimeout(function () { input.focus(); }, 50);
    }
  }

  function renderHome() {
    app.innerHTML =
      '<div class="hero">' +
        '<div class="badge">ライバーさん向け ✨ 試作版</div>' +
        "<h1>自分の配信を診断して<br>リストに追加</h1>" +
        '<p class="lead">リスナーさんと同じものさしで、ジャンルと雰囲気のプロフィールをつくります。結果はこの端末の診断リストに追加でき、貼り付け用のJSONも出ます。</p>' +
      "</div>" +
      '<div class="note">このページはリスナー向けの診断ページからはリンクしていません。コードを知っている人だけが開けます（ただしコード自体はページの中に書かれているため、本格的な制限にはなりません）。</div>' +
      '<div class="course-grid">' +
        '<button type="button" class="course-btn full" data-act="start" data-course="full">' +
          '<span class="kicker">おすすめ・50問</span>' +
          '<span class="title">しっかり診断 ✨</span>' +
          '<span class="desc">詳しいプロフィールになります。リストに載せるなら、こちらがおすすめです。</span>' +
        "</button>" +
        '<button type="button" class="course-btn" data-act="start" data-course="quick">' +
          '<span class="kicker">10問・おためし</span>' +
          '<span class="title">かんたん診断 🍊</span>' +
          '<span class="desc">ざっくりタイプを見るときの短いコースです。</span>' +
        "</button>" +
      "</div>" +
      O.footerHtml();
  }

  function renderQuiz() {
    var qs = questions();
    var step = state.answers.length;
    var q = qs[step];
    var courseLabel = state.course === "quick" ? "かんたん診断（10問）" : "しっかり診断（50問）";
    app.innerHTML =
      '<div class="card">' +
        '<span class="mode-pill">' + courseLabel + " ・ライバーさん向け</span>" +
        O.progressHtml(step + 1, qs.length) +
        O.questionBodyHtml(q, "liver", state.daySel) +
        '<div class="actions">' +
          '<button type="button" class="btn btn-ghost" data-act="back">戻る</button>' +
          '<button type="button" class="btn btn-ghost" data-act="abort">中断してやり直す</button>' +
        "</div>" +
      "</div>" +
      O.footerHtml();
  }

  function renderResult() {
    var prof = O.score(state.answers, questions());
    var info = O.typeInfo(prof, "liver");
    var previewName = (state.nick || "").trim().slice(0, 16) || "あなた";
    var draft = currentLiver();
    draft.name = previewName;
    var json = O.formatLiverJson(draft);
    var addedNow = state.added || alreadyAdded();

    var listeners = O.bestListenerTypes(prof, 3);
    var tips = O.streamTips(prof);
    var growth = O.growthPoints(prof);
    var strengths = O.topStrengthTags(prof, 3);
    var share = O.liverShareText(info, prof, listeners, tips, growth);

    var html = "";
    html += '<div class="report-card" id="liver-report">';
    html += '<span class="report-kicker">あなたはこんなライバー ✨</span>';
    html += '<p class="type-name">' + O.escapeHtml(info.name) + "</p>";
    html += '<p class="catch">' + O.escapeHtml(info.catch) + "</p>";

    html += "<h3>ジャンルのバランス</h3>";
    html += '<div class="meter">' + O.meterHtml(O.GN, prof.g) + "</div>";

    html += "<h3>配信曜日</h3>";
    html += '<div class="days-line">' + O.escapeHtml(O.liverDaysLine(prof)) + "</div>";

    if (Object.keys(prof.a).length) {
      html += "<h3>配信スタイルの軸</h3>";
      html += '<div class="axis-list">' + O.axisMeterHtml(prof.a) + "</div>";
    }

    html += "<h3>得意な雰囲気タグ トップ3</h3>";
    strengths.forEach(function (s, i) {
      html += '<div class="tag-strength"><div class="who">' + (i + 1) + "位　" + O.escapeHtml(s.name) +
        "　" + O.pct(s.value) + "%</div><p>" + O.escapeHtml(s.meaning) + "</p></div>";
    });

    html += "<h3>相性の良いリスナー像</h3>";
    listeners.forEach(function (l) {
      html += '<div class="listener-fit"><div class="who">' + O.escapeHtml(l.name) +
        " 好き　相性 " + O.pct(l.s) + "%</div><p>" + O.escapeHtml(l.listen) + "</p></div>";
    });

    html += "<h3>配信づくりのヒント</h3><ul class=\"tip-list\">";
    tips.forEach(function (tip) {
      html += "<li>" + O.escapeHtml(tip) + "</li>";
    });
    html += "</ul>";

    html += "<h3>伸ばせそうなポイント</h3><ul class=\"grow-list\">";
    growth.forEach(function (g) {
      html += "<li>" + O.escapeHtml(g) + "</li>";
    });
    html += "</ul></div>";

    html += '<button type="button" class="btn btn-block" data-act="copy-summary" style="margin:8px 0 16px">レポートの要約をコピー 💖</button>';
    html += '<div class="share-box" id="summary-text" hidden>' + O.escapeHtml(share) + "</div>";

    html += '<div class="card"><h2>この結果を診断に追加</h2>';
    html += "<p>追加すると、同じブラウザで開いたリスナー診断のおすすめ候補にあなたが入ります（この端末の localStorage）。</p>";
    html += '<div class="field"><label for="nick">表示名（なくてもOK）</label>';
    html += '<input id="nick" type="text" maxlength="16" placeholder="例：ひなた（架空の名前でOK）" value="' + O.escapeHtml(state.nick) + '"></div>';
    html += '<button type="button" class="btn btn-block btn-pink" data-act="add"' + (addedNow ? " disabled" : "") + ">" +
      (addedNow ? "追加しました ✨" : "この結果を診断に追加") + "</button>";
    if (addedNow) html += "<p style=\"margin-top:10px\">追加しました。リスナー診断を開くと、候補に入っています。</p>";
    html += "</div>";

    html += '<div class="card"><h2>data/livers.js に貼る用</h2>';
    html += "<p>サイトのサンプル一覧へ本登録したいときは、下をコピーして <code>data/livers.js</code> の配列に貼ってください。</p>";
    html += '<div class="json-box" id="json-box">' + O.escapeHtml(json) + "</div>";
    html += '<button type="button" class="btn btn-block" data-act="copy-json" style="margin-top:12px">JSONをコピー</button></div>';

    html += '<div class="actions" style="margin-top:16px">';
    html += '<button type="button" class="btn btn-ghost" data-act="abort">コース選択に戻る</button>';
    html += "</div>";
    html += O.footerHtml();
    app.innerHTML = html;

    var nick = document.getElementById("nick");
    if (nick) {
      nick.addEventListener("input", function () {
        state.nick = nick.value;
        var box = document.getElementById("json-box");
        if (box) {
          var draft = currentLiver();
          draft.name = (state.nick || "").trim().slice(0, 16) || "あなた";
          box.textContent = O.formatLiverJson(draft);
        }
      });
    }
  }

  function render() {
    if (!state.unlocked) renderGate();
    else if (state.view === "home") renderHome();
    else if (state.view === "quiz") renderQuiz();
    else renderResult();
  }

  app.addEventListener("click", function (e) {
    var t = e.target.closest("[data-act]");
    if (!t) return;
    var act = t.getAttribute("data-act");
    if (act === "unlock") {
      var input = document.getElementById("invite");
      tryUnlock(input ? input.value : "");
    } else if (act === "start") start(t.getAttribute("data-course"));
    else if (act === "choose") choose(Number(t.getAttribute("data-i")));
    else if (act === "toggle-day") {
      var di = Number(t.getAttribute("data-i"));
      var at = state.daySel.indexOf(di);
      if (at >= 0) state.daySel.splice(at, 1); else state.daySel.push(di);
      render();
    } else if (act === "days-next") {
      if (!state.daySel.length) return;
      choose(state.daySel.slice());
      state.daySel = [];
    }
    else if (act === "back") back();
    else if (act === "abort") abort();
    else if (act === "add") addLiver();
    else if (act === "copy-json") {
      var box = document.getElementById("json-box");
      O.copyText(box ? box.textContent : "");
    } else if (act === "copy-summary") {
      var box = document.getElementById("summary-text");
      O.copyText(box ? box.textContent : "");
    }
  });

  render();
})();
