/* ══════════════════════════════════════════════════════════════
   SYRINGE — 비밀글 · 잠긴 임시저장 암호화 (사이트 · 관리 화면 공통)
   PpLE STATION @pureofx   ·   vault-crypto.js 다음에 불러와요

   비밀글 (글 본문)
     · 본문은 글마다 새로 만든 무작위 열쇠(CEK)로 AES-GCM 암호화
     · CEK 는 ① 글 비밀번호(PBKDF2-SHA256 60만 번)로 한 번, ② 관리 열쇠로 한 번 더 감싸 둬요
       → 손님은 글 비밀번호로, 관리 화면은 관리 열쇠로 열 수 있어요 (비밀번호를 잊어도 내가 열 수 있음)
     · 저장소 · posts.json 에는 <div class="sy-lock" data-lock="…"></div> 암호문만 올라가요
     · 글 속 사진 · 첨부 파일도 같은 열쇠로 암호화해서 assets/uploads/locked/무작위.bin 으로 올려요
       (본문에는 data-sylock-src / data-sylock-href 로 적혀 있고, 글을 연 뒤에 풀어서 보여 줘요)
   잠긴 임시저장 (임시저장 · 예약 글 파일 전체)
     · 글 파일(.md) 전체를 관리 열쇠로 암호화해서 sealed: "…" 한 줄로 저장
     · 예약 시각이 되면 GitHub Actions 가 저장소 Secret(SY_OWNER_KEY)으로 풀어서 공개해요
   비밀번호 · 관리 열쇠는 어디에도 저장되지 않아요 (관리 열쇠만 내 브라우저에 기억 가능)
══════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var V = window.SYV, S = (window.crypto || {}).subtle;
  function te(t){ return new TextEncoder().encode(t); }
  function td(b){ return new TextDecoder().decode(b); }
  function rand(n){ var a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
  function kdfNew(){ return { iter: V.ITER, salt: V.b64(rand(16)) }; }
  function keyFor(pw, kdf){ return V.keyOf(pw, kdf.salt, kdf.iter); }
  function cekKey(raw){ return S.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); }
  function bad(e){ if (e && e.name === 'OperationError'){ var x = new Error('비밀번호가 맞지 않습니다.'); x.bad = true; throw x; } throw e; }
  function b64json(o){ return V.b64(te(JSON.stringify(o))); }
  function unb64json(s){ return JSON.parse(td(V.unb64(s))); }

  /* data-lock 값 꺼내기 */
  function lockOf(html){
    var m = String(html || '').match(/<div class="sy-lock" data-lock="([A-Za-z0-9+\/=]+)"><\/div>/);
    if (!m) return null;
    try { return unb64json(m[1]); } catch(e){ return null; }
  }
  function lockHtml(o){ return '<div class="sy-lock" data-lock="' + b64json(o) + '"></div>'; }

  /* 잠글 준비 : opt = { pw (새 비밀번호), owner (관리 열쇠), keep (전에 연 상태 { raw, lock }) }
     · 비밀번호만 바꿀 때도 글 열쇠(CEK)는 그대로 → 이미 올린 잠긴 사진이 계속 열려요 */
  function prep(opt){
    opt = opt || {};
    var keep = opt.keep && opt.keep.raw ? opt.keep : null, raw = keep ? keep.raw : null, lk = { v: 1 }, step;
    if (opt.pw){
      raw = raw || rand(32); lk.kdf = kdfNew();
      step = keyFor(opt.pw, lk.kdf).then(function(k){ return V.encBytes(k, raw); }).then(function(w){ lk.kp = V.b64(w); });
    } else if (keep && keep.lock && keep.lock.kp){
      lk.kdf = keep.lock.kdf; lk.kp = keep.lock.kp; step = Promise.resolve();
    } else return Promise.reject(new Error('비밀번호를 정해 주세요.'));
    return step.then(function(){
      if (!opt.owner){ if (keep && keep.lock && keep.lock.ko) lk.ko = keep.lock.ko; return; }
      var ko = { kdf: kdfNew() };
      return keyFor(opt.owner, ko.kdf).then(function(k){ return V.encBytes(k, raw); }).then(function(w){ ko.k = V.b64(w); lk.ko = ko; });
    }).then(function(){ return { raw: raw, lock: lk }; });
  }
  /* 본문 잠그기 → <div class="sy-lock" …> */
  function sealHtml(st, html){
    return cekKey(st.raw).then(function(k){ return V.encBytes(k, te(String(html))); })
      .then(function(ct){ var o = Object.assign({}, st.lock, { ct: V.b64(ct) }); return lockHtml(o); });
  }
  function lock(html, opt){
    var st; return prep(opt).then(function(s){ st = s; return sealHtml(st, html); }).then(function(h){ return { html: h, lock: SYLock.lockOf(h), raw: st.raw }; });
  }
  /* 잠긴 글 속 사진 · 첨부 파일 (글 열쇠로 암호화 · 이름도 무작위 .bin) */
  function encFile(raw, bytes){ return cekKey(raw).then(function(k){ return V.encBytes(k, bytes); }); }
  function decFile(raw, bytes){ return cekKey(raw).then(function(k){ return V.decBytes(k, bytes); }); }
  /* 열기 : 글 비밀번호로 · 관리 열쇠로 → { html, raw, lock } */
  function openWith(o, pw, owner){
    if (!o || !o.ct) return Promise.reject(new Error('잠긴 글 정보가 없습니다.'));
    var wrap = owner ? (o.ko && o.ko.k) : o.kp, kdf = owner ? (o.ko && o.ko.kdf) : o.kdf;
    if (!wrap || !kdf) return Promise.reject(Object.assign(new Error('관리 열쇠로 잠근 기록이 없습니다.'), { noOwner: true }));
    var raw;
    return keyFor(pw, kdf).then(function(k){ return V.decBytes(k, V.unb64(wrap)); })
      .then(function(r){ raw = r; return cekKey(r); })
      .then(function(k){ return V.decBytes(k, V.unb64(o.ct)); })
      .then(function(p){ return { html: td(p), raw: raw, lock: o }; }, bad);
  }

  /* 잠긴 임시저장 : 글 파일 전체 ↔ sealed 값 */
  function seal(text, owner){
    var o = { v: 1, kdf: kdfNew() };
    return keyFor(owner, o.kdf).then(function(k){ return V.encBytes(k, te(String(text))); })
      .then(function(ct){ o.ct = V.b64(ct); return b64json(o); });
  }
  function unseal(val, owner){
    var o; try { o = unb64json(val); } catch(e){ return Promise.reject(new Error('잠긴 글 정보가 깨졌습니다.')); }
    return keyFor(owner, o.kdf).then(function(k){ return V.decBytes(k, V.unb64(o.ct)); }).then(td, bad);
  }

  window.SYLock = { lockOf: lockOf, prep: prep, sealHtml: sealHtml, lock: lock, open: openWith, encFile: encFile, decFile: decFile, seal: seal, unseal: unseal };
})();
