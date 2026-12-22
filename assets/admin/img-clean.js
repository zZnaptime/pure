/* ══════════════════════════════════════════════════════════════
   SYRINGE — 올리는 사진 정리 (글쓰기 · admin.html)
   PpLE STATION @pureofx

   1) 사진 정보 지우기 : 찍은 위치(GPS) · 기기 · 날짜 같은 EXIF, 사진 속 글 정보를 지워요.
      · JPG  : EXIF · XMP · 포토샵 정보 · 주석 조각만 빼요 (다시 압축하지 않아서 화질 그대로)
               휴대폰 사진처럼 회전 정보가 있는 사진은 똑바로 세워서 다시 저장해요 (안 그러면 옆으로 눕기 때문)
      · PNG  : 글 정보 조각(tEXt · iTXt · zTXt · eXIf · tIME)을 빼요 · 색 정보(ICC)는 남겨요
               NovelAI 같은 툴이 픽셀 끝 비트에 숨겨 둔 정보(stealth)가 있으면 그것도 지워요 (눈으로는 차이가 안 보임)
      · WEBP : EXIF · XMP 조각을 빼요
      · GIF  : 움직임이 깨지지 않게 그대로 둬요
   2) 붙여넣은 사진 중복 막기 : 아이폰 등에서 사진 하나를 붙여넣으면 PNG · JPG 두 장이 같이 들어오는 경우가 있어서,
      작게 그려 비교해 같은 그림은 한 장만 남겨요. 붙여넣는 순간 바로 복사해 둬요.

   window.SYImg.clean(file)      → Promise<File>  (못 다루는 파일은 원본 그대로)
   window.SYImg.unique(files)    → Promise<File[]> (같은 그림은 하나만)
══════════════════════════════════════════════════════════════ */
(function(){
  'use strict';

  function u8(b){ return new Uint8Array(b); }
  function ascii(a, o, n){ var s = ''; for (var i = 0; i < n; i++) s += String.fromCharCode(a[o + i]); return s; }
  function join(parts, total){ var out = new Uint8Array(total), o = 0; parts.forEach(function(p){ out.set(p, o); o += p.length; }); return out; }
  function kind(f, a){
    if (a.length > 3 && a[0] === 0xFF && a[1] === 0xD8) return 'jpg';
    if (a.length > 8 && a[0] === 0x89 && ascii(a, 1, 3) === 'PNG') return 'png';
    if (a.length > 12 && ascii(a, 0, 4) === 'RIFF' && ascii(a, 8, 4) === 'WEBP') return 'webp';
    if (a.length > 6 && ascii(a, 0, 3) === 'GIF') return 'gif';
    return '';
  }

  /* ── JPG : APP1(EXIF · XMP) · APP3~APP13 · APP15 · 주석 빼기 (APP0 JFIF · APP2 ICC · APP14 Adobe 는 남김) ── */
  function jpgOrientation(a){
    var o = 2;
    while (o + 4 < a.length && a[o] === 0xFF){
      var m = a[o + 1], len = (a[o + 2] << 8) | a[o + 3];
      if (m === 0xDA) break;
      if (m === 0xE1 && ascii(a, o + 4, 4) === 'Exif'){
        var t = o + 10, le = a[t] === 0x49, rd16 = function(p){ return le ? a[p] | (a[p + 1] << 8) : (a[p] << 8) | a[p + 1]; },
            rd32 = function(p){ return le ? (a[p] | (a[p + 1] << 8) | (a[p + 2] << 16)) + a[p + 3] * 16777216 : a[p] * 16777216 + ((a[p + 1] << 16) | (a[p + 2] << 8) | a[p + 3]); };
        var ifd = t + rd32(t + 4), n = rd16(ifd);
        for (var i = 0; i < n; i++){ var e = ifd + 2 + i * 12; if (e + 10 > a.length) break; if (rd16(e) === 0x0112) return rd16(e + 8); }
        return 1;
      }
      o += 2 + len;
    }
    return 1;
  }
  function jpgStrip(a){
    var parts = [a.subarray(0, 2)], total = 2, o = 2;
    while (o + 4 <= a.length){
      if (a[o] !== 0xFF) return null;                       /* 모양이 이상하면 손대지 않기 */
      var m = a[o + 1];
      if (m === 0xFF){ o++; continue; }
      if (m === 0xDA){ var rest = a.subarray(o); parts.push(rest); total += rest.length; return join(parts, total); }
      if (m === 0xD8 || (m >= 0xD0 && m <= 0xD7) || m === 0x01){ parts.push(a.subarray(o, o + 2)); total += 2; o += 2; continue; }
      var len = (a[o + 2] << 8) | a[o + 3], seg = a.subarray(o, o + 2 + len);
      var drop = m === 0xE1 || m === 0xFE || m === 0xED || (m >= 0xE3 && m <= 0xEC) || m === 0xEF;
      if (!drop){ parts.push(seg); total += seg.length; }
      o += 2 + len;
    }
    return null;
  }

  /* ── PNG : 글 정보 조각 빼기 ── */
  var PNG_DROP = { tEXt: 1, zTXt: 1, iTXt: 1, eXIf: 1, tIME: 1 };
  function pngStrip(a){
    var parts = [a.subarray(0, 8)], total = 8, o = 8;
    while (o + 12 <= a.length){
      var len = ((a[o] << 24) >>> 0) + ((a[o + 1] << 16) | (a[o + 2] << 8) | a[o + 3]), type = ascii(a, o + 4, 4), end = o + 12 + len;
      if (end > a.length) return null;
      if (!PNG_DROP[type]){ var c = a.subarray(o, end); parts.push(c); total += c.length; }
      o = end;
      if (type === 'IEND') break;
    }
    return join(parts, total);
  }

  /* ── WEBP : EXIF · XMP 조각 빼기 ── */
  function webpStrip(a){
    var parts = [], total = 0, o = 12, vp8x = null;
    while (o + 8 <= a.length){
      var type = ascii(a, o, 4), len = a[o + 4] | (a[o + 5] << 8) | (a[o + 6] << 16) | (a[o + 7] * 16777216), end = o + 8 + len + (len & 1);
      if (end > a.length) end = a.length;
      if (type !== 'EXIF' && type !== 'XMP '){ var c = new Uint8Array(a.subarray(o, end)); if (type === 'VP8X') vp8x = c; parts.push(c); total += c.length; }
      o = end;
    }
    if (vp8x && vp8x.length > 8) vp8x[8] &= ~(0x08 | 0x04);   /* EXIF · XMP 있음 표시 끄기 */
    var head = new Uint8Array(12); head.set(a.subarray(0, 12)); var sz = total + 4;
    head[4] = sz & 255; head[5] = (sz >> 8) & 255; head[6] = (sz >> 16) & 255; head[7] = (sz >>> 24) & 255;
    return join([head].concat(parts), total + 12);
  }

  /* ── 그림 그리기 ── */
  function bitmap(blob, raw){
    var opt = raw ? { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } : { imageOrientation: 'from-image' };
    if (window.createImageBitmap) return createImageBitmap(blob, opt).catch(function(){ return createImageBitmap(blob); });
    return Promise.reject(new Error('no bitmap'));
  }
  function toBlob(c, type, q){ return new Promise(function(res, rej){ c.toBlob(function(b){ b ? res(b) : rej(new Error('toBlob')); }, type, q); }); }

  /* NovelAI stealth : 픽셀 끝 비트(열 순서)에 'stealth_png…' / 'stealth_rgb…' 가 있는지 */
  var MAGIC = ['stealth_pnginfo', 'stealth_pngcomp', 'stealth_rgbinfo', 'stealth_rgbcomp'];
  function hasStealth(d, w, h){
    function read(rgb){
      var bits = '', need = 15 * 8, x, y, i, k;
      for (x = 0; x < w && bits.length < need; x++) for (y = 0; y < h && bits.length < need; y++){
        i = (y * w + x) * 4;
        if (rgb){ for (k = 0; k < 3 && bits.length < need; k++) bits += (d[i + k] & 1); }
        else bits += (d[i + 3] & 1);
      }
      var s = ''; for (i = 0; i + 8 <= bits.length; i += 8) s += String.fromCharCode(parseInt(bits.slice(i, i + 8), 2));
      return s;
    }
    var a = read(false), b = read(true);
    return MAGIC.indexOf(a) >= 0 || MAGIC.indexOf(b) >= 0;
  }
  function scrubStealth(blob){
    return bitmap(blob, true).then(function(bm){
      var c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
      var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0); bm.close && bm.close();
      var img = g.getImageData(0, 0, c.width, c.height), d = img.data;
      if (!hasStealth(d, c.width, c.height)) return null;
      for (var i = 0; i < d.length; i += 4){
        var al = d[i + 3]; d[i + 3] = al <= 1 ? 0 : (al | 1);
        var r = (Math.random() * 8) | 0; d[i] ^= r & 1; d[i + 1] ^= (r >> 1) & 1; d[i + 2] ^= (r >> 2) & 1;
      }
      g.putImageData(img, 0, 0);
      return toBlob(c, 'image/png');
    }).catch(function(){ return null; });
  }
  /* 회전 정보가 있는 JPG : 똑바로 세워서 다시 저장 */
  function upright(blob){
    return bitmap(blob, false).then(function(bm){
      var c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
      c.getContext('2d').drawImage(bm, 0, 0); bm.close && bm.close();
      return toBlob(c, 'image/jpeg', 0.92);
    });
  }

  function named(f, ext){
    var n = String(f.name || 'image').replace(/\.[^.]+$/, '');
    return n + '.' + ext;
  }
  function clean(f){
    if (!f || !/^image\//.test(f.type || '') && !/\.(jpe?g|png|webp)$/i.test(f.name || '')) return Promise.resolve(f);
    return f.arrayBuffer().then(function(buf){
      var a = u8(buf), k = kind(f, a), out = null;
      try {
        if (k === 'jpg'){
          var ori = jpgOrientation(a);
          if (ori > 1 && ori <= 8) return upright(new Blob([a], { type: 'image/jpeg' })).then(function(b){ return new File([b], named(f, 'jpg'), { type: 'image/jpeg' }); }, function(){ var s = jpgStrip(a); return s ? new File([s], named(f, 'jpg'), { type: 'image/jpeg' }) : f; });
          out = jpgStrip(a); return out ? new File([out], named(f, 'jpg'), { type: 'image/jpeg' }) : f;
        }
        if (k === 'webp'){ out = webpStrip(a); return out ? new File([out], named(f, 'webp'), { type: 'image/webp' }) : f; }
        if (k === 'png'){
          out = pngStrip(a) || a;
          var stripped = new Blob([out], { type: 'image/png' });
          return scrubStealth(stripped).then(function(b){ return new File([b || stripped], named(f, 'png'), { type: 'image/png' }); });
        }
      } catch(e){}
      return f;                                   /* gif · 모르는 형식 · 깨진 파일은 그대로 */
    }).catch(function(){ return f; });
  }

  /* ── 붙여넣은 사진 중복 ── */
  function unique(files){
    files = Array.prototype.slice.call(files || []);
    return Promise.all(files.map(function(f, i){
      return f.arrayBuffer().then(function(b){
        var ext = ((f.type || '').split('/')[1] || 'png').replace('jpeg', 'jpg');
        var nm = f.name && !/^image\.(png|jpe?g|gif|webp)$/i.test(f.name) ? f.name : 'paste-' + Date.now() + '-' + i + '.' + ext;
        return new File([b], nm, { type: f.type || 'image/png' });
      }).catch(function(){ return f; });
    })).then(function(copies){
      var out = [], seen = [];
      return copies.reduce(function(p, f){
        return p.then(function(){
          if (!/^image\//.test(f.type || '') || /gif$/i.test(f.type)){ out.push(f); return; }
          return createImageBitmap(f).then(function(bm){
            var c = document.createElement('canvas'); c.width = c.height = 12;
            var g = c.getContext('2d'); g.drawImage(bm, 0, 0, 12, 12);
            var fp = { r: bm.width / bm.height, d: g.getImageData(0, 0, 12, 12).data }; bm.close && bm.close();
            var dup = seen.some(function(s){ if (Math.abs(s.r - fp.r) > 0.01) return false; for (var i = 0; i < s.d.length; i++) if (Math.abs(s.d[i] - fp.d[i]) > 24) return false; return true; });
            if (!dup){ seen.push(fp); out.push(f); }
          }, function(){ out.push(f); });
        });
      }, Promise.resolve()).then(function(){ return out; });
    });
  }

  window.SYImg = { clean: clean, unique: unique };
})();
