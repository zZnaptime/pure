/* 방문자 수 세기 — assets/js/visit-config.js 의 Worker 주소로 하루 한 번만 알림 (fetch 만 · 외부 스크립트 없음)
   · 방문 경로 : 들어온 사이트 이름(도메인)만 탭마다 한 번 · 글을 열면 그 글 주소만 한 번
   · 관리 화면이 연결된 브라우저(내 브라우저)는 세지 않음
   · 같은 브라우저는 한국 시간 하루 1번만 요청 · Worker 쪽에서도 하루 중복을 한 번 더 거름
   PpLE STATION @pureofx */
(function(){
  'use strict';
  var C = window.SY_VISIT || {}, api = String(C.api || '').trim().replace(/\/+$/, '');
  if (!/^https:\/\/[^\s"'<>]+$/.test(api) || !window.fetch) return;
  var K = 'sy-visit', day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  try { if (localStorage.getItem('sy-admin')) return; } catch(e){ return; }

  /* 방문 경로 · 많이 본 기록 : 들어온 사이트 이름(도메인)만, 연 글 주소만 보냄 (탭마다 한 번씩) */
  function ev(o){
    try { fetch(api + '/ev', { method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store', keepalive: true, referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(o) }).catch(function(){}); } catch(e){}
  }
  function once(k){ try { if (sessionStorage.getItem(k)) return false; sessionStorage.setItem(k, '1'); return true; } catch(e){ return false; } }
  (function(){
    var src = '';
    try { if (document.referrer){ var u = new URL(document.referrer); if (u.host === location.host) return; src = u.hostname; } } catch(e){}
    if (once('sy-ref')) ev({ src: src });
  })();
  window.SY_TRACK = function(slug){ if (slug && once('sy-read:' + slug)) ev({ post: String(slug) }); };

  try { if (localStorage.getItem(K) === day) return; } catch(e){ return; }
  fetch(api + '/hit', { method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store', keepalive: true, referrerPolicy: 'no-referrer' })
    .then(function(r){ if (r.ok) try { localStorage.setItem(K, day); } catch(e){} })
    .catch(function(){});
})();
