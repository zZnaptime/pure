/* ══════════════════════════════════════════════════════════════
   SYRINGE — 글쓰기 화면 (admin.html)
   깃허브 저장소에 바로 저장해요. 저장 한 번 = 커밋 한 번 (글 + 첨부파일 같이).
   저장하면 GitHub Actions 가 글 목록을 다시 만들고 1~2분 뒤 사이트에 반영돼요.
══════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var D = document, $ = function(s, r){ return (r || D).querySelector(s); }, $$ = function(s, r){ return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var KEY = 'sy-admin', CFG = {};
  try { CFG = JSON.parse(localStorage.getItem(KEY)) || {}; } catch(e){}

  function esc(t){ var d = D.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  var toastT;
  function toast(t, bad){ var el = $('#toast'); el.textContent = t; el.className = 'ad-toast on' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(function(){ el.className = 'ad-toast'; }, bad ? 5000 : 2600); }

  /* ════════ 깃허브 API ════════ */
  function enc(path){ return path.split('/').map(encodeURIComponent).join('/'); }
  function gh(path, opt){
    opt = opt || {};
    return fetch('https://api.github.com' + path, {
      method: opt.method || 'GET', cache: 'no-store',
      headers: Object.assign({ 'Authorization': 'Bearer ' + CFG.token, 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, opt.body ? { 'Content-Type': 'application/json' } : {}, opt.headers || {}),
      body: opt.body ? JSON.stringify(opt.body) : undefined
    }).then(function(r){
      if (opt.raw) return r.ok ? r.text() : Promise.reject({ status: r.status, message: '파일을 못 불러왔어요 (' + r.status + ')' });
      return r.text().then(function(t){
        var j = null; try { j = t ? JSON.parse(t) : null; } catch(e){}
        if (!r.ok) return Promise.reject({ status: r.status, message: (j && j.message) || ('오류 ' + r.status) });
        return j;
      });
    });
  }
  function R(){ return '/repos/' + encodeURIComponent(CFG.owner) + '/' + encodeURIComponent(CFG.repo); }
  function raw(path){ return gh(R() + '/contents/' + enc(path) + '?ref=' + encodeURIComponent(CFG.branch), { raw: true, headers: { 'Accept': 'application/vnd.github.raw+json' } }); }
  /* 바이너리 그대로 받기 (보관함 사진 암호문) */
  function rawBin(path){
    return fetch('https://api.github.com' + R() + '/contents/' + enc(path) + '?ref=' + encodeURIComponent(CFG.branch), { cache: 'no-store',
      headers: { 'Authorization': 'Bearer ' + CFG.token, 'Accept': 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28' } })
      .then(function(r){ return r.ok ? r.arrayBuffer() : Promise.reject({ status: r.status, message: '파일을 못 불러왔어요 (' + r.status + ')' }); });
  }
  function list(path){ return gh(R() + '/contents/' + enc(path) + '?ref=' + encodeURIComponent(CFG.branch)).catch(function(e){ if (e.status === 404) return []; throw e; }); }

  function u8b64(u8){ var s = '', C = 0x8000; for (var i = 0; i < u8.length; i += C) s += String.fromCharCode.apply(null, u8.subarray(i, i + C)); return btoa(s); }
  function textB64(t){ return u8b64(new TextEncoder().encode(t)); }
  function fileB64(f){ return f.arrayBuffer().then(function(b){ return u8b64(new Uint8Array(b)); }); }

  /* 여러 파일을 커밋 하나로 : entries = [{path, b64}] 또는 [{path, del:true}] */
  function commit(entries, message){
    var blobs = {};
    function attempt(n){
      var refSha, baseTree;
      return gh(R() + '/git/ref/heads/' + enc(CFG.branch)).then(function(ref){
        refSha = ref.object.sha;
        return gh(R() + '/git/commits/' + refSha);
      }).then(function(c){
        baseTree = c.tree.sha;
        return entries.reduce(function(p, e){
          return p.then(function(){
            if (e.del || blobs[e.path]) return;
            return gh(R() + '/git/blobs', { method: 'POST', body: { content: e.b64, encoding: 'base64' } }).then(function(b){ blobs[e.path] = b.sha; });
          });
        }, Promise.resolve());
      }).then(function(){
        return gh(R() + '/git/trees', { method: 'POST', body: { base_tree: baseTree, tree: entries.map(function(e){ return { path: e.path, mode: '100644', type: 'blob', sha: e.del ? null : blobs[e.path] }; }) } });
      }).then(function(t){
        return gh(R() + '/git/commits', { method: 'POST', body: { message: message, tree: t.sha, parents: [refSha] } });
      }).then(function(c){
        return gh(R() + '/git/refs/heads/' + enc(CFG.branch), { method: 'PATCH', body: { sha: c.sha, force: false } });
      }).catch(function(e){
        if (n < 3 && (e.status === 422 || e.status === 409)) return new Promise(function(ok){ setTimeout(ok, 1200); }).then(function(){ return attempt(n + 1); });
        throw e;
      });
    }
    return attempt(0);
  }

  /* ════════ 화면 전환 ════════ */
  function sideOpen(on){
    D.body.classList.toggle('side-open', on);
    var sc = $('#adScrim'), mb = $('#adMenu');
    if (sc) sc.hidden = !on;
    if (mb) mb.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  function show(v){
    ['vLock', 'vLogin', 'vHome', 'vList', 'vEdit', 'vPrompt', 'vSeason', 'vBgm', 'vLinks'].forEach(function(id){ $('#' + id).hidden = id !== v; });
    var guest = v === 'vLogin' || v === 'vLock';
    $('#adNav').hidden = guest; $('#adLogout').hidden = guest; $('#adSite').hidden = guest;
    $('#adSide').hidden = guest; $('#adMtop').hidden = guest; sideOpen(false);
    D.body.setAttribute('data-view', v);
  }
  /* 사이드바 '시즌 테마' 아이콘 : 지금 켜진 시즌에 맞춰 바뀜 (season-config.js 기준) */
  var seasonAt = 0, SICON = {
    snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path d="M9.5 4.5 12 6.5l2.5-2M9.5 19.5 12 17.5l2.5 2M17.25 6.1l-.5 3.15 2.99 1.17M6.75 17.9l.5-3.15-2.99-1.17M19.75 13.58l-2.99 1.17.5 3.15M4.25 10.42l2.99-1.17-.5-3.15"/>',
    sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 2.8v2.9M12 18.3v2.9M2.8 12h2.9M18.3 12h2.9M16.45 7.55l1.14-1.14M16.45 16.45l1.14 1.14M7.55 16.45l-1.14 1.14M7.55 7.55 6.41 6.41"/>',
    flower: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8C10 6 10.6 3.5 12 3.5s2 2.5 0 6.3M14.2 12c3.8-2 6.3-1.4 6.3 0s-2.5 2-6.3 0M12 14.2c2 3.8 1.4 6.3 0 6.3s-2-2.5 0-6.3M9.8 12C6 14 3.5 13.4 3.5 12s2.5-2 6.3 0"/>',
    leaf: '<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15z"/><path d="M5 19 13 11"/>',
    pumpkin: '<path d="M12 7c-5 0-8 3-8 7s3 6.5 8 6.5 8-2.5 8-6.5-3-7-8-7z"/><path d="M12 7c-2 2-2 11.5 0 13.5M12 7c2 2 2 11.5 0 13.5M12 7V4.5l2-1"/>',
    none: '<path d="M10 5c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7z"/><path d="M18 2.8c.2 1.6.9 2.3 2.5 2.5-1.6.2-2.3.9-2.5 2.5-.2-1.6-.9-2.3-2.5-2.5 1.6-.2 2.3-.9 2.5-2.5z"/><circle cx="18.6" cy="18.6" r=".6"/>'
  };
  function seasonKind(sz){
    var k = String(sz && (sz.id + ' ' + (sz.name || '')) || '').toLowerCase();
    if (!sz) return 'none';
    if (/summer|여름/.test(k)) return 'sun';
    if (/spring|봄|벚꽃|cherry/.test(k)) return 'flower';
    if (/halloween|할로윈|핼러윈/.test(k)) return 'pumpkin';
    if (/autumn|fall|가을/.test(k)) return 'leaf';
    return 'snow';
  }
  function seasonIcon(){
    seasonAt = Date.now();
    raw('assets/js/season-config.js').then(function(t){
      var c = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)), list = Array.isArray(c.seasons) ? c.seasons : [], mode = c.mode || 'auto';
      var n = kstNow(), now = +n.slice(5, 7) * 100 + +n.slice(8, 10), on = null;
      function md(v){ var m = String(v || '').match(/^(\d{1,2})-(\d{1,2})$/); return m ? +m[1] * 100 + +m[2] : -1; }
      if (mode === 'auto') on = list.filter(function(x){ var a = md(x.from), b = md(x.to); if (x.on === false || a < 0 || b < 0) return false; return a <= b ? (now >= a && now <= b) : (now >= a || now <= b); })[0] || null;
      else if (mode !== 'off') on = list.filter(function(x){ return x.id === mode; })[0] || null;
      var a = $('#adNav a[data-nav="season"]'); if (!a) return;
      a.querySelector('svg').innerHTML = SICON[seasonKind(on)];
      a.title = on ? '시즌 테마 · 지금 ' + (on.name || on.id) : '시즌 테마 · 켜진 시즌 없음';
    }).catch(function(){});
  }
  function route(){
    if (!CFG.token){
      /* 연결 화면은 주소 끝에 #setup 을 붙였을 때만. 그냥 들어온 사람에겐 출입금지 화면 */
      if (location.hash === '#setup'){ show('vLogin'); fillLogin(); } else show('vLock');
      return;
    }
    var h = location.hash || '#home';
    if (h === '#home' || h === '#season' || !seasonAt) seasonIcon();
    if (h === '#home'){ show('vHome'); lastHash = h; if (window.SY_DASH) window.SY_DASH.enter(); }
    else if (h === '#prompts'){ show('vPrompt'); lastHash = h; if (window.SY_PROMPT) window.SY_PROMPT.enter(); }
    else if (h === '#season'){ show('vSeason'); lastHash = h; if (window.SY_SEASON_ADMIN) window.SY_SEASON_ADMIN.enter(); }
    else if (h === '#bgm'){ show('vBgm'); lastHash = h; if (window.SY_BGM_ADMIN) window.SY_BGM_ADMIN.enter(); }
    else if (h === '#links'){ show('vLinks'); lastHash = h; if (window.SY_LINKS_ADMIN) window.SY_LINKS_ADMIN.enter(); }
    else if (h === '#new'){ openEditor(null); }
    else if (h.indexOf('#edit/') === 0){ openEditor(decodeURIComponent(h.slice(6))); }
    else { loadList(); }
  }
  window.addEventListener('hashchange', function(){
    if (D.body.getAttribute('data-view') === 'vEdit' && dirty && !confirm('저장하지 않은 내용이 있어요. 나갈까요?')){ history.replaceState(null, '', lastHash); return; }
    if (D.body.getAttribute('data-view') === 'vPrompt' && location.hash !== '#prompts' && window.SY_PROMPT && window.SY_PROMPT.dirty() && !confirm('프롬프트 관리에 저장하지 않은 내용이 있어요. 나갈까요?')){ history.replaceState(null, '', lastHash); return; }
    if (D.body.getAttribute('data-view') === 'vSeason' && location.hash !== '#season' && window.SY_SEASON_ADMIN && window.SY_SEASON_ADMIN.dirty() && !confirm('시즌 테마에 저장하지 않은 내용이 있어요. 나갈까요?')){ history.replaceState(null, '', lastHash); return; }
    if (D.body.getAttribute('data-view') === 'vBgm' && location.hash !== '#bgm' && window.SY_BGM_ADMIN && window.SY_BGM_ADMIN.dirty() && !confirm('BGM 설정에 저장하지 않은 내용이 있어요. 나갈까요?')){ history.replaceState(null, '', lastHash); return; }
    if (D.body.getAttribute('data-view') === 'vLinks' && location.hash !== '#links' && window.SY_LINKS_ADMIN && window.SY_LINKS_ADMIN.dirty() && !confirm('배너 목록에 저장하지 않은 내용이 있습니다. 나갈까요?')){ history.replaceState(null, '', lastHash); return; }
    route();
  });
  var lastHash = location.hash;
  window.addEventListener('beforeunload', function(e){ if (D.body.getAttribute('data-view') === 'vEdit' && dirty){ e.preventDefault(); e.returnValue = ''; } });

  /* ════════ 연결 ════════ */
  function fillLogin(){
    var h = location.hostname, m = h.match(/^([^.]+)\.github\.io$/i), seg = location.pathname.split('/').filter(Boolean)[0];
    $('#lgOwner').value = CFG.owner || (m ? m[1] : '');
    $('#lgRepo').value = CFG.repo || (m ? (seg && seg !== 'admin.html' ? seg : m[1] + '.github.io') : '');
    $('#lgBranch').value = CFG.branch || 'main';
  }
  $('#lgGo').addEventListener('click', function(){
    var c = { token: $('#lgToken').value.trim(), owner: $('#lgOwner').value.trim(), repo: $('#lgRepo').value.trim(), branch: $('#lgBranch').value.trim() || 'main' };
    var err = $('#lgErr'); err.textContent = '';
    if (!c.token || !c.owner || !c.repo){ err.textContent = '토큰 · 아이디 · 저장소 이름을 다 채워 주세요.'; return; }
    CFG = c; this.disabled = true; var b = this;
    gh(R()).then(function(r){
      if (r.permissions && !r.permissions.push){ throw { message: '이 토큰은 저장(쓰기) 권한이 없어요. Contents 를 Read and write 로 만들어 주세요.' }; }
      localStorage.setItem(KEY, JSON.stringify(CFG)); toast('연결됐어요!'); location.hash = '#home'; route();
    }).catch(function(e){
      CFG = {}; err.textContent = e.status === 401 ? '토큰이 맞지 않아요. 다시 복사해 주세요.' : e.status === 404 ? '저장소를 못 찾았어요. 아이디 · 저장소 이름 · 토큰의 저장소 선택을 확인해 주세요.' : (e.message || '연결 실패');
    }).then(function(){ b.disabled = false; });
  });
  $('#adLogout').addEventListener('click', function(){ if (!confirm('이 브라우저에서 연결을 해제할까요? (토큰이 지워져요)')) return; localStorage.removeItem(KEY); CFG = {}; location.hash = ''; route(); });

  /* ════════ 글 목록 ════════ */
  var POSTS = [], SETTINGS = {}, catFilter = '';
  function parseMd(t){
    t = String(t || '').replace(/\r\n/g, '\n');
    var m = t.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/), meta = {}, body = t;
    if (m){ try { meta = jsyaml.load(m[1]) || {}; } catch(e){ meta = {}; } body = m[2]; }
    return { meta: meta, body: body };
  }
  function dateStr(v){
    if (v instanceof Date && !isNaN(v)) return v.getUTCFullYear() + '-' + pad(v.getUTCMonth() + 1) + '-' + pad(v.getUTCDate()) + ' ' + pad(v.getUTCHours()) + ':' + pad(v.getUTCMinutes());
    return String(v || '').replace('T', ' ').slice(0, 16);
  }
  /* ── 예약 발행 : 글 날짜(한국 시간)가 지금보다 뒤면 그 시각까지 사이트에 안 보임 ── */
  function kstNow(){ var d = new Date(Date.now() + 9 * 3600e3); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); }
  function isSched(meta){ return !!meta && !meta.draft && !!meta.date && dateStr(meta.date) > kstNow(); }

  /* ════════ 관리 열쇠 : 잠긴 임시저장 · 예약 글과 비밀글을 내가 여는 열쇠 (post-lock.js) ════════
     · 저장소에는 확인용 암호문(assets/admin/owner-check.txt)만 올라가요 · 열쇠 자체는 어디에도 안 올라가요
     · 예약 글이 제시간에 공개되려면 저장소 Settings → Secrets → Actions 에 SY_OWNER_KEY 로 같은 값을 넣어 둬야 해요 */
  var OKEY = 'sy-admin-key', OCHECK = 'assets/admin/owner-check.txt', OWNER = null;
  try { OWNER = localStorage.getItem(OKEY) || null; } catch(e){}
  function askOwner(why){
    return new Promise(function(done){
      raw(OCHECK).then(function(t){ return String(t || '').trim(); }, function(e){ if (e && e.status === 404) return ''; throw e; }).then(function(check){
        var first = !check, settled = false;
        function fin(v){ if (settled) return; settled = true; $('#mdNo').removeEventListener('click', no); done(v); }
        function no(){ fin(null); }
        modal('관리 열쇠', '<p class="dw-note" style="text-align:left;margin:0 0 12px">' + esc(why) + (first ? '<br>처음 정하는 관리 열쇠입니다. 잊으면 잠긴 글을 열 수 없으니 따로 적어 두는 것을 권장합니다.' : '') + '</p>' +
          '<label class="ad-f"><span>관리 열쇠</span><input type="password" id="mdOk1" autocomplete="new-password"></label>' +
          (first ? '<label class="ad-f"><span>한 번 더</span><input type="password" id="mdOk2" autocomplete="new-password"></label>' : '') +
          '<label class="ad-chk"><input type="checkbox" id="mdRem" checked><span>이 브라우저에 기억 <small>관리 화면이 연결된 내 브라우저에서만</small></span></label>', function(){
          var v = $('#mdOk1').value, rem = $('#mdRem').checked;
          if (!v){ toast('관리 열쇠를 입력해 주세요.', true); return fin(null); }
          if (first && v !== $('#mdOk2').value){ toast('두 번 입력한 관리 열쇠가 다릅니다.', true); return fin(null); }
          var go = first
            ? SYLock.seal('syringe-owner-check', v).then(function(c){ return commit([{ path: OCHECK, b64: textB64(c + '\n') }], '관리 열쇠 확인값 (Syringe 글쓰기)'); })
            : SYLock.unseal(check, v);
          toast('관리 열쇠 확인 중…');
          go.then(function(){
            OWNER = v; if (rem) try { localStorage.setItem(OKEY, v); } catch(e){}
            fin(v);
          }, function(e){ toast(e && e.bad ? '관리 열쇠가 맞지 않습니다.' : '관리 열쇠 확인 실패: ' + ((e && e.message) || e), true); fin(null); });
        });
        $('#mdNo').addEventListener('click', no);
      }).catch(function(e){ toast('관리 열쇠 확인 실패: ' + ((e && e.message) || e), true); done(null); });
    });
  }
  function ownerKey(why){ return OWNER ? Promise.resolve(OWNER) : askOwner(why); }
  /* 글 파일 읽기 : 잠긴 임시저장(sealed)이면 관리 열쇠로 풀기 · 열쇠가 없으면 제목 대신 (잠긴 글) */
  function sealedStub(meta){ return { meta: { title: '(잠긴 글)', date: meta.date, draft: !!meta.draft, sealed: true }, body: '', sealed: true }; }
  function readMd(t){
    var md = parseMd(t);
    if (!md.meta.sealed) return Promise.resolve(md);
    if (!OWNER) return Promise.resolve(sealedStub(md.meta));
    return SYLock.unseal(md.meta.sealed, OWNER).then(function(t2){ var x = parseMd(t2); x.wasSealed = true; return x; }, function(){ return sealedStub(md.meta); });
  }
  function whenText(v){
    var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?/); if (!m) return String(v || '');
    var wd = '일월화수목금토'.charAt(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay());
    return (+m[2]) + '월 ' + (+m[3]) + '일 (' + wd + ') ' + (m[4] ? m[4] + ':' + m[5] : '00:00');
  }
  function shortWhen(v){ var m = String(v || '').match(/^\d{4}-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?/); return m ? (+m[1]) + '.' + (+m[2]) + ' ' + (m[3] || '00:00') : ''; }
  /* posts.json 에 아직 없는 글 (임시저장 · 예약 · 방금 올린 글) 의 주소도 겹치지 않게 기억 */
  var EXTRA = null;   /* 파일 이름 → { url, aliases } */
  function mergeExtra(){ if (!EXTRA) return; Object.keys(EXTRA).forEach(function(f){ if (!URLS[f] && EXTRA[f].url) URLS[f] = EXTRA[f]; }); }
  function scanUnbuilt(built){
    /* built : posts.json 배열 → [{ slug, meta }] (아직 목록에 없는 글 파일을 직접 읽기) */
    var have = {}; (built || []).forEach(function(p){ have[p.file || p.slug] = 1; });
    return list('posts').then(function(fs){
      var todo = (fs || []).filter(function(f){ return /\.md$/.test(f.name) && !have[f.name.replace(/\.md$/, '')]; }), out = [];
      return todo.reduce(function(pr, f){
        return pr.then(function(){
          var slug = f.name.replace(/\.md$/, '');
          return raw('posts/' + slug + '.md').then(readMd).then(function(md){ out.push({ slug: slug, meta: md.meta }); }).catch(function(){ out.push({ slug: slug, meta: {} }); });
        });
      }, Promise.resolve()).then(function(){
        EXTRA = {}; out.forEach(function(x){ EXTRA[x.slug] = { url: normUrl(x.meta.url), aliases: (x.meta.aliases || []).map(normUrl) }; }); mergeExtra();
        return out;
      });
    });
  }
  function loadSettings(){ return raw('settings.json').then(function(t){ SETTINGS = JSON.parse(t) || {}; }).catch(function(){ SETTINGS = SETTINGS || {}; }); }
  function categories(){
    var c = (SETTINGS.categories || []).map(function(x){ return x.name; });
    POSTS.forEach(function(p){ if (p.category && c.indexOf(p.category) < 0) c.push(p.category); });
    return c;
  }
  /* ════════ 글 주소 ════════ */
  var URLS = {}, ROOTNAMES = null;   /* URLS : 파일 이름 → { url, aliases } (posts.json 기준) */
  var RESERVED = ['index', '404', 'admin', 'assets', 'posts', 'profiles', 'tools', 'vault', 'prompt', 'api', 'p', 'c', 'notice', 'records', 'readme', 'cname', 'settings', 'jsconfig', 'favicon', 'robots', 'sitemap', 'github'];
  function normUrl(v){ return String(v == null ? '' : v).trim().toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-{2,}/g, '-').replace(/^-+|-+$/g, ''); }
  function setUrls(arr){ URLS = {}; (arr || []).forEach(function(p){ var f = p.file || p.slug; URLS[f] = { url: p.file ? p.slug : '', aliases: p.aliases || [] }; }); mergeExtra(); }
  function loadRootNames(){ if (ROOTNAMES) return Promise.resolve(); return list('').then(function(fs){ ROOTNAMES = (fs || []).map(function(f){ return f.name.toLowerCase().replace(/\.[^.]+$/, ''); }); }).catch(function(){ ROOTNAMES = []; }); }
  function isReserved(u){ return RESERVED.indexOf(u) >= 0 || (ROOTNAMES || []).indexOf(u) >= 0; }
  function urlOwner(u, self){ for (var f in URLS){ if (f === self) continue; var x = URLS[f]; if (x.url === u || f === u || (x.aliases || []).indexOf(u) >= 0) return f; } return null; }
  function nextNum(){ var mx = 0; Object.keys(URLS).forEach(function(f){ [URLS[f].url].concat(URLS[f].aliases || []).forEach(function(u){ if (/^\d+$/.test(u || '')) mx = Math.max(mx, +u); }); }); var n = mx + 1; while (urlOwner(String(n)) || isReserved(String(n))) n++; return n; }
  function urlCheck(u, self){ if (!u) return ''; if (isReserved(u)) return '「' + u + '」 는 사이트가 쓰는 이름이라 못 써요.'; var o = urlOwner(u, self); if (o) return '다른 글이 이미 쓰는 주소예요.'; return ''; }
  function shortLink(u){ return location.origin + location.pathname.replace(/[^\/]*$/, '') + u; }

  function loadList(){
    show('vList'); lastHash = location.hash;
    var rows = $('#lsRows'); rows.innerHTML = '<li class="ad-empty">불러오는 중…</li>';
    Promise.all([list('posts'), raw('posts/posts.json').then(JSON.parse).catch(function(){ return []; }), loadSettings()]).then(function(r){
      var files = (r[0] || []).filter(function(f){ return /\.md$/.test(f.name); }), built = {};
      (r[1] || []).forEach(function(p){ built[p.file || p.slug] = p; }); setUrls(r[1]);
      POSTS = files.map(function(f){
        var slug = f.name.replace(/\.md$/, ''), b = built[slug];
        return b ? { slug: slug, url: b.file ? b.slug : '', title: b.title, date: b.date, category: b.category, notice: b.notice, song: !!b.song, locked: !!b.locked, draft: false } : { slug: slug, title: null, date: slug.slice(0, 10), pending: true };
      });
      renderList();
      /* 아직 목록에 없는 글 (임시저장 · 방금 올린 글) 은 파일을 직접 읽어서 제목 채우기 */
      var todo = POSTS.filter(function(p){ return p.pending; });
      return todo.reduce(function(pr, p){
        return pr.then(function(){
          return raw('posts/' + p.slug + '.md').then(readMd).then(function(md){
            var x = md.meta; p.title = x.title || '(제목 없음)'; p.date = dateStr(x.date) || p.date; p.category = x.notice ? '' : (x.category || ''); p.notice = !!x.notice; p.draft = !!x.draft; p.song = !!x.song; p.sealed = !!x.sealed; p.locked = !!x.lock; p.url = normUrl(x.url); p.pending = false; p.sched = isSched(x); p.fresh = !x.draft && !p.sched;
            EXTRA = EXTRA || {}; EXTRA[p.slug] = { url: p.url, aliases: (x.aliases || []).map(normUrl) }; mergeExtra();
          }).catch(function(){ p.title = p.slug; p.pending = false; });
        });
      }, Promise.resolve()).then(renderList);
    }).catch(function(e){
      rows.innerHTML = '<li class="ad-empty">목록을 못 불러왔어요: ' + esc(e.message || e) + (e.status === 401 ? '<br>토큰이 만료됐을 수 있어요. 오른쪽 위 연결 해제 → 다시 연결해 주세요.' : '') + '</li>';
    });
  }
  function renderList(){
    var q = ($('#lsQ').value || '').trim().toLowerCase();
    var cats = categories();
    $('#lsCats').innerHTML = ['', 'NOTICE'].concat(cats).map(function(c){
      return '<button type="button" data-c="' + esc(c) + '"' + (c === catFilter ? ' class="on"' : '') + '>' + (c ? esc(c) : '전체') + '</button>';
    }).join('');
    var arr = POSTS.slice().sort(function(a, b){ return String(b.date).localeCompare(String(a.date)); }).filter(function(p){
      if (catFilter === 'NOTICE' && !p.notice) return false;
      if (catFilter && catFilter !== 'NOTICE' && (p.notice || p.category !== catFilter)) return false;
      return !q || String(p.title || '').toLowerCase().indexOf(q) >= 0;
    });
    $('#lsCnt').textContent = POSTS.length;
    $('#lsRows').innerHTML = arr.length ? arr.map(function(p){
      return '<li><a class="r-main" href="#edit/' + encodeURIComponent(p.slug) + '">' +
        '<span class="r-cat">' + esc(p.notice ? 'NOTICE' : (p.category || '미분류')) + '</span>' +
        '<b>' + (p.title == null ? '<em class="r-load">불러오는 중…</em>' : esc(p.title)) + '</b>' +
        (p.url ? '<i class="r-tag url">/' + esc(p.url) + '</i>' : '') + (p.song ? '<i class="r-tag song">♪</i>' : '') + (p.locked ? '<i class="r-tag url">비밀글</i>' : '') + (p.sealed ? '<i class="r-tag url">잠김</i>' : '') + (p.draft ? '<i class="r-tag draft">임시저장</i>' : '') + (p.sched ? '<i class="r-tag sched" title="' + esc(whenText(p.date)) + ' 이후 자동 공개">예약 · ' + esc(shortWhen(p.date)) + '</i>' : '') + (p.fresh ? '<i class="r-tag fresh">반영 중</i>' : '') +
        '<time>' + esc(String(p.date || '').slice(0, 10)) + '</time></a>' +
        '<span class="r-act"><a href="./?p=' + encodeURIComponent(p.url || p.slug) + '" target="_blank" rel="noopener" title="사이트에서 보기">보기</a><button type="button" data-del="' + esc(p.slug) + '">삭제</button></span></li>';
    }).join('') : '<li class="ad-empty">' + (POSTS.length ? '찾는 글이 없어요.' : '아직 글이 없어요. 오른쪽 위 ＋ 새 글!') + '</li>';
  }
  $('#lsQ').addEventListener('input', renderList);
  $('#lsCats').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; catFilter = b.getAttribute('data-c'); renderList(); });
  $('#lsRows').addEventListener('click', function(e){
    var b = e.target.closest('[data-del]'); if (!b) return;
    var slug = b.getAttribute('data-del'), p = POSTS.filter(function(x){ return x.slug === slug; })[0];
    if (!confirm('「' + ((p && p.title) || slug) + '」 글을 지울까요?\n(첨부한 사진·파일은 저장소에 남아요)')) return;
    b.disabled = true;
    commit([{ path: 'posts/' + slug + '.md', del: true }], '글 삭제: ' + ((p && p.title) || slug) + ' (Syringe 글쓰기)').then(function(){
      POSTS = POSTS.filter(function(x){ return x.slug !== slug; }); renderList(); toast('지웠어요. 1~2분 뒤 사이트에서도 사라져요.');
    }).catch(function(e){ b.disabled = false; toast('삭제 실패: ' + (e.message || e), true); });
  });

  /* ════════ 글쓰기 ════════ */
  var ED = $('#edBody'), HT = $('#edHtml'), TITLE = $('#edTitle'), CAT = $('#edCat');
  var cur = null, dirty = false, pend = {}, upN = 0, taken = null, mode = 'wys';
  function schedPaint(){
    var b = $('#edSched'); if (!b) return;
    var on = !!(cur && cur.path && isSched(cur.meta));
    b.hidden = !on; if (on){ b.textContent = '예약됨 · ' + whenText(dateStr(cur.meta.date)); b.title = '이 시각 이후 자동으로 공개됩니다 (최대 30분가량 늦을 수 있음)'; }
  }
  function setDirty(v){ schedPaint(); dirty = v; var db = $('#edDraft'); if (db) db.textContent = (cur && cur.path && cur.meta && !cur.meta.draft) ? '수정 저장' : '임시저장'; $('#edState').textContent = v ? '저장 안 됨' : (cur && cur.path ? '저장됨' : ''); $('#edState').className = 'ad-state' + (v ? ' dirty' : ''); }
  function nowStamp(){ var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()); }
  function nowDate(){ var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function autoGrow(){ TITLE.style.height = 'auto'; TITLE.style.height = TITLE.scrollHeight + 'px'; }

  /* 마크다운으로 쓴 예전 글을 편집기용 HTML 로 (간단 변환) */
  function mdToHtml(md){
    var out = [], para = [];
    function inline(s){
      s = esc(s);
      s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1">');
      s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
      s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*\\])\*([^*]+)\*/g, '$1<i>$2</i>').replace(/~~([^~]+)~~/g, '<s>$1</s>').replace(/\\\*/g, '*');
      return s.replace(/&lt;(\/?(?:b|i|u|s|br|span|small|strong|em)[^&]*)&gt;/g, '<$1>');
    }
    function flush(){ if (para.length){ out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; } }
    String(md || '').replace(/\r\n/g, '\n').split('\n').forEach(function(l){
      var h = l.match(/^(#{1,4})\s+(.*)$/);
      if (/^\s*$/.test(l)){ flush(); }
      else if (/^\s*</.test(l)){ flush(); out.push(l); }
      else if (h){ flush(); var lv = Math.min(4, h[1].length + 1); out.push('<h' + lv + '>' + inline(h[2]) + '</h' + lv + '>'); }
      else if (/^\s*(---|\*\*\*)\s*$/.test(l)){ flush(); out.push('<hr>'); }
      else if (/^>\s?/.test(l)){ flush(); out.push('<blockquote><p>' + inline(l.replace(/^>\s?/, '')) + '</p></blockquote>'); }
      else para.push(l);
    });
    flush(); return out.join('\n');
  }

  function openEditor(slug){
    show('vEdit'); lastHash = location.hash;
    pend = {}; taken = null; thumbSel = null; dwInit = false; $('#dw').hidden = true; IB.hidden = true; setMode('wys');
    cur = { slug: slug, path: slug ? 'posts/' + slug + '.md' : null, meta: {}, lockState: null };
    ED.innerHTML = '<p><br></p>'; TITLE.value = ''; autoGrow(); musicFrom({}); $('#edState').textContent = slug ? '불러오는 중…' : '';
    var cats = function(){ CAT.innerHTML = '<option value="">카테고리</option>' + categories().map(function(c){ return '<option>' + esc(c) + '</option>'; }).join(''); };
    var ready = Promise.all([(SETTINGS.categories ? Promise.resolve() : loadSettings()), loadRootNames(), raw('posts/posts.json').then(JSON.parse).then(function(a){ setUrls(a); return EXTRA ? null : scanUnbuilt(a).catch(function(){}); }).catch(function(){})]).then(cats);
    if (!slug){
      ready.then(function(){
        var bk = backup.get('new');
        if (bk && confirm('저장 안 한 새 글이 남아 있어요. 이어서 쓸까요?')) fill(bk.meta, bk.html, true); else { backup.del('new'); setDirty(false); }
        TITLE.focus();
      });
      return;
    }
    var built0;
    Promise.all([ready, raw(cur.path), raw('posts/posts.json').then(JSON.parse).catch(function(){ return []; })]).then(function(r){
      built0 = r[2];
      return openSealed(r[1]);
    }).then(function(md){
      var built = (built0 || []).filter(function(p){ return (p.file || p.slug) === slug; })[0];
      /* 파일에 주소가 아직 안 적혀 있어도 (배포가 방금 번호를 붙인 경우) 지금 쓰는 주소를 이어받기 */
      if (!md.meta.url && built && built.file) md.meta.url = built.slug;
      var html = md.meta.format === 'html' ? md.body : (built && built.html) || mdToHtml(md.body);
      cur.meta = md.meta;
      return unlockBody(html).then(function(html){
        var bk = backup.get(slug);
        if (bk && confirm('이 글에 저장 안 한 수정 내용이 남아 있어요. 이어서 쓸까요?')) fill(bk.meta, bk.html, true);
        else { backup.del(slug); fill(md.meta, html, false); }
        showLocked();
      });
    }).catch(function(e){ toast(e && e.cancel ? '잠긴 글이라 열지 않았어요.' : '글을 못 불러왔어요: ' + ((e && e.message) || e), true); location.hash = '#list'; });
  }
  /* 잠긴 임시저장 · 예약 글 : 관리 열쇠로 풀어서 편집기에 */
  function openSealed(t){
    var md = parseMd(t);
    if (!md.meta.sealed) return Promise.resolve(md);
    return ownerKey('잠긴 임시저장 글입니다. 관리 열쇠를 입력하면 열립니다.').then(function(k){
      if (!k) return Promise.reject({ cancel: true });
      return SYLock.unseal(md.meta.sealed, k).then(function(t2){ return parseMd(t2); }, function(e){
        if (e && e.bad){ OWNER = null; try { localStorage.removeItem(OKEY); } catch(x){} }
        throw e;
      });
    });
  }
  /* 비밀글 본문 : 관리 열쇠 → 안 되면 글 비밀번호를 물어서 풀기 */
  function unlockBody(html){
    var lk = SYLock.lockOf(html);
    if (!lk){ cur.lockState = null; return Promise.resolve(html); }
    function done(r){ cur.lockState = { raw: r.raw, lock: r.lock }; return r.html; }
    function askPw(){
      return new Promise(function(ok, bad){
        var settled = false;
        function no(){ if (settled) return; settled = true; $('#mdNo').removeEventListener('click', no); bad({ cancel: true }); }
        modal('비밀글 열기', '<p class="dw-note" style="text-align:left;margin:0 0 12px">비밀글입니다. 글 비밀번호를 입력하면 편집할 수 있습니다.</p><label class="ad-f"><span>글 비밀번호</span><input type="password" id="mdLk" autocomplete="off"></label>', function(){
          settled = true; $('#mdNo').removeEventListener('click', no);
          SYLock.open(lk, $('#mdLk').value).then(function(r){ ok(done(r)); }, function(e){ toast(e && e.bad ? '비밀번호가 맞지 않습니다.' : ((e && e.message) || e), true); askPw().then(ok, bad); });
        });
        $('#mdNo').addEventListener('click', no);
      });
    }
    if (OWNER && lk.ko) return SYLock.open(lk, OWNER, true).then(done, askPw);
    return askPw();
  }
  /* 잠긴 사진 · 첨부를 편집기에서 보이게 (암호문 .bin → 풀어서 임시 주소) */
  function showLocked(){
    if (!cur || !cur.lockState) return;
    var rawK = cur.lockState.raw;
    $$('[data-sylock-src],[data-sylock-href]', ED).forEach(function(x){
      var path = x.getAttribute('data-sylock-src') || x.getAttribute('data-sylock-href');
      rawBin(path).then(function(b){ return SYLock.decFile(rawK, new Uint8Array(b)); }).then(function(p){
        var u = URL.createObjectURL(new Blob([p], { type: x.tagName === 'IMG' ? (x.getAttribute('data-type') || 'image/png') : 'application/octet-stream' }));
        x.setAttribute(x.tagName === 'IMG' ? 'src' : 'href', u);
      }).catch(function(){});
    });
  }
  function fill(meta, html, isDirty){
    cur.meta = Object.assign({}, cur.meta, meta);
    TITLE.value = meta.title || ''; autoGrow();
    if (meta.category && !$$('option', CAT).some(function(o){ return o.value === meta.category; })) CAT.insertAdjacentHTML('beforeend', '<option>' + esc(meta.category) + '</option>');
    CAT.value = meta.category || '';
    ED.innerHTML = html && html.trim() ? html : '<p><br></p>';
    prepBody();
    musicFrom(meta);
    setDirty(!!isDirty);
  }
  function prepBody(){
    $$('a.pb-attach', ED).forEach(function(a){ a.setAttribute('contenteditable', 'false'); });
    $$('.sy-cbox', ED).forEach(function(b){ b.setAttribute('contenteditable', 'false'); });
    $$('img', ED).forEach(function(im){ im.setAttribute('draggable', 'false'); });
  }

  /* 브라우저 임시 보관 (창이 닫혀도 안 날아가게) */
  var backup = {
    k: function(id){ return 'sy-admin-bk:' + id; },
    get: function(id){ try { return JSON.parse(localStorage.getItem(this.k(id))); } catch(e){ return null; } },
    set: function(id, v){ try { localStorage.setItem(this.k(id), JSON.stringify(v)); } catch(e){} },
    del: function(id){ try { localStorage.removeItem(this.k(id)); } catch(e){} }
  };
  var bkT;
  function touch(){
    setDirty(true); clearTimeout(bkT);
    bkT = setTimeout(function(){
      if (!cur) return;
      var hasPending = $$('[data-up]', ED).length;
      backup.set(cur.slug || 'new', { meta: collectMeta(true), html: hasPending ? stripPending(bodyHtml()) : bodyHtml(), at: Date.now() });
    }, 800);
  }
  function stripPending(h){ var t = D.createElement('div'); t.innerHTML = h; $$('[data-up]', t).forEach(function(x){ var p = x.closest('p') || x; p.remove(); }); return t.innerHTML; }
  TITLE.addEventListener('input', function(){ autoGrow(); touch(); });
  TITLE.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); ED.focus(); } });
  CAT.addEventListener('change', touch);
  ED.addEventListener('input', touch);

  /* ── 편집 모드 (기본 / HTML) ── */
  function setMode(m){
    if (m === mode){ $('#tbMode').value = m; return; }
    if (m === 'html'){ HT.value = prettyHtml(ED.innerHTML); HT.hidden = false; ED.hidden = true; }
    else { ED.innerHTML = HT.value || '<p><br></p>'; prepBody(); HT.hidden = true; ED.hidden = false; }
    mode = m; $('#tbMode').value = m; D.body.classList.toggle('ad-htmlmode', m === 'html');
  }
  function prettyHtml(h){ return h.replace(/(<\/(p|h2|h3|h4|blockquote|ul|ol|table|details|div|figure)>)\s*/g, '$1\n').replace(/<hr>\s*/g, '<hr>\n').trim(); }
  $('#tbMode').addEventListener('change', function(){ setMode(this.value); });
  HT.addEventListener('input', touch);
  function bodyHtml(){ return mode === 'html' ? HT.value : ED.innerHTML; }

  /* ── 툴바 ── */
  var savedRange = null;
  function saveSel(){ var s = getSelection(); if (s.rangeCount && ED.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange(); }
  function restoreSel(){ ED.focus(); if (savedRange){ var s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); } }
  D.addEventListener('selectionchange', function(){ if (mode === 'wys') saveSel(); syncTb(); });
  function exec(c, v){ restoreSel(); try { D.execCommand('styleWithCSS', false, c === 'foreColor' || c === 'hiliteColor' || c === 'backColor'); } catch(e){} D.execCommand(c, false, v == null ? null : v); touch(); saveSel(); syncTb(); }
  function insertHTML(h){ restoreSel(); D.execCommand('insertHTML', false, h); prepBody(); touch(); saveSel(); }
  /* 사진 · 파일 · 표 같은 덩어리는 직접 끼워 넣기 (브라우저 기본 기능은 문단이 꼬여서) */
  function curBlock(){ var s = getSelection(), n = s.rangeCount ? s.anchorNode : null; if (!n || !ED.contains(n) || n === ED) return n === ED ? ED.childNodes[s.anchorOffset] || ED.lastChild : null; while (n && n.parentNode !== ED) n = n.parentNode; return n; }
  function isEmptyBlock(n){ return n && n.nodeType === 1 && /^(P|DIV|H2|H3|H4)$/.test(n.tagName) && !n.textContent.replace(/\u00a0/g, '').trim() && !n.querySelector('img,a,hr,table,iframe,video,audio'); }
  function insertBlocks(h){
    restoreSel();
    var t = D.createElement('div'); t.innerHTML = h; var nodes = Array.prototype.slice.call(t.childNodes); if (!nodes.length) return;
    var blk = curBlock();
    if (isEmptyBlock(blk)){ nodes.forEach(function(n){ ED.insertBefore(n, blk); }); blk.remove(); }
    else if (blk){ var nx = blk.nextSibling; nodes.forEach(function(n){ ED.insertBefore(n, nx); }); }
    else nodes.forEach(function(n){ ED.appendChild(n); });
    var last = nodes[nodes.length - 1], after = last.nextSibling, p;
    if (isEmptyBlock(after) && after.tagName === 'P') p = after; else { p = D.createElement('p'); p.innerHTML = '<br>'; ED.insertBefore(p, after); }
    var r = D.createRange(); r.setStart(p, 0); r.collapse(true); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); ED.focus();
    prepBody(); touch(); saveSel();
  }
  function syncTb(){
    if (mode !== 'wys' || !ED.contains((getSelection() || {}).anchorNode)) return;
    $$('#tb [data-cmd]').forEach(function(b){ var c = b.getAttribute('data-cmd'); if (/undo|redo|List/.test(c)) return; try { b.classList.toggle('on', D.queryCommandState(c)); } catch(e){} });
    var n = getSelection().anchorNode; n = n && (n.nodeType === 1 ? n : n.parentNode);
    var blk = n && n.closest && n.closest('h2,h3,h4,p,li,blockquote');
    var v = blk ? (blk.tagName === 'P' && blk.classList.contains('small') ? 'small' : /^H[234]$/.test(blk.tagName) ? blk.tagName.toLowerCase() : 'p') : 'p';
    $('#tb [data-act="block"]').value = v;
  }
  var tb = $('#tb');
  tb.addEventListener('mousedown', function(e){ if (e.target.closest('button')) e.preventDefault(); });
  tb.addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    if (mode === 'html' && !b.matches('[data-act="music"]')){ toast('HTML 모드에선 직접 고쳐요. 기본모드로 바꾸면 버튼을 쓸 수 있어요.'); return; }
    var c = b.getAttribute('data-cmd'); if (c){ exec(c); return; }
    var a = b.getAttribute('data-act');
    if (a === 'image'){ saveSel(); $('#fImg').click(); }
    else if (a === 'file'){ saveSel(); $('#fAny').click(); }
    else if (a === 'music'){ $('#mu').hidden = false; $('#mu').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    else if (a === 'quote'){ var inQ = (function(){ var n = getSelection().anchorNode; n = n && (n.nodeType === 1 ? n : n.parentNode); return n && n.closest && n.closest('blockquote'); })(); exec('formatBlock', inQ ? '<p>' : '<blockquote>'); }
    else if (a === 'hr'){ insertBlocks('<hr>'); }
    else if (a === 'table'){ askTable(); }
    else if (a === 'link'){ askLink(); }
    else if (a === 'color' || a === 'bg'){ openSwatch(b, a); }
    else if (a === 'more'){ togglePop($('#popMore'), b); }
  });
  $('#tb [data-act="block"]').addEventListener('change', function(){
    var v = this.value;
    if (v === 'small'){ exec('formatBlock', '<p>'); var n = getSelection().anchorNode; n = n && (n.nodeType === 1 ? n : n.parentNode); var p = n && n.closest('p'); if (p && ED.contains(p)) p.className = 'small'; touch(); }
    else { exec('formatBlock', '<' + v + '>'); var n2 = getSelection().anchorNode; n2 = n2 && (n2.nodeType === 1 ? n2 : n2.parentNode); var p2 = n2 && n2.closest('p'); if (p2) p2.classList.remove('small'); }
  });
  ED.addEventListener('keydown', function(e){
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's'){ e.preventDefault(); save(true); }
  });
  D.addEventListener('keydown', function(e){ if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && D.body.getAttribute('data-view') === 'vEdit'){ e.preventDefault(); save(true); } });

  /* 팝업 */
  function togglePop(pop, btn){
    var open = pop.hidden; closePops(); if (!open) return;
    var r = btn.getBoundingClientRect(); pop.style.left = Math.max(8, Math.min(innerWidth - 220, r.left)) + 'px'; pop.style.top = (r.bottom + 6) + 'px'; pop.hidden = false;
  }
  function closePops(){ $$('.ad-pop').forEach(function(p){ p.hidden = true; }); }
  D.addEventListener('mousedown', function(e){ if (!e.target.closest('.ad-pop') && !e.target.closest('#tb')) closePops(); });
  var COLORS = ['', '#14324A', '#5E7387', '#9AB0C2', '#0D5A96', '#1E8FD6', '#2FA4DE', '#3FD0AC', '#E84E6A', '#F08A3C', '#E9B23B', '#8B6BD8', '#ffffff'];
  var BGS = ['', '#EAF6FD', '#DDF7EF', '#FFF3D6', '#FDE7EC', '#EFEAFE', '#F1F4F7', '#CDE9F7', '#14324A'];
  var swKind = 'color';
  function openSwatch(btn, kind){
    swKind = kind; var p = $('#popColor');
    p.innerHTML = (kind === 'color' ? COLORS : BGS).map(function(c){ return '<button type="button" data-c="' + c + '" title="' + (c || '기본') + '"' + (c ? ' style="background:' + c + '"' : ' class="none"') + '></button>'; }).join('');
    var last = localStorage.getItem('sy-pick-' + kind) || (kind === 'color' ? '#1E8FD6' : '#EAF6FD');
    p.innerHTML += '<div class="sw-custom"><input type="color" id="swPick" value="' + last + '"><input id="swHex" value="' + last + '" maxlength="7" spellcheck="false"><button type="button" class="sw-ok" id="swOk">적용</button></div>';
    togglePop(p, btn);
  }
  function applyColor(c){
    if (swKind === 'color'){ exec('foreColor', c || '#26394B'); if (!c) cleanColor('color'); $('#tbFg').style.background = c || ''; }
    else { exec('hiliteColor', c || 'transparent'); if (!c) cleanColor('background-color'); $('#tbBg').style.background = c || ''; }
    if (c) localStorage.setItem('sy-pick-' + swKind, c);
  }
  $('#popColor').addEventListener('input', function(e){
    if (e.target.id === 'swPick') $('#swHex').value = e.target.value;
    else if (e.target.id === 'swHex' && /^#[0-9a-f]{6}$/i.test(e.target.value)) $('#swPick').value = e.target.value;
  });
  $('#popColor').addEventListener('keydown', function(e){ if (e.key === 'Enter' && e.target.id === 'swHex'){ e.preventDefault(); $('#swOk').click(); } });
  $('#popColor').addEventListener('mousedown', function(e){ if (!e.target.closest('input')) e.preventDefault(); });
  $('#popColor').addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'swOk'){ var h = $('#swHex').value.trim(); if (!/^#?[0-9a-f]{6}$/i.test(h)) h = $('#swPick').value; if (h[0] !== '#') h = '#' + h; applyColor(h); closePops(); return; }
    applyColor(b.getAttribute('data-c'));
    closePops();
  });
  function cleanColor(prop){ $$('span[style], font', ED).forEach(function(s){ if (s.style && s.style.getPropertyValue(prop) && /^(rgb\(38, 57, 75\)|transparent|rgba\(0, 0, 0, 0\))$/.test(s.style.getPropertyValue(prop))) s.style.removeProperty(prop); if (s.tagName === 'SPAN' && !s.getAttribute('style')) s.replaceWith.apply(s, Array.prototype.slice.call(s.childNodes)); }); }
  $('#popMore').addEventListener('mousedown', function(e){ e.preventDefault(); });
  $('#popMore').addEventListener('click', function(e){
    var a = (e.target.closest('button') || {}).getAttribute && e.target.closest('button').getAttribute('data-act'); closePops();
    if (a === 'fold') askFold();
    else if (a === 'htmlblock') askHtml();
    else if (a === 'copybox') askCopy();
    else if (a === 'clear') exec('removeFormat');
  });

  /* 입력창 */
  var mdCb = null;
  function modal(title, html, cb){ $('#mdT').textContent = title; $('#mdBody').innerHTML = html; mdCb = cb; $('#md').hidden = false; var f = $('#mdBody input, #mdBody textarea'); if (f) setTimeout(function(){ f.focus(); }, 30); }
  $('#mdNo').addEventListener('click', function(){ $('#md').hidden = true; });
  $('#mdOk').addEventListener('click', function(){ $('#md').hidden = true; if (mdCb) mdCb(); });
  $('#md').addEventListener('keydown', function(e){ if (e.key === 'Enter' && e.target.tagName === 'INPUT'){ e.preventDefault(); $('#mdOk').click(); } if (e.key === 'Escape') $('#mdNo').click(); });
  function askLink(){
    var sel = savedRange ? savedRange.toString() : '';
    modal('링크', '<label class="ad-f"><span>주소</span><input id="mdUrl" placeholder="https://"></label>' + (sel ? '' : '<label class="ad-f"><span>보일 글자</span><input id="mdTxt"></label>') + '<label class="ad-chk"><input type="checkbox" id="mdNew" checked><span>새 탭에서 열기</span></label>', function(){
      var u = $('#mdUrl').value.trim(); if (!u) return; if (!/^(https?:|mailto:|\/|\.|#|\?)/.test(u)) u = 'https://' + u;
      var nt = $('#mdNew').checked ? ' target="_blank" rel="noopener"' : '';
      if (sel){ exec('createLink', u); if (nt) $$('a[href="' + u.replace(/"/g, '\\"') + '"]', ED).forEach(function(a){ a.target = '_blank'; a.rel = 'noopener'; }); }
      else insertHTML('<a href="' + esc(u) + '"' + nt + '>' + esc(($('#mdTxt').value || u).trim()) + '</a>&nbsp;');
    });
  }
  function askFold(){
    modal('접은글', '<label class="ad-f"><span>접은글 제목 <small>· 비우면 \'더보기\'</small></span><input id="mdFold" placeholder="더보기"></label>', function(){
      var t = ($('#mdFold').value || '').trim() || '더보기';
      insertBlocks('<details><summary>' + esc(t) + '</summary><p>접힌 내용을 여기에 써요.</p></details>');
    });
  }
  /* 에디터 안 접은글 제목 바로 고치기 : 제목을 더블클릭 */
  ED.addEventListener('dblclick', function(e){
    var s = e.target.closest && e.target.closest('summary'); if (!s || !ED.contains(s)) return; e.preventDefault();
    modal('접은글 제목 바꾸기', '<label class="ad-f"><span>제목</span><input id="mdFold"></label>', function(){ var t = ($('#mdFold').value || '').trim(); if (t){ s.textContent = t; touch(); } });
    $('#mdFold').value = s.textContent;
  });
  function askTable(){
    modal('표', '<div class="ad-row2"><label class="ad-f"><span>줄</span><input id="mdR" type="number" value="3" min="1" max="30"></label><label class="ad-f"><span>칸</span><input id="mdC" type="number" value="3" min="1" max="10"></label></div>', function(){
      var r = Math.max(1, Math.min(30, +$('#mdR').value || 3)), c = Math.max(1, Math.min(10, +$('#mdC').value || 3)), h = '<table><tbody>';
      for (var i = 0; i < r; i++){ h += '<tr>'; for (var j = 0; j < c; j++) h += '<td><br></td>'; h += '</tr>'; }
      insertBlocks(h + '</tbody></table>');
    });
  }
  function askHtml(){
    modal('HTML 블록', '<label class="ad-f"><span>HTML 코드를 붙여넣어요 (iframe · 위젯 등)</span><textarea id="mdHtml" rows="8" spellcheck="false"></textarea></label>', function(){
      var h = $('#mdHtml').value.trim(); if (h) insertBlocks('<div class="html-block">' + h + '</div>');
    });
  }

  /* 복사 박스 : 글에서는 제목 + 내용 + COPY 버튼으로 보여요 (모양은 post-extras.js)
     에디터에서는 박스를 더블클릭하면 다시 고칠 수 있어요 */
  function attr(t){ return esc(t).replace(/"/g, '&quot;'); }
  var CBX_PH = '내용 입력 ...\n\n## [ 복사X 내용 ]\n추가 내용 입력 ...';
  function askCopy(box){
    var old = D.getElementById('cbxEd'); if (old) old.remove();
    var ov = D.createElement('div'); ov.className = 'ad-modal cbe'; ov.id = 'cbxEd';
    ov.innerHTML =
      '<div class="cbe-in" role="dialog" aria-label="복사 박스">' +
        '<div class="cbe-top"><b>' + (box ? '복사 박스 고치기' : '복사 박스') + '</b><button type="button" class="cbe-x" data-x aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
        '<div class="cbe-scroll">' +
          '<section class="cbe-card">' +
            '<label class="cbe-k" for="cbeT">제목</label>' +
            '<input id="cbeT" class="cbe-f" placeholder="비우면 제목줄 없이 나옵니다" maxlength="60" spellcheck="false">' +
            '<p class="cbe-help">제목은 박스 위에 작게 보이고, 복사되지 않습니다.</p>' +
            '<label class="cbe-k" for="cbeX">프롬프트</label>' +
            '<textarea id="cbeX" class="cbe-f cbe-x2" rows="9" spellcheck="false"></textarea>' +
            '<p class="cbe-help"><code>##</code> 로 시작하는 줄은 라벨로만 보이고 복사에서는 빠집니다. 줄바꿈은 그대로 유지됩니다.<br>' +
              '<code>==글자==</code> 는 포인트색으로 강조됩니다. 다른 색은 <code>==#2f5bea:글자==</code> 처럼 씁니다. 복사할 때는 <code>==</code> 표시만 빠지고 글자는 그대로 들어갑니다.<br>' +
              '<code>{{user}}</code> <code>{{char}}</code> 가 있으면 ⇄ 바꾸기와 단어 바꾸기 버튼이 자동으로 붙습니다.</p>' +
          '</section>' +
          '<section class="cbe-card">' +
            '<div class="cbe-k">미리보기</div>' +
            '<div class="cbe-seg" role="tablist"><button type="button" data-w="pc" class="on">PC</button><button type="button" data-w="m">폰 360</button></div>' +
            '<div class="cbe-stage"><div class="cbe-pv" id="cbePv"></div></div>' +
          '</section>' +
        '</div>' +
        '<div class="cbe-btns"><button type="button" class="ad-btn" data-x>취소</button><button type="button" class="ad-btn pri" id="cbeOk">' + (box ? '고치기' : '넣기') + '</button></div>' +
      '</div>';
    D.body.appendChild(ov);
    var T = $('#cbeT', ov), X = $('#cbeX', ov), PV = $('#cbePv', ov);
    X.placeholder = CBX_PH;
    if (box){ T.value = box.getAttribute('data-title') || ''; var pr = box.querySelector('pre'); X.value = pr ? pr.textContent : box.textContent; }
    function raw(){ return (X.value || '').replace(/\r\n?/g, '\n').replace(/^\n+|\s+$/g, ''); }
    function paint(){
      PV.innerHTML = '';
      var el = D.createElement('div'); el.className = 'sy-cbox';
      var t = T.value.trim(); if (t) el.setAttribute('data-title', t);
      var p = D.createElement('pre'); p.textContent = raw(); el.appendChild(p);
      PV.appendChild(el);
      if (window.SYCbox) window.SYCbox.build(el);
    }
    var pt; function later(){ clearTimeout(pt); pt = setTimeout(paint, 120); }
    T.addEventListener('input', later); X.addEventListener('input', later);
    $('.cbe-seg', ov).addEventListener('click', function(e){
      var b = e.target.closest('button'); if (!b) return;
      $$('.cbe-seg button', ov).forEach(function(x){ x.classList.toggle('on', x === b); });
      PV.classList.toggle('m', b.getAttribute('data-w') === 'm');
    });
    function close(){ ov.remove(); D.removeEventListener('keydown', onKey, true); }
    function onKey(e){ if (e.key === 'Escape'){ e.stopPropagation(); close(); } }
    D.addEventListener('keydown', onKey, true);
    ov.addEventListener('click', function(e){ if (e.target === ov || e.target.closest('[data-x]')) close(); });
    $('#cbeOk', ov).addEventListener('click', function(){
      var t = T.value.trim(), x = raw();
      if (!x){ toast('프롬프트 내용을 입력해 주세요.', true); X.focus(); return; }
      var h = '<div class="sy-cbox"' + (t ? ' data-title="' + attr(t) + '"' : '') + ' contenteditable="false"><pre>' + esc(x) + '</pre></div>';
      close();
      if (box && ED.contains(box)){ var tmp = D.createElement('div'); tmp.innerHTML = h; box.replaceWith(tmp.firstChild); prepBody(); touch(); }
      else insertBlocks(h);
    });
    paint();
    setTimeout(function(){ (box ? X : T).focus(); }, 30);
  }
  ED.addEventListener('dblclick', function(e){
    var b = e.target.closest && e.target.closest('.sy-cbox'); if (!b || !ED.contains(b)) return; e.preventDefault(); askCopy(b);
  });

  /* ── 붙여넣기 · 끌어다 놓기 ── */
  ED.addEventListener('paste', function(e){
    var cd = e.clipboardData; if (!cd) return;
    var files = Array.prototype.slice.call(cd.files || []);
    if (files.length){ e.preventDefault(); saveSel(); (window.SYImg ? SYImg.unique(files) : Promise.resolve(files)).then(function(fs){ addFiles(fs); }); return; }   /* 같은 사진 두 장 → 한 장 */
    var html = cd.getData('text/html');
    if (html){ e.preventDefault(); insertHTML(cleanPaste(html)); return; }
  });
  function cleanPaste(h){
    var t = D.createElement('div'); t.innerHTML = h;
    $$('script,style,meta,link,title,iframe,object', t).forEach(function(x){ x.remove(); });
    $$('*', t).forEach(function(el){
      Array.prototype.slice.call(el.attributes).forEach(function(at){
        var n = at.name;
        if (n === 'style'){ var keep = []; ['text-align', 'color', 'background-color', 'font-weight', 'font-style', 'text-decoration'].forEach(function(p){ var v = el.style.getPropertyValue(p); if (v && !(p === 'color' && /rgb\((0|33|34|51), ?(0|33|34|51), ?(0|33|34|51)\)/.test(v)) && !(p === 'background-color' && /(transparent|rgba\(0, 0, 0, 0\)|rgb\(255, 255, 255\))/.test(v))) keep.push(p + ':' + v); }); if (keep.length) el.setAttribute('style', keep.join(';')); else el.removeAttribute('style'); }
        else if (!/^(href|src|alt|colspan|rowspan|target)$/.test(n)) el.removeAttribute(n);
      });
    });
    $$('span:not([style]),font', t).forEach(function(s){ s.replaceWith.apply(s, Array.prototype.slice.call(s.childNodes)); });
    return t.innerHTML;
  }
  ED.addEventListener('dragover', function(e){ if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') >= 0){ e.preventDefault(); ED.classList.add('drop'); } });
  ED.addEventListener('dragleave', function(){ ED.classList.remove('drop'); });
  ED.addEventListener('drop', function(e){
    ED.classList.remove('drop');
    var files = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || []); if (!files.length) return;
    e.preventDefault();
    var r = D.caretRangeFromPoint ? D.caretRangeFromPoint(e.clientX, e.clientY) : null;
    if (r){ var s = getSelection(); s.removeAllRanges(); s.addRange(r); savedRange = r.cloneRange(); }
    addFiles(files);
  });
  $('#fImg').addEventListener('change', function(){ addFiles(Array.prototype.slice.call(this.files)); this.value = ''; });
  $('#fAny').addEventListener('change', function(){ addFiles(Array.prototype.slice.call(this.files), true); this.value = ''; });

  function cleanOne(f){ return window.SYImg && /^image\//.test(f.type) ? SYImg.clean(f) : Promise.resolve(f); }
  function newPending(f){ var id = 'u' + (++upN); pend[id] = { file: f, name: f.name, url: URL.createObjectURL(f) }; return id; }
  function size(n){ return n >= 1048576 ? (n / 1048576).toFixed(2) + 'MB' : n >= 1024 ? Math.round(n / 1024) + 'KB' : n + 'B'; }
  /* 사진은 넣기 전에 위치 · 기기 정보 등을 지워요 (img-clean.js) · '파일 첨부'로 넣은 건 원본 그대로 */
  function addFiles(files, asFile){
    if (mode === 'html'){ toast('기본모드에서 넣어 주세요.'); return; }
    if (!asFile && window.SYImg && files.some(function(f){ return /^image\//.test(f.type) && !f._syClean; })){
      Promise.all(files.map(function(f){ return /^image\//.test(f.type) ? SYImg.clean(f).then(function(c){ c._syClean = 1; return c; }) : f; }))
        .then(function(fs){ addFiles(fs, asFile); });
      return;
    }
    var h = '';
    files.forEach(function(f){
      var id = newPending(f);
      if (!asFile && /^image\//.test(f.type)) h += '<p><img src="' + pend[id].url + '" data-up="' + id + '" alt=""></p>';
      else h += '<p class="pb-filewrap"><a class="pb-attach" href="' + pend[id].url + '" data-up="' + id + '" data-size="' + size(f.size) + '" contenteditable="false">' + esc(f.name) + '</a></p>';
      if (f.size > 95 * 1048576) toast('「' + f.name + '」은 100MB 가 넘어서 깃허브에 못 올라가요.', true);
    });
    insertBlocks(h);
  }

  /* ── 사진 크기 · 정렬 ── */
  var selImg = null, IB = $('#imgBar');
  ED.addEventListener('click', function(e){
    var im = e.target.closest('img');
    $$('img.sel', ED).forEach(function(x){ x.classList.remove('sel'); });
    if (!im){ IB.hidden = true; selImg = null; return; }
    selImg = im; im.classList.add('sel'); placeBar();
  });
  function placeBar(){ if (!selImg) return; var r = selImg.getBoundingClientRect(), pr = $('#paper').getBoundingClientRect(); IB.hidden = false; IB.style.top = (r.top - pr.top + $('#paper').offsetTop - 44) + 'px'; IB.style.left = Math.max(0, r.left - pr.left + $('#paper').offsetLeft + r.width / 2 - IB.offsetWidth / 2) + 'px'; }
  window.addEventListener('resize', placeBar);
  IB.addEventListener('mousedown', function(e){ e.preventDefault(); });
  IB.addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b || !selImg) return;
    if (b.hasAttribute('data-del')){ var p = selImg.closest('p'); if (p && p.textContent.trim() === '' && p.querySelectorAll('img').length === 1) p.remove(); else selImg.remove(); selImg = null; IB.hidden = true; touch(); return; }
    if (b.hasAttribute('data-w')){ var w = b.getAttribute('data-w'); if (w) selImg.style.width = w + '%'; else selImg.style.removeProperty('width'); }
    if (b.hasAttribute('data-al')){ var al = b.getAttribute('data-al'); selImg.style.marginLeft = al === 'left' ? '0' : 'auto'; selImg.style.marginRight = al === 'right' ? '0' : 'auto'; if (al === 'center'){ selImg.style.removeProperty('margin-left'); selImg.style.removeProperty('margin-right'); } }
    if (!selImg.getAttribute('style')) selImg.removeAttribute('style');
    touch(); setTimeout(placeBar, 20);
  });

  /* ════════ ♪ 노래 ════════ */
  var mu = { song: '', cover: '' };   /* 경로 또는 'up:u3' (아직 안 올린 파일) */
  function srcOf(v){ if (!v) return ''; if (v.indexOf('up:') === 0){ var p = pend[v.slice(3)]; return p ? p.url : ''; } return v.replace(/^\//, ''); }
  function musicFrom(m){
    mu.song = m.song || ''; mu.cover = m.songCover || '';
    $('#muTitle').value = m.songTitle || ''; $('#muArtist').value = m.artist || ''; $('#muAlbum').value = m.album || ''; $('#muLyrics').value = m.lyrics || '';
    $('#muNoDl').checked = !!m.songNoDl;
    $('#mu').hidden = !(m.song || m.lyrics);
    musicPaint();
  }
  function musicPaint(){
    var s = srcOf(mu.song), c = srcOf(mu.cover), a = $('#muAudio');
    $('#muName').textContent = mu.song ? (mu.song.indexOf('up:') === 0 ? pend[mu.song.slice(3)].name + ' (저장할 때 올라가요)' : mu.song.split('/').pop()) : '아직 음원이 없어요';
    if (s){ if (a.getAttribute('src') !== s) a.src = s; a.hidden = false; } else { a.removeAttribute('src'); a.hidden = true; }
    var cv = $('#muCover'); cv.style.backgroundImage = c ? 'url("' + c + '")' : ''; cv.classList.toggle('has', !!c);
    $('.tb-music').classList.toggle('on', !!mu.song);
  }
  $('#muPick').addEventListener('click', function(){ $('#fSong').click(); });
  $('#muCover').addEventListener('click', function(){ $('#fCover').click(); });
  $('#fSong').addEventListener('change', function(){ var f = this.files[0]; this.value = ''; if (!f) return; mu.song = 'up:' + newPending(f); if (!$('#muTitle').value) $('#muTitle').value = f.name.replace(/\.[^.]+$/, ''); musicPaint(); touch(); });
  $('#fCover').addEventListener('change', function(){ var f = this.files[0]; this.value = ''; if (!f) return; cleanOne(f).then(function(f){ mu.cover = 'up:' + newPending(f); musicPaint(); touch(); }); });
  $('#muOff').addEventListener('click', function(){ if ((mu.song || $('#muLyrics').value) && !confirm('이 글에서 노래를 뺄까요? (음원 · 가사 칸이 비워져요)')) return; musicFrom({}); touch(); });
  ['#muTitle', '#muArtist', '#muAlbum', '#muLyrics'].forEach(function(s){ $(s).addEventListener('input', touch); });
  /* LRC 만들기 : 지금 재생 위치를 커서가 있는 줄 앞에 찍고 다음 줄로 */
  function lrcTime(t){ var m = Math.floor(t / 60), s = t - m * 60; return '[' + pad(m) + ':' + (s < 10 ? '0' : '') + s.toFixed(2) + ']'; }
  function stamp(){
    var ta = $('#muLyrics'), a = $('#muAudio'), v = ta.value, pos = ta.selectionStart;
    var ls = v.lastIndexOf('\n', pos - 1) + 1, le = v.indexOf('\n', pos); if (le < 0) le = v.length;
    var line = v.slice(ls, le).replace(/^(\[\d{1,2}:\d{1,2}(?:\.\d{1,3})?\])+/, '');
    var nl = lrcTime(a.currentTime || 0) + line;
    ta.value = v.slice(0, ls) + nl + v.slice(le);
    var next = ls + nl.length + 1; if (next > ta.value.length) next = ta.value.length;
    ta.focus(); ta.setSelectionRange(next, next); touch();
  }
  $('#muStamp').addEventListener('click', stamp);
  $('#muLyrics').addEventListener('keydown', function(e){ if (e.altKey && e.key === 'Enter'){ e.preventDefault(); stamp(); } });
  $('#muStrip').addEventListener('click', function(){ if (!confirm('가사 앞의 시간 표시를 전부 지울까요?')) return; $('#muLyrics').value = $('#muLyrics').value.replace(/^(\[\d{1,2}:\d{1,2}(?:\.\d{1,3})?\])+/gm, ''); touch(); });

  /* ════════ 발행 설정 ════════ */
  var thumbSel = null, dwInit = false;   /* thumbSel : null = 아직 안 건드림 / '' = 자동 / 경로 / 'up:id' */
  function openDrawer(){
    var m = cur.meta || {};
    if (!dwInit){ var d = dateStr(m.date) || nowDate(); $('#dwDate').value = d.replace(' ', 'T');
    $('#dwUrl').value = m.url || ''; $('#dwBase').textContent = location.host + '/'; urlHint();
    $('#dwNotice').checked = !!m.notice; $('#dwSum').value = m.summary || ''; $('#dwSub').value = m.sub || '';
    $('#dwStatus').value = m.status ? String(m.status).toUpperCase() : ''; $('#dwPrice').value = m.price != null ? m.price : '';
    $('#dwLock').checked = !!(m.lock || cur.lockState); $('#dwPw').value = ''; $('#dwBlur').checked = !!m.blur; lockHint(); }
    if (thumbSel === null || thumbSel === undefined) thumbSel = m.thumbnail || '';
    dwInit = true; paintThumbs(); schedHint(); $('#dw').hidden = false;
  }
  function schedHint(){
    var v = ($('#dwDate').value || '').replace('T', ' ').slice(0, 16), fut = !!v && v > kstNow(), el = $('#dwSched');
    el.hidden = !fut;
    if (fut) $('#dwSchedT').textContent = whenText(v) + ' 이후 자동 공개 · GitHub 예약 실행 특성상 몇 분~수십 분 늦을 수 있음';
    $('#dwGo').textContent = fut ? '예약하기' : '발행하기';
  }
  $('#dwDate').addEventListener('input', function(){ schedHint(); touch(); });
  /* 비밀글 · 썸네일 가리기 */
  function lockHint(){
    var on = $('#dwLock').checked;
    $('#dwPwBox').hidden = !on;
    $('#dwPw').placeholder = cur && cur.lockState ? '비워 두면 지금 비밀번호 유지' : '열람 비밀번호';
    $('#dwBlurBox').hidden = on;
  }
  $('#dwLock').addEventListener('change', function(){ lockHint(); touch(); if (this.checked && !(cur && cur.lockState)) $('#dwPw').focus(); });
  $('#dwBlur').addEventListener('change', touch);
  $('#dwNow').addEventListener('click', function(){ $('#dwDate').value = nowDate().replace(' ', 'T'); schedHint(); touch(); });
  function urlHint(){
    var el = $('#dwUrl'), u = normUrl(el.value), msg = $('#dwUrlMsg'), err = urlCheck(u, cur && cur.slug);
    el.placeholder = (cur && cur.meta && cur.meta.url) ? '' : '비우면 ' + nextNum() + ' (자동 번호)';
    msg.className = 'dw-urlmsg' + (err ? ' bad' : '');
    msg.textContent = err || ((u || (cur && cur.meta && cur.meta.url)) ? '공유 주소 : ' + location.host + '/' + (u || cur.meta.url) : '');
  }
  $('#dwUrl').addEventListener('input', function(){
    var v = this.value, n = v.toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '');
    if (n !== v){ var pos = this.selectionStart - (v.length - n.length); this.value = n; try { this.setSelectionRange(pos, pos); } catch(e){} }
    urlHint(); touch();
  });
  function paintThumbs(){
    var seen = {}, opts = [];
    $$('img', ED).forEach(function(im){ var v = im.getAttribute('data-up') ? 'up:' + im.getAttribute('data-up') : (im.getAttribute('src') || ''); if (v && !seen[v]){ seen[v] = 1; opts.push(v); } });
    if (mu.cover && !seen[mu.cover]){ seen[mu.cover] = 1; opts.push(mu.cover); }
    if (thumbSel && !seen[thumbSel]) opts.unshift(thumbSel);
    $('#dwThumbs').innerHTML = '<button type="button" data-t=""' + (!thumbSel ? ' class="on"' : '') + '><span>자동</span></button>' +
      opts.map(function(v){ return '<button type="button" data-t="' + esc(v) + '"' + (v === thumbSel ? ' class="on"' : '') + ' style="background-image:url(\'' + esc(srcOf(v)).replace(/'/g, '%27') + '\')"></button>'; }).join('') +
      '<button type="button" data-t="+" class="up"><span>＋ 올리기</span></button>';
  }
  $('#dwThumbs').addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return; var v = b.getAttribute('data-t');
    if (v === '+'){ $('#fThumb').click(); return; }
    thumbSel = v; paintThumbs(); touch();
  });
  $('#fThumb').addEventListener('change', function(){ var f = this.files[0]; this.value = ''; if (!f) return; cleanOne(f).then(function(f){ thumbSel = 'up:' + newPending(f); paintThumbs(); touch(); }); });
  $('#edPub').addEventListener('click', function(){ IB.hidden = true; $$('img.sel', ED).forEach(function(x){ x.classList.remove('sel'); }); selImg = null; openDrawer(); });
  $('#dwX').addEventListener('click', function(){ $('#dw').hidden = true; });
  $('#dw').addEventListener('click', function(e){ if (e.target === this) this.hidden = true; });
  $('#dwGo').addEventListener('click', function(){ save(false); });
  function published(){ return !!(cur && cur.path && cur.meta && !cur.meta.draft); }
  $('#edDraft').addEventListener('click', function(){ save(!published()); });

  /* ════════ 저장 ════════ */
  function collectMeta(forBackup){
    var m = Object.assign({}, cur.meta || {});
    m.title = TITLE.value.trim();
    m.category = CAT.value || '';
    if (dwInit){
      var dv = $('#dwDate').value; if (dv) m.date = dv.replace('T', ' ').slice(0, 16);
      m.notice = $('#dwNotice').checked; m.summary = $('#dwSum').value.trim(); m.sub = $('#dwSub').value.trim();
      m.status = $('#dwStatus').value; m.price = $('#dwPrice').value.replace(/[^0-9]/g, '');
      m.url = normUrl($('#dwUrl').value);
      m.lock = $('#dwLock').checked; m.blur = !m.lock && $('#dwBlur').checked;
    }
    if (thumbSel !== null && thumbSel !== undefined) m.thumbnail = thumbSel;
    m.song = mu.song; m.songCover = mu.cover; m.songTitle = $('#muTitle').value.trim(); m.artist = $('#muArtist').value.trim(); m.album = $('#muAlbum').value.trim(); m.lyrics = $('#muLyrics').value.replace(/\s+$/, '');
    m.songNoDl = $('#muNoDl').checked;
    if (!m.date) m.date = nowDate();
    m.format = 'html';
    return m;
  }
  var ORDER = ['title', 'url', 'date', 'category', 'notice', 'lock', 'blur', 'thumbnail', 'summary', 'sub', 'status', 'price', 'center', 'song', 'songTitle', 'songCover', 'artist', 'album', 'songNoDl', 'lyrics', 'aliases', 'draft', 'format'];
  function yamlOf(m){
    var keys = ORDER.concat(Object.keys(m).filter(function(k){ return ORDER.indexOf(k) < 0 && k !== 'body'; }));
    return keys.map(function(k){
      var v = m[k];
      if (v === undefined || v === null || v === '' || (v === false && k !== 'draft') || (Array.isArray(v) && !v.length)) return null;
      if (k === 'date') v = dateStr(v);
      if (typeof v === 'boolean') return k + ': ' + v;
      if (typeof v === 'number') return k + ': ' + v;
      if (k === 'price' && /^\d+$/.test(v)) return k + ': ' + v;
      if (typeof v === 'string') return k + ': ' + JSON.stringify(v);
      return k + ': ' + JSON.stringify(v);
    }).filter(Boolean).join('\n');
  }
  function safeName(n){
    n = String(n || 'file').normalize('NFC').replace(/\s+/g, '-').replace(/[#?%"'<>\\|*:]/g, '').replace(/-+/g, '-') || 'file';
    var dot = n.lastIndexOf('.'), base = dot > 0 ? n.slice(0, dot) : n, ext = dot > 0 ? n.slice(dot) : '', out = n, i = 2;
    while (taken[out.toLowerCase()]) out = base + '-' + (i++) + ext;
    taken[out.toLowerCase()] = 1; return out;
  }
  var busy = false;
  function save(asDraft, quiet){
    if (busy) return;
    if (mode === 'html') setMode('wys');
    var title = TITLE.value.trim();
    if (!title){ toast('제목을 써 주세요.', true); TITLE.focus(); return; }
    var meta = collectMeta(); meta.draft = !!asDraft;
    /* 주소 : 쓴 게 있으면 확인, 비어 있으면 발행할 때 다음 번호 */
    var selfFile = cur.slug || '', prevUrl = normUrl((cur.meta && cur.meta.url) || (URLS[selfFile] && URLS[selfFile].url) || '');
    meta.url = normUrl(meta.url);
    var uerr = urlCheck(meta.url, selfFile);
    if (uerr){ toast(uerr, true); if ($('#dw').hidden) openDrawer(); $('#dwUrl').focus(); return; }
    if (!meta.url && prevUrl) meta.url = prevUrl;
    if (!meta.url && !asDraft) meta.url = String(nextNum());
    var al = (meta.aliases || []).map(normUrl).filter(Boolean);
    if (prevUrl && prevUrl !== meta.url && al.indexOf(prevUrl) < 0) al.push(prevUrl);   /* 예전 주소도 계속 열리게 */
    meta.aliases = al.filter(function(a){ return a !== meta.url; });
    /* 비밀글 · 잠긴 임시저장 */
    var lockOn = !!meta.lock, newPw = dwInit ? $('#dwPw').value : '', willSeal = !!asDraft || isSched(meta);
    if (lockOn && !newPw && !cur.lockState){ toast('비밀글 비밀번호를 정해 주세요.', true); if ($('#dw').hidden) openDrawer(); $('#dwPw').focus(); return; }
    delete meta.sealed;
    busy = true; $$('#edDraft, #edPub, #dwGo').forEach(function(b){ b.disabled = true; }); $('#edState').textContent = '저장 중…'; $('#edState').className = 'ad-state busy';
    var okey = null, st = null, sealedOk = false, files = [], ids = [], path;
    (lockOn ? Promise.resolve() : unlockMedia()).then(function(){
      if (!willSeal && !lockOn) return;
      var need = willSeal || !cur.lockState;
      return (OWNER || !need ? Promise.resolve(OWNER) : askOwner(willSeal
        ? '임시저장 · 예약 글은 관리 열쇠로 잠가서 저장합니다 (공개 저장소에서 내용이 보이지 않게). 취소하면 잠그지 않고 저장합니다.'
        : '비밀글을 내가 다시 열 때 쓰는 관리 열쇠입니다. 취소하면 글 비밀번호로만 열립니다.')).then(function(k){ okey = k; });
    }).then(function(){
      if (lockOn) return SYLock.prep({ pw: newPw, owner: okey, keep: cur.lockState }).then(function(x){ st = x; });
    }).then(function(){
      var wrap = D.createElement('div'); wrap.innerHTML = ED.innerHTML;
      $$('img.sel', wrap).forEach(function(x){ x.classList.remove('sel'); if (!x.className) x.removeAttribute('class'); });
      $$('[contenteditable]', wrap).forEach(function(x){ x.removeAttribute('contenteditable'); });
      $$('[draggable]', wrap).forEach(function(x){ x.removeAttribute('draggable'); });
      $$('[data-size]', wrap).forEach(function(x){ x.removeAttribute('data-size'); });
      $$('[class=""],[style=""]', wrap).forEach(function(x){ if (x.getAttribute('class') === '') x.removeAttribute('class'); if (x.getAttribute('style') === '') x.removeAttribute('style'); });
      $$('#ad-caret', wrap).forEach(function(x){ x.remove(); });
      /* 잠긴 사진 · 첨부 : 편집기에서만 쓰던 임시 주소는 빼고 암호문 경로만 */
      $$('img[data-sylock-src]', wrap).forEach(function(x){ x.removeAttribute('src'); });
      $$('a[data-sylock-href]', wrap).forEach(function(x){ x.setAttribute('href', '#'); });
      /* 사용 중인 첨부 모으기 */
      var used = {};
      $$('[data-up]', wrap).forEach(function(x){ used[x.getAttribute('data-up')] = 1; });
      var metaUp = {};
      ['song', 'songCover', 'thumbnail'].forEach(function(k){ if (meta[k] && String(meta[k]).indexOf('up:') === 0){ used[meta[k].slice(3)] = 1; metaUp[meta[k].slice(3)] = 1; } });
      ids = Object.keys(used).filter(function(id){ return pend[id]; });
      var prep = taken ? Promise.resolve() : list('assets/uploads').then(function(fs){ taken = {}; (fs || []).forEach(function(f){ taken[f.name.toLowerCase()] = 1; }); });
      return prep.then(function(){
        return ids.reduce(function(p, id){
          return p.then(function(){
            var u = pend[id];
            /* 비밀글 본문 속 파일 → 글 열쇠로 암호화한 .bin (이름도 무작위) */
            if (lockOn && !metaUp[id]){
              if (!u.lockPath) u.lockPath = 'assets/uploads/locked/' + SYV.randId() + '.bin';
              return u.file.arrayBuffer().then(function(b){ return SYLock.encFile(st.raw, new Uint8Array(b)); }).then(function(c){ files.push({ path: u.lockPath, b64: u8b64(c) }); });
            }
            if (!u.path) u.path = 'assets/uploads/' + safeName(u.name);
            return fileB64(u.file).then(function(b){ files.push({ path: u.path, b64: b }); });
          });
        }, Promise.resolve());
      }).then(function(){
        function pth(id){ return pend[id] ? pend[id].path : ''; }
        $$('[data-up]', wrap).forEach(function(x){
          var id = x.getAttribute('data-up'), u = pend[id], img = x.tagName === 'IMG';
          if (lockOn && u && u.lockPath){ x.removeAttribute(img ? 'src' : 'href'); if (!img) x.setAttribute('href', '#'); x.setAttribute(img ? 'data-sylock-src' : 'data-sylock-href', u.lockPath); if (img && u.file.type) x.setAttribute('data-type', u.file.type); }
          else x.setAttribute(img ? 'src' : 'href', pth(id));
          x.removeAttribute('data-up');
        });
        ['song', 'songCover', 'thumbnail'].forEach(function(k){ if (meta[k] && String(meta[k]).indexOf('up:') === 0) meta[k] = pth(meta[k].slice(3)); });
        var html = wrap.innerHTML.replace(/(<p>(<br>)?<\/p>\s*)+$/, '').replace(/<p>(<br>)?<\/p>/g, '<p>&nbsp;</p>');
        return lockOn ? SYLock.sealHtml(st, html) : html;
      });
    }).then(function(html){
      path = cur.path || ('posts/' + nowStamp() + '.md');
      var md = '---\n' + yamlOf(meta) + '\n---\n' + html + '\n';
      if (!(willSeal && okey)) return md;
      /* 임시저장 · 예약 : 글 파일 전체를 관리 열쇠로 잠그기 (날짜 · 임시저장 여부만 밖에 남김 · 예약 시각 확인용) */
      return SYLock.seal(md, okey).then(function(sv){ sealedOk = true; return '---\n' + yamlOf({ date: meta.date, draft: meta.draft, sealed: sv, format: 'html' }) + '\n---\n'; });
    }).then(function(md){
      files.unshift({ path: path, b64: textB64(md) });
      return commit(files, (asDraft ? '임시저장: ' : '글 저장: ') + (sealedOk ? '(잠긴 글)' : lockOn ? '(비밀글)' : title) + ' (Syringe 글쓰기)');
    }).then(function(){
      /* 올린 파일은 편집기에서도 진짜 주소로 바꿔 두기 (다음 저장 때 또 올리지 않게) */
      ids.forEach(function(id){ $$('[data-up="' + id + '"]', ED).forEach(function(x){
        var u = pend[id], img = x.tagName === 'IMG';
        if (lockOn && u.lockPath) x.setAttribute(img ? 'data-sylock-src' : 'data-sylock-href', u.lockPath);
        else x.setAttribute(img ? 'src' : 'href', u.path);
        x.removeAttribute('data-up');
      }); });
      ['song', 'cover'].forEach(function(k){ if (mu[k].indexOf('up:') === 0 && pend[mu[k].slice(3)]) mu[k] = pend[mu[k].slice(3)].path; });
      if (thumbSel && thumbSel.indexOf('up:') === 0 && pend[thumbSel.slice(3)]) thumbSel = pend[thumbSel.slice(3)].path;
      musicPaint();
      cur.lockState = lockOn ? st : null; if (dwInit){ $('#dwPw').value = ''; lockHint(); }
      var wasNew = !cur.path; cur.path = path; cur.slug = path.replace(/^posts\/|\.md$/g, ''); cur.meta = meta;
      if (meta.url) URLS[cur.slug] = { url: meta.url, aliases: meta.aliases || [] };
      if (!$('#dw').hidden || dwInit) urlHint();
      backup.del('new'); backup.del(cur.slug);
      if (wasNew){ history.replaceState(null, '', '#edit/' + encodeURIComponent(cur.slug)); lastHash = location.hash; }
      setDirty(false); $('#dw').hidden = true;
      schedPaint();
      var lockNote = sealedOk ? ' · 관리 열쇠로 잠금' : (willSeal ? ' · 잠그지 않은 상태로 저장' : '');
      toast(asDraft ? '임시저장했어요. (홈엔 안 보여요)' + lockNote : isSched(meta) ? '예약했습니다. ' + whenText(dateStr(meta.date)) + ' 이후 ' + location.host + '/' + meta.url + ' 로 자동 공개됩니다.' + lockNote : '저장했어요! 1~2분 뒤 ' + location.host + '/' + meta.url + ' 에 반영돼요.');
    }).catch(function(e){
      $('#edState').textContent = '저장 실패'; $('#edState').className = 'ad-state dirty';
      toast('저장 실패: ' + ((e && e.message) || e) + (e && e.status === 401 ? ' · 토큰을 다시 연결해 주세요.' : e && (e.status === 413 || e.status === 422) ? ' · 파일이 너무 클 수 있어요.' : ''), true);
    }).then(function(){ busy = false; $$('#edDraft, #edPub, #dwGo').forEach(function(b){ b.disabled = false; }); });
  }
  /* 비밀글을 일반 글로 바꿀 때 : 잠긴 사진 · 첨부를 풀어서 일반 파일로 다시 올리기 */
  function unlockMedia(){
    var xs = $$('[data-sylock-src],[data-sylock-href]', ED);
    if (!xs.length || !cur.lockState) return Promise.resolve();
    var rawK = cur.lockState.raw;
    return xs.reduce(function(p, x){
      return p.then(function(){
        var img = x.tagName === 'IMG', lp = x.getAttribute(img ? 'data-sylock-src' : 'data-sylock-href');
        return rawBin(lp).then(function(b){ return SYLock.decFile(rawK, new Uint8Array(b)); }).then(function(plain){
          var type = x.getAttribute('data-type') || (img ? 'image/png' : 'application/octet-stream');
          var ext = (type.split('/')[1] || 'bin').replace('jpeg', 'jpg').replace('octet-stream', 'bin');
          var name = img ? 'image-' + Date.now().toString(36) + '.' + ext : (x.textContent || 'file').trim();
          var id = newPending(new File([plain], name, { type: type }));
          x.removeAttribute(img ? 'data-sylock-src' : 'data-sylock-href'); x.removeAttribute('data-type');
          x.setAttribute(img ? 'src' : 'href', pend[id].url); x.setAttribute('data-up', id);
        });
      });
    }, Promise.resolve());
  }

  /* 사이드바 메뉴 */
  $('#adSide').addEventListener('click', function(e){
    var a = e.target.closest('a'); if (!a) return;
    sideOpen(false);
    if (a.getAttribute('href') === location.hash){ e.preventDefault(); route(); }
  });
  /* 사이드바 접기 (이 브라우저에 기억) */
  function sideMini(on){ D.body.classList.toggle('side-mini', on); $('#adFold').setAttribute('aria-label', on ? '사이드바 펼치기' : '사이드바 접기'); $('#adFold').title = on ? '사이드바 펼치기' : '사이드바 접기'; }
  try { sideMini(localStorage.getItem('sy-admin-mini') === '1'); } catch (e) {}
  $('#adFold').addEventListener('click', function(){
    var on = !D.body.classList.contains('side-mini'); sideMini(on);
    try { localStorage.setItem('sy-admin-mini', on ? '1' : '0'); } catch (e) {}
  });
  /* 휴대폰 : 메뉴 버튼으로 서랍 열기 */
  $('#adMenu').addEventListener('click', function(){ sideOpen(!D.body.classList.contains('side-open')); });
  $('#adScrim').addEventListener('click', function(){ sideOpen(false); });
  D.addEventListener('keydown', function(e){ if (e.key === 'Escape' && D.body.classList.contains('side-open')) sideOpen(false); });

  /* 프롬프트 관리 (assets/admin/prompt-admin.js) 가 같이 쓰는 도구 */
  window.SY_ADMIN = { gh: gh, raw: raw, rawBin: rawBin, commit: commit, toast: toast, modal: modal, esc: esc,
    list: list, parseMd: parseMd, dateStr: dateStr, kstNow: kstNow, isSched: isSched, whenText: whenText, scanUnbuilt: scanUnbuilt, cfg: function(){ return CFG; },
    seasonSvg: function(sz){ return SICON[seasonKind(sz)]; } };

  route();
})();