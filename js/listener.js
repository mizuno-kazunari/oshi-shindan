/* リスナー診断（このファイルはライバー診断への導線を持ちません） */
(function () {
  var O = window.OSHI;
  var state = {
    view: "home", // home | quiz | result
    course: "quick", // quick | full
    answers: [],
    daySel: []
  };

  var app = document.getElementById("app");

  function questions() {
    return O.pickQuestions(state.course);
  }

  function start(course) {
    state.course = course;
    state.answers = [];
    state.daySel = [];
    state.view = "quiz";
    render();
    window.scrollTo(0, 0);
  }

  function choose(i) {
    state.answers.push(i);
    var qs = questions();
    if (state.answers.length >= qs.length) state.view = "result";
    render();
    window.scrollTo(0, 0);
  }

  function back() {
    if (state.answers.length === 0) {
      state.view = "home";
    } else {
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
    state.view = "home";
    render();
    window.scrollTo(0, 0);
  }

  function ranked(prof) {
    return O.rankLivers(prof, O.allLivers());
  }

  function mismatchNote(r) {
    return r.mismatch ? '<p class="reason">希望の性別とは違うので、少し後ろに並べています。</p>' : "";
  }

  function badge(l) {
    return l.sample
      ? '<span class="badge-sample">サンプル</span>'
      : '<span class="badge-added">あなたが追加</span>';
  }

  function shareText(info, rows, course) {
    var top = rows[0];
    var sample = top.l.sample ? "（サンプル）" : "";
    if (course === "quick") {
      return "私の推し診断は「" + info.name + "」！\n運命の推しは" + top.l.name + sample + "、相性" + O.pct(top.s) + "%でした。\n#17Vライバーの推し診断\n※試作版・サンプルデータでの結果です";
    }
    return "私の推し診断は「" + info.name + "」！\nおすすめ1位は" + top.l.name + sample + "、相性" + O.pct(top.s) + "%でした。\n#17Vライバーの推し診断\n※試作版・サンプルデータでの結果です";
  }

  function renderHome() {
    var chips = O.allLivers().map(function (l) {
      return '<span class="chip">' + O.escapeHtml(l.name) + (l.sample ? " ・サンプル" : "") + "</span>";
    }).join("");
    app.innerHTML =
      '<div class="hero">' +
        '<div class="badge">試作版 🍊 公式ではありません</div>' +
        " <h1>17Vライバーの<br>推し診断</h1>" +
        '<p class="lead">好きな配信の雰囲気を答えると、相性の近いライバーさんが顔を出します。かんたん10問で運命の推しを、しっかり50問でトップ5を見てみよう。</p>' +
      "</div>" +
      '<div class="note"><strong>サンプルデータで遊べる試作版です。</strong>登場するライバーはすべて架空の名前で、実在の人物や17LIVE公式とは関係ありません。答えた内容はこの端末の中だけに使い、保存も送信もしません（追加されたライバーだけ、このブラウザの localStorage に残ります）。</div>' +
      '<div class="course-grid">' +
        '<button type="button" class="course-btn" data-act="start" data-course="quick">' +
          '<span class="kicker">10問・約2分</span>' +
          '<span class="title">かんたん診断 🍊</span>' +
          '<span class="desc">いちばん近いライバーさんがひとり、「運命の推し」カードで現れます。相性％つき。</span>' +
        "</button>" +
        '<button type="button" class="course-btn full" data-act="start" data-course="full">' +
          '<span class="kicker">50問・しっかりめ</span>' +
          '<span class="title">しっかり診断 ✨</span>' +
          '<span class="desc">おすすめトップ5と、ジャンルや雰囲気が近い理由がわかります。</span>' +
        "</button>" +
      "</div>" +
      '<div class="card tint">' +
        "<h2>いま登録されているライバーさん</h2>" +
        "<p>まずは架空のサンプル8人で遊べます。</p>" +
        '<div class="chips">' + chips + "</div>" +
      "</div>" +
      '<details class="more"><summary>診断のしくみ</summary>' +
        '<div class="formula"><p>雑談・ゲーム・企画・歌のジャンルをいちばん重く見て、8つの雰囲気タグの近さ、配信スタイル11個の軸の近さを足し合わせます。</p>' +
        '<div class="eq">相性 ＝ 0.36 × ジャンル一致度 ＋ 0.22 × タグ類似度 ＋ 0.32 × 軸の近さ ＋ 0.10 × 曜日の重なり</div>' +
        "<p>ジャンル一致度は、お互いのジャンル配分の重なり（各ジャンルの小さいほうの合計）です。タグ類似度はコサイン類似度です。軸の近さは、答えた軸ごとの 1−（差の大きさ）の平均で、答えていない軸は計算に入れません。</p>" +
        "<p>曜日の重なりは、見に行きやすい曜日のうち、ライバーさんがよく配信する曜日と重なる割合です。「不定期」だけの場合や、曜日のデータがない場合は中立にして、残りの項目で計算します。</p>" +
        "<p>性別の希望は、合わない人の相性を下げて後ろに並べるだけで、表示は消しません。非公開のライバーは、どちらの希望でも同じ扱いです。</p></div>" +
      "</details>" +
      O.footerHtml();
  }

  function renderQuiz() {
    var qs = questions();
    var step = state.answers.length;
    var q = qs[step];
    var total = qs.length;
    var courseLabel = state.course === "quick" ? "かんたん診断（10問）" : "しっかり診断（50問）";
    app.innerHTML =
      '<div class="card">' +
        '<span class="mode-pill">' + courseLabel + "</span>" +
        O.progressHtml(step + 1, total) +
        O.questionBodyHtml(q, "listener", state.daySel) +
        '<div class="actions">' +
          '<button type="button" class="btn btn-ghost" data-act="back">戻る</button>' +
          '<button type="button" class="btn btn-ghost" data-act="abort">中断してやり直す</button>' +
        "</div>" +
      "</div>" +
      O.footerHtml();
  }

  function renderResult() {
    var qs = questions();
    var prof = O.score(state.answers, qs);
    var info = O.typeInfo(prof, "listener");
    var rows = ranked(prof);
    var top5 = rows.slice(0, 5);
    var share = shareText(info, rows, state.course);
    var html = "";

    html += '<div class="card type-card">';
    html += '<div class="badge">診断できました ✨</div>';
    html += '<p class="type-name">' + O.escapeHtml(info.name) + "</p>";
    html += "<p>" + O.escapeHtml(info.desc) + "</p></div>";

    if (state.course === "quick") {
      var top = rows[0];
      html += '<div class="card fate-card" id="fate">';
      html += '<span class="sparkle">💖</span>';
      html += '<div class="fate-kicker">運命の推し</div>';
      html += '<div class="liver-name">' + O.escapeHtml(top.l.name) + badge(top.l) + "</div>";
      html += "<p>" + O.escapeHtml(top.l.tagline) + "</p>";
      html += '<div class="compat">相性 <em>' + O.pct(top.s) + "</em>%</div>";
      html += "<p>" + O.escapeHtml(O.reasonWithDays(prof, top.l)) + "</p>";
      html += mismatchNote(top);
      html += "</div>";
    } else {
      html += '<div class="card"><h2>おすすめライバー トップ5</h2>';
      html += '<div class="rank-list">';
      top5.forEach(function (r, i) {
        var medal = ["🥇", "🥈", "🥉", "4", "5"][i];
        html += '<div class="rank-card">';
        html += '<div class="rank-no">' + medal + "<small>" + (i + 1) + "位</small></div>";
        html += "<div><h3>" + O.escapeHtml(r.l.name) + " " + badge(r.l) + "</h3>";
        html += '<div class="pct">相性 ' + O.pct(r.s) + "%</div>";
        html += '<p class="reason">' + O.escapeHtml(O.reasonWithDays(prof, r.l)) + "</p>" + mismatchNote(r) + "</div></div>";
      });
      html += "</div></div>";
    }

    if (Object.keys(prof.a).length) {
      html += '<div class="card tint"><h2>あなたの好みの配信スタイル</h2>' + (prof.gv ? '<p>ライバーの性別：' + O.escapeHtml(O.GENDER_PREF_TEXT[prof.gv]) + '</p>' : "") + (prof.days ? '<p>見に行きやすい曜日：' + O.escapeHtml(O.daysText(prof.days) || "未回答") + '</p>' : "") + (prof.days ? '<p>見に行きやすい曜日：' + O.escapeHtml(O.daysText(prof.days) || "未回答") + '</p>' : "") + '<div class="axis-list">' + O.axisMeterHtml(prof.a) + "</div></div>";
    }
    html += '<div class="card tint"><h2>ジャンルの配分</h2><div class="meter">' + O.meterHtml(O.GN, prof.g) + "</div></div>";
    html += '<div class="card tint"><h2>雰囲気タグのプロフィール</h2><div class="meter">' + O.meterHtml(O.TN, prof.t) + "</div></div>";

    html += '<div class="card"><h2>結果をシェア</h2><p>下の文章をコピーして、好きなところに貼ってください（ここから投稿はされません）。</p>';
    html += '<div class="share-box" id="share-text">' + O.escapeHtml(share) + "</div>";
    html += '<button type="button" class="btn btn-block" data-act="copy">シェア文をコピー 💖</button></div>';

    html += '<div class="actions" style="margin-top:16px">';
    html += '<button type="button" class="btn btn-ghost" data-act="abort">コース選択に戻る</button>';
    html += '<button type="button" class="btn btn-ghost" data-act="again">もう一度同じコース</button>';
    html += "</div>";
    html += O.footerHtml();
    app.innerHTML = html;
  }

  function again() {
    state.answers = [];
    state.view = "quiz";
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    if (state.view === "home") renderHome();
    else if (state.view === "quiz") renderQuiz();
    else renderResult();
  }

  app.addEventListener("click", function (e) {
    var t = e.target.closest("[data-act]");
    if (!t) return;
    var act = t.getAttribute("data-act");
    if (act === "start") start(t.getAttribute("data-course"));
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
    else if (act === "again") again();
    else if (act === "copy") {
      var box = document.getElementById("share-text");
      O.copyText(box ? box.textContent : "");
    }
  });

  render();
})();
