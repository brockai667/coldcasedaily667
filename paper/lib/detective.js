// v3 (19.11.): DETEKTIV - papierova postavicka (klobuk, plast, fuzy, lupa) vlavo dole, MIMO kamery (vlastne <svg id="det"> nad scenou, pod titulkami).
// Povie hak (pohyb ust podla casov slov VO), otvori spis, odide; na konci sa vrati a polozi otazku. Snimok 0 = posledny snimok (slucka).
//   PF.det.talk(key)          - usta podla slov vety key (VO.words), kratke kyvnutia hlavou
//   PF.det.idle(t0, t1)       - dychanie, mrkanie, lupa sa jemne hybe; vsetko konci v neutrale do t1
//   PF.det.open(t)            - mavnutie rukou (otvara fascikel)
//   PF.det.hide(t, dur) / PF.det.show(t, dur) - odide dole vlavo / vrati sa
PF.det = (function () {
  var NS = "http://www.w3.org/2000/svg", ok = false, X0 = 250, Y0 = 1352;
  var f1 = function (v) { return Math.round(v * 10) / 10; };
  var P = function (d, f, ex) { return '<path d="' + d + '" fill="' + f + '"' + (ex || "") + "/>"; };
  var L = function (d, c, w, ex) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (ex || "") + "/>"; };
  var E = function (x, y, rx, ry, f, ex) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (ex || "") + "/>"; };
  var C = function (x, y, r, f, ex) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (ex || "") + "/>"; };
  var K = { coat: "#b58c55", coatD: "#94703f", coatL: "#c9a067", skin: "#e8b48a", skinD: "#cf9670", hat: "#463428", hatD: "#2b1f17", band: "#1b130e",
            ink: "#2a1d16", shirt: "#efe8da", tie: "#7d2a20", mu: "#4a3426", lens: "#dff0f7", brass: "#c99a3c" };

  function markup() {
    var coat = P("M-262 300 C-258 160 -214 96 -128 70 L-44 40 L44 40 L128 70 C214 96 258 160 262 300 L286 760 L-286 760 Z", K.coat) +
      P("M128 70 C214 96 258 160 262 300 L286 760 L150 760 C170 520 160 260 128 70 Z", K.coatD, ' opacity="0.55"') +
      P("M-44 40 L0 176 L44 40 Z", K.shirt) + P("M-13 58 L13 58 L22 196 L0 222 L-22 196 Z", K.tie) + P("M-15 44 L15 44 L12 66 L-12 66 Z", "#5e1f17") +
      P("M-46 36 L-124 74 L-74 268 L-6 160 Z", K.coatL, ' stroke="' + K.coatD + '" stroke-width="3"') + P("M46 36 L124 74 L74 268 L6 160 Z", K.coatL, ' stroke="' + K.coatD + '" stroke-width="3"') +
      P("M-52 34 L-104 -26 L-30 14 Z M52 34 L104 -26 L30 14 Z", K.coatL, ' stroke="' + K.coatD + '" stroke-width="3"') +
      C(-96, 330, 9, K.coatD) + C(96, 330, 9, K.coatD) + C(-96, 440, 9, K.coatD) + C(96, 440, 9, K.coatD) + L("M-150 120 C-170 260 -150 420 -160 560", K.coatD, 3, ' opacity="0.5"');
    var neck = P("M-34 -40 L34 -40 L38 44 L-38 44 Z", K.skinD);
    var head = E(-84, -112, 16, 25, K.skinD) + E(84, -112, 16, 25, K.skinD) + E(0, -110, 82, 98, K.skin) +
      E(0, -160, 78, 22, "#000", ' opacity="0.16"') + E(0, -44, 62, 36, "#000", ' opacity="0.05"') +
      L("M-60 -146 Q-38 -158 -14 -146", K.hatD, 9) + L("M14 -152 Q38 -170 60 -152", K.hatD, 9) +
      '<g id="det_eyes">' + E(-35, -121, 8.5, 11, K.ink) + E(35, -123, 8.5, 11, K.ink) + C(-32, -125, 2.6, "#fff") + C(38, -127, 2.6, "#fff") + "</g>" +
      P("M-2 -118 Q-20 -80 -8 -70 Q4 -64 14 -72 Q4 -84 -2 -118 Z", K.skinD) +
      E(0, -34, 20, 3, "#5a2a22", ' id="det_mo"') +
      '<g id="det_mu">' + P("M-54 -50 Q-30 -70 0 -60 Q30 -70 54 -50 Q34 -42 0 -50 Q-34 -42 -54 -50 Z", K.mu) + "</g>" +
      E(0, -176, 166, 30, K.hatD) + P("M-98 -182 C-106 -252 -92 -298 -58 -302 Q0 -282 58 -302 C92 -298 106 -252 98 -182 Z", K.hat) +
      P("M-100 -206 Q0 -196 100 -206 L98 -182 Q0 -172 -98 -182 Z", K.band) + L("M-32 -292 Q0 -268 32 -292", K.hatD, 6) +
      L("M-80 -230 C-84 -262 -76 -284 -56 -292", "#6a5242", 6, ' opacity="0.7"') + E(0, -184, 166, 22, "none", ' stroke="#5b4535" stroke-width="3" opacity="0.6"');
    var arm = L("M150 120 L286 186", K.coat, 112) + L("M286 186 L330 -40", K.coat, 94) +
      L("M296 -5 L350 6", K.coatD, 26) + L("M346 -182 L338 -84", "#4a2f1d", 22) + L("M344 -164 L340 -124", "#6b4029", 6, ' opacity="0.6"') +
      C(334, -58, 34, K.skin) + E(312, -76, 14, 20, K.skinD) +
      C(350, -262, 80, K.lens, ' fill-opacity="0.14"') + C(350, -262, 80, "none", ' stroke="' + K.hatD + '" stroke-width="18"') +
      C(350, -262, 80, "none", ' stroke="' + K.brass + '" stroke-width="5"') + L("M302 -300 a60 60 0 0 1 48 -32", "#ffffff", 7, ' opacity="0.55"');
    return '<g id="det_all"><g transform="translate(' + X0 + " " + Y0 + ')" filter="url(#cut)"><g id="det_body">' + coat +
      '<g id="det_arm">' + arm + "</g>" + '<g id="det_head">' + neck + head + "</g></g></g></g>";
  }

  function init() {
    if (ok) return; ok = true;
    var root = document.getElementById("root"), s = document.createElementNS(NS, "svg");
    s.setAttribute("id", "det"); s.setAttribute("viewBox", "0 0 1080 1920");
    s.setAttribute("style", "position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:visible;z-index:6");
    root.insertBefore(s, document.getElementById("hook"));
    s.insertAdjacentHTML("beforeend", markup());
    PF.P("det_all", X0, Y0); PF.P("det_body", 0, 400); PF.P("det_arm", 150, 120); PF.P("det_head", 0, 20); PF.P("det_eyes", 0, -122);
  }

  var odd = function (x) { var n = Math.max(1, Math.round(x)); return n % 2 ? n : n + 1; };
  function blink(t) { PF.X("det_eyes", { sy: 0.1 }, t, 0.06, "power1.in"); PF.X("det_eyes", { sy: 1 }, t + 0.08, 0.08, "power1.out"); }
  function idle(t0, t1) {                 // dych (det_body), lupa (det_arm), mrkanie; vsetky kmity koncia v neutrale do t1
    init(); var L0 = t1 - t0; if (L0 < 0.6) return;
    var n = odd(L0 / 1.25); PF.XY("det_body", { sy: 1.012, ty: -5 }, t0, L0 / (n + 1), "sine.inOut", n);
    var m = odd(L0 / 0.9); PF.XY("det_arm", { r: -3.5 }, t0, L0 / (m + 1), "sine.inOut", m);
    for (var t = t0 + 0.9; t < t1 - 0.3; t += 2.3) blink(t);
  }
  function talk(key) {                    // usta: otvorene na zaciatku slova, pootvorene v strede, zavrete na konci; kyvnutie na dlhsie slova
    init(); var ws = (PF.VO.words || {})[key] || [], st = (PF.VO.start || {})[key] || 0, lastNod = -9;
    ws.forEach(function (w, i) {
      var s = st + w.s, e = st + w.e, d = e - s, big = String(w.w || "").replace(/[^A-Za-z0-9]/g, "").length;
      if (d <= 0.05) return;
      PF.S("#det_mo", { attr: { ry: big > 4 ? 15 : 11 } }, s); PF.S("#det_mu", { attr: { transform: "translate(0 -4)" } }, s);
      if (d > 0.3) { PF.S("#det_mo", { attr: { ry: 5 } }, s + d * 0.4); PF.S("#det_mo", { attr: { ry: 13 } }, s + d * 0.6); }
      else PF.S("#det_mo", { attr: { ry: 7 } }, s + d * 0.55);
      PF.S("#det_mo", { attr: { ry: 3 } }, e - 0.02); PF.S("#det_mu", { attr: { transform: "translate(0 0)" } }, e - 0.02);
      if ((big >= 6 || i === 0) && s - lastNod > 0.7) { PF.X("det_head", { r: i % 2 ? 2.5 : -2.5, ty: 3 }, s, 0.16, "power1.out"); PF.X("det_head", { r: 0, ty: 0 }, s + 0.18, 0.26, "sine.inOut"); lastNod = s; }
    });
  }
  function open(t) { init(); PF.X("det_arm", { r: -16 }, t, 0.18, "power2.out"); PF.X("det_arm", { r: 0 }, t + 0.2, 0.25, "power2.inOut"); }
  function hide(t, dur) { init(); dur = dur || 0.4; PF.X("det_all", { tx: -260, ty: 1000, r: -10 }, t, dur, "power2.in"); PF.S("#det_all", { opacity: 0 }, t + dur); }
  function show(t, dur) { init(); dur = dur || 0.45; PF.S("#det_all", { opacity: 1 }, t); PF.X("det_all", { tx: 0, ty: 0, r: 0 }, t, dur, "back.out(1.4)"); }
  return { init: init, talk: talk, idle: idle, blink: blink, open: open, hide: hide, show: show };
})();
