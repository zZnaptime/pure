/* 배너 관리 — assets/js/links-config.js 를 고쳐서 커밋합니다
   · 맨 위 내 배너 + 이웃 배너 목록 (순서 · 숨김 · 삭제)
   · 이미지는 주소 붙여넣기 또는 사진 올리기 (→ assets/banners/ 에 저장, gif 움직임 그대로)
   · 제목이 곧 이미지 alt
   PpLE STATION @pureofx */
(function(){
  'use strict';
  var D = document, PATH = 'assets/js/links-config.js', DIR = 'assets/banners/', MAX = 5 * 1048576;
  var A = function(){ return window.SY_ADMIN; };
  var root, S = { conf: null, dirty: false, busy: false, files: {}, urls: {}, orig: [] };
  function $(s, r){ return (r || D).querySelector(s); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function u8b64(u8){ var s = '', C = 0x8000; for (var i = 0; i < u8.length; i += C) s += String.fromCharCode.apply(null, u8.subarray(i, i + C)); return btoa(s); }
  function textB64(t){ return u8b64(new TextEncoder().encode(t)); }
  function setDirty(v){ S.dirty = v; var st = $('#lkState'); if (st) st.textContent = v ? '저장 안 됨' : ''; }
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

  /* ── 한 줄 ── */
  function row(b, i){
    var key = i < 0 ? 'm' : String(i), pend = S.files[(b.img || '').trim()], src = view(b.img), last = S.conf.list.length - 1;
    return '<div class="lk-row' + (b.hidden ? ' off' : '') + '" data-i="' + key + '">' +
      '<div class="lk-pv">' + (src ? '<img src="' + esc(src) + '" alt="' + esc(b.title) + '">' : '<span>이미지 없음</span>') + '</div>' +
      '<div class="lk-fs">' +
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
          (/kakaocdn|daumcdn/.test(b.img || '') ? '<p class="lk-warn">티스토리 이미지 주소는 기간이 지나면 끊길 수 있음 · 사진으로 올려 두는 것을 권장</p>' : '')) +
      '</div>' +
      (i < 0 ? '' :
      '<div class="lk-acts">' +
        '<button type="button" data-a="up1" title="위로"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button type="button" data-a="dn1" title="아래로"' + (i === last ? ' disabled' : '') + '>↓</button>' +
        '<button type="button" data-a="hide" title="' + (b.hidden ? '사이트에 다시 보이기' : '사이트에서 숨기기') + '" class="' + (b.hidden ? 'on' : '') + '">' + (b.hidden ? '숨김' : '보임') + '</button>' +
        '<button type="button" data-a="del" title="삭제" class="del">삭제</button>' +
      '</div>') +
    '</div>';
  }
  function render(){
    var c = S.conf;
    root.innerHTML =
      '<div class="pm-box"><h2>내 배너 <small>Neighbors 창 맨 위 · 같은 창 안에서 열림</small></h2>' + row(c.mine, -1) + '</div>' +
      '<div class="pm-box"><h2>이웃 배너 <small>' + c.list.length + '개 · 위에서부터 순서대로 표시</small></h2>' +
        (c.list.length ? c.list.map(row).join('') : '<p class="ad-empty">등록된 배너 없음</p>') +
        '<button type="button" class="ad-btn lk-add" data-a="add">＋ 배너 추가</button>' +
      '</div>' +
      '<div class="pm-box"><h2>미리보기 <small>저장 후 1~2분 뒤 사이트에 반영</small></h2><div class="ss-prev"><a class="ad-btn" href="./" target="_blank" rel="noopener">사이트 열기 ↗</a></div></div>';
    $('#lkFoot').hidden = false;
  }
  function item(el){ var k = el.closest('.lk-row'); if (!k) return null; var i = k.getAttribute('data-i'); return i === 'm' ? S.conf.mine : S.conf.list[+i]; }

  /* ── 사진 올리기 : 원본 그대로 (gif 움직임 유지) ── */
  function pick(){
    return new Promise(function(ok){
      var f = D.createElement('input'); f.type = 'file'; f.accept = 'image/*';
      f.addEventListener('change', function(){ ok(f.files && f.files[0]); }); f.click();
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
    A().raw(PATH).then(function(t){ S.conf = parse(t); S.files = {}; S.orig = used().filter(mine); setDirty(false); render(); })
      .catch(function(e){
        if (e && e.status === 404){ S.conf = norm({}); S.files = {}; S.orig = []; setDirty(true); render(); A().toast('설정 파일이 없어 새로 만듭니다 · 저장 시 생성'); return; }
        root.innerHTML = '<p class="ad-empty">설정 파일을 불러오지 못했습니다 (' + esc(e && e.message || e) + ')</p>';
      });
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
      S.files = {}; S.orig = now.filter(mine); setDirty(false); A().toast('저장 완료 · 1~2분 뒤 사이트에 반영'); render();
    }).catch(function(e){ S.conf.v--; $('#lkState').textContent = '저장 실패'; A().toast('저장 실패 : ' + (e && e.message || e), true); })
      .then(function(){ S.busy = false; $('#lkSave').disabled = false; });
  }

  function init(){
    root = $('#lkRoot'); if (!root) return;
    root.addEventListener('input', function(e){
      var t = e.target, f = t.getAttribute('data-f'), b = f && item(t); if (!b) return;
      b[f] = t.value; setDirty(true);
      if (f === 'title'){ var im = t.closest('.lk-row').querySelector('.lk-pv img'); if (im) im.alt = t.value; }
    });
    root.addEventListener('change', function(e){ if (e.target.getAttribute('data-f') === 'img') render(); });
    root.addEventListener('click', function(e){
      var btn = e.target.closest('button[data-a]'); if (!btn) return;
      var a = btn.getAttribute('data-a'), L = S.conf.list;
      if (a === 'add'){ L.push(blank()); setDirty(true); render(); var rs = root.querySelectorAll('.lk-row'), r = rs[rs.length - 1]; if (r){ r.scrollIntoView({ behavior: 'smooth', block: 'center' }); var inp = r.querySelector('input'); if (inp) inp.focus({ preventScroll: true }); } return; }
      var b = item(btn); if (!b) return;
      var i = L.indexOf(b);
      if (a === 'up') upload(b);
      else if (a === 'up1' && i > 0){ L.splice(i - 1, 0, L.splice(i, 1)[0]); setDirty(true); render(); }
      else if (a === 'dn1' && i >= 0 && i < L.length - 1){ L.splice(i + 1, 0, L.splice(i, 1)[0]); setDirty(true); render(); }
      else if (a === 'hide'){ b.hidden = !b.hidden; setDirty(true); render(); }
      else if (a === 'del'){ if (!confirm('"' + (b.title || '제목 없음') + '" 배너를 삭제할까요? (저장해야 반영)')) return; L.splice(i, 1); setDirty(true); render(); }
    });
    $('#lkSave').addEventListener('click', save);
  }
  window.SY_LINKS_ADMIN = { enter: function(){ if (!root) init(); load(); }, dirty: function(){ return S.dirty; } };
  function boot(){ if (!root) init(); if (location.hash === '#links' && D.body.getAttribute('data-view') === 'vLinks' && !S.conf) load(); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
