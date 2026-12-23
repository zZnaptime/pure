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
      '<div class="db-grid">' +
        '<section class="pm-box db-chart" id="dbRecent"><h2>' + tg('dbRecent') + '최근 기록<a class="db-more" href="#list">글 목록 →</a></h2><p class="db-load">불러오는 중…</p></section>' +
        '<div class="db-side">' +
          '<section class="pm-box db-ward"><h2>' + tg('dbWard') + '지금 병동 꾸미기</h2>' +
            '<div class="db-wrow" id="dbSeason">' + wrow(IC_SNOW, '시즌 테마', '불러오는 중…', '#season', '설정') + '</div>' +
            '<div class="db-wrow" id="dbLinks">' + wrow(IC_LINK, '배너', '불러오는 중…', '#links', '관리') + '</div>' +
          '</section>' +
          '<section class="pm-box db-rx"><h2>빠른 처방</h2><div class="db-chips">' +
            '<a href="#new">새 글</a><a href="#bgm">BGM 바꾸기</a><button type="button" data-a="lkadd">배너 추가</button><a href="./" target="_blank" rel="noopener">사이트 보기 ↗</a>' +
          '</div>' +
          '<p class="db-git"><i class="ad-live"></i>저장소 연결됨' + (act ? '<a href="' + esc(act) + '" target="_blank" rel="noopener" title="배포 진행 상황">배포 기록 ↗</a>' : '') + '</p></section>' +
        '</div>' +
      '</div>' +
      '<section class="pm-box db-visit" id="dbVisit"><h2>' + tg('dbVisit') + '방문자 <small>한국 시간 기준</small></h2><p class="db-load">불러오는 중…</p></section>' +
      '<section class="pm-box db-route" id="dbRoute" hidden></section>';
    vitalsVisit('–', '–', '–', '불러오는 중'); vital('vtSched', '–', '불러오는 중');
  }
  /* 칸 이름 앞 하늘 태그 */
  var TG = { dbVisit: 'VISIT', dbRecent: 'CHART', dbWard: 'WARD' };
  /* 병동 꾸미기 한 줄 : 아이콘 · 제목 · 설명 · 이동 */
  var IC_SNOW = '<path d="M12 2v20M4.9 6.5l14.2 11M19.1 6.5 4.9 17.5"/>', IC_LINK = '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>';
  function wrow(ic, b, sub, href, go){ return '<i class="ss-ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + ic + '</svg></i><span><b>' + b + '</b><small>' + sub + '</small></span><a href="' + href + '">' + go + '</a>'; }
  function setRow(id, ic, b, sub, href, go){ var el = $('#' + id, root); if (el) el.innerHTML = wrow(ic, b, sub, href, go); }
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
  var VH = '방문자 <small>한국 시간 기준</small>';
  function loadVisit(seq){
    return A().raw(VPATH).then(function(t){ return jsonIn(t); }).catch(function(e){ if (e && e.status === 404) return {}; throw e; }).then(function(c){
      if (seq !== S.seq) return;
      S.visit = { api: cleanApi(c.api) };
      if (!S.visit.api){ visitSetup(); return; }
      loadRoute(seq);
      return fetch(S.visit.api + '/stats', { cache: 'no-store', credentials: 'omit' }).then(function(r){ if (!r.ok) throw { message: 'Worker 응답 ' + r.status }; return r.json(); }).then(function(j){
        if (seq !== S.seq) return;
        var days = j.days || [], mx = Math.max.apply(null, [1].concat(days.map(function(d){ return +d.n || 0; })));
        vitalsVisit(num(j.today), num(j.yesterday), num(j.total), '');
        put('dbVisit', VH,
          (days.length ? '<div class="db-bars" aria-label="최근 14일 방문자">' + days.map(function(d, i){
            var n = +d.n || 0, h = Math.max(n ? 6 : 2, Math.round(n / mx * 100));
            return '<i' + (i === days.length - 1 ? ' class="now"' : '') + ' title="' + esc(d.day.slice(5).replace('-', '.') + ' · ' + num(n) + '명') + '"><span style="height:' + h + '%"></span><em>' + (+d.day.slice(8)) + '</em></i>';
          }).join('') + '</div>' : '') +
          '<p class="db-note"><button type="button" data-a="vedit">Worker 변경</button></p>');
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
  function md2(d){ return String(d || '').slice(5, 10).replace('-', '.'); }
  function catTag(cat, notice){ return '<span class="db-cat' + (notice ? ' on' : '') + '">' + esc(notice ? 'NOTICE' : (cat || '미분류')) + '</span>'; }
  function loadPosts(seq){
    return A().raw('posts/posts.json').then(JSON.parse).catch(function(){ return []; }).then(function(built){
      if (seq !== S.seq) return;
      built = built || [];
      return A().scanUnbuilt(built).then(function(extra){
        if (seq !== S.seq) return;
        var sched = extra.filter(function(x){ return A().isSched(x.meta); }).map(function(x){ return { slug: x.slug, m: x.meta, date: A().dateStr(x.meta.date) }; })
          .sort(function(a, b){ return a.date.localeCompare(b.date); });
        var drafts = extra.filter(function(x){ return x.meta.draft; });
        vital('vtSched', sched.length + '<small>건</small>', sched.length ? '다음 발행 ' + esc(sched[0].date.slice(5, 16).replace('-', '.')) : '예약 없음');
        var rows = sched.map(function(p){
          return '<li><a href="#edit/' + encodeURIComponent(p.slug) + '" title="' + esc(until(p.date)) + '">' + catTag(p.m.category, p.m.notice) + '<b>' + esc(p.m.title || '(제목 없음)') + '</b><span class="db-sch"><i></i>예약 · ' + esc(p.date.slice(5, 16).replace('-', '.')) + '</span></a></li>';
        }).concat(drafts.map(function(x){
          return '<li><a href="#edit/' + encodeURIComponent(x.slug) + '">' + catTag(x.meta.category, x.meta.notice) + '<b>' + esc(x.meta.title || '(제목 없음)') + '</b><span class="db-drf">임시저장</span></a></li>';
        })).concat(built.slice(0, 6).map(function(p){
          return '<li><a href="#edit/' + encodeURIComponent(p.file || p.slug) + '">' + catTag(p.category, p.notice) + '<b>' + esc(p.title) + '</b><time>' + esc(md2(p.date)) + '</time></a></li>';
        })).slice(0, 6);
        put('dbRecent', '최근 기록<a class="db-more" href="#list">글 목록 →</a>', rows.length ? '<ul class="db-cl">' + rows.join('') + '</ul>' : '<p class="db-empty">아직 쓴 글 없음</p>');
      });
    }).catch(function(e){ if (seq === S.seq){ vital('vtSched', '–', '불러오지 못함'); fail('dbRecent', '최근 기록', e); } });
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
      var ic = A().seasonSvg ? A().seasonSvg(on) : IC_SNOW;
      setRow('dbSeason', ic, on ? esc(on.name || on.id) + ' 테마 켜짐' : '기본 화면',
        on ? (on.from && on.to ? esc(on.from.replace('-', '.') + ' – ' + on.to.replace('-', '.')) : '') + (mode !== 'auto' ? ' · 직접 켬' : '')
           : (mode === 'off' ? '시즌 테마 꺼짐' : next ? '다음 : ' + esc(next.s.name || next.s.id) + ' · ' + esc(next.s.from.replace('-', '.')) + ' 부터' : '켜진 시즌 없음'), '#season', '설정');
    }).catch(function(){ if (seq === S.seq) setRow('dbSeason', IC_SNOW, '시즌 테마', '불러오지 못함', '#season', '설정'); });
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
      var shown = all.filter(function(b){ return !b.hidden; }), n = (c.list || []).length, hid = all.length - shown.length;
      var base = '공개 ' + (n - hid) + ' · 숨김 ' + hid;
      setRow('dbLinks', IC_LINK, '배너 ' + n + '개', base + ' · 이미지 확인 중', '#links', '관리');
      return Promise.all(shown.map(function(b){ var s = view(b.img); return s ? probe(s) : Promise.resolve(false); })).then(function(res){
        if (seq !== S.seq) return;
        var bad = shown.filter(function(b, i){ return !res[i]; });
        setRow('dbLinks', IC_LINK, '배너 ' + n + '개', base + (bad.length ? ' · <em title="' + esc(bad.map(function(b){ return b.title; }).join(' · ')) + '">깨진 이미지 ' + bad.length + '개</em>' : ''), '#links', '관리');
      });
    }).catch(function(){ if (seq === S.seq) setRow('dbLinks', IC_LINK, '배너', '불러오지 못함', '#links', '관리'); });
  }

  /* ════════ 방문 경로 (V3 · 한 줄 비율) ════════
     Worker /routes (관리 화면 토큰 필요) · 들어온 사이트 이름만 · 많이 본 기록은 posts.json 제목으로 */
  var RT = { days: 7 }, RT_COL = ['#1B78B8', '#2FA4DE', '#6FC1EA', '#A8DAF3', '#CDE9F7', '#E1E4E8'];
  var RT_SEARCH = /(^|\.)(google\.[a-z.]+|naver\.com|daum\.net|bing\.com|duckduckgo\.com|yahoo\.[a-z.]+|zum\.com|ecosia\.org)$/;
  function rtLabel(src){
    src = String(src || '');
    if (!src) return '직접 방문';
    if (/^(t\.co|(mobile\.)?(x|twitter)\.com)$/.test(src)) return 'X (트위터)';
    if (RT_SEARCH.test(src)) return '검색';
    if (/(^|\.)luvlog\.me$/.test(src)) return '러브로그';
    if (/(^|\.)tistory\.com$/.test(src)) return '티스토리';
    return src;
  }
  function rtHead(){
    return '<h2><span class="tg">ROUTE</span>방문 경로<span class="db-seg">' + [[1, '오늘'], [7, '7일'], [30, '30일']].map(function(d){
      return '<button type="button" data-a="rtdays" data-d="' + d[0] + '"' + (RT.days === d[0] ? ' class="on"' : '') + '>' + d[1] + '</button>'; }).join('') + '</span></h2>';
  }
  function rtPut(body){ var el = $('#dbRoute', root); if (el){ el.hidden = false; el.innerHTML = rtHead() + body; } }
  function loadRoute(seq){
    var api = S.visit && S.visit.api, tok = (A().cfg() || {}).token;
    if (!api) return;
    rtPut('<p class="db-load">불러오는 중…</p>');
    Promise.all([
      fetch(api + '/routes?days=' + RT.days, { cache: 'no-store', credentials: 'omit', headers: tok ? { 'X-Admin-Token': tok } : {} })
        .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if (!r.ok) throw { status: r.status, message: j.message || j.error || ('응답 ' + r.status) }; return j; }); }),
      A().raw('posts/posts.json').then(JSON.parse).catch(function(){ return []; })
    ]).then(function(res){
      if (seq !== S.seq) return;
      var j = res[0], posts = res[1] || [], per = RT.days === 1 ? '오늘' : RT.days + '일';
      var sums = {}, order = [];
      (j.refs || []).forEach(function(r){ var l = rtLabel(r.src); if (!(l in sums)){ sums[l] = 0; order.push(l); } sums[l] += +r.n || 0; });
      var list = order.map(function(l){ return { l: l, n: sums[l] }; }).sort(function(a, b){ return b.n - a.n; });
      if (list.length > 6){ var rest = list.slice(5).reduce(function(a, x){ return a + x.n; }, 0); list = list.slice(0, 5).concat([{ l: '기타', n: rest }]); }
      var total = list.reduce(function(a, x){ return a + x.n; }, 0);
      function title(slug){ for (var i = 0; i < posts.length; i++){ var p = posts[i]; if (p.slug === slug || p.file === slug || (p.aliases || []).indexOf(slug) >= 0) return p.title || slug; } return null; }
      var reads = (j.reads || []).map(function(r){ return { t: title(r.slug), n: +r.n || 0 }; }).filter(function(r){ return r.t; }).slice(0, 5);
      var mx = Math.max.apply(null, [1].concat(reads.map(function(r){ return r.n; })));
      if (!total && !reads.length){ rtPut('<p class="db-empty">아직 기록이 없습니다.</p>'); return; }
      rtPut(
        '<div class="db-rt-sum"><b>' + num(total) + '</b><span>' + per + ' 방문' + (list.length ? ' · 가장 많이 들어온 곳 <b>' + esc(list[0].l) + '</b>' : '') + '</span></div>' +
        (total ? '<div class="db-rt-stack">' + list.map(function(x, i){ return '<i style="flex:' + x.n + ';background:' + RT_COL[i] + '" title="' + esc(x.l + ' · ' + num(x.n)) + '"></i>'; }).join('') + '</div>' +
          '<div class="db-rt-leg">' + list.map(function(x, i){ return '<span><i style="background:' + RT_COL[i] + '"></i>' + esc(x.l) + '<em>' + num(x.n) + '</em></span>'; }).join('') + '</div>' : '') +
        (reads.length ? '<div class="db-rt-sub">많이 본 기록</div>' + reads.map(function(r, i){
          return '<div class="db-rt-r"><span class="no">' + (i + 1) + '</span><b>' + esc(r.t) + '</b><span class="trk"><i style="width:' + Math.round(r.n / mx * 100) + '%"></i></span><span class="n">' + num(r.n) + '</span></div>'; }).join('') : '') +
        '<p class="db-note">앱 안 브라우저·메신저로 들어온 방문은 직접 방문으로 셉니다.</p>');
    }).catch(function(e){
      if (seq !== S.seq) return;
      rtPut('<p class="db-empty">' + (e && e.status === 404 ? 'Worker 에 새 코드를 붙여넣으면 보입니다.' : e && e.status === 403 ? '관리 화면 연결(토큰)을 확인하지 못했습니다.' : '불러오지 못했습니다 (' + esc(e && e.message || e) + ')') + '</p>');
    });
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
      else if (a === 'rtdays'){ RT.days = +b.getAttribute('data-d') || 7; loadRoute(S.seq); }
      else if (a === 'vsave') saveApi();
      else if (a === 'vtest') testApi();
      else if (a === 'lkadd'){ try { sessionStorage.setItem('sy-lk-add', '1'); } catch (x){} location.hash = '#links'; }
      else if (a === 'vedit'){ var box = $('#dbVisit', root); if (box && !$('#dbApi', root)){ box.insertAdjacentHTML('beforeend', apiForm(S.visit && S.visit.api)); $('#dbApi', root).focus(); } }
    });
    root.addEventListener('keydown', function(e){ if (e.key === 'Enter' && e.target.id === 'dbApi'){ e.preventDefault(); saveApi(); } });
  }
  window.SY_DASH = { enter: function(){ if (!root) init(); refresh(); } };
  function boot(){ if (!root) init(); if (D.body.getAttribute('data-view') === 'vHome' && root && !S.seq) refresh(); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
