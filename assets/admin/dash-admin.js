/* 대시보드 — 관리 화면 첫 화면 (admin.html#home)
   · 방문자 수 (Cloudflare Worker /stats · 주소는 assets/js/visit-config.js)
   · 예약 글과 공개 시각 · 최근 글 · 지금 켜진 시즌 · 깨진 배너 수 · 빠른 이동
   PpLE STATION @pureofx */
(function(){
  'use strict';
  var D = document, VPATH = 'assets/js/visit-config.js';
  var A = function(){ return window.SY_ADMIN; };
  var root, S = { visit: null, seq: 0 };
  function $(s, r){ return (r || D).querySelector(s); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function u8b64(u8){ var s = '', C = 0x8000; for (var i = 0; i < u8.length; i += C) s += String.fromCharCode.apply(null, u8.subarray(i, i + C)); return btoa(s); }
  function textB64(t){ return u8b64(new TextEncoder().encode(t)); }
  function num(n){ return (+n || 0).toLocaleString('ko-KR'); }
  function jsonIn(txt){ var a = txt.indexOf('{'), b = txt.lastIndexOf('}'); return JSON.parse(txt.slice(a, b + 1)); }
  function cleanApi(v){ return String(v || '').trim().replace(/\/+$/, ''); }

  /* ── 남은 시간 ── */
  function until(when){
    var m = String(when || '').match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?/); if (!m) return '';
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) - 9 * 3600e3, d = t - Date.now();
    if (d <= 0) return '공개 대기 · 다음 확인 때 반영';
    var mi = Math.round(d / 60000), h = Math.floor(mi / 60), dd = Math.floor(h / 24);
    return dd ? dd + '일 ' + (h % 24) + '시간 뒤' : h ? h + '시간 ' + (mi % 60) + '분 뒤' : mi + '분 뒤';
  }

  /* ════════ 화면 틀 ════════ */
  function frame(){
    var c = A().cfg() || {}, act = c.owner && c.repo ? 'https://github.com/' + encodeURIComponent(c.owner) + '/' + encodeURIComponent(c.repo) + '/actions' : '';
    root.innerHTML =
      '<div class="pm-head"><div><p class="db-head-tag"><span><i class="ad-live"></i>OPEN 24H</span>' + esc(today()) + ' · RECEPTION</p>' +
        '<h1>대시보드</h1><p>오늘의 의무실 현황입니다.</p></div>' +
        '<div class="pm-tools"><button type="button" class="ad-btn" data-a="reload">새로고침</button></div></div>' +
      '<section class="db-vitals" aria-label="오늘 현황">' +
        '<div class="db-vt now" id="vtToday"></div><div class="db-vt" id="vtYest"></div><div class="db-vt" id="vtTotal"></div><div class="db-vt" id="vtSched"></div>' +
      '</section>' +
      '<nav class="db-quick">' +
        '<a class="ad-btn pri" href="#new">＋ 새 글</a>' +
        '<a class="ad-btn" href="#list">글 목록</a>' +
        '<a class="ad-btn" href="#prompts">프롬프트</a>' +
        '<a class="ad-btn" href="#season">시즌 테마</a>' +
        '<a class="ad-btn" href="#bgm">BGM</a>' +
        '<a class="ad-btn" href="#links">배너</a>' +
        '<a class="ad-btn" href="./" target="_blank" rel="noopener">사이트 보기 ↗</a>' +
        (act ? '<a class="ad-btn" href="' + esc(act) + '" target="_blank" rel="noopener" title="배포 진행 상황">배포 기록 ↗</a>' : '') +
      '</nav>' +
      '<section class="pm-box db-visit" id="dbVisit"><h2>' + tg('dbVisit') + '방문자 <small>한국 시간 기준 · 같은 사람은 하루 1번</small></h2><p class="db-load">불러오는 중…</p></section>' +
      '<div class="db-2">' +
        '<section class="pm-box" id="dbSched"><h2>' + tg('dbSched') + '예약 글</h2><p class="db-load">불러오는 중…</p></section>' +
        '<section class="pm-box" id="dbRecent"><h2>' + tg('dbRecent') + '최근 글</h2><p class="db-load">불러오는 중…</p></section>' +
      '</div>' +
      '<div class="db-2">' +
        '<section class="pm-box" id="dbSeason"><h2>' + tg('dbSeason') + '시즌 테마</h2><p class="db-load">불러오는 중…</p></section>' +
        '<section class="pm-box" id="dbLinks"><h2>' + tg('dbLinks') + '배너 상태</h2><p class="db-load">불러오는 중…</p></section>' +
      '</div>';
    vitalsVisit('–', '–', '–', '불러오는 중'); vital('vtSched', '–', '불러오는 중');
  }
  /* 칸 이름 앞 하늘 태그 */
  var TG = { dbVisit: 'VISIT', dbSched: 'SCHEDULED', dbRecent: 'CHART', dbSeason: 'WARD', dbLinks: 'BANNER' };
  function tg(id){ return TG[id] ? '<span class="tg">' + TG[id] + '</span>' : ''; }
  function today(){ var m = A().kstNow().match(/^\d{4}-(\d{2})-(\d{2})/), y = A().kstNow().slice(0, 4); if (!m) return '';
    return m[1] + '.' + m[2] + ' ' + ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][new Date(Date.UTC(+y, +m[1] - 1, +m[2])).getUTCDay()]; }
  function put(id, h2, body){ var el = $('#' + id, root); if (el) el.innerHTML = '<h2>' + tg(id) + h2 + '</h2>' + body; }
  /* ── 맨 위 숫자 카드 ── */
  var ECG = '<svg viewBox="0 0 200 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 18h52l6-10 7 20 7-26 6 16h44l6-8 6 12 6-4h60"/></svg>';
  var VT = { vtToday: ['TODAY', '<span>VISIT</span>'], vtYest: ['YESTERDAY', ''], vtTotal: ['TOTAL', ''], vtSched: ['SCHEDULED', ''] };
  function vital(id, val, sub){
    var el = $('#' + id, root); if (!el) return;
    el.innerHTML = '<small>' + VT[id][0] + VT[id][1] + '</small><b>' + val + '</b>' + (id === 'vtToday' ? ECG : '<span class="vt-sub">' + sub + '</span>');
  }
  function vitalsVisit(t, y, all, sub){ vital('vtToday', t, sub); vital('vtYest', y, sub || '어제 방문'); vital('vtTotal', all, sub || '전체 방문'); }
  function fail(id, h2, e){ put(id, h2, '<p class="db-empty">불러오지 못했습니다 (' + esc(e && e.message || e) + ')</p>'); }

  /* ════════ 방문자 ════════ */
  var VH = '방문자 <small>한국 시간 기준 · 같은 사람은 하루 1번</small>';
  function loadVisit(seq){
    return A().raw(VPATH).then(function(t){ return jsonIn(t); }).catch(function(e){ if (e && e.status === 404) return {}; throw e; }).then(function(c){
      if (seq !== S.seq) return;
      S.visit = { api: cleanApi(c.api) };
      if (!S.visit.api){ visitSetup(); return; }
      return fetch(S.visit.api + '/stats', { cache: 'no-store', credentials: 'omit' }).then(function(r){ if (!r.ok) throw { message: 'Worker 응답 ' + r.status }; return r.json(); }).then(function(j){
        if (seq !== S.seq) return;
        var days = j.days || [], mx = Math.max.apply(null, [1].concat(days.map(function(d){ return +d.n || 0; })));
        vitalsVisit(num(j.today), num(j.yesterday), num(j.total), '');
        put('dbVisit', VH,
          (days.length ? '<div class="db-bars" aria-label="최근 14일 방문자">' + days.map(function(d, i){
            var n = +d.n || 0, h = Math.max(n ? 6 : 2, Math.round(n / mx * 100));
            return '<i' + (i === days.length - 1 ? ' class="now"' : '') + ' title="' + esc(d.day.slice(5).replace('-', '.') + ' · ' + num(n) + '명') + '"><span style="height:' + h + '%"></span><em>' + (+d.day.slice(8)) + '</em></i>';
          }).join('') + '</div>' : '') +
          '<p class="db-note">내 브라우저(관리 화면이 연결된 브라우저)의 방문은 세지 않습니다 · <button type="button" data-a="vedit">Worker 주소 바꾸기</button></p>');
      }).catch(function(e){
        if (seq !== S.seq) return;
        vitalsVisit('–', '–', '–', '불러오지 못함');
        put('dbVisit', VH, '<p class="db-empty">Worker 에서 숫자를 받지 못했습니다 (' + esc(e && e.message || e) + ')<br>주소 · D1 바인딩을 확인합니다.</p>' + apiForm(S.visit.api));
      });
    }).catch(function(e){ if (seq === S.seq){ vitalsVisit('–', '–', '–', '불러오지 못함'); fail('dbVisit', VH, e); } });
  }
  function apiForm(v){
    return '<div class="db-api"><label class="ad-f"><span>Worker 주소</span><input id="dbApi" value="' + esc(v || '') + '" placeholder="https://syringe-visit.내아이디.workers.dev" inputmode="url" autocapitalize="off" spellcheck="false"></label>' +
      '<button type="button" class="ad-btn pri" data-a="vsave">저장</button>' + (v ? '<button type="button" class="ad-btn" data-a="vtest">연결 확인</button>' : '') + '</div>';
  }
  function visitSetup(){
    vitalsVisit('–', '–', '–', 'Worker 연결 전');
    put('dbVisit', '방문자 <small>아직 설정 전</small>',
      '<p class="db-empty left">방문자 수는 Cloudflare Worker 가 셉니다. 아래 순서대로 Worker 를 만든 뒤 주소를 저장하면 사이트가 하루 한 번씩 방문을 알립니다.</p>' +
      '<ol class="ad-steps db-steps">' +
        '<li><a href="https://dash.cloudflare.com/" target="_blank" rel="noopener">Cloudflare 대시보드 ↗</a> → <b>Storage &amp; Databases → D1</b> → <b>Create</b> · 이름 예: <code>syringe-visit</code></li>' +
        '<li><b>Compute → Workers &amp; Pages → Create → Hello World</b> · 이름 예: <code>syringe-visit</code> → <b>Deploy</b></li>' +
        '<li><b>Edit code</b> → 저장소의 <code>tools/visit-worker/worker.js</code> 내용을 통째로 붙여넣기 → <b>Deploy</b></li>' +
        '<li>Worker <b>Settings → Bindings → Add → D1 database</b> · 변수 이름 <code>DB</code> · 1번에서 만든 데이터베이스</li>' +
        '<li>(선택) <b>Settings → Variables and Secrets</b> → Secret <code>SALT</code> 에 아무 긴 글자</li>' +
        '<li>Worker 주소(<code>…workers.dev</code>)를 아래에 붙여넣고 저장</li>' +
      '</ol>' + apiForm(''));
  }
  function saveApi(){
    var v = cleanApi(($('#dbApi', root) || {}).value);
    if (v && !/^https:\/\/[^\s"'<>]+$/.test(v)){ A().toast('https:// 로 시작하는 주소만 됩니다', true); return; }
    var body = '/* 방문자 수 — 관리 화면 \'대시보드\' 에서 바꿉니다 (직접 고쳐도 됩니다)\n' +
      '   api : Cloudflare Worker 주소 (예: https://syringe-visit.내아이디.workers.dev) · 비우면 방문자 수를 세지 않음 */\n' +
      'window.SY_VISIT = ' + JSON.stringify({ api: v }, null, 2) + ';\n';
    var b = root.querySelector('[data-a="vsave"]'); if (b) b.disabled = true;
    A().commit([{ path: VPATH, b64: textB64(body) }], '방문자 수 Worker 주소 변경 (Syringe 관리)').then(function(){
      A().toast(v ? '저장 완료 · 1~2분 뒤 사이트에서 세기 시작' : '저장 완료 · 방문자 수 세기 꺼짐'); refresh();
    }).catch(function(e){ if (b) b.disabled = false; A().toast('저장 실패 : ' + (e && e.message || e), true); });
  }
  function testApi(){
    var v = cleanApi(($('#dbApi', root) || {}).value); if (!v) return;
    fetch(v + '/stats', { cache: 'no-store', credentials: 'omit' }).then(function(r){ return r.ok ? r.json() : Promise.reject({ message: '응답 ' + r.status }); })
      .then(function(j){ A().toast('연결 확인 · 오늘 ' + num(j.today) + ' · 전체 ' + num(j.total)); })
      .catch(function(e){ A().toast('연결 실패 : ' + (e && e.message || e), true); });
  }

  /* ════════ 글 (예약 · 최근) ════════ */
  function loadPosts(seq){
    return A().raw('posts/posts.json').then(JSON.parse).catch(function(){ return []; }).then(function(built){
      if (seq !== S.seq) return;
      var recent = (built || []).slice(0, 5);
      put('dbRecent', '최근 글 <small>사이트에 공개된 글 ' + num((built || []).length) + '개</small>', recent.length ? '<ul class="db-list">' + recent.map(function(p){
        return '<li><a href="#edit/' + encodeURIComponent(p.file || p.slug) + '"><span class="r-cat">' + esc(p.notice ? 'NOTICE' : (p.category || '미분류')) + '</span><b>' + esc(p.title) + '</b><time>' + esc(String(p.date || '').slice(0, 10)) + '</time></a></li>';
      }).join('') + '</ul>' : '<p class="db-empty">공개된 글 없음</p>');
      return A().scanUnbuilt(built).then(function(extra){
        if (seq !== S.seq) return;
        var sched = extra.filter(function(x){ return A().isSched(x.meta); }).map(function(x){ return { slug: x.slug, title: x.meta.title || '(제목 없음)', date: A().dateStr(x.meta.date) }; })
          .sort(function(a, b){ return a.date.localeCompare(b.date); });
        vital('vtSched', sched.length + '<small>건</small>', sched.length ? '다음 발행 ' + esc(sched[0].date.slice(5, 16).replace('-', '.')) : '예약 없음');
        var drafts = extra.filter(function(x){ return x.meta.draft; }).length;
        var waiting = extra.filter(function(x){ return !x.meta.draft && !A().isSched(x.meta); }).length;
        put('dbSched', '예약 글 <small>' + (sched.length ? sched.length + '개 · ' : '') + '임시저장 ' + drafts + '개' + (waiting ? ' · 반영 중 ' + waiting + '개' : '') + '</small>',
          sched.length ? '<ul class="db-list">' + sched.map(function(p){
            return '<li><a href="#edit/' + encodeURIComponent(p.slug) + '"><i class="r-tag sched">' + esc(A().whenText(p.date)) + '</i><b>' + esc(p.title) + '</b><time>' + esc(until(p.date)) + '</time></a></li>';
          }).join('') + '</ul><p class="db-note">공개 시각이 지나면 30분 간격 확인 때 자동 배포 · GitHub 사정에 따라 몇 분~수십 분 늦을 수 있음</p>'
          : '<p class="db-empty">예약된 글 없음<br><small>글쓰기 → 완료 → 날짜를 지금보다 뒤로 정하면 예약 발행</small></p>');
      });
    }).catch(function(e){ if (seq === S.seq){ vital('vtSched', '–', '불러오지 못함'); fail('dbSched', '예약 글', e); fail('dbRecent', '최근 글', e); } });
  }

  /* ════════ 시즌 ════════ */
  function md(s){ var m = String(s || '').match(/^(\d{1,2})-(\d{1,2})$/); return m ? +m[1] * 100 + +m[2] : -1; }
  function inRange(s, t){ var a = md(s.from), b = md(s.to); if (a < 0 || b < 0) return false; return a <= b ? (t >= a && t <= b) : (t >= a || t <= b); }
  function loadSeason(seq){
    return A().raw('assets/js/season-config.js').then(function(t){
      if (seq !== S.seq) return;
      var c = jsonIn(t), list = Array.isArray(c.seasons) ? c.seasons : [], mode = c.mode || 'auto';
      var n = A().kstNow(), t0 = +n.slice(5, 7) * 100 + +n.slice(8, 10), on = null, how = '';
      if (mode === 'off') how = '꺼짐';
      else if (mode !== 'auto'){ on = list.filter(function(s){ return s.id === mode; })[0] || null; how = '직접 켬'; }
      else { on = list.filter(function(s){ return s.on !== false && inRange(s, t0); })[0] || null; how = '자동 (기간대로)'; }
      var next = mode === 'auto' && !on ? list.filter(function(s){ return s.on !== false && md(s.from) > 0; }).map(function(s){ var f = md(s.from); return { s: s, k: (f - t0 + 1232) % 1232 }; }).sort(function(a, b){ return a.k - b.k; })[0] : null;
      put('dbSeason', '시즌 테마 <small>' + esc(how) + '</small>',
        '<div class="db-season' + (on ? ' on' : '') + '"><b>' + esc(on ? (on.name || on.id) : '기본 화면') + '</b>' +
          '<span>' + esc(on ? (on.from && on.to ? on.from.replace('-', '.') + ' ~ ' + on.to.replace('-', '.') : '') : (next ? '다음 시즌 : ' + (next.s.name || next.s.id) + ' · ' + next.s.from.replace('-', '.') + ' 부터' : '켜진 시즌 없음')) + '</span></div>' +
        '<p class="db-note"><a href="#season">시즌 테마에서 바꾸기 →</a></p>');
    }).catch(function(e){ if (seq === S.seq) fail('dbSeason', '시즌 테마', e); });
  }

  /* ════════ 배너 (이미지 불러오기 검사) ════════ */
  function view(p){ p = String(p || '').trim(); if (!p) return ''; if (/^https?:\/\//.test(p)) return p; return './' + p.replace(/^\.?\//, ''); }
  function probe(src){
    return new Promise(function(ok){
      var im = new Image(), done = false, to = setTimeout(function(){ fin(false); }, 12000);
      function fin(v){ if (done) return; done = true; clearTimeout(to); im.onload = im.onerror = null; ok(v); }
      im.onload = function(){ fin(im.naturalWidth > 0); }; im.onerror = function(){ fin(false); };
      im.src = src;
    });
  }
  function loadLinks(seq){
    return A().raw('assets/js/links-config.js').then(function(t){
      if (seq !== S.seq) return;
      var c = jsonIn(t), all = [];
      if (c.mine && (c.mine.title || c.mine.img)) all.push({ title: c.mine.title || '내 배너', img: c.mine.img, mine: true });
      (c.list || []).forEach(function(b){ all.push({ title: b.title || '(제목 없음)', img: b.img, hidden: !!b.hidden }); });
      var shown = all.filter(function(b){ return !b.hidden; });
      put('dbLinks', '배너 상태 <small>검사 중…</small>', '<p class="db-load">이미지 ' + shown.length + '개 확인 중…</p>');
      return Promise.all(shown.map(function(b){ var s = view(b.img); return s ? probe(s) : Promise.resolve(false); })).then(function(res){
        if (seq !== S.seq) return;
        var bad = shown.filter(function(b, i){ return !res[i]; });
        put('dbLinks', '배너 상태 <small>보이는 배너 ' + shown.length + '개' + (all.length > shown.length ? ' · 숨김 ' + (all.length - shown.length) + '개' : '') + '</small>',
          '<div class="db-season' + (bad.length ? ' bad' : ' ok') + '"><b>' + (bad.length ? '깨진 배너 ' + bad.length + '개' : '깨진 배너 없음') + '</b>' +
            '<span>' + (bad.length ? esc(bad.slice(0, 4).map(function(b){ return b.title; }).join(' · ')) + (bad.length > 4 ? ' 외 ' + (bad.length - 4) + '개' : '') : '모든 이미지 정상 표시') + '</span></div>' +
          '<p class="db-note">' + (bad.length ? '이미지 주소가 만료됐거나 지워진 경우 · 방금 올린 사진은 배포 전이라 깨진 것으로 보일 수 있음 · ' : '') + '<a href="#links">배너 관리 →</a></p>');
      });
    }).catch(function(e){ if (seq === S.seq) fail('dbLinks', '배너 상태', e); });
  }

  /* ════════ 시작 ════════ */
  function refresh(){
    var seq = ++S.seq; frame();
    loadVisit(seq); loadPosts(seq); loadSeason(seq); loadLinks(seq);
  }
  function init(){
    root = $('#dbRoot'); if (!root) return;
    root.addEventListener('click', function(e){
      var b = e.target.closest('button[data-a]'); if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'reload') refresh();
      else if (a === 'vsave') saveApi();
      else if (a === 'vtest') testApi();
      else if (a === 'vedit'){ var box = $('#dbVisit', root); if (box && !$('#dbApi', root)){ box.insertAdjacentHTML('beforeend', apiForm(S.visit && S.visit.api)); $('#dbApi', root).focus(); } }
    });
    root.addEventListener('keydown', function(e){ if (e.key === 'Enter' && e.target.id === 'dbApi'){ e.preventDefault(); saveApi(); } });
  }
  window.SY_DASH = { enter: function(){ if (!root) init(); refresh(); } };
  function boot(){ if (!root) init(); if (D.body.getAttribute('data-view') === 'vHome' && root && !S.seq) refresh(); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
