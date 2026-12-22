/* 배너 관리 — assets/js/links-config.js 를 고쳐서 커밋합니다
   · 맨 위 내 배너 + 이웃 배너 목록 (순서 · 숨김 · 삭제)
   · 이미지는 주소 붙여넣기 또는 사진 올리기 (→ assets/banners/ 에 저장, gif 움직임 그대로)
   · 제목이 곧 이미지 alt
   PpLE STATION @pureofx */
(function(){
  'use strict';
  var D = document, PATH = 'assets/js/links-config.js', DIR = 'assets/banners/', MAX = 5 * 1048576;
  var A = function(){ return window.SY_ADMIN; };
  var root, S = { conf: null, dirty: false, busy: false, files: {}, urls: {}, orig: [], open: null, filter: 'all', base: null };
  function $(s, r){ return (r || D).querySelector(s); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function u8b64(u8){ var s = '', C = 0x8000; for (var i = 0; i < u8.length; i += C) s += String.fromCharCode.apply(null, u8.subarray(i, i + C)); return btoa(s); }
  function textB64(t){ return u8b64(new TextEncoder().encode(t)); }
  function setDirty(v){ S.dirty = v; var st = $('#lkState'); if (!st) return; var n = v ? changes() : 0; st.textContent = n ? '변경 사항 ' + n + '건 · 저장 후 1~2분 뒤 사이트에 반영' : (v ? '변경 사항 있음 · 저장 후 1~2분 뒤 사이트에 반영' : ''); }
  function blank(){ return { title: '', desc: '', href: '', img: '' }; }
  function norm(c){
    c = c || {};
    c.v = +c.v || 1;
    c.mine = Object.assign(blank(), c.mine || {});
    c.list = (c.list || []).map(function(b){ var o = Object.assign(blank(), b); o.hidden = !!b.hidden; return o; });
    return c;
  }
  function parse(txt){ var a = txt.indexOf('{'), b = txt.lastIndexOf('}'); return norm(JSON.parse(txt.slice(a, b + 1))); }
  function clean(b, mine){
    var o = { title: (b.title || '').trim(), desc: (b.desc || '').replace(/\s+$/, ''), href: (b.href || '').trim(), img: (b.img || '').trim() };
    if (!mine && b.hidden) o.hidden = true;
    return o;
  }
  function build(c){
    return "/* 배너 교환 목록 — 관리 화면의 '배너' 에서 바꿔요 (직접 고쳐도 됩니다)\n" +
      '   mine : 맨 위 내 배너 · list : 이웃 배너 (위에서부터 순서대로)\n' +
      '   title : 배너 이름 = 이미지 alt · desc : 설명 (줄바꿈 \\n) · href : 이동 주소 · img : 이미지 주소 또는 assets/banners/ 파일\n' +
      '   hidden : true 면 사이트에서 숨김 */\n' +
      'window.SY_LINKS = ' + JSON.stringify({ v: c.v, mine: clean(c.mine, true), list: c.list.map(function(b){ return clean(b, false); }) }, null, 2) + ';\n';
  }
  function mine(p){ return p.indexOf(DIR) === 0; }
  function used(){ var a = [S.conf.mine.img].concat(S.conf.list.map(function(b){ return b.img; })); return a.map(function(x){ return String(x || '').trim(); }); }
  function view(p){ p = String(p || '').trim(); if (!p) return ''; if (/^(https?:|blob:)/.test(p)) return p; return S.urls[p] || ('./' + p.replace(/^\.?\//, '')); }

  /* ── 바뀐 곳 세기 (저장 바 "변경 사항 N건") ── */
  function sig(b, m){ return JSON.stringify(clean(b, m)); }
  function snap(){ S.base = { mine: sig(S.conf.mine, true), list: S.conf.list.map(function(b){ return sig(b, false); }) }; }
  function changes(){
    if (!S.base || !S.conf) return 0;
    var n = sig(S.conf.mine, true) !== S.base.mine ? 1 : 0;
    var now = S.conf.list.map(function(b){ return sig(b, false); }), old = S.base.list.slice(), add = 0;
    now.forEach(function(x){ var k = old.indexOf(x); if (k >= 0) old.splice(k, 1); else add++; });
    n += Math.max(add, old.length);
    var a = now.filter(function(x){ return S.base.list.indexOf(x) >= 0; }), b = S.base.list.filter(function(x){ return now.indexOf(x) >= 0; });
    if (a.join('\n') !== b.join('\n')) n++;   /* 순서만 바뀐 경우 */
    return n;
  }
  function pad2(n){ return (n < 9 ? '0' : '') + (n + 1); }
  function host(u){ return String(u || '').trim().replace(/^https?:\/\//, '').replace(/\/$/, ''); }
  var IC_EDIT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>';

  /* ── 펼친 편집 칸 ── */
  function fields(b, i){
    var pend = S.files[(b.img || '').trim()], last = S.conf.list.length - 1;
    return '<div class="lk-edit">' +
      '<div class="lk-2">' +
        '<label class="ad-f"><span>제목 <small>· 이미지 alt 로도 쓰임</small></span><input data-f="title" value="' + esc(b.title) + '" placeholder="배너 이름"></label>' +
        '<label class="ad-f"><span>이동 주소</span><input data-f="href" value="' + esc(b.href) + '" placeholder="https://" inputmode="url" autocapitalize="off" spellcheck="false"></label>' +
      '</div>' +
      '<label class="ad-f"><span>설명 <small>· 줄바꿈 그대로 반영</small></span><textarea data-f="desc" rows="2" placeholder="한두 줄 소개">' + esc(b.desc) + '</textarea></label>' +
      '<div class="lk-img">' +
        '<label class="ad-f"><span>이미지 <small>· 주소 붙여넣기 또는 사진 올리기</small></span><input data-f="img" value="' + esc(pend ? pend.path : b.img) + '" placeholder="https://… 또는 assets/banners/파일" autocapitalize="off" spellcheck="false"></label>' +
        '<button type="button" class="ad-btn" data-a="up">사진 올리기</button>' +
      '</div>' +
      (pend ? '<p class="lk-pend">새 사진 · ' + esc(pend.name) + ' (' + (pend.size / 1024).toFixed(0) + 'KB) · 저장 시 업로드</p>' :
        (/kakaocdn|daumcdn/.test(b.img || '') ? '<p class="lk-warn">이 배너는 티스토리 이미지 주소입니다 · 사진으로 올려 두는 것을 권장합니다</p>' : '')) +
      '<div class="lk-acts">' +
        (i < 0 ? '' :
          '<button type="button" data-a="up1"' + (i === 0 ? ' disabled' : '') + '>↑ 위로</button>' +
          '<button type="button" data-a="dn1"' + (i === last ? ' disabled' : '') + '>↓ 아래로</button>' +
          '<button type="button" data-a="del" class="del">삭제</button>') +
        '<button type="button" data-a="open" class="done">접기</button>' +
      '</div>' +
    '</div>';
  }
  /* ── 한 줄 ── */
  function row(b, i){
    var key = i < 0 ? 'm' : String(i), src = view(b.img), open = S.open === key, drag = i >= 0 && S.filter === 'all';
    var d = String(b.desc || '').split('\n')[0];
    return '<div class="lk-row' + (b.hidden ? ' off' : '') + (open ? ' open' : '') + (i < 0 ? ' mine' : '') + '" data-i="' + key + '">' +
      '<div class="lk-line">' +
        (drag ? '<span class="lk-hd" title="끌어서 순서 변경" aria-hidden="true">⋮⋮</span>' : '') +
        (i < 0 ? '' : '<span class="lk-no">' + pad2(i) + '</span>') +
        '<div class="lk-pv">' + (src ? '<img src="' + esc(src) + '" alt="' + esc(b.title) + '">' : '<span>이미지 없음</span>') + '</div>' +
        '<div class="lk-tx"><b>' + (b.title.trim() ? esc(b.title) : '<em>제목 없음</em>') + '</b><small>' + esc(d) + '</small></div>' +
        (i < 0 ? '' : '<span class="lk-url">' + esc(host(b.href)) + '</span>') +
        (i < 0 ? '' : '<button type="button" class="lk-tg' + (b.hidden ? '' : ' on') + '" data-a="hide" title="' + (b.hidden ? '사이트에 다시 보이기' : '사이트에서 숨기기') + '">' + (b.hidden ? '숨김' : '공개') + '</button>') +
        (i < 0 ? '<button type="button" class="ad-btn lk-mbtn" data-a="open">' + (open ? '접기' : '수정') + '</button>'
               : '<button type="button" class="lk-ib' + (open ? ' on' : '') + '" data-a="open" title="수정" aria-label="수정">' + IC_EDIT + '</button>') +
      '</div>' +
      (open ? fields(b, i) : '') +
    '</div>';
  }
  function render(){
    var c = S.conf, L = c.list, on = L.filter(function(b){ return !b.hidden; }).length, off = L.length - on;
    var show = L.map(function(b, i){ return [b, i]; }).filter(function(x){ return S.filter === 'all' || (S.filter === 'off') === !!x[0].hidden; });
    root.innerHTML =
      '<div class="pm-head ph"><div><p class="db-head-tag">WARD DECOR · NEIGHBORS</p><h1>배너 <em>' + L.length + '</em></h1>' +
        '<p>이웃 홈과 교환한 배너 목록입니다. 위에서부터 순서대로 보입니다.</p></div>' +
        '<div class="pm-tools"><a class="ad-btn" href="./" target="_blank" rel="noopener">사이트에서 보기 ↗</a><button type="button" class="ad-btn pri" data-a="add">배너 추가</button></div></div>' +
      '<div class="pm-box lk-mine"><div class="lk-cap"><span class="tg">MY BANNER</span><small>Neighbors 창 맨 위 · 같은 창 안에서 열림</small></div>' + row(c.mine, -1) + '</div>' +
      '<div class="lk-bar"><div class="ad-chips">' +
        [['all', '전체', L.length], ['on', '공개', on], ['off', '숨김', off]].map(function(f){ return '<button type="button" data-a="filter" data-v="' + f[0] + '" class="' + (S.filter === f[0] ? 'on' : '') + '">' + f[1] + ' ' + f[2] + '</button>'; }).join('') +
        '</div><small>' + (S.filter === 'all' && L.length > 1 ? '손잡이를 끌어 순서 변경' : '') + '</small></div>' +
      '<div class="pm-box lk-box"><div class="lk-list">' +
        (show.length ? show.map(function(x){ return row(x[0], x[1]); }).join('') : '<p class="ad-empty">' + (L.length ? (S.filter === 'off' ? '숨긴 배너 없음' : '공개 중인 배너 없음') : '등록된 배너 없음') + '</p>') +
      '</div></div>' +
      '<p class="pm-warn">티스토리 이미지 주소는 기간이 지나면 끊길 수 있어 <b>사진으로 올려 두는 것</b>을 권장합니다.</p>';
    $('#lkFoot').hidden = false;
  }
  function item(el){ var k = el.closest('.lk-row'); if (!k) return null; var i = k.getAttribute('data-i'); return i === 'm' ? S.conf.mine : S.conf.list[+i]; }

  /* ── 사진 올리기 : 화질 · 크기 그대로 (gif 움직임 유지) · png · jpg · webp 는 위치 · 기기 정보만 지움 (img-clean.js) ── */
  function pick(){
    return new Promise(function(ok){
      var f = D.createElement('input'); f.type = 'file'; f.accept = 'image/*';
      f.addEventListener('change', function(){ var x = f.files && f.files[0]; if (x && window.SYImg) SYImg.clean(x).then(ok); else ok(x); }); f.click();
    });
  }
  function slug(t){ var s = String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24); return s || 'banner'; }
  function upload(b){
    pick().then(function(f){
      if (!f) return;
      if (!/^image\//.test(f.type)){ A().toast('이미지 파일만 올릴 수 있습니다', true); return; }
      if (f.size > MAX){ A().toast('5MB 이하 파일만 올릴 수 있습니다', true); return; }
      var ext = (f.name.match(/\.(gif|png|jpe?g|webp|avif)$/i) || [, (f.type.split('/')[1] || 'png')])[1].toLowerCase().replace('jpeg', 'jpg');
      var path = DIR + slug(b.title) + '-' + Date.now().toString(36) + '.' + ext;
      f.arrayBuffer().then(function(buf){
        var old = (b.img || '').trim(); if (S.files[old]){ URL.revokeObjectURL(S.urls[old]); delete S.files[old]; delete S.urls[old]; }
        S.files[path] = { path: path, b64: u8b64(new Uint8Array(buf)), name: f.name, size: f.size };
        S.urls[path] = URL.createObjectURL(f);
        b.img = path; setDirty(true); render();
      });
    });
  }

  function load(){
    root.innerHTML = '<p class="ad-empty">불러오는 중…</p>';
    A().raw(PATH).then(function(t){ S.conf = parse(t); S.files = {}; S.orig = used().filter(mine); S.open = null; snap(); setDirty(false); render(); fromDash(); })
      .catch(function(e){
        if (e && e.status === 404){ S.conf = norm({}); S.files = {}; S.orig = []; S.open = null; snap(); setDirty(true); render(); A().toast('설정 파일이 없어 새로 만듭니다 · 저장 시 생성'); return; }
        root.innerHTML = '<p class="ad-empty">설정 파일을 불러오지 못했습니다 (' + esc(e && e.message || e) + ')</p>';
      });
  }
  /* 대시보드 '배너 추가' 로 들어왔을 때 : 빈 배너 하나 펼쳐 두기 */
  function fromDash(){
    var f; try { f = sessionStorage.getItem('sy-lk-add'); sessionStorage.removeItem('sy-lk-add'); } catch (x){}
    if (!f) return;
    S.conf.list.push(blank()); S.filter = 'all'; S.open = String(S.conf.list.length - 1); setDirty(true); render();
    var r = root.querySelector('.lk-row.open:not(.mine)'); if (r){ r.scrollIntoView({ block: 'center' }); var inp = r.querySelector('input'); if (inp) inp.focus({ preventScroll: true }); }
  }
  function save(){
    if (S.busy || !S.conf) return;
    var bad = S.conf.list.filter(function(b){ return !b.title.trim(); }).length;
    if (bad && !confirm('제목이 비어 있는 배너가 ' + bad + '개 있습니다. 제목은 이미지 alt 로도 쓰입니다. 그대로 저장할까요?')) return;
    S.busy = true; $('#lkSave').disabled = true; $('#lkState').textContent = '저장 중…';
    S.conf.v = (S.conf.v || 1) + 1;
    var now = used(), entries = [];
    Object.keys(S.files).forEach(function(p){ if (now.indexOf(p) >= 0) entries.push({ path: p, b64: S.files[p].b64 }); });
    S.orig.forEach(function(p){ if (now.indexOf(p) < 0) entries.push({ path: p, del: true }); });   /* 안 쓰게 된 올린 사진은 정리 */
    entries.push({ path: PATH, b64: textB64(build(S.conf)) });
    A().commit(entries, '배너 목록 변경 (Syringe 관리)').then(function(){
      S.files = {}; S.orig = now.filter(mine); snap(); setDirty(false); A().toast('저장 완료 · 1~2분 뒤 사이트에 반영'); render();
    }).catch(function(e){ S.conf.v--; $('#lkState').textContent = '저장 실패'; A().toast('저장 실패 : ' + (e && e.message || e), true); })
      .then(function(){ S.busy = false; $('#lkSave').disabled = false; });
  }

  function init(){
    root = $('#lkRoot'); if (!root) return;
    root.addEventListener('input', function(e){
      var t = e.target, f = t.getAttribute('data-f'), b = f && item(t); if (!b) return;
      b[f] = t.value; setDirty(true);
      var rw = t.closest('.lk-row');
      if (f === 'title'){ var im = rw.querySelector('.lk-pv img'); if (im) im.alt = t.value; rw.querySelector('.lk-tx b').innerHTML = t.value.trim() ? esc(t.value) : '<em>제목 없음</em>'; }
      if (f === 'desc') rw.querySelector('.lk-tx small').textContent = t.value.split('\n')[0];
      if (f === 'href'){ var u = rw.querySelector('.lk-url'); if (u) u.textContent = host(t.value); }
    });
    root.addEventListener('change', function(e){ if (e.target.getAttribute('data-f') === 'img') render(); });
    root.addEventListener('click', function(e){
      var btn = e.target.closest('button[data-a]');
      if (!btn){   /* 줄을 눌러도 펼치기 */
        var ln = e.target.closest('.lk-line'); if (!ln || e.target.closest('.lk-hd')) return;
        btn = ln.querySelector('[data-a="open"]'); if (!btn) return;
      }
      var a = btn.getAttribute('data-a'), L = S.conf.list;
      if (a === 'filter'){ S.filter = btn.getAttribute('data-v'); render(); return; }
      if (a === 'add'){
        L.push(blank()); S.filter = 'all'; S.open = String(L.length - 1); setDirty(true); render();
        var r = root.querySelector('.lk-row.open:not(.mine)'); if (r){ r.scrollIntoView({ behavior: 'smooth', block: 'center' }); var inp = r.querySelector('input'); if (inp) inp.focus({ preventScroll: true }); }
        return;
      }
      var b = item(btn); if (!b) return;
      var i = L.indexOf(b), key = i < 0 ? 'm' : String(i);
      if (a === 'open'){ S.open = S.open === key ? null : key; render(); var o = root.querySelector('.lk-row.open'); if (o && o.getBoundingClientRect().bottom > innerHeight) o.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
      else if (a === 'up') upload(b);
      else if (a === 'up1' && i > 0){ L.splice(i - 1, 0, L.splice(i, 1)[0]); S.open = String(i - 1); setDirty(true); render(); }
      else if (a === 'dn1' && i >= 0 && i < L.length - 1){ L.splice(i + 1, 0, L.splice(i, 1)[0]); S.open = String(i + 1); setDirty(true); render(); }
      else if (a === 'hide'){ b.hidden = !b.hidden; setDirty(true); render(); }
      else if (a === 'del'){ if (!confirm('"' + (b.title || '제목 없음') + '" 배너를 삭제할까요? (저장해야 반영)')) return; L.splice(i, 1); S.open = null; setDirty(true); render(); }
    });
    /* 손잡이(⋮⋮)를 끌어 순서 바꾸기 — 마우스 · 터치 모두
       줄은 제자리에서 손가락/커서를 따라 움직이고, 다른 줄은 자리를 비켜 줌 → 놓으면 순서 확정 */
    root.addEventListener('dragstart', function(e){ if (e.target.closest && e.target.closest('.lk-list')) e.preventDefault(); });
    root.addEventListener('pointerdown', function(e){
      var h = e.target.closest('.lk-hd'); if (!h || (e.pointerType === 'mouse' && e.button !== 0)) return;
      var row = h.closest('.lk-row'), list = row && row.parentNode; if (!list) return;
      e.preventDefault();
      var rows = [].slice.call(list.querySelectorAll('.lk-row')), from = rows.indexOf(row), to = from;
      var boxes = rows.map(function(r){ var b = r.getBoundingClientRect(); return { top: b.top, h: b.height }; });
      var gap = rows.length > 1 ? boxes[1].top - boxes[0].top - boxes[0].h : 4, step = boxes[from].h + gap;
      var y0 = e.clientY, sy0 = scrollY, id = e.pointerId, timer = 0, lastY = y0;
      row.classList.add('drag'); list.classList.add('dragging'); D.body.classList.add('lk-grab');
      function place(y){
        lastY = y;
        var dy = y - y0 + (scrollY - sy0), mid = boxes[from].top + boxes[from].h / 2 + dy - (scrollY - sy0);
        row.style.transform = 'translateY(' + dy + 'px)';
        to = from;
        for (var k = 0; k < rows.length; k++){ if (k === from) continue; var c = boxes[k].top - (scrollY - sy0) + boxes[k].h / 2;
          if (k > from && mid > c) to = Math.max(to, k); if (k < from && mid < c) to = Math.min(to, k); }
        rows.forEach(function(r, k){ if (k === from) return;
          r.style.transform = (k > from && k <= to) ? 'translateY(' + (-step) + 'px)' : (k < from && k >= to) ? 'translateY(' + step + 'px)' : ''; });
      }
      function auto(){   /* 화면 끝에 닿으면 저절로 스크롤 */
        var m = 70, v = lastY < m ? -(m - lastY) / 4 : lastY > innerHeight - m ? (lastY - innerHeight + m) / 4 : 0;
        if (v){ scrollBy(0, v); place(lastY); } timer = requestAnimationFrame(auto);
      }
      function move(ev){ if (ev.pointerId !== id) return; ev.preventDefault(); place(ev.clientY); }
      function end(ev){
        if (ev.pointerId !== id) return;
        cancelAnimationFrame(timer);
        D.removeEventListener('pointermove', move); D.removeEventListener('pointerup', end); D.removeEventListener('pointercancel', end);
        D.body.classList.remove('lk-grab'); list.classList.remove('dragging');
        rows.forEach(function(r){ r.style.transform = ''; }); row.classList.remove('drag');
        if (ev.type === 'pointerup' && to !== from){
          var L = S.conf.list, op = S.open != null && S.open !== 'm' ? L[+S.open] : null;
          L.splice(to, 0, L.splice(from, 1)[0]);
          if (op) S.open = String(L.indexOf(op));
          setDirty(true);
        }
        render();
      }
      D.addEventListener('pointermove', move, { passive: false }); D.addEventListener('pointerup', end); D.addEventListener('pointercancel', end);
      timer = requestAnimationFrame(auto);
    });
    $('#lkSave').addEventListener('click', save);
  }
  window.SY_LINKS_ADMIN = { enter: function(){ if (!root) init(); load(); }, dirty: function(){ return S.dirty; } };
  function boot(){ if (!root) init(); if (location.hash === '#links' && D.body.getAttribute('data-view') === 'vLinks' && !S.conf) load(); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
