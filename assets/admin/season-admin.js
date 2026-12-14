/* 시즌 테마 관리 — assets/js/season-config.js 를 고쳐서 커밋해요
   · 켜는 방식 : 자동(기간대로) / 끄기 / 특정 시즌 지금 켜기
   · 시즌별 기간 (월-일) · 사용 여부 · 파비콘 바꾸기
   · 여름 홈 배지 : 체감온도 구간 · 라벨 · 문구 · 오늘의 처방 목록
   · 새 시즌(봄 · 기념일 …)은 css / js 파일이 같이 있어야 해서 파일을 추가할 때 목록에도 넣어 줘요 */
(function(){
  'use strict';
  var D = document, PATH = 'assets/js/season-config.js';
  var A = function(){ return window.SY_ADMIN; };
  var root, S = { conf: null, dirty: false, busy: false };
  function $(s, r){ return (r || D).querySelector(s); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(s){ var m = String(s || '').match(/^(\d{1,2})-(\d{1,2})$/); if (!m) return -1; var M = +m[1], d = +m[2]; return (M >= 1 && M <= 12 && d >= 1 && d <= 31) ? M * 100 + d : -1; }
  function inRange(s, t){ var a = num(s.from), b = num(s.to); if (a < 0 || b < 0) return false; return a <= b ? (t >= a && t <= b) : (t >= a || t <= b); }
  function today(){ var d = new Date(); return (d.getMonth() + 1) * 100 + d.getDate(); }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function activeNow(c){
    if (c.mode === 'off') return null;
    if (c.mode !== 'auto') return c.seasons.filter(function(s){ return s.id === c.mode; })[0] || null;
    var t = today(); return c.seasons.filter(function(s){ return s.on !== false && inRange(s, t); })[0] || null;
  }
  function parse(txt){
    var a = txt.indexOf('{'), b = txt.lastIndexOf('}');
    var c = JSON.parse(txt.slice(a, b + 1));
    c.seasons = Array.isArray(c.seasons) ? c.seasons : []; c.mode = c.mode || 'auto'; c.v = +c.v || 1;
    c.heat = normHeat(c.heat);
    return c;
  }
  var HEAT_DEF = { place: 'AEGIS', tiers: [{ min: 33, label: 'HEAT', msg: '폭염 주의 · 수분 보충 필요' }, { min: 28, label: 'HEAT', msg: '더위 주의 · 그늘에서 휴식' }, { min: 23, label: 'HEAT', msg: '쾌적 · 산책하기 좋은 날' }, { min: -99, label: 'COOL', msg: '서늘함 · 겉옷 챙기기' }],
    rx: ['아아 1잔', '에어컨 아래 대기', '물 2L 섭취', '라임 소다 한 병', '낮잠 20분', '그늘에서 휴식', '선크림 덧바르기', '수박 한 조각', '찬물 세수', '일찍 퇴근'] };
  function normHeat(h){
    h = h || {};
    var tiers = (h.tiers && h.tiers.length ? h.tiers : HEAT_DEF.tiers).map(function(t){ return { min: +t.min, label: String(t.label || ''), msg: String(t.msg || '') }; });
    return { place: h.place != null ? String(h.place) : HEAT_DEF.place, tiers: tiers, rx: (h.rx && h.rx.length ? h.rx : HEAT_DEF.rx).map(String) };
  }
  function cleanHeat(h){
    return { place: h.place.trim() || 'AEGIS',
      tiers: h.tiers.slice().sort(function(a, b){ return b.min - a.min; }).map(function(t, i, L){ return { min: i === L.length - 1 ? -99 : (isFinite(t.min) ? Math.round(t.min) : 0), label: t.label.trim() || 'HEAT', msg: t.msg.trim() }; }),
      rx: h.rx.map(function(x){ return x.trim(); }).filter(Boolean) };
  }
  function heatBox(c){
    if (!c.seasons.some(function(s){ return s.id === 'summer'; })) return '';
    var h = c.heat, last = h.tiers.length - 1;
    return '<div class="pm-box ss-box"><h2><span class="tg">HEAT</span>여름 홈 배지 <small>서울 체감온도 기준 · 날씨를 불러오지 못하면 오늘의 처방 표시</small></h2>' +
      '<label class="ad-f ht-place"><span>윗줄 이름 <small>· 라벨 뒤에 붙음 (예: HEAT · AEGIS)</small></span><input data-h="place" value="' + esc(h.place) + '" placeholder="AEGIS"></label>' +
      '<div class="ht-tiers"><div class="ht-row ht-cap"><span>체감온도</span><span>라벨</span><span>문구</span></div>' + h.tiers.map(function(t, i){
        return '<div class="ht-row">' +
          '<label class="ad-f ht-min">' + (i === last ? '<input value="그 아래 전부" disabled aria-label="체감온도">' : '<input data-h="' + i + ':min" value="' + esc(isFinite(t.min) ? t.min : '') + '" inputmode="numeric" aria-label="체감온도"><i>° 이상</i>') + '</label>' +
          '<label class="ad-f"><input data-h="' + i + ':label" value="' + esc(t.label) + '" placeholder="HEAT" aria-label="라벨"></label>' +
          '<label class="ad-f"><input data-h="' + i + ':msg" value="' + esc(t.msg) + '" placeholder="폭염 주의 · 수분 보충 필요" aria-label="문구"></label>' +
          '</div>';
      }).join('') + '</div>' +
      '<label class="ad-f"><span>오늘의 처방 <small>· 한 줄에 하나 · 날짜마다 돌아가며 표시 (Rx · ' + esc(h.place || 'AEGIS') + ')</small></span><textarea data-h="rx" rows="6">' + esc(h.rx.join('\n')) + '</textarea></label>' +
      '</div>';
  }
  function build(c){
    return '/* 시즌 테마 설정 — 관리 화면의 \'시즌 테마\' 에서 바꿔요 (직접 고쳐도 돼요)\n' +
      '   mode : "auto" = 아래 기간대로 저절로 · "off" = 끄기 · 시즌 id (예: "winter") = 기간 상관없이 지금 켜기\n' +
      '   seasons : 시즌마다 assets/css/season-<id>.css 와 assets/js/season-<id>.js 가 짝으로 있어요\n' +
      '   from / to : "월-일" (해를 넘겨도 돼요 · 예: 11-17 ~ 01-05)\n' +
      '   heat : 여름 홈 배지 — 서울 체감온도 구간별 라벨·문구 (min 이상) · place : 윗줄 이름 · rx : 날씨를 못 불러올 때 보이는 오늘의 처방 */\n' +
      'window.SY_SEASON_CONF = ' + JSON.stringify({ v: c.v, mode: c.mode, seasons: c.seasons, heat: cleanHeat(c.heat) }, null, 2) + ';\n';
  }
  function b64(t){ var u = new TextEncoder().encode(t), s = ''; for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  function setDirty(v){ S.dirty = v; var st = $('#ssState'); if (st) st.textContent = v ? '변경 사항 있음 · 저장 후 1~2분 뒤 사이트에 반영' : ''; }

  function ico(sz){ var f = A().seasonSvg; return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (f ? f(sz) : '') + '</svg>'; }
  function render(){
    var c = S.conf, act = activeNow(c), t = today();
    var MODE = { auto: '자동 · 기간에 맞춰 적용', off: '끄기 · 시즌 테마 사용 안 함' };
    var modes = [['auto', '자동', '기간에 맞춰 자동으로 켜고 끕니다', null], ['off', '끄기', '시즌 테마를 쓰지 않습니다', null]]
      .concat(c.seasons.map(function(s){ return [s.id, s.name + ' 지금 켜기', '기간과 관계없이 바로 켭니다', s]; }));
    root.innerHTML =
      '<div class="pm-head ph"><div><p class="db-head-tag">WARD DECOR · SEASON</p><h1>시즌 테마</h1>' +
        '<p>기간에 맞춰 홈 화면 분위기를 바꿉니다.</p></div>' +
        '<div class="pm-tools"><a class="ad-btn" href="./" target="_blank" rel="noopener">사이트에서 보기 ↗</a></div></div>' +
      '<div class="ss-now' + (act ? ' on' : '') + '"><i class="ss-ic">' + ico(act) + '</i>' +
        '<div><small>NOW · 오늘 ' + pad(Math.floor(t / 100)) + '.' + pad(t % 100) + ' 기준</small>' +
        '<b>' + (act ? esc(act.name) + ' 테마 적용 중' : '기본 테마 (시즌 테마 꺼짐)') + '</b>' +
        '<span>' + esc(MODE[c.mode] || '직접 켜기 · 기간과 관계없이 적용') + '</span></div>' +
        '<em class="lk-tg' + (act ? ' on' : '') + '">' + (act ? 'ON' : 'OFF') + '</em></div>' +
      '<div class="pm-box ss-box"><h2><span class="tg">MODE</span>켜는 방식</h2><div class="ss-modes" role="radiogroup">' + modes.map(function(m){
        return '<label class="ss-mode"><input type="radio" name="ssMode" value="' + esc(m[0]) + '"' + (c.mode === m[0] ? ' checked' : '') + '><span><b>' + esc(m[1]) + '</b><small>' + esc(m[2]) + '</small></span></label>';
      }).join('') + '</div></div>' +
      '<div class="pm-box ss-box"><h2><span class="tg">PERIOD</span>시즌 기간 <small>월-일 · 해를 넘기는 기간도 가능 (예: 11-17 ~ 01-05)</small></h2><div class="ss-list">' + c.seasons.map(function(s, i){
        var ok = num(s.from) > 0 && num(s.to) > 0, now = act && act.id === s.id;
        return '<div class="ss-row' + (now ? ' now' : '') + '">' +
          '<div class="ss-name"><i class="ss-ic">' + ico(s) + '</i><span><b>' + esc(s.name) + (now ? ' <em>적용 중</em>' : '') + '</b><small>' + esc(s.id) + '</small></span></div>' +
          '<div class="ss-dates">' +
            '<label class="ad-f"><span>시작</span><input data-s="' + i + ':from" value="' + esc(s.from) + '" placeholder="12-01" inputmode="numeric" maxlength="5"></label><i>~</i>' +
            '<label class="ad-f"><span>끝</span><input data-s="' + i + ':to" value="' + esc(s.to) + '" placeholder="01-05" inputmode="numeric" maxlength="5"></label>' +
          '</div>' +
          '<div class="ss-sw">' +
            '<label class="ss-chk"><input type="checkbox" data-s="' + i + ':on"' + (s.on !== false ? ' checked' : '') + '><span>자동 사용</span></label>' +
            '<label class="ss-chk"><input type="checkbox" data-s="' + i + ':favicon"' + (s.favicon ? ' checked' : '') + '><span>파비콘 변경</span></label>' +
          '</div>' +
          (ok ? '' : '<p class="ss-err">날짜는 12-01 처럼 월-일 형식으로 입력합니다</p>') +
          '</div>';
      }).join('') + '</div></div>' + heatBox(c) +
      '<div class="pm-box ss-box"><h2><span class="tg">PREVIEW</span>미리보기 <small>내 브라우저 탭에서만 바뀌며 방문자에게는 영향 없음</small></h2><div class="ss-prev">' +
        c.seasons.map(function(s){ return '<a class="ad-btn" href="./?season=' + encodeURIComponent(s.id) + '" target="_blank" rel="noopener">' + ico(s) + esc(s.name) + ' ↗</a>'; }).join('') +
        '<a class="ad-btn" href="./?season=off" target="_blank" rel="noopener">' + ico(null) + '기본 테마 ↗</a><a class="ad-btn" href="./?season=auto" target="_blank" rel="noopener">원래대로 ↗</a></div></div>';
    $('#ssFoot').hidden = false;
  }

  function load(){
    root.innerHTML = '<p class="ad-empty">불러오는 중…</p>';
    A().raw(PATH).then(function(t){ S.conf = parse(t); setDirty(false); render(); })
      .catch(function(e){ root.innerHTML = '<p class="ad-empty">설정 파일을 불러오지 못했습니다 (' + esc(e && e.message || e) + ')<br>assets/js/season-config.js 파일이 저장소에 있는지 확인이 필요합니다.</p>'; });
  }
  function save(){
    if (S.busy || !S.conf) return;
    var bad = S.conf.seasons.some(function(s){ return num(s.from) < 0 || num(s.to) < 0; });
    if (bad){ A().toast('날짜 형식 확인 필요 (예: 12-01)', true); return; }
    S.busy = true; $('#ssSave').disabled = true; $('#ssState').textContent = '저장 중…';
    S.conf.v = (S.conf.v || 1) + 1;   /* 캐시 새로고침용 번호 */
    A().commit([{ path: PATH, b64: b64(build(S.conf)) }], '시즌 테마 설정 변경 (Syringe 관리)').then(function(){
      setDirty(false); A().toast('저장 완료 · 1~2분 뒤 사이트에 반영'); render();
    }).catch(function(e){ S.conf.v--; $('#ssState').textContent = '저장 실패'; A().toast('저장 실패 : ' + (e && e.message || e), true); })
      .then(function(){ S.busy = false; $('#ssSave').disabled = false; });
  }

  function init(){
    root = $('#ssRoot'); if (!root) return;
    root.addEventListener('input', function(e){
      var t = e.target, hk = t.getAttribute('data-h'); if (!hk) return;
      var h = S.conf.heat, q = hk.split(':');
      if (hk === 'place') h.place = t.value;
      else if (hk === 'rx') h.rx = t.value.split('\n');
      else h.tiers[+q[0]][q[1]] = q[1] === 'min' ? parseFloat(t.value) : t.value;
      setDirty(true);
    });
    root.addEventListener('change', function(e){
      var t = e.target;
      if (t.getAttribute('data-h')) return;
      if (t.name === 'ssMode'){ S.conf.mode = t.value; setDirty(true); render(); return; }
      var k = t.getAttribute('data-s'); if (!k) return; k = k.split(':');
      var s = S.conf.seasons[+k[0]];
      if (k[1] === 'on' || k[1] === 'favicon') s[k[1]] = t.checked;
      else { var v = t.value.trim().replace(/[./\s]+/g, '-'); var m = v.match(/^(\d{1,2})-(\d{1,2})$/); s[k[1]] = m ? pad(+m[1]) + '-' + pad(+m[2]) : v; }
      setDirty(true); render();
    });
    $('#ssSave').addEventListener('click', save);
  }
  window.SY_SEASON_ADMIN = { enter: function(){ if (!root) init(); load(); }, dirty: function(){ return S.dirty; } };
  function boot(){ if (!root) init(); if (location.hash === '#season' && D.body.getAttribute('data-view') === 'vSeason' && !S.conf) load(); }   /* #season 으로 바로 들어왔을 때 */
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
