/* ══════════════════════════════════════════════════════════════
   SYRINGE — 복사 박스 (copybox.js)
   글쓰기 화면 '더보기 → 복사 박스'로 넣은 칸을 글에서 그려 줘요. 글쓰기 화면 미리보기도 이 파일을 같이 써요.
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
  window.SYCbox = { build: build };
})();
