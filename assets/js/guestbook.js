/* ══════════════════════════════════════════════════════════════
   SYRINGE — 방명록 창 (guestbook.js) : 처방전에 쓰고 간호 기록지로 보기
   PpLE STATION @pureofx

   · 서버 : 방문자 수와 같은 Cloudflare Worker 의 /gb (tools/visit-worker/worker.js · D1)
            주소는 assets/js/visit-config.js 의 api 를 그대로 써요
   · 손님 : 이름 · 확인 번호(삭제용) · 내용 · 비공개 설정 → 처방 등록
            확인 번호는 서버에 원문으로 남지 않아요 (HMAC)
   · 나   : 관리 화면에 연결된 브라우저(토큰이 있는 브라우저)는 비공개 글도 보이고
            답글 · 삭제를 할 수 있어요 (답글을 비우고 등록하면 답글이 지워져요) (토큰은 Worker 가 GitHub 에 '쓰기 권한'만 확인하고 버려요)
══════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var D = document, W = D.getElementById('w-gb');
  if (!W) return;
  var api = String((window.SY_VISIT || {}).api || '').trim().replace(/\/+$/, '');
  var $ = function(s){ return W.querySelector(s); };
  var form = $('#gbForm'), rows = $('#gbRows'), nav = $('#gbPager'), send = $('.gb-send');
  var page = 1, loaded = false, busy = false, OWNER = false;
  var LOCK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#1C86C2" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  function esc(t){ var d = D.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function pad(n, l){ n = String(n); while (n.length < (l || 2)) n = '0' + n; return n; }
  function toast(m){ if (window.SY && window.SY.toast) window.SY.toast(m); else alert(m); }
  function token(){ try { return (JSON.parse(localStorage.getItem('sy-admin')) || {}).token || ''; } catch(e){ return ''; } }
  function ok(){ return /^https:\/\/[^\s"'<>]+$/.test(api) && !!window.fetch; }
  /* 시각은 한국 시간으로 */
  function kst(at){ var d = new Date(at + 9 * 3600e3); return { d: pad(d.getUTCMonth() + 1) + '. ' + pad(d.getUTCDate()) + '.', t: pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) }; }

  function call(method, body, q){
    var h = {}, t = token();
    if (body) h['Content-Type'] = 'application/json';
    if (t) h['X-Admin-Token'] = t;
    return fetch(api + '/gb' + (q || ''), { method: method, mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', headers: h, body: body ? JSON.stringify(body) : undefined })
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if (!r.ok) return Promise.reject(j || {}); return j; }); });
  }

  function row(e){
    var k = kst(e.at), hide = e.secret && e.text == null, mid = '', who = '';
    if (hide){
      mid = '<span class="gb-secret">' + LOCK + '비밀 기록입니다.</span><div class="gb-bar"></div>';
      who = '<b class="gb-nm gb-hide">——</b>' + (OWNER ? '<button type="button" class="gb-act" data-del="' + esc(e.id) + '">삭제</button>' : '');
    } else {
      mid = (e.secret ? '<span class="gb-secret">' + LOCK + '비밀 기록입니다.</span>' : '') + '<p class="gb-msg">' + esc(e.text) + '</p>' +
        (e.reply && e.reply.text ? '<p class="gb-rep"><b>↳ MEDIC</b>' + esc(e.reply.text) + '</p>' : '');
      who = '<b class="gb-nm">' + esc(e.name) + '</b>' +
        (OWNER ? '<button type="button" class="gb-act" data-rep="' + esc(e.id) + '">답글</button>' : '') +
        '<button type="button" class="gb-act" data-del="' + esc(e.id) + '">삭제</button>';
    }
    return '<div class="gb-tr"><div><div class="gb-d">' + k.d + '</div><div class="gb-t">' + k.t + '</div></div><div>' + mid + '</div><div>' + who + '</div></div>';
  }

  function load(p){
    if (!ok()){ rows.innerHTML = '<p class="gb-empty">방명록 주소가 아직 설정되지 않았습니다.</p>'; return; }
    call('GET', null, '?page=' + (p || 1)).then(function(j){
      loaded = true; OWNER = !!j.owner; page = j.page || 1;
      var list = j.entries || [];
      ENTRIES = list; TOTAL = j.total || 0;
      rows.innerHTML = list.length ? list.map(row).join('') : '<p class="gb-empty">아직 남겨진 기록이 없습니다.</p>';
      $('#gbSheet').textContent = pad(page) + ' / ' + pad(j.pages || 1);
      $('#gbCount').textContent = (j.total || 0) + '건 기록';
      $('#gbNo').textContent = pad((j.total || 0) + 1, 4);
      if (window.SYG) window.SYG.pager(nav, page, j.pages || 1, function(n){ load(n); var wb = W.querySelector('.wbody'); if (wb) wb.scrollTop = $('.gb-listhead').offsetTop - 8; });
    }).catch(function(){ rows.innerHTML = '<p class="gb-empty">방명록을 불러오지 못했습니다.</p>'; });
  }

  /* 서명 칸 : 이름을 쓰면 따라 써져요 */
  var nameIn = form.querySelector('[name=name]'), sign = $('#gbSign');
  nameIn.addEventListener('input', function(){ sign.textContent = nameIn.value.trim() || '—'; });

  form.addEventListener('submit', function(e){
    e.preventDefault();
    if (busy) return;
    if (!ok()){ toast('방명록 주소가 아직 설정되지 않았습니다'); return; }
    var f = form.elements, name = f.name.value.trim(), pw = f.pin.value, text = f.text.value.trim();
    if (!name){ f.name.focus(); toast('이름을 입력해 주세요'); return; }
    if (pw.length < 4){ f.pin.focus(); toast('확인 번호는 4자 이상입니다'); return; }
    if (!text){ f.text.focus(); toast('남길 말을 입력해 주세요'); return; }
    busy = true; send.disabled = true;
    call('POST', { action: 'add', name: name, password: pw, text: text, secret: f.secret.checked, website: f.website.value })
      .then(function(){
        f.text.value = ''; f.pin.value = ''; f.secret.checked = false;
        toast('처방이 등록되었습니다'); load(1);
      }, function(j){ toast((j && j.message) || '등록하지 못했습니다'); })
      .then(function(){ busy = false; send.disabled = false; });
  });

  /* ── 삭제 확인서 (D2) · 회신 처방 (R2) : 방명록 창 위에 뜨는 작은 처방전 ── */
  var KEY = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9AA0A8" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/></svg>';
  var dim = D.createElement('div'); dim.className = 'gb-dim'; dim.hidden = true; W.appendChild(dim);
  var ENTRIES = [], TOTAL = 0;
  function closeDlg(){ dim.hidden = true; dim.innerHTML = ''; }
  function openDlg(html){
    var bar = W.querySelector('.wbar'); dim.style.top = (bar ? bar.offsetHeight : 42) + 'px';
    dim.innerHTML = html; dim.hidden = false;
    var f = dim.querySelector('input,textarea'); if (f) f.focus();
    return dim.querySelector('form');
  }
  dim.addEventListener('mousedown', function(e){ if (e.target === dim) closeDlg(); });
  W.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !dim.hidden){ e.stopPropagation(); closeDlg(); } });
  function find(id){ for (var i = 0; i < ENTRIES.length; i++) if (ENTRIES[i].id === id) return { e: ENTRIES[i], no: TOTAL - ((page - 1) * 10 + i) }; return null; }

  function askDelete(id){
    var it = find(id); if (!it) return;
    var f = openDlg('<form class="gb-dlg" autocomplete="off"><div class="gb-perf" aria-hidden="true"></div><div class="gb-dlg-in">' +
      '<div class="gb-dh"><span class="gb-rxm">R<span>x</span></span><div><b>기록 삭제</b><div class="gb-lab">CANCEL · No.' + pad(it.no, 4) + '</div></div></div>' +
      (OWNER ? '' : '<p class="gb-dmsg">남길 때 쓴 확인 번호를 입력해 주세요.</p><div class="gb-df">' + KEY + '<input type="password" class="gb-dpin" placeholder="확인 번호" aria-label="확인 번호" autocomplete="off"></div>') +
      '<div class="gb-dbtns"><button type="button" class="gb-db gray" data-x>취소</button><button type="submit" class="gb-db sky">삭제</button></div></div></form>');
    f.querySelector('[data-x]').onclick = closeDlg;
    f.onsubmit = function(e){
      e.preventDefault();
      var body = { action: 'delete', id: id }, pin = f.querySelector('.gb-dpin'), btn = f.querySelector('[type=submit]'), msg = f.querySelector('.gb-dmsg');
      if (pin){ if (!pin.value){ pin.focus(); return; } body.password = pin.value; }
      btn.disabled = true;
      call('POST', body).then(function(){ closeDlg(); toast('삭제되었습니다'); load(page); }, function(j){
        btn.disabled = false;
        var t = (j && j.message) || '삭제하지 못했습니다';
        if (msg && pin){ msg.textContent = t; pin.value = ''; pin.focus(); } else toast(t);
      });
    };
  }
  function askReply(id){
    var it = find(id); if (!it) return;
    var e = it.e, k = kst(e.at);
    var f = openDlg('<form class="gb-dlg rep" autocomplete="off"><div class="gb-perf" aria-hidden="true"></div><div class="gb-dlg-in">' +
      '<div class="gb-dh"><div class="gb-dh-l"><span class="gb-rxm">R<span>x</span></span><div><b>회신 처방</b><div class="gb-lab">REPLY · MEDIC</div></div></div><span class="gb-lab">' + k.d + ' · ' + esc(e.name) + '</span></div>' +
      '<div class="gb-quote">' + esc(e.text) + '</div>' +
      '<div class="gb-rbox"><span class="gb-lab" aria-hidden="true">↳ MEDIC</span><textarea class="gb-ruled" maxlength="1000" placeholder="답글 내용" aria-label="답글 내용"></textarea></div>' +
      '<div class="gb-dbtns"><button type="button" class="gb-db gray" data-x>취소</button><button type="submit" class="gb-db sky">답글 등록</button></div></div></form>');
    var ta = f.querySelector('textarea'); ta.value = e.reply && e.reply.text ? e.reply.text : '';
    f.querySelector('[data-x]').onclick = closeDlg;
    f.onsubmit = function(ev){
      ev.preventDefault();
      var btn = f.querySelector('[type=submit]'); btn.disabled = true;
      call('POST', { action: 'reply', id: id, text: ta.value }).then(function(){ closeDlg(); load(page); }, function(j){ btn.disabled = false; toast((j && j.message) || '답글을 남기지 못했습니다'); });
    };
  }
  rows.addEventListener('click', function(e){
    var d = e.target.closest('[data-del]'), r = e.target.closest('[data-rep]');
    if (d) askDelete(d.getAttribute('data-del'));
    else if (r) askReply(r.getAttribute('data-rep'));
  });

  /* 창이 처음 열릴 때 불러오기 */
  function check(){ if (!loaded && W.classList.contains('open')) load(1); }
  new MutationObserver(check).observe(W, { attributes: true, attributeFilter: ['class'] });
  check();
})();
