/* ══════════════════════════════════════════════════════════════
   SYRINGE — 생일 연출 (홈 포스터)
   생일 당일(한국 시간)에만 홈 포스터가 흰색으로 뒤집히고, D+ 다이얼 자리에 주사기 촛불 케이크가 들어가요.
   (캔버스 '생일' 시안 그대로 · SYRINGE 로고와 알약 I 는 그대로)
   · 케이크를 누르면 촛불이 꺼지고, 다시 누르면 켜져요
   · 미리 보기 : 주소 뒤에  ?bday=pure  또는  ?bday=uxi
   · 날짜를 바꾸려면 아래 LIST 의 md (월-일) 만 고치면 돼요
══════════════════════════════════════════════════════════════ */
(function(){
  var LIST = window.SY_BDAY || [
    { who: 'PURE', md: '11-03', from: 'UXI'  },
    { who: 'UXI',  md: '05-28', from: 'PURE' }
  ];
  if ((window.SY_ROUTE || 'home') !== 'home') return;

  var D = document;
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function todayKST(){ var t = new Date(Date.now() + 9 * 36e5); return pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); }
  var test = ''; try { test = (new URLSearchParams(location.search).get('bday') || '').toUpperCase(); } catch(e){}
  var md = todayKST(), hit = null;
  LIST.forEach(function(b){ if (test ? String(b.who).toUpperCase() === test : b.md === md) hit = b; });
  if (!hit) return;

  var WHO = hit.who, FROM = hit.from, DAY = hit.md.replace('-', '.');
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9.5a5.5 5.5 0 0 1 9.6-3.7.6.6 0 0 0 .8 0A5.5 5.5 0 0 1 22 9.5c0 2.3-1.5 4-3 5.5l-5.5 5.3a2 2 0 0 1-3 0L5 15c-1.5-1.5-3-3.2-3-5.5"/></svg>';
  var CAKE = '<svg class="bd-cake-svg" viewBox="-100 -100 200 200" aria-hidden="true">' +
    '<g class="bd-spin"><circle r="94" fill="none" stroke="#BFE0F2" stroke-width="7" stroke-dasharray="1 7.03"/></g>' +
    '<circle r="82" fill="#EDF5FA" stroke="#CDE9F7" stroke-width="1"/><circle r="70" fill="none" stroke="#9CCFEA" stroke-width="1" stroke-dasharray="1.5 4"/>' +
    '<g transform="translate(0 2) scale(.86)"><ellipse cx="0" cy="61" rx="68" ry="11" fill="#fff" stroke="#CDE9F7" stroke-width="1.2"/><ellipse cx="0" cy="56" rx="52" ry="8" fill="#2FA4DE"/><rect x="-52" y="14" width="104" height="42" fill="#2FA4DE"/><ellipse cx="0" cy="14" rx="52" ry="8" fill="#fff"/><path d="M-52.0 14.0 L-52.0 17.0 L-50.7 18.8 L-49.4 19.5 L-48.1 20.0 L-46.8 20.5 L-45.5 20.9 L-44.2 21.3 L-42.9 21.7 L-41.6 22.3 L-40.3 23.3 L-39.0 24.9 L-37.7 27.1 L-36.4 29.5 L-35.1 31.4 L-33.8 32.1 L-32.5 31.3 L-31.2 29.5 L-29.9 27.5 L-28.6 25.8 L-27.3 24.8 L-26.0 24.3 L-24.7 24.2 L-23.4 24.2 L-22.1 24.3 L-20.8 24.4 L-19.5 24.7 L-18.2 25.3 L-16.9 26.4 L-15.6 28.1 L-14.3 30.4 L-13.0 33.1 L-11.7 35.5 L-10.4 36.8 L-9.1 36.5 L-7.8 34.8 L-6.5 32.3 L-5.2 29.7 L-3.9 27.7 L-2.6 26.3 L-1.3 25.6 L0.0 25.2 L1.3 25.1 L2.6 25.0 L3.9 25.0 L5.2 25.1 L6.5 25.4 L7.8 26.1 L9.1 27.3 L10.4 29.1 L11.7 31.0 L13.0 32.4 L14.3 32.7 L15.6 31.7 L16.9 29.8 L18.2 27.8 L19.5 26.2 L20.8 25.1 L22.1 24.6 L23.4 24.2 L24.7 24.1 L26.0 23.9 L27.3 23.8 L28.6 23.8 L29.9 23.9 L31.2 24.4 L32.5 25.5 L33.8 27.3 L35.1 29.5 L36.4 31.5 L37.7 32.5 L39.0 31.8 L40.3 29.8 L41.6 27.1 L42.9 24.6 L44.2 22.7 L45.5 21.5 L46.8 20.7 L48.1 20.1 L49.4 19.5 L50.7 18.8 L52.0 17.0 L52.0 14.0 A52.0 8.0 0 0 0 -52.0 14.0 Z" fill="#fff"/><rect x="-8" y="31" width="16" height="16" rx="5" fill="#fff"/><path d="M-1.6 34h3.2v4.4h4.4v3.2h-4.4V46h-3.2v-4.4h-4.4v-3.2h4.4z" fill="#2FA4DE"/><ellipse cx="0" cy="12" rx="34" ry="6" fill="#fff"/><rect x="-34" y="-18" width="68" height="30" fill="#fff"/><path d="M-34.0 7.0 A34.0 6.0 0 0 0 34.0 7.0" fill="none" stroke="#A6DDF6" stroke-width="2"/><ellipse cx="0" cy="-18" rx="34" ry="6" fill="#F4FAFE"/><path d="M-34.0 -18.0 L-34.0 -15.0 L-33.1 -13.7 L-32.3 -13.1 L-31.4 -12.7 L-30.6 -12.4 L-29.8 -12.1 L-28.9 -11.8 L-28.1 -11.5 L-27.2 -11.2 L-26.4 -10.7 L-25.5 -10.1 L-24.6 -9.3 L-23.8 -8.3 L-22.9 -7.1 L-22.1 -5.9 L-21.2 -4.9 L-20.4 -4.3 L-19.6 -4.2 L-18.7 -4.6 L-17.9 -5.4 L-17.0 -6.4 L-16.1 -7.3 L-15.3 -8.1 L-14.4 -8.7 L-13.6 -9.0 L-12.8 -9.2 L-11.9 -9.3 L-11.1 -9.3 L-10.2 -9.3 L-9.4 -9.2 L-8.5 -9.2 L-7.6 -9.1 L-6.8 -8.9 L-5.9 -8.7 L-5.1 -8.3 L-4.2 -7.7 L-3.4 -6.9 L-2.6 -5.8 L-1.7 -4.4 L-0.9 -3.0 L0.0 -1.6 L0.9 -0.6 L1.7 -0.0 L2.5 -0.2 L3.4 -0.9 L4.2 -2.0 L5.1 -3.5 L6.0 -4.9 L6.8 -6.2 L7.6 -7.3 L8.5 -8.1 L9.4 -8.6 L10.2 -9.0 L11.0 -9.2 L11.9 -9.3 L12.8 -9.4 L13.6 -9.4 L14.5 -9.4 L15.3 -9.3 L16.1 -9.0 L17.0 -8.5 L17.9 -7.8 L18.7 -7.0 L19.5 -6.0 L20.4 -5.1 L21.2 -4.5 L22.1 -4.4 L23.0 -4.9 L23.8 -5.8 L24.6 -7.0 L25.5 -8.2 L26.4 -9.4 L27.2 -10.3 L28.0 -11.0 L28.9 -11.5 L29.8 -12.0 L30.6 -12.3 L31.5 -12.7 L32.3 -13.1 L33.2 -13.7 L34.0 -15.0 L34.0 -18.0 A34.0 6.0 0 0 0 -34.0 -18.0 Z" fill="#2FA4DE"/><path d="M-17 -52v-10" stroke="#97A8B6" stroke-width="1.2" stroke-linecap="round"/><path d="M-20 -47l1.5-5h3l1.5 5z" fill="#1E8FD6"/><rect x="-21.5" y="-47" width="9" height="24" rx="2" fill="#fff" stroke="#1E8FD6" stroke-width="1.4"/><rect x="-20.1" y="-35" width="6.2" height="10.5" rx="1" fill="#A6DDF6"/><path d="M-21.5 -42h3M-21.5 -37h3" stroke="#1E8FD6" stroke-width="1"/><rect x="-25" y="-23.2" width="16" height="3.2" rx="1.6" fill="#1E8FD6"/><path d="M17 -52v-10" stroke="#97A8B6" stroke-width="1.2" stroke-linecap="round"/><path d="M14 -47l1.5-5h3l1.5 5z" fill="#1E8FD6"/><rect x="12.5" y="-47" width="9" height="24" rx="2" fill="#fff" stroke="#1E8FD6" stroke-width="1.4"/><rect x="13.9" y="-35" width="6.2" height="10.5" rx="1" fill="#A6DDF6"/><path d="M12.5 -42h3M12.5 -37h3" stroke="#1E8FD6" stroke-width="1"/><rect x="9" y="-23.2" width="16" height="3.2" rx="1.6" fill="#1E8FD6"/><path d="M0 -46v-10" stroke="#97A8B6" stroke-width="1.2" stroke-linecap="round"/><path d="M-3 -41l1.5-5h3l1.5 5z" fill="#1E8FD6"/><rect x="-4.5" y="-41" width="9" height="24" rx="2" fill="#fff" stroke="#1E8FD6" stroke-width="1.4"/><rect x="-3.1" y="-29" width="6.2" height="10.5" rx="1" fill="#2FA4DE"/><path d="M-4.5 -36h3M-4.5 -31h3" stroke="#1E8FD6" stroke-width="1"/><rect x="-8" y="-17.2" width="16" height="3.2" rx="1.6" fill="#1E8FD6"/><g class="bd-flames"><path class="bd-flame" style="animation-delay:-.8s" d="M-17 -75c4.5 5.5 4.5 9 0 12.5-4.5-3.5-4.5-7 0-12.5z" fill="#F3B94B"/><path class="bd-flame" style="animation-delay:-1.6s" d="M17 -75c4.5 5.5 4.5 9 0 12.5-4.5-3.5-4.5-7 0-12.5z" fill="#F3B94B"/><path class="bd-flame" style="animation-delay:0s" d="M0 -69c4.5 5.5 4.5 9 0 12.5-4.5-3.5-4.5-7 0-12.5z" fill="#F3B94B"/></g><g class="bd-smoke"><path d="M-17 -64c-3-4 3-7 0-11s3-7 0-10" fill="none" stroke="#9FB3C3" stroke-width="1.6" stroke-linecap="round"/><path d="M17 -64c-3-4 3-7 0-11s3-7 0-10" fill="none" stroke="#9FB3C3" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -58c-3-4 3-7 0-11s3-7 0-10" fill="none" stroke="#9FB3C3" stroke-width="1.6" stroke-linecap="round"/></g></g></svg>';

  function el(tag, cls, html){ var e = D.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  function build(){
    var hero = D.getElementById('syHero'); if (!hero || hero.classList.contains('is-bday')) return;
    hero.classList.add('is-bday');
    D.documentElement.classList.add('sy-bday');

    /* ① 다이얼 자리 : 케이크 (누르면 촛불 끄기 / 켜기) */
    var dial = hero.querySelector('.hp-dial');
    if (dial){
      var cake = el('button', 'bd-cake', CAKE);
      cake.type = 'button'; cake.setAttribute('aria-label', '촛불 끄기');
      cake.addEventListener('click', function(){
        var off = !cake.classList.contains('is-off');
        cake.classList.toggle('is-off', off);
        cake.setAttribute('aria-label', off ? '촛불 켜기' : '촛불 끄기');
      });
      dial.appendChild(cake);
    }

    /* ② 로고 위 문구 · 아래 칩 */
    var eye = hero.querySelector('.hp-eye');
    if (eye) eye.appendChild(el('span', 'm bd-m', 'HAPPY BIRTHDAY · ' + DAY));
    var pair = hero.querySelector('.hp-pair');
    if (pair){
      pair.insertBefore(el('b', 'bd-b', 'HAPPY BIRTHDAY<i>,</i>' + WHO), pair.firstChild);
      pair.appendChild(el('span', 'bd bd-rx', '오늘의 처방 · 케이크 한 조각'));
    }
    hero.appendChild(el('div', 'bd-fr', HEART + 'FROM ' + FROM));
    var notch = hero.querySelector('.hp-notch');
    if (notch) notch.appendChild(el('span', 'hp-chip bd-ward', '✦ BIRTHDAY WARD'));

    /* ③ 꽃가루 */
    var cf = el('div', 'bd-cf'); cf.setAttribute('aria-hidden', 'true');
    var CF = [
      [6, 0, 'd7 b'], [14, -3.2, 'x m', 6.6], [22, -1.6, 's ab'], [30, -4.5, 'd5 y', 6.9], [38, -2.3, 'x b'], [46, -5.3, 'd6 m', 6.2],
      [54, -.9, 's wm'], [61, -3.8, 'd5 b'], [68, -2, 'x a', 6.4], [76, -4.9, 'd6 y'], [84, -1.1, 'd7 m', 6.8], [92, -3.5, 'x b']
    ], html = '';
    CF.forEach(function(c){ html += '<i class="' + c[2] + '" style="left:' + c[0] + '%;animation-delay:' + c[1] + 's' + (c[3] ? ';animation-duration:' + c[3] + 's' : '') + '"></i>'; });
    cf.innerHTML = html; hero.insertBefore(cf, hero.firstChild);

    /* ④ 앱 패널 아래 띠 문구 */
    var rib = D.querySelector('#sy-home .hp-ribbon span');
    if (rib){
      var line = '✦ HAPPY BIRTHDAY ' + WHO + ' ✦ 오늘의 처방 · 케이크 한 조각, 하루 종일 복용 ✦ PURE × UXI';
      rib.setAttribute('data-ss', '1'); rib.setAttribute('data-sw', '1');   /* 여름 · 겨울 연출이 띠 문구를 덮어쓰지 않게 */
      rib.textContent = line + ' ' + line + '\u00a0';
    }
  }

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', build); else build();
  window.SY_BIRTHDAY = { who: WHO, from: FROM, day: DAY };
})();
