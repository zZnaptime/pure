/* ══════════════════════════════════════════════════════════════
   SYRINGE — 글 창 꾸미기 (post-extras.js) : 노래 플레이어 · 파일 카드 · 가운데 정렬
   관리자 화면에서 글에 '음원(mp3)'을 넣으면, 그 글 창 맨 위에 플레이어 + 가사가 나와요.
   - 재생 / 일시정지 / 구간 이동 / mp3 다운로드
   - 가사에 [00:12.30] 같은 시간이 붙어 있으면 노래에 맞춰 줄이 하이라이트돼요
   - 이 노래를 틀면 음악 앱 노래는 멈추고, 음악 앱을 틀면 이 노래가 멈춰요
   - 글 창을 닫으면 노래도 멈춰요
══════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var D = document;
  function S(){ return window.SY || {}; }
  function esc(t){ var d = D.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function tf(s){ s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function rel(u){ u = String(u || '').trim(); return u.charAt(0) === '/' && u.charAt(1) !== '/' ? u.slice(1) : u; }
  function post(slug){ var P = S().posts || []; for (var i = 0; i < P.length; i++) if (P[i].slug === slug) return P[i]; return null; }

  /* ── 가사 : [mm:ss.xx] 가 있으면 싱크 가사 ── */
  function parseLyrics(t){
    if (!t || !String(t).trim()) return { synced: false, lines: [] };
    
    var lines = String(t || '').replace(/\r/g, '').split('\n'), out = [], synced = false;
    lines.forEach(function(l){
      var tags = [], m, re = /\[(\d{1,2}):(\d{1,2}(?:\.\d{1,3})?)\]/g;
      while ((m = re.exec(l))) tags.push(+m[1] * 60 + parseFloat(m[2]));
      var txt = l.replace(/\[[^\]]*\]/g, '').trim();
      if (tags.length){ synced = true; tags.forEach(function(s){ out.push({ t: s, x: txt }); }); }
      else if (!/^\[[a-z]+:/i.test(l)) out.push({ t: null, x: txt });
    });
    if (synced) out = out.filter(function(o){ return o.t != null; }).sort(function(a, b){ return a.t - b.t; });
    return { synced: synced, lines: out };
  }

  var DL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
  var PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>';
  var VOL = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';

  /* ── 본문 꾸미기 : 가운데 정렬 + 파일 링크를 다운로드 카드로 ── */
  var FILE_RE = /\.(gif|png|jpe?g|webp|zip|rar|7z|pdf|psd|clip|txt|mp3|wav|m4a|mp4|ttf|otf)(\?.*)?$/i;
  var FOLDER = '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="currentColor"/></svg>';
  function size(n){ return n >= 1048576 ? (n / 1048576).toFixed(2) + 'MB' : n >= 1024 ? Math.round(n / 1024) + 'KB' : n + 'B'; }
  /* 파일 카드 모양 (CSS 를 따로 안 넣어도 깨지지 않게 여기서 넣어 줌) */
  (function(){
    if (D.getElementById('sy-pbfile-css')) return;
    var st = D.createElement('style'); st.id = 'sy-pbfile-css';
    st.textContent =
      '.post-body p.pb-filewrap{margin:1em auto;max-width:440px}' +
      '.post-body a.pb-file{display:flex;align-items:center;gap:14px;max-width:440px;margin:0 auto;padding:16px 20px;border:1px solid var(--line,#DCE8F1);border-radius:10px;background:#fff;color:var(--ink,#14324A) !important;text-decoration:none !important;text-align:left;transition:border-color .2s,box-shadow .2s}' +
      '.post-body a.pb-file:hover{border-color:var(--blue2,#1E8FD6);box-shadow:0 6px 18px -10px rgba(30,143,214,.45)}' +
      '.post-body .pb-fi{flex:none;width:28px;height:28px;color:#2A2F36}' +
      '.post-body .pb-fi svg,.post-body .pb-fd svg{width:100% !important;height:100% !important;display:block;margin:0 !important}' +
      '.post-body .pb-fn{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}' +
      '.post-body .pb-fn b{font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.post-body .pb-fn small{font-size:10.5px;color:var(--ink3,#8A9DAE)}' +
      '.post-body .pb-fd{flex:none;width:20px;height:20px;color:var(--ink2,#3A5570)}' +
      '.post-body a.pb-file:hover .pb-fd{color:var(--blue2,#1E8FD6)}';
    D.head.appendChild(st);
  })();
  function enhance(w, p){
    var body = w.querySelector('.post-body'); if (!body) return;
    if (p.center) body.classList.add('pb-center');
    Array.prototype.forEach.call(body.querySelectorAll('a[href]'), function(a){
      var href = a.getAttribute('href') || '';
      if (a.querySelector('img') || (!a.classList.contains('pb-attach') && (!/(^|\/)assets\/uploads\//.test(href) || !FILE_RE.test(href)))) return;
      var name = (a.textContent || '').trim() || decodeURIComponent(href.split('/').pop().split('?')[0]);
      a.className = 'pb-file'; a.setAttribute('download', decodeURIComponent(href.split('/').pop().split('?')[0]));
      a.innerHTML = '<i class="pb-fi">' + FOLDER + '</i><span class="pb-fn"><b>' + esc(name) + '</b><small>&nbsp;</small></span><i class="pb-fd">' + DL + '</i>';
      /* 단락에 링크만 있으면 단락째 카드로 */
      var par = a.parentNode; if (par && par.tagName === 'P' && par.textContent.trim() === a.textContent.trim()) par.classList.add('pb-filewrap');
      try { fetch(href, { method: 'HEAD' }).then(function(r){ var n = +r.headers.get('content-length'); if (n) a.querySelector('small').textContent = size(n); }).catch(function(){}); } catch(e){}
    });
  }

  function build(w){
    if (w._song) return; w._song = 1;
    var slug = (w.getAttribute('data-win') || '').replace(/^post-/, ''), p = post(slug);
    if (p) enhance(w, p);
    if (!p || !p.song) return;
    var src = rel(p.song), cover = rel(p.songCover || p.thumbnail || ''), title = p.songTitle || (S().cleanTitle ? S().cleanTitle(p.title) : p.title);
    var fname = (src.split('/').pop() || 'song.mp3').split('?')[0];
    var L = parseLyrics(p.lyrics);
    var box = D.createElement('div'); box.className = 'sg';
    box.innerHTML =
      '<div class="sg-card">' +
        '<div class="sg-info">' +
          '<div class="sg-cv' + (cover ? ' zoom' : '') + '"' + (cover ? ' title="앨범자켓 확대"' : '') + '>' + (cover ? '<img src="' + esc(cover) + '" alt="' + esc(title) + ' 앨범 커버">' : '<span>♪</span>') + '</div>' +
          '<div class="sg-main">' +
            '<small class="sg-k">' + esc(p.album || 'TRACK') + '</small>' +
            '<b class="sg-tt">' + esc(title) + '</b>' +
            '<span class="sg-ar">' + esc(p.artist || '') + '</span>' +
            '<div class="sg-ctrl">' +
              '<button type="button" class="sg-play" aria-label="재생">' + PLAY + '</button>' +
              '<input type="range" class="sg-seek" min="0" max="1000" value="0" step="1" aria-label="재생 위치">' +
              '<span class="sg-t">0:00 / 0:00</span>' +
              '<div class="sg-vol-wrap"><span class="sg-vol-btn">' + VOL + '</span><input type="range" class="sg-vol" min="0" max="100" value="50" aria-label="볼륨"></div>' +
              (p.songNoDl ? '' : '<a class="sg-dl" href="' + esc(src) + '" download="' + esc(fname) + '" title="Mp3 다운로드" aria-label="mp3 다운로드">' + DL + '</a>') +
            '</div>' +
          '</div>' +
        '</div>' +
        (L.lines.length ? '<div class="sg-lyr' + (L.synced ? ' sync' : '') + '"><div class="sg-ls">' +
          L.lines.map(function(o, i){ return '<p data-i="' + i + '"' + (o.t != null ? ' data-t="' + o.t + '"' : '') + '>' + (esc(o.x) || '&nbsp;') + '</p>'; }).join('') +
        '</div></div>' : '') +
      '</div>' +
      '<audio preload="metadata" src="' + esc(src) + '"></audio>';
    var anchor = w.querySelector('.post-rules') || w.querySelector('.post-body');
    if (anchor) anchor.parentNode.insertBefore(box, anchor); else return;

    /* 카드 색 : 앨범 커버 색을 뽑아서 따라감 (커버 없으면 화이트 무채색) */
    var card = box.querySelector('.sg-card');
    if (cover){
      card.classList.add('has-art'); card.style.setProperty('--sg-img', 'url("' + cover.replace(/"/g, '%22') + '")');
      var im = new Image(); im.onload = function(){
        try {
          var c = D.createElement('canvas'); c.width = c.height = 24; var g = c.getContext('2d'); g.drawImage(im, 0, 0, 24, 24);
          var d = g.getImageData(0, 0, 24, 24).data, r = 0, gg = 0, b = 0, n = 0;
          for (var i = 0; i < d.length; i += 4){
            var mx = Math.max(d[i], d[i+1], d[i+2]), mn = Math.min(d[i], d[i+1], d[i+2]), wgt = 1 + (mx - mn) / 40;  /* 채도 높은 색에 가중치 */
            r += d[i] * wgt; gg += d[i+1] * wgt; b += d[i+2] * wgt; n += wgt;
          }
          r /= n; gg /= n; b /= n;
          var k = Math.min(1, 70 / Math.max(1, (r + gg + b) / 3));  /* 너무 밝으면 어둡게 눌러서 흰 글씨가 보이게 */
          card.style.setProperty('--sg-c', 'rgb(' + Math.round(r * k) + ',' + Math.round(gg * k) + ',' + Math.round(b * k) + ')');
          card.style.setProperty('--sg-a', 'rgb(' + Math.round(r + (255 - r) * .55) + ',' + Math.round(gg + (255 - gg) * .55) + ',' + Math.round(b + (255 - b) * .55) + ')');
        } catch(e){}
      };
      im.src = cover;
    } else card.classList.add('mono');

    var au = box.querySelector('audio'), btn = box.querySelector('.sg-play'), seek = box.querySelector('.sg-seek'), tt = box.querySelector('.sg-t');
    var ls = box.querySelector('.sg-ls'), rows = ls ? Array.prototype.slice.call(ls.children) : [], cur = -1, drag = false;
    
    /* 👇 볼륨 스크립트 추가 */
    var vol = box.querySelector('.sg-vol');
    if (vol) {
      var savedVol = 50;
      try { savedVol = localStorage.getItem('sy-vol') ? parseInt(localStorage.getItem('sy-vol')) : 50; } catch(e){}
      au.volume = savedVol / 100;
      vol.value = savedVol;
      vol.style.setProperty('--v', savedVol + '%');
      vol.addEventListener('input', function(){
        this.style.setProperty('--v', this.value + '%');
        au.volume = this.value / 100;
        try { localStorage.setItem('sy-vol', this.value); } catch(e){}
      });
    }
    
    function paint(){
      var d = au.duration || 0, c = au.currentTime || 0;
      if (!drag){ seek.value = d ? Math.round(c / d * 1000) : 0; }
      seek.style.setProperty('--v', (seek.value / 10) + '%');
      tt.textContent = tf(c) + ' / ' + tf(d);
      if (L.synced && rows.length){
        var k = -1; for (var i = 0; i < L.lines.length; i++){ if (L.lines[i].t <= c + .15) k = i; else break; }
        if (k !== cur){
          if (rows[cur]) rows[cur].classList.remove('on'); cur = k;
          if (rows[k]){ rows[k].classList.add('on'); ls.scrollTo({ top: rows[k].offsetTop - ls.clientHeight / 2 + rows[k].offsetHeight / 2, behavior: 'smooth' }); }
        }
      }
    }
    function state(){ var on = !au.paused; btn.innerHTML = on ? PAUSE : PLAY; btn.setAttribute('aria-label', on ? '일시정지' : '재생'); box.classList.toggle('playing', on); }
    btn.addEventListener('click', function(){ if (au.paused) au.play().catch(function(){}); else au.pause(); });
    au.addEventListener('play', state); au.addEventListener('pause', state); au.addEventListener('ended', function(){ state(); paint(); });
    au.addEventListener('timeupdate', paint); au.addEventListener('loadedmetadata', paint);
    seek.addEventListener('input', function(){ drag = true; seek.style.setProperty('--v', (seek.value / 10) + '%'); if (au.duration) tt.textContent = tf(au.duration * seek.value / 1000) + ' / ' + tf(au.duration); });
    seek.addEventListener('change', function(){ if (au.duration) au.currentTime = au.duration * seek.value / 1000; drag = false; paint(); });
    if (ls) ls.addEventListener('click', function(e){ var r = e.target.closest('p[data-t]'); if (r){ au.currentTime = +r.getAttribute('data-t'); if (au.paused) au.play().catch(function(){}); } });
    /* 글 창을 닫으면 멈춤 */
    new MutationObserver(function(){ if (!w.classList.contains('open') && !au.paused) au.pause(); }).observe(w, { attributes: true, attributeFilter: ['class'] });
  }

  /* ── 사진 크게 보기 : 글 안 사진을 누르면 화면 가득 (← → 로 넘기기 · ESC / 바깥 클릭으로 닫기) ── */
  (function(){
    var css = D.createElement('style');
    css.textContent =
      '.sy-lb{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,rgba(255,255,255,.22) .7px,transparent 1.1px) 0 0/14px 14px,rgba(9,20,32,.50);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;pointer-events:none;transition:opacity .22s}' +
      '.sy-lb.on{opacity:1;pointer-events:auto}' +
      '.sy-lb img{max-width:min(calc(100vw - 240px),1100px);max-height:calc(100vh - 260px);border-radius:10px;box-shadow:0 20px 60px -10px rgba(0,0,0,.6);transform:scale(.96);transition:transform .25s cubic-bezier(.2,.9,.25,1);cursor:zoom-out;user-select:none;-webkit-user-drag:none}' +
      '.sy-lb.on img{transform:none}' +
      '.sy-lb button{position:absolute;display:grid;place-items:center;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;cursor:pointer;transition:background .15s}' +
      '.sy-lb button:hover{background:rgba(255,255,255,.24)}' +
      '.sy-lb .x{top:16px;right:16px;width:40px;height:40px;font-size:22px}' +
      '.sy-lb .pv,.sy-lb .nx{top:50%;width:46px;height:46px;margin-top:-23px;font-size:24px}' +
      '.sy-lb .pv{left:18px}.sy-lb .nx{right:18px}' +
      '.sy-lb .ct{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);color:rgba(255,255,255,.8);font:700 12px Pretendard,sans-serif;letter-spacing:.06em}' +
      '.sy-lb.one .pv,.sy-lb.one .nx,.sy-lb.one .ct{display:none}' +
      '@media (max-width:640px){.sy-lb img{max-width:calc(100vw - 56px);max-height:calc(100vh - 200px);border-radius:8px}.sy-lb .pv,.sy-lb .nx{display:none}}';
    D.head.appendChild(css);
    var lb = D.createElement('div'); lb.className = 'sy-lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', '사진 크게 보기');
    lb.innerHTML = '<img alt=""><button type="button" class="x" aria-label="닫기">×</button><button type="button" class="pv" aria-label="이전">‹</button><button type="button" class="nx" aria-label="다음">›</button><span class="ct"></span>';
    D.body.appendChild(lb);
    var big = lb.querySelector('img'), list = [], idx = 0, sx = null;
    function paint(){ var im = list[idx]; big.src = im.currentSrc || im.src; big.alt = im.alt || ''; lb.querySelector('.ct').textContent = (idx + 1) + ' / ' + list.length; lb.classList.toggle('one', list.length < 2); }
    function open(im){ var body = im.closest('.post-body'); list = Array.prototype.filter.call(body.querySelectorAll('img'), function(x){ return !x.closest('a'); }); idx = Math.max(0, list.indexOf(im)); paint(); lb.classList.add('on'); }
    function close(){ lb.classList.remove('on'); }
    function go(d){ if (list.length < 2) return; idx = (idx + d + list.length) % list.length; paint(); }
    D.addEventListener('click', function(e){
      /* 노래 글 : 앨범 커버를 누르면 커버만 크게 */
      var cv = e.target.closest && e.target.closest('.sg-cv img');
      if (cv){ e.preventDefault(); e.stopPropagation(); list = [cv]; idx = 0; paint(); lb.classList.add('on'); return; }
      var im = e.target.closest && e.target.closest('.post-body img');
      if (!im || im.closest('a') || im.closest('.sg')) return;
      e.preventDefault(); e.stopPropagation(); open(im);
    }, true);
    lb.addEventListener('click', function(e){
      if (e.target.classList.contains('pv')) go(-1); else if (e.target.classList.contains('nx')) go(1); else close();
    });
    D.addEventListener('keydown', function(e){ if (!lb.classList.contains('on')) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); });
    lb.addEventListener('touchstart', function(e){ sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function(e){ if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50){ go(dx < 0 ? 1 : -1); } });
  })();

  /* 한 번에 한 곡만 : 어떤 소리가 재생되면 나머지는 멈춤 (음악 앱 포함) */
  D.addEventListener('play', function(e){
    if (!e.target || e.target.tagName !== 'AUDIO') return;
    Array.prototype.forEach.call(D.querySelectorAll('audio'), function(a){ if (a !== e.target && !a.paused) a.pause(); });
  }, true);

  /* 글 창이 새로 생기면 플레이어 붙이기 */
  function scan(root){
    if (root.matches && root.matches('.win.app-post')) build(root);
    if (root.querySelectorAll) Array.prototype.forEach.call(root.querySelectorAll('.win.app-post'), build);
  }
  new MutationObserver(function(ms){ ms.forEach(function(m){ m.addedNodes.forEach(function(n){ if (n.nodeType === 1) scan(n); }); }); }).observe(D.body, { childList: true, subtree: true });
  scan(D.body);
})();
/* ══════════════════════════════════════════════════════════════
   복사 박스 (글쓰기 화면 '더보기 → 복사 박스'로 넣은 칸)
   글에는 <div class="sy-cbox" data-title="제목"><pre>내용</pre></div> 로 저장돼요.
   - 제목은 있을 때만 보이고, 복사되지 않아요
   - '## ' 로 시작하는 줄 : 복사 안 되는 라벨
   - ==글자== : 강조 · ==#색:글자== : 그 색으로 강조 (복사할 땐 == 표시가 빠져요)
   - {{user}} {{char}} : 형광 표시 · ⇄ 로 서로 바꾸기 · '단어 바꾸기'로 복사 전에 다른 단어로
══════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var D = document;
  function esc(t){ var d = D.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  var CP = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5"></rect><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"></path></svg>';
  var OK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>';

  /* 모양 */
  (function(){
    if (D.getElementById('sy-cbox-css')) return;
    var mk = 'background:linear-gradient(transparent 40%,#D6ECF8 40%,#D6ECF8 92%,transparent 92%);padding:0 1px;';
    var st = D.createElement('style'); st.id = 'sy-cbox-css';
    st.textContent =
      '.sy-cbox{margin:1.4em 0;text-align:left;font-family:Pretendard,"Pretendard Variable",system-ui,sans-serif;letter-spacing:-.02em;color:#0E0F12}' +
      '.sy-cbox [hidden]{display:none !important}' +
      '.sy-cbox>pre{display:none !important}' +
      '.sy-cbox button{appearance:none;-webkit-appearance:none;margin:0;font-family:inherit;line-height:1;cursor:pointer}' +
      '.sy-cbox .cbx-card{position:relative;border:1px solid #E4E6EA;border-radius:12px;overflow:hidden;box-shadow:0 1px 2px rgba(14,15,18,.04),0 8px 22px -14px rgba(14,15,18,.18);border-bottom:3px solid #2FA4DE}' +
      '.sy-cbox .cbx-head{display:flex;align-items:center;gap:9px;padding:11px 16px;border-bottom:1px solid #E4E6EA;background:#fff}' +
      '.sy-cbox .cbx-rx{flex:none;width:18px;height:18px;border-radius:4px;background:#2FA4DE;color:#fff;font-size:8.5px;font-weight:900;display:flex;align-items:center;justify-content:center;letter-spacing:0;line-height:1}' +
      '.sy-cbox .cbx-tt{min-width:0;font-size:10.5px;line-height:1.4;font-weight:800;letter-spacing:.16em;color:#5F656E}' +
      '.sy-cbox .cbx-plus{margin-left:auto;font-size:13px;line-height:1;color:#BFE1F4;font-weight:300}' +
      '.sy-cbox .cbx-body{display:flex;gap:16px;align-items:flex-start;padding:16px 16px 18px;background:#FAFBFC}' +
      '.sy-cbox .cbx-tx{flex:1;min-width:0;font-size:13.5px;line-height:1.72;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}' +
      '.sy-cbox .cbx-side{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:6px}' +
      '.sy-cbox .cbx-sws{display:flex;gap:5px}' +
      '.sy-cbox .cbx-copy{flex:none;display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 11px;border-radius:7px;border:0;background:#2FA4DE;color:#fff;font-size:10px;font-weight:800;letter-spacing:.14em}' +
      '.sy-cbox .cbx-copy.ok{background:#fff;color:#1C86C2;box-shadow:inset 0 0 0 1px #BFE1F4}' +
      '.sy-cbox .cbx-sw{height:24px;padding:0 9px;border-radius:7px;border:0;background:#fff;color:#5F656E;box-shadow:inset 0 0 0 1px #E4E6EA;font-size:9.5px;font-weight:800;letter-spacing:.04em}' +
      '.sy-cbox .cbx-sw.on{background:#EAF5FC;color:#1C86C2;box-shadow:inset 0 0 0 1px #BFE1F4}' +
      '.sy-cbox .cbx-tag{display:inline-block;padding:2px 8px;border-radius:6px;background:#EAF5FC;border:1px solid #BFE1F4;color:#1C86C2;font-size:10.5px;line-height:1.5;font-weight:800;letter-spacing:.06em}' +
      '.sy-cbox .cbx-uc{' + mk + '}' +
      '.sy-cbox .cbx-hl{color:#1C86C2;font-weight:700}' +
      '.sy-cbox .cbx-rw{' + mk + 'color:#1C86C2;font-weight:700}' +
      '.sy-cbox .cbx-rp{border-top:1px solid #E4E6EA;background:#fff;padding:12px 16px 14px;display:flex;flex-direction:column;gap:9px}' +
      '.sy-cbox .cbx-rp-h{font-size:9.5px;line-height:1.4;font-weight:800;letter-spacing:.16em;color:#9AA0A8}' +
      '.sy-cbox .cbx-rr{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
      '.sy-cbox .cbx-rk{flex:none;width:62px;font-size:11.5px;line-height:1.5;font-weight:700;color:#0E0F12}' +
      '.sy-cbox .cbx-ar{flex:none;color:#D3D6DC;font-size:12px;line-height:1}' +
      '.sy-cbox .cbx-seg{flex:none;display:inline-grid;grid-template-columns:repeat(3,60px);padding:2px;border-radius:8px;background:#F4F5F7;gap:2px}' +
      '.sy-cbox .cbx-seg button{height:24px;padding:0;border-radius:6px;border:0;background:transparent;display:inline-flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:700;color:#5F656E;letter-spacing:-.02em}' +
      '.sy-cbox .cbx-seg button.on{background:#fff;color:#1C86C2;box-shadow:0 0 0 1px #BFE1F4}' +
      '.sy-cbox .cbx-in{flex:1 1 120px;min-width:0;height:28px;box-sizing:border-box;margin:0;border-radius:7px;border:1px solid #D3D6DC;background:#fff;padding:0 10px;font:inherit;font-size:12px;letter-spacing:-.02em;color:#0E0F12;outline:0}' +
      '.sy-cbox .cbx-in::placeholder{color:#9AA0A8}' +
      '.sy-cbox .cbx-in.on,.sy-cbox .cbx-in:focus{border-color:#2FA4DE;box-shadow:0 0 0 3px #EAF5FC}';
    D.head.appendChild(st);
  })();

  /* 보는 사람 설정 : 바꾸기 · 단어 (모든 복사 박스에 같이 적용, 다음에 와도 유지) */
  var KS = 'sy-cbox-swap', KW = 'sy-cbox-words';
  var swap = false, words = { char: { m: 'keep', v: '' }, user: { m: 'keep', v: '' } };
  try { swap = localStorage.getItem(KS) === '1'; var w0 = JSON.parse(localStorage.getItem(KW) || 'null'); if (w0 && w0.char && w0.user) words = w0; } catch(e){}
  function keep(){ try { localStorage.setItem(KS, swap ? '1' : '0'); localStorage.setItem(KW, JSON.stringify(words)); } catch(e){} }
  var FIX = { char: 'NPC', user: 'PC' };

  /* {{user}} / {{char}} → 지금 설정대로 */
  function resolve(r){
    var e = swap ? (r === 'user' ? 'char' : 'user') : r, w = words[e] || { m: 'keep' };
    if (w.m === 'fix') return { t: FIX[e], rep: true };
    if (w.m === 'custom' && String(w.v || '').trim()) return { t: String(w.v).trim(), rep: true };
    return { t: '{{' + e + '}}', rep: false };
  }
  var TOK = /\{\{(user|char)\}\}/g;
  function tokHtml(s){
    var out = '', last = 0, m; TOK.lastIndex = 0;
    while ((m = TOK.exec(s))){ out += esc(s.slice(last, m.index)); var r = resolve(m[1]); out += '<span class="' + (r.rep ? 'cbx-rw' : 'cbx-uc') + '">' + esc(r.t) + '</span>'; last = TOK.lastIndex; }
    return out + esc(s.slice(last));
  }
  var HL = /==(?:(#[0-9a-fA-F]{3,8}):)?([\s\S]+?)==/g;
  function lineHtml(l){
    if (/^##\s/.test(l)) return '<span class="cbx-tag">' + esc(l.replace(/^##\s+/, '')) + '</span>';
    var out = '', last = 0, m; HL.lastIndex = 0;
    while ((m = HL.exec(l))){
      out += tokHtml(l.slice(last, m.index));
      out += '<span class="cbx-hl"' + (m[1] ? ' style="color:' + m[1] + '"' : '') + '>' + tokHtml(m[2]) + '</span>';
      last = HL.lastIndex;
    }
    return out + tokHtml(l.slice(last));
  }
  function textOf(raw){
    var t = raw.split('\n').filter(function(l){ return !/^##\s/.test(l); }).join('\n');
    t = t.replace(HL, function(_, c, x){ return x; }).replace(TOK, function(_, r){ return resolve(r).t; });
    return t.replace(/\n{3,}/g, '\n\n').trim();
  }
  function norm(raw){ return String(raw || '').replace(/\r\n?/g, '\n').replace(/^\n+|\s+$/g, ''); }

  function writeClip(t){
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).catch(function(){ return fallback(t); });
    return fallback(t);
  }
  function fallback(t){
    return new Promise(function(ok, no){
      var ta = D.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
      D.body.appendChild(ta); ta.select(); var r = false; try { r = D.execCommand('copy'); } catch(e){} ta.remove(); r ? ok() : no();
    });
  }

  function row(r){
    var other = r === 'char' ? 'NPC' : 'PC';
    return '<div class="cbx-rr" data-r="' + r + '"><span class="cbx-rk"><span class="cbx-uc">{{' + r + '}}</span></span><span class="cbx-ar">→</span>' +
      '<span class="cbx-seg"><button type="button" data-m="keep">그대로</button><button type="button" data-m="fix">' + other + '</button><button type="button" data-m="custom">직접 입력</button></span>' +
      '<input class="cbx-in" type="text" placeholder="직접 적을 단어" maxlength="40" spellcheck="false"></div>';
  }
  function build(box){
    if (box._cbx || box.closest('[contenteditable="true"]')) return; box._cbx = 1;
    var pre = box.querySelector('pre'), raw = norm(pre ? pre.textContent : box.textContent);
    box._raw = raw;
    var title = (box.getAttribute('data-title') || '').trim(), has = /\{\{(user|char)\}\}/.test(raw);
    var card = D.createElement('div'); card.className = 'cbx-card';
    card.innerHTML =
      (title ? '<div class="cbx-head"><span class="cbx-rx">Rx</span><span class="cbx-tt">' + esc(title) + '</span><span class="cbx-plus">+</span></div>' : '') +
      '<div class="cbx-body"><div class="cbx-tx"></div><div class="cbx-side">' +
        '<button type="button" class="cbx-copy">' + CP + 'COPY</button>' +
        (has ? '<div class="cbx-sws"><button type="button" class="cbx-sw" data-k="swap" title="{{user}} ⇄ {{char}}">⇄</button><button type="button" class="cbx-sw" data-k="rep">단어 바꾸기</button></div>' : '') +
      '</div></div>' +
      (has ? '<div class="cbx-rp" hidden><div class="cbx-rp-h">복사 전에 바꿀 단어</div>' + row('char') + row('user') + '</div>' : '');
    if (!pre){ box.textContent = ''; pre = D.createElement('pre'); pre.textContent = raw; box.appendChild(pre); }
    box.insertBefore(card, box.firstChild);
    box.setAttribute('data-ready', '');
    paint(box);

    var cb = card.querySelector('.cbx-copy'), tm;
    cb.addEventListener('click', function(){
      writeClip(textOf(box._raw)).then(function(){
        cb.classList.add('ok'); cb.innerHTML = OK + 'DONE';
        clearTimeout(tm); tm = setTimeout(function(){ cb.classList.remove('ok'); cb.innerHTML = CP + 'COPY'; }, 2000);
      }).catch(function(){});
    });
    if (!has) return;
    var rp = card.querySelector('.cbx-rp');
    card.querySelector('[data-k="swap"]').addEventListener('click', function(){ swap = !swap; keep(); paintAll(); });
    card.querySelector('[data-k="rep"]').addEventListener('click', function(){ rp.hidden = !rp.hidden; this.classList.toggle('on', !rp.hidden); });
    Array.prototype.forEach.call(rp.querySelectorAll('.cbx-rr'), function(rr){
      var r = rr.getAttribute('data-r'), inp = rr.querySelector('.cbx-in');
      rr.querySelector('.cbx-seg').addEventListener('click', function(e){
        var b = e.target.closest('button'); if (!b) return;
        words[r].m = b.getAttribute('data-m'); keep(); paintAll();
        if (words[r].m === 'custom') inp.focus();
      });
      inp.addEventListener('input', function(){ words[r].v = inp.value; words[r].m = 'custom'; keep(); paintAll(); });
    });
  }
  function paint(box){
    var tx = box.querySelector('.cbx-tx'); if (!tx) return;
    tx.innerHTML = box._raw.split('\n').map(lineHtml).join('\n');
    var sw = box.querySelector('[data-k="swap"]'); if (sw) sw.classList.toggle('on', swap);
    Array.prototype.forEach.call(box.querySelectorAll('.cbx-rr'), function(rr){
      var r = rr.getAttribute('data-r'), w = words[r], inp = rr.querySelector('.cbx-in');
      Array.prototype.forEach.call(rr.querySelectorAll('.cbx-seg button'), function(b){ b.classList.toggle('on', b.getAttribute('data-m') === w.m); });
      if (D.activeElement !== inp) inp.value = w.v || '';
      inp.classList.toggle('on', w.m === 'custom');
    });
  }
  function paintAll(){ Array.prototype.forEach.call(D.querySelectorAll('.sy-cbox[data-ready]'), paint); }

  function scan(root){
    if (root.matches && root.matches('.sy-cbox')) build(root);
    if (root.querySelectorAll) Array.prototype.forEach.call(root.querySelectorAll('.sy-cbox'), build);
  }
  new MutationObserver(function(ms){ ms.forEach(function(m){ m.addedNodes.forEach(function(n){ if (n.nodeType === 1) scan(n); }); }); }).observe(D.body, { childList: true, subtree: true });
  scan(D.body);
})();
