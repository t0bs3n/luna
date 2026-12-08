
/* metaframe trading card (Luna 1.12). Draws both sides of a character card on canvas, 750 x 1050 each
   (poker-card proportion 2.5 : 3.5). Shared by the game and the take-home page, so the card on screen and
   the saved image are the same picture. Display only: it reads the result, it never changes it.
   MFCard.render(d) -> {front, back} canvases;  MFCard.sheet(d) -> one canvas with both sides;  MFCard.save(d)
   d = {primary, secondary, title, archetype, reading, mates:[a,b], mateSubs, matePortraits, mateFallbacks, dims:[{id,L,R,net}],
        portrait, portraitFallback, assets:{paper, frame, wash, divider}}                                  */
var MFCard = (function () {
  var W = 750, H = 1050;
  var INK = "#2f2418", INK2 = "#5e4e3a", INK3 = "#7d6b52", ACC = "#8c6526";
  var PM = "#a8761f", TS = "#3f6597", PMF = "rgba(192,138,53,0.24)", TSF = "rgba(79,116,166,0.22)";
  var HUE = { learning: "201,150,62", deciding: "122,150,104", creating: "196,120,104", contributing: "88,142,140",
              coping: "96,128,182", communicating: "140,112,170", collaborating: "96,150,120", leading: "186,104,80" };
  var AX = { PM: [["learning", 90], ["creating", 45], ["deciding", 0], ["contributing", 135]],
             TS: [["coping", 90], ["collaborating", 45], ["communicating", 0], ["leading", 135]] };
  var SERIF = "Alegreya, Georgia, 'Iowan Old Style', serif", SCF = "'Alegreya SC', Alegreya, Georgia, serif";
  var cache = {};
  function img(src) {
    if (!src) return Promise.resolve(null);
    if (cache[src]) return cache[src];
    cache[src] = new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); };
      i.onerror = function () { delete cache[src]; res(null); }; i.src = src; });
    return cache[src];
  }
  function fonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(["700 40px Alegreya", "italic 400 24px Alegreya", "400 24px Alegreya", "500 24px 'Alegreya SC'", "700 24px 'Alegreya SC'"]
      .map(function (f) { return document.fonts.load(f).catch(function () {}); }));
  }
  function aan(w) { return /^[AEIOU]/i.test(w || "") ? "an" : "a"; }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w || W; c.height = h || H; return c; }
  // small caps with letter spacing, drawn glyph by glyph (canvas letterSpacing is not everywhere yet)
  function sc(ctx, text, x, y, size, weight, color, align, track) {
    ctx.font = (weight || 500) + " " + size + "px " + SCF; ctx.fillStyle = color; ctx.textAlign = "left";
    var ch = Array.from(String(text).toLowerCase()), sp = (track == null ? 0.08 : track) * size, ws = [], w = 0;
    ch.forEach(function (c) { var m = ctx.measureText(c).width; ws.push(m); w += m + sp; }); w -= sp;
    var cx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    ch.forEach(function (c, i) { ctx.fillText(c, cx, y); cx += ws[i] + sp; });
    return w;
  }
  function wrap(ctx, text, maxW) {
    var words = String(text || "").split(/\s+/).filter(Boolean), lines = [], cur = "";
    words.forEach(function (w) { var t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur); return lines;
  }
  function fit(ctx, text, maxW, maxLines, weightStyle, size, min) {
    for (var s = size; s >= min; s -= 2) { ctx.font = weightStyle + " " + s + "px " + SERIF; var L = wrap(ctx, text, maxW); if (L.length <= maxLines) return { lines: L, size: s }; }
    ctx.font = weightStyle + " " + min + "px " + SERIF; var L2 = wrap(ctx, text, maxW);
    if (L2.length > maxLines) { L2 = L2.slice(0, maxLines); L2[maxLines - 1] = L2[maxLines - 1].replace(/\s+\S*$/, "") + "…"; }
    return { lines: L2, size: min };
  }
  function tint(im, rgb, w, h) { var c = canvas(w, h), x = c.getContext("2d"); x.drawImage(im, 0, 0, w, h);
    x.globalCompositeOperation = "source-in"; x.fillStyle = "rgb(" + rgb + ")"; x.fillRect(0, 0, w, h); return c; }
  function dimOf(d, pole) { for (var i = 0; i < d.dims.length; i++) if (d.dims[i].L === pole || d.dims[i].R === pole) return d.dims[i]; return null; }
  function netOf(d, id) { for (var i = 0; i < d.dims.length; i++) if (d.dims[i].id === id) return d.dims[i]; return null; }
  // tight box around the figure (alpha > 40), so a medallion can show head and shoulders whatever the source
  function bbox(im) {
    if (im._bb) return im._bb;
    var c = canvas(120, 160), x = c.getContext("2d"), d; x.drawImage(im, 0, 0, 120, 160);
    try { d = x.getImageData(0, 0, 120, 160).data; } catch (e) { return (im._bb = { x: 0, y: 0, w: im.width, h: im.height }); }
    var x0 = 120, y0 = 160, x1 = -1, y1 = -1;
    for (var yy = 0; yy < 160; yy++) for (var xx = 0; xx < 120; xx++) if (d[(yy * 120 + xx) * 4 + 3] > 40) {
      if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
    if (x1 < 0) return (im._bb = { x: 0, y: 0, w: im.width, h: im.height });
    var sx = im.width / 120, sy = im.height / 160;
    return (im._bb = { x: x0 * sx, y: y0 * sy, w: (x1 - x0 + 1) * sx, h: (y1 - y0 + 1) * sy });
  }
  function medallion(ctx, im, cx, cy, r, rgb) {
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.closePath();
    ctx.fillStyle = "rgba(" + rgb + ",0.30)"; ctx.fill(); ctx.clip();
    if (im) {   // the whole figure, so the costume shows who it is (the Tank's shield, the Bard's lute)
      var b = bbox(im), k = (2 * r * 0.86) / Math.max(b.h, b.w);
      ctx.drawImage(im, cx - (b.x + b.w / 2) * k, cy - (b.y + b.h / 2) * k + r * 0.04, im.width * k, im.height * k); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.lineWidth = 2.6; ctx.strokeStyle = INK2; ctx.stroke();
  }
  function base(ctx, a) {
    return Promise.all([img(a.paper), img(a.frame)]).then(function (r) {
      if (r[0]) ctx.drawImage(r[0], 0, 0, W, H); else { ctx.fillStyle = "#f4ecdc"; ctx.fillRect(0, 0, W, H); }
      return r[1];
    });
  }
  function centerText(ctx, t, y, font, color) { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = "center"; ctx.fillText(t, W / 2, y); }

  function front(d) {
    var c = canvas(), ctx = c.getContext("2d"), a = d.assets;
    return base(ctx, a).then(function (frameImg) {
      return Promise.all([img(a.wash), img(d.portrait), img(a.divider)]).then(function (r) {
        var wash = r[0], pi = r[1], div = r[2];
        var go = pi ? Promise.resolve(pi) : img(d.portraitFallback);
        return go.then(function (pi2) {
          // lay out from the bottom up, so title length decides how tall the portrait window is
          ctx.textAlign = "center";
          var rd = fit(ctx, d.reading, 590, 2, "italic 400", 25, 21);
          var foot = 1002, readLast = 958, readFirst = readLast - (rd.lines.length - 1) * rd.size * 1.25;
          var archY = readFirst - rd.size * 1.25 - 12;
          var divY = archY - 50, subY = divY - 20;
          var tt = fit(ctx, d.title, 610, 2, "700", 58, 40);
          var titleLast = subY - 44, titleFirst = titleLast - (tt.lines.length - 1) * tt.size * 1.0;
          var portBottom = titleFirst - tt.size * 0.92, portTop = 104;
          // watercolour wash behind the figure, in the primary pole's dimension colour
          var dm = dimOf(d, d.primary), rgb = HUE[dm && dm.id] || "192,150,80";
          if (wash) { var wh = Math.min(640, portBottom - portTop + 40), ww = wh * 0.84; ctx.globalAlpha = 0.92;
            ctx.drawImage(tint(wash, rgb, 320, 380), (W - ww) / 2, portTop - 4, ww, wh); ctx.globalAlpha = 1; }
          if (pi2) {
            var bw = 560, bh = portBottom - portTop, s = Math.min(bw / pi2.width, bh / pi2.height), w = pi2.width * s, h = pi2.height * s;
            ctx.save(); ctx.shadowColor = "rgba(40,28,14,.28)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 7;
            ctx.drawImage(pi2, (W - w) / 2, portBottom - h, w, h); ctx.restore();
          }
          sc(ctx, "the mage tower · metaframe", W / 2, 84, 24, 500, INK2, "center", 0.12);
          ctx.font = "700 " + tt.size + "px " + SERIF; ctx.fillStyle = INK; ctx.textAlign = "center";
          tt.lines.forEach(function (l, i) { ctx.fillText(l, W / 2, titleFirst + i * tt.size * 1.0); });
          sc(ctx, d.primary + "  ·  " + d.secondary, W / 2, subY, 27, 700, ACC, "center", 0.1);
          if (div) ctx.drawImage(div, W / 2 - 160, divY - 20, 320, 40);
          if (d.archetype) centerText(ctx, "You are " + d.archetype, archY, "italic 600 31px " + SERIF, INK);
          ctx.font = "italic 400 " + rd.size + "px " + SERIF; ctx.fillStyle = INK2; ctx.textAlign = "center";
          rd.lines.forEach(function (l, i) { ctx.fillText(l, W / 2, readFirst + i * rd.size * 1.25); });
          sc(ctx, "a reflection, not a ranking", W / 2, foot, 18, 500, INK3, "center", 0.1);
          if (frameImg) ctx.drawImage(frameImg, 0, 0, W, H);
          return c;
        });
      });
    });
  }

  function chart(ctx, d, group, cx, cy, R, fs) {
    var U = function (a) { var r = a * Math.PI / 180; return [Math.cos(r), -Math.sin(r)]; };
    var col = group === "PM" ? PM : TS, fill = group === "PM" ? PMF : TSF, ax = AX[group];
    ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(120,95,55,.55)";
    if (ctx.setLineDash) ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(cx, cy, R * 0.5, 0, 2 * Math.PI); ctx.stroke();
    if (ctx.setLineDash) ctx.setLineDash([]); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.stroke();
    ctx.globalAlpha = 0.45; ctx.strokeStyle = col; ctx.lineWidth = 2.4;
    ax.forEach(function (x) { var u = U(x[1]); ctx.beginPath(); ctx.moveTo(cx + u[0] * R, cy + u[1] * R); ctx.lineTo(cx - u[0] * R, cy - u[1] * R); ctx.stroke(); });
    ctx.globalAlpha = 1;
    var P = ax.map(function (x) { var u = U(x[1]), n = (netOf(d, x[0]) || { net: 0 }).net, mag = Math.min(1, Math.abs(n) / 8), dir = n < 0 ? 1 : -1;
      return [cx + u[0] * R * mag * dir, cy + u[1] * R * mag * dir]; });
    var poly = P.slice().sort(function (p, q) { return Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx); });
    ctx.beginPath(); poly.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3.2; ctx.lineJoin = "round"; ctx.stroke();
    ctx.fillStyle = "#8a7a5c"; ctx.beginPath(); ctx.arc(cx, cy, 3.6, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = col; P.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 6.5, 0, 2 * Math.PI); ctx.fill(); });
    ax.forEach(function (x) {
      var dm = netOf(d, x[0]) || { L: "", R: "", net: 0 }, u = U(x[1]), n = dm.net;
      var tip = function (v, name, lean) {
        var off = R + 14 + (Math.abs(v[1]) > 0.4 ? fs * 0.75 : 0), lx = cx + v[0] * off, ly = cy + v[1] * off;
        ctx.textAlign = v[0] > 0.3 ? "left" : v[0] < -0.3 ? "right" : "center";
        ctx.font = (lean ? "700 " : "400 ") + fs + "px " + SERIF; ctx.fillStyle = lean ? col : INK2;
        ctx.fillText(name, lx, ly + fs * 0.35);
      };
      tip(u, dm.L, n < -1); tip([-u[0], -u[1]], dm.R, n > 1);
    });
  }

  function back(d) {
    var c = canvas(), ctx = c.getContext("2d"), a = d.assets, m = d.mates || [], mp = d.matePortraits || [], mf = d.mateFallbacks || [];
    var loads = [0, 1].map(function (k) { return img(mp[k]).then(function (im) { return im || img(mf[k]); }); });
    var symbols = [0, 1].map(function (k) { return d.mateSymbols && d.mateSymbols[k] ? img(d.mateSymbols[k]) : Promise.resolve(null); });
    return Promise.all([base(ctx, a)].concat(loads, symbols)).then(function (r) {
      var frameImg = r[0];
      sc(ctx, "stat card", W / 2, 80, 21, 500, INK2, "center", 0.14);
      var tt = fit(ctx, d.title, 600, 1, "700", 36, 26);
      centerText(ctx, tt.lines[0], 122, "700 " + tt.size + "px " + SERIF, INK);
      sc(ctx, d.primary + "  \u00b7  " + d.secondary, W / 2, 155, 21, 700, ACC, "center", 0.1);
      var head2 = function (label, sub, y, col) {         // "personal mastery  + what you bring" on one line
        var wl = sc(canvas(10, 10).getContext("2d"), label, 0, 0, 22, 700, col, "left", 0.1);
        ctx.font = "italic 400 19px " + SERIF; var ws = ctx.measureText(sub).width, x0 = W / 2 - (wl + 14 + ws) / 2;
        sc(ctx, label, x0, y, 22, 700, col, "left", 0.1);
        ctx.font = "italic 400 19px " + SERIF; ctx.fillStyle = INK3; ctx.textAlign = "left"; ctx.fillText(sub, x0 + wl + 14, y);
      };
      head2("personal mastery", "+ what you bring", 200, PM);
      chart(ctx, d, "PM", W / 2, 340, 86, 20);
      head2("team synergy", "\u00d7 how you multiply", 498, TS);
      chart(ctx, d, "TS", W / 2, 640, 86, 20);
      if (m.length === 2) {
        ctx.strokeStyle = "rgba(74,58,40,.35)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(150, 790); ctx.lineTo(W - 150, 790); ctx.stroke();
        sc(ctx, "who to look out for", W / 2, 826, 23, 700, ACC, "center", 0.1);
        var hl = "They come at the work from your other side, so they could help you.", hs = 19;
        ctx.font = "italic 400 " + hs + "px " + SERIF; while (hs > 15 && ctx.measureText(hl).width > 600) { hs--; ctx.font = "italic 400 " + hs + "px " + SERIF; }
        centerText(ctx, hl, 852, "italic 400 " + hs + "px " + SERIF, INK3);
        [0, 1].forEach(function (k) {
          var col = k === 0 ? 70 : W / 2 + 10, cx = col + 48, cy = 916, dm = dimOf(d, m[k]);
          medallion(ctx, r[1 + k], cx, cy, 44, HUE[dm && dm.id] || "192,150,80");
          ctx.textAlign = "left"; ctx.fillStyle = INK; ctx.font = "700 24px " + SERIF;
          var nm = aan(m[k]).charAt(0).toUpperCase() + aan(m[k]).slice(1) + " " + m[k];
          ctx.fillText(nm, col + 104, 908);
          if (r[3 + k]) ctx.drawImage(r[3 + k], col + 104 + ctx.measureText(nm).width + 10, 883, 32, 32);   // the metaframe symbol of that Style
          var sub = (d.mateSubs || [])[k] || "", fs = 19; ctx.font = "italic 400 " + fs + "px " + SERIF;
          while (fs > 14 && ctx.measureText(sub).width > 230) { fs--; ctx.font = "italic 400 " + fs + "px " + SERIF; }
          ctx.fillStyle = INK2; ctx.fillText(sub, col + 104, 936);
        });
      }
      sc(ctx, "indicative preferences \u00b7 not for hiring or selection", W / 2, 1002, 16, 500, INK3, "center", 0.08);
      if (frameImg) ctx.drawImage(frameImg, 0, 0, W, H);
      return c;
    });
  }

  function render(d) { return fonts().then(function () { return Promise.all([front(d), back(d)]); }).then(function (r) { return { front: r[0], back: r[1] }; }); }

  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function sheet(d) {
    return render(d).then(function (r) {
      var G = 56, SW = 2 * W + 3 * G, SH = H + 2 * G + 40, c = canvas(SW, SH), ctx = c.getContext("2d");
      ctx.fillStyle = "#e6dcc6"; ctx.fillRect(0, 0, SW, SH);
      return img(d.assets.paper).then(function (p) {
        if (p) { ctx.globalAlpha = 0.55; ctx.drawImage(p, 0, 0, SW, SH); ctx.globalAlpha = 1; }
        [r.front, r.back].forEach(function (cv, i) {
          var x = G + i * (W + G), y = G;
          ctx.save(); ctx.shadowColor = "rgba(30,20,10,.35)"; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
          rrect(ctx, x, y, W, H, 24); ctx.fillStyle = "#efe5cf"; ctx.fill(); ctx.restore();
          ctx.save(); rrect(ctx, x, y, W, H, 24); ctx.clip(); ctx.drawImage(cv, x, y); ctx.restore();
        });
        sc(ctx, "my metaframe card · the mage tower of choice", SW / 2, SH - 40, 22, 500, INK2, "center", 0.12);
        ctx.font = "italic 400 15px " + SERIF; ctx.fillStyle = INK3; ctx.textAlign = "center"; ctx.fillText("Illustrations made with AI image tools and reviewed by the metaframe team.", SW / 2, SH - 16);
        return c;
      });
    });
  }
  function save(d) {
    return sheet(d).then(function (c) {
      return new Promise(function (done) {
        c.toBlob(function (blob) {
          if (!blob) return done(false);
          var nm = "my-metaframe-card-" + String(d.primary || "card").replace(/\s+/g, "-").toLowerCase() + ".png";
          var touch = (navigator.maxTouchPoints > 0) || /iPad|iPhone|iPod/.test(navigator.userAgent || "");
          if (touch) { try { var f = new File([blob], nm, { type: "image/png" });
            if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: "My metaframe card" }).catch(function () {}); return done(true); } } catch (e) {} }
          var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nm; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); done(true);
        }, "image/png");
      });
    });
  }
  return { render: render, sheet: sheet, save: save, W: W, H: H };
})();

