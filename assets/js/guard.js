/* ══════════════════════════════════════════════════════════════
   SYRINGE — 비밀글 잠금 화면 · 썸네일 커튼 · 페이지 넘김 (guard.js)
   PpLE STATION @pureofx   ·   site.js 보다 먼저 불러와요 (vault-crypto.js · post-lock.js 다음)

   비밀글     글 창 본문 자리에 잠금 화면 → 비밀번호로 열면 본문 · 사진 · 첨부를 풀어서 보여 줘요
              (관리 화면에서 '관리 열쇠를 이 브라우저에 기억'해 둔 내 브라우저는 바로 열려요)
   커튼       썸네일 가리기를 켠 글은 카드 썸네일이 커튼으로 가려지고, 썸네일을 누르면 걷혀요
   페이지     Records 목록을 한 페이지 12개씩 (PREV · NEXT)
   기본 썸네일 사진 없는 글 카드에 처방 라벨
══════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var D = document;
  function esc(t){ var d = D.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function rel(u){ u = String(u || '').trim(); return (u.charAt(0) === '/' && u.charAt(1) !== '/') ? u.slice(1) : u; }
  function pad(n){ n = String(n); return n.length < 2 ? '0' + n : n; }

  /* ── 열쇠 구멍 원판 : l (글 창) · m (카드) · s (리스트 한 줄) ── */
  var HOLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="4.2" fill="#2FA4DE"/><path d="M9.6 11.5h4.8l1.3 8.5H8.3z" fill="#2FA4DE"/></svg>';
  function disc(sz){ return '<span class="lk-disc lk-' + sz + '" aria-hidden="true"><span>' + HOLE + '</span></span>'; }

  /* ── 카드 썸네일 ── */
  function thumb(p, imgHtml){
    if (p.locked) return '<div class="card-thumb-wrap sy-lk-thumb"><span class="lk-lines" aria-hidden="true"><i></i><i></i></span>' + disc('m') + '</div>';
    if (p.blur && imgHtml) return '<div class="card-thumb-wrap sy-cur shut"><div class="card-thumb-placeholder"></div>' + imgHtml + curtain() + '</div>';
    return '<div class="card-thumb-wrap"><div class="card-thumb-placeholder"></div>' + imgHtml + '</div>';
  }
  function curtain(){
    return '<i class="cur-rail" aria-hidden="true"></i><i class="cur-half cur-l" aria-hidden="true"></i><i class="cur-half cur-r" aria-hidden="true"></i>' +
      '<span class="cur-chip"><i></i>열람 주의</span>';
  }
  /* 리스트 보기일 때 잠긴 글 한 줄 */
  function lockRow(title){
    return '<div class="sy-lk-row"><span class="lk-no"></span><b>' + esc(title) + '</b><span class="lk-tag">잠긴 기록' + disc('s') + '</span></div>';
  }

  /* 썸네일을 누르면 커튼 걷기 · 다시 가리기 (글은 안 열림) */
  D.addEventListener('click', function(e){
    var c = e.target.closest && e.target.closest('.sy-cur');
    if (!c) return;
    e.preventDefault(); e.stopPropagation();
    c.classList.toggle('shut');
  }, true);

  /* ── 글 창 잠금 화면 ── */
  function lockBox(){
    return '<div class="sy-lockbox">' +
      '<span class="lk-lines" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
      '<span class="lk-top">' + disc('l') + '</span>' +
      '<form class="lk-form" autocomplete="off">' +
        '<b>잠긴 기록입니다</b>' +
        '<p class="lk-msg">열람 비밀번호를 입력해 주세요.</p>' +
        '<div class="lk-field">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9AA0A8" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/></svg>' +
          '<input type="password" class="lk-pw" placeholder="비밀번호" aria-label="비밀번호" autocomplete="off">' +
          '<button type="submit">열람</button>' +
        '</div>' +
      '</form></div>';
  }
  var V = window.SYV;
  function ownerKey(){ try { return localStorage.getItem('sy-admin-key') || ''; } catch(e){ return ''; } }

  /* 잠긴 사진 · 첨부 풀기 (assets/uploads/locked/*.bin) */
  function openMedia(body, raw){
    var xs = Array.prototype.slice.call(body.querySelectorAll('[data-sylock-src],[data-sylock-href]'));
    return Promise.all(xs.map(function(x){
      var img = x.tagName === 'IMG', path = x.getAttribute(img ? 'data-sylock-src' : 'data-sylock-href');
      return fetch(rel(path), { cache: 'force-cache' }).then(function(r){ return r.ok ? r.arrayBuffer() : Promise.reject(r.status); })
        .then(function(b){ return window.SYLock.decFile(raw, new Uint8Array(b)); })
        .then(function(p){
          var u = URL.createObjectURL(new Blob([p], { type: img ? (x.getAttribute('data-type') || 'image/png') : 'application/octet-stream' }));
          x.setAttribute(img ? 'src' : 'href', u);
        }).catch(function(){});
    }));
  }
  /* 파일 카드(post-extras)가 다운로드 이름을 주소 끝으로 정하니, 잠긴 첨부는 글자 그대로 이름으로 */
  function fixNames(body){
    Array.prototype.forEach.call(body.querySelectorAll('a[data-sylock-href]'), function(a){
      var n = a.querySelector('.pb-fn b'), t = (n ? n.textContent : a.textContent || '').trim();
      if (t) a.setAttribute('download', t);
    });
  }

  /* w = 글 창, p = 글, hooks = { fix: 본문 색 정리, title: 창 부제목 } */
  function mountLock(w, p, hooks){
    var body = w.querySelector('.post-body'), box = w.querySelector('.sy-lockbox');
    if (!body || !box) return;
    var o = window.SYLock && window.SYLock.lockOf(p.html);
    var form = box.querySelector('.lk-form'), inp = box.querySelector('.lk-pw'), btn = form.querySelector('button'), msg = box.querySelector('.lk-msg');
    var busy = false;
    function show(res){
      body.innerHTML = res.html; body.hidden = false;
      box.parentNode.removeChild(box);
      if (hooks && hooks.fix) hooks.fix(body);
      w._syOpen = 1;
      var sub = w.querySelector('.wsub'); if (sub && hooks && hooks.title) sub.textContent = hooks.title;
      return openMedia(body, res.raw).then(function(){
        if (window.SY_PX && window.SY_PX.build) window.SY_PX.build(w);
        fixNames(body);
      });
    }
    function fail(t){ busy = false; btn.disabled = false; msg.textContent = t; inp.value = ''; inp.focus(); }
    form.addEventListener('submit', function(e){
      e.preventDefault();
      if (busy) return;
      var pw = inp.value;
      if (!pw){ inp.focus(); return; }
      if (!o){ fail('잠긴 기록을 읽지 못했습니다.'); return; }
      busy = true; btn.disabled = true;
      window.SYLock.open(o, pw).then(show, function(err){ fail(err && err.bad ? '비밀번호가 맞지 않습니다.' : '열지 못했습니다. 다시 시도해 주세요.'); });
    });
    /* 내 브라우저 : 관리 열쇠로 바로 열기 (실패하면 잠금 화면 그대로) */
    var ok = ownerKey();
    if (o && o.ko && ok && window.SYLock){ busy = true; btn.disabled = true; window.SYLock.open(o, ok, true).then(show, function(){ busy = false; btn.disabled = false; }); }
  }

  /* ── 페이지 넘김 (PG2 + PN3) ── */
  function pagerHtml(){
    return '<button type="button" class="pg-btn l"><i></i>PREV</button>' +
      '<span class="pg-mid">PAGE <b>01</b> / 01</span>' +
      '<button type="button" class="pg-btn r">NEXT<i></i></button>';
  }
  /* nav 를 채우고 버튼 연결 : go(page) 는 그 페이지를 그리는 함수 */
  function pager(nav, page, pages, go){
    if (!nav) return;
    if (!nav.querySelector('.pg-btn')) nav.innerHTML = pagerHtml();
    nav.hidden = pages <= 1;
    var l = nav.querySelector('.pg-btn.l'), r = nav.querySelector('.pg-btn.r');
    nav.querySelector('.pg-mid').innerHTML = 'PAGE <b>' + pad(page) + '</b> / ' + pad(pages);
    l.disabled = page <= 1; r.disabled = page >= pages;
    l.onclick = function(){ if (page > 1) go(page - 1); };
    r.onclick = function(){ if (page < pages) go(page + 1); };
  }

  /* ── 사진 없는 글 기본 썸네일 : 처방 라벨 (T2) ── */
  var BARS = [1,2,1,1,3,1,2,1,1,2,1,3,1,1,2].map(function(w){ return '<i style="width:' + w + 'px"></i>'; }).join('');
  var LABEL = '<div class="ph-rx" aria-hidden="true"><div class="ph-top"><span class="ph-rxm">R<span>x</span></span></div><div class="ph-rule"></div>' +
    '<div class="ph-bot"><span class="ph-bars">' + BARS + '</span><span class="ph-medic">MEDIC</span></div></div>';
  function fillPh(root){
    var list = root.matches && root.matches('.card-thumb-placeholder') ? [root] : [];
    if (root.querySelectorAll) list = list.concat(Array.prototype.slice.call(root.querySelectorAll('.card-thumb-placeholder')));
    list.forEach(function(ph){ if (!ph.firstChild) ph.innerHTML = LABEL; });
  }
  new MutationObserver(function(ms){ ms.forEach(function(m){ m.addedNodes.forEach(function(n){ if (n.nodeType === 1) fillPh(n); }); }); }).observe(D.documentElement, { childList: true, subtree: true });
  if (D.body) fillPh(D.body); else D.addEventListener('DOMContentLoaded', function(){ fillPh(D.body); });

  window.SYG = { thumb: thumb, lockRow: lockRow, lockBox: lockBox, mountLock: mountLock, pager: pager, disc: disc, curtain: curtain, esc: esc };
})();
