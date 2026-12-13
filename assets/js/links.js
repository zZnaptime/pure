/* Neighbors 배너 목록 — assets/js/links-config.js (window.SY_LINKS) 를 읽어서 그려요
   목록은 관리 화면 '배너' 에서 바꿔요. 제목이 곧 이미지 alt 입니다. */
(function(){
  'use strict';
  var C = window.SY_LINKS, box = document.getElementById('lkList');
  if (!C || !box) return;
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function safe(u){ u = String(u || '').trim(); return /^\s*(javascript|data|vbscript):/i.test(u) ? '#' : u; }
  function card(b, mine){
    var img = String(b.img || '').trim();
    var frame = img
      ? '<img src="' + esc(safe(img)) + '" alt="' + esc(b.title || '') + '"' + (mine ? '' : ' loading="lazy"') + '>'
      : '<span>새로운 이웃 배너 준비 중</span>';
    return '<a href="' + esc(safe(b.href) || '#') + '" target="' + (mine ? '_self' : '_blank') + '"' + (mine ? '' : ' rel="noopener"') + ' class="bn' + (mine ? ' mine' : '') + '">' +
      '<div class="bn-frame">' + frame + '</div>' +
      '<div class="bn-info"><div class="bn-title">' + esc(b.title || '') + '</div>' +
      (b.desc ? '<div class="bn-desc">' + esc(b.desc).replace(/\n/g, '<br>') + '</div>' : '') + '</div></a>';
  }
  var html = '';
  if (C.mine && (C.mine.title || C.mine.img)) html += card(C.mine, true) + '<hr class="divider">';
  (C.list || []).forEach(function(b){ if (!b.hidden) html += card(b, false); });
  box.innerHTML = html;
})();
