/* scene.js - draws everything: the sky, the mountains, the rock layers, and the
   things buried in them. All of it is SVG made here, so there are no image files.
   app.js decides what goes on the page; this file only knows how to draw. */
var Scene = (function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";

  function svg(tag, attrs, kids) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (k) { n.appendChild(k); });
    return n;
  }
  // Random numbers that come out the same every visit, so the rocks don't move.
  function seeded(seed) {
    var s = 0;
    String(seed).split("").forEach(function (c) { s = (s * 31 + c.charCodeAt(0)) | 0; });
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- color ---------- */
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, t) {
    a = rgb(a); b = rgb(b);
    return "#" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0"); }).join("");
  }
  // Topsoil down through red and orange rock, then the greens and blues of
  // Arizona copper ore, then bedrock.
  var ROCK = ["#2b1428", "#5c1d2e", "#97332b", "#cd5c2b", "#e6a042", "#d3b65c", "#6fa27c",
              "#1f8d86", "#17647f", "#1e4076", "#19214f", "#0a0c20"];
  function rock(t) {
    var x = t * (ROCK.length - 1), i = Math.min(Math.floor(x), ROCK.length - 2);
    return mix(ROCK[i], ROCK[i + 1], x - i);
  }
  function luminance(h) {
    var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  // whichever of near-white or near-black reads better on this rock
  function ink(h) { var l = luminance(h); return (1.05 / (l + 0.05)) >= ((l + 0.05) / 0.056) ? "#ffffff" : "#160a14"; }

  /* ---------- above ground ---------- */
  function ridge(rnd, base, height, steps, rough) {
    var d = "M-200,1500 L-200," + base, y = 0;
    for (var i = 0; i <= steps; i++) {
      y = y * 0.72 + (rnd() - 0.5) * height;
      d += " L" + (-200 + i * 2000 / steps + (rnd() - 0.5) * rough).toFixed(1) + "," + (base + y).toFixed(1);
    }
    return d + " L1800,1500 Z";
  }
  function saguaro(x, y, h, color, flip) {
    var w = h * 0.1, s = flip ? -1 : 1;
    function arm(side, at, out, up) {
      return "M" + x + "," + (y - h * at) + " h" + side * (out - w * 0.9) + " q" + side * w * 0.9 + ",0 " + side * w * 0.9 + "," + -w * 0.9 + " v" + -up;
    }
    return svg("g", { fill: "none", stroke: color, "stroke-linecap": "round" }, [
      svg("path", { d: "M" + x + "," + (y + 12) + " V" + (y - h), "stroke-width": w * 1.35 }),
      svg("path", { d: arm(s, 0.42, h * 0.23, h * 0.26), "stroke-width": w }),
      svg("path", { d: arm(-s, 0.55, h * 0.2, h * 0.17), "stroke-width": w })
    ]);
  }

  // engraving-style hatching, so the art looks printed and not flat vector
  var hatches = 0;
  function hatch(color, gap, angle, width) {
    var id = "hatch" + (hatches++);
    var pat = svg("pattern", { id: id, width: gap, height: gap, patternUnits: "userSpaceOnUse", patternTransform: "rotate(" + angle + ")" },
      [svg("line", { x1: 0, y1: 0, x2: 0, y2: gap, stroke: color, "stroke-width": width || 1.3 })]);
    return { def: svg("defs", {}, [pat]), fill: "url(#" + id + ")" };
  }
  function inked(attrs, w) {
    attrs.stroke = attrs.stroke || "#1a1233"; attrs["stroke-width"] = w || 2.2;
    attrs["stroke-linejoin"] = "round"; attrs["vector-effect"] = "non-scaling-stroke";
    return svg("path", attrs);
  }

  function layer(name, kids) {
    var s = svg("svg", { viewBox: "0 0 1600 900", preserveAspectRatio: "xMidYMax slice", "aria-hidden": "true", "class": "layer " + name }, kids);
    return s;
  }

  function sky(stage, title) {
    var rnd = seeded("phoenix"), i, kids = [], L = {};

    for (i = 0; i < 170; i++) kids.push(svg("circle", { cx: rnd() * 1600, cy: Math.pow(rnd(), 1.3) * 640, r: 0.6 + rnd() * rnd() * 2, fill: "#fff", opacity: 0.4 + rnd() * 0.6 }));
    L.night = document.createElement("div");
    L.night.className = "night";
    L.night.appendChild(layer("", kids));

    L.sun = document.createElement("div");
    L.sun.className = "sun";

    // long flat clouds, darker underneath, like a block print
    L.clouds = layer("clouds", [[180, 455, 520], [980, 385, 460], [1180, 505, 620], [-60, 560, 480]].map(function (c, n) {
      var x = c[0], y = c[1], w = c[2], h = 9 + n * 2;
      return svg("path", { fill: n % 2 ? "#f2a65e" : "#e98a5b", opacity: 0.75,
        d: "M" + x + "," + y + " q" + w * 0.2 + "," + -h * 2 + " " + w * 0.42 + "," + -h * 0.8 + " t" + w * 0.58 + "," + h * 0.9 + " q" + -w * 0.3 + "," + h * 1.1 + " " + -w * 0.55 + "," + h * 0.5 + " t" + -w * 0.45 + "," + -h * 0.6 + "Z" });
    }));

    var farD = ridge(rnd, 600, 90, 46, 18), farH = hatch("#6c5a90", 9, -40, 1.6);
    L.far = layer("far", [farH.def,
      inked({ d: farD, fill: "#8d6f98" }, 1.6),
      svg("path", { d: farD, fill: farH.fill, opacity: 0.55 }),
      inked({ d: ridge(rnd, 650, 60, 60, 14), fill: "#6c5a90" }, 1.6)
    ]);

    // Camelback Mountain, head on the left and hump on the right
    var camel = "M-200,1500 L-200,742 L60,728 L190,706 L300,690 L372,652 L408,640 L446,598 L470,590 L498,552 L532,540 L566,534 L590,544 L606,574 L634,590 L652,618 L700,628 L742,600 L778,588 L812,546 L850,526 L880,486 L922,462 L950,436 L1000,424 L1040,430 L1076,452 L1104,460 L1140,506 L1186,530 L1226,578 L1288,604 L1344,648 L1430,676 L1520,704 L1800,730 L1800,1500 Z";
    var lit = hatch("#8a5c86", 7, -32, 1.8), dark = hatch("#262355", 6, 28, 1.6);
    L.camel = layer("camel", [lit.def, dark.def,
      inked({ d: camel, fill: "#3d3a73" }, 2.6),
      svg("path", { d: camel, fill: dark.fill, opacity: 0.7 }),
      // faces still catching the light
      svg("path", { fill: lit.fill, d: "M950,436 L1000,424 L1040,430 L1022,470 L1046,520 L1010,566 L1030,640 L972,598 L984,530 L946,492Z M1104,460 L1140,506 L1186,530 L1168,566 L1204,626 L1140,590 L1120,530Z M532,540 L566,534 L590,544 L580,580 L600,628 L560,606 L546,570Z M1226,578 L1288,604 L1270,640 L1236,622Z" }),
      svg("path", { fill: "#2f2d62", d: "M880,486 L922,462 L906,520 L926,576 L880,640 L860,580Z M498,552 L470,590 L486,640 L454,668 L446,598Z M812,546 L850,526 L832,600 L800,640Z" })
    ]);

    kids = [svg("path", { d: ridge(rnd, 742, 26, 50, 16), fill: "#2c2757" })];
    L.lights = svg("g", {});
    for (i = 0; i < 190; i++) {
      var lx = rnd() * 1600;
      L.lights.appendChild(svg("rect", { x: lx, y: 748 + rnd() * 46, width: 1.5 + rnd() * 2.5, height: 1.5 + rnd() * 2, fill: rnd() < 0.8 ? "#ffd27a" : "#fff", opacity: 0.4 + rnd() * 0.6 }));
    }
    kids.push(L.lights);
    L.valley = layer("valley", kids);

    L.near = layer("near", [
      saguaro(250, 806, 190, "#1d1738", false), saguaro(390, 814, 92, "#1d1738", true),
      saguaro(1330, 808, 230, "#1d1738", true), saguaro(1466, 818, 120, "#1d1738", false), saguaro(800, 826, 70, "#1d1738", false),
      svg("path", { d: ridge(rnd, 812, 22, 60, 12), fill: "#1d1738" })
    ]);

    // the name sits between the sky and the mountain, so it can set behind it
    [L.night, L.sun, L.clouds].forEach(function (n) { stage.insertBefore(n, title); });
    // darkens the mountains as night comes in
    L.shade = document.createElement("div");
    L.shade.className = "shade";
    [L.far, L.camel, L.shade, L.valley, L.near].forEach(function (n) { stage.appendChild(n); });
    L.title = title;
    return L;
  }

  // On screens wider than the drawing, stretch it sideways instead of scaling it
  // up, or the mountains grow tall enough to cover the text.
  function fitSky(stage, w, h) {
    stage.querySelectorAll("svg.layer").forEach(function (s) {
      s.setAttribute("preserveAspectRatio", w / h > 16 / 9 ? "none" : "xMidYMax slice");
    });
  }

  // p runs 0 to 1 while the sky is pinned. Closer things travel further.
  function moveSky(L, p, mouse) {
    function to(n, x, y) { n.style.transform = "translate3d(" + (x * mouse).toFixed(2) + "px," + (y * p).toFixed(2) + "vh,0)"; }
    to(L.sun, -4, 46); to(L.clouds, -8, 12); to(L.title, -6, 62);
    to(L.far, -10, -3); to(L.camel, -18, -9); to(L.valley, -30, -17); to(L.near, -52, -24);
    L.night.style.opacity = Math.min(1, p * 1.25).toFixed(3);
    L.shade.style.opacity = (p * 0.72).toFixed(3);
    L.clouds.style.opacity = Math.max(0, 1 - p * 1.5).toFixed(3);
    L.lights.style.opacity = Math.min(1, 0.15 + p * 1.6).toFixed(3);
  }

  /* ---------- rock ---------- */
  // the wavy top of a layer, drawn over the bottom of the one above
  function edge(color, seed) {
    var rnd = seeded("edge" + seed), d = "M0,121 L0,60", x, y = 60, ink = mix(color, "#000000", 0.45);
    for (x = 0; x <= 1600; x += 14 + rnd() * 26) {
      y = Math.max(12, Math.min(104, y * 0.8 + 12 + (rnd() - 0.5) * 34));
      d += " L" + x.toFixed(1) + "," + y.toFixed(1);
    }
    d += " L1600," + y.toFixed(1);
    return svg("svg", { viewBox: "0 0 1600 120", preserveAspectRatio: "none", "class": "edge", "aria-hidden": "true" }, [
      svg("path", { d: d + " L1600,121 L0,121 Z", fill: color }),
      svg("path", { d: d.replace("M0,121 L0,60", "M0,60"), fill: "none", stroke: ink, "stroke-width": 2, "vector-effect": "non-scaling-stroke", "stroke-linejoin": "round" })
    ]);
  }
  // thin beds of sediment running through a layer
  function beds(color, seed) {
    var rnd = seeded("beds" + seed), out = [], i, x, d, h = hatch(mix(color, "#000000", 0.22), 8, 50, 1.2);
    out.push(h.def);
    for (i = 0; i < 6; i++) {
      var y = 90 + i * 150 + rnd() * 80, thick = 5 + rnd() * rnd() * 60;
      d = "M0," + y;
      for (x = 0; x < 1600; x += 400) d += " q100," + ((rnd() - 0.5) * 60).toFixed(1) + " 200,0 t200,0";
      out.push(svg("path", { d: d + " v" + thick + " " + "H0 Z", fill: rnd() < 0.5 ? mix(color, "#000000", 0.1) : mix(color, "#ffffff", 0.07) }));
      if (i % 2) out.push(svg("path", { d: d + " v" + (thick + 26) + " H0 Z", fill: h.fill, opacity: 0.6 }));
    }
    return svg("svg", { viewBox: "0 0 1600 1000", preserveAspectRatio: "none", "class": "beds", "aria-hidden": "true" }, out);
  }
  function stones(color, seed) {
    var rnd = seeded("stones" + seed), out = [], i, k;
    for (i = 0; i < 22; i++) {
      var x = rnd() * 1600, y = rnd() * 1000, r = 5 + rnd() * rnd() * 34, pts = [], n = 6 + Math.floor(rnd() * 3), turn = rnd() * 6;
      for (k = 0; k < n; k++) { var a = turn + k / n * 6.283, q = r * (0.75 + rnd() * 0.4); pts.push((x + Math.cos(a) * q * 1.4).toFixed(1) + "," + (y + Math.sin(a) * q * 0.8).toFixed(1)); }
      out.push(svg("polygon", { points: pts.join(" "), fill: mix(color, rnd() < 0.5 ? "#000000" : "#ffffff", 0.16), stroke: mix(color, "#000000", 0.4), "stroke-width": 1.4, "stroke-linejoin": "round" }));
    }
    return svg("svg", { viewBox: "0 0 1600 1000", preserveAspectRatio: "xMidYMid slice", "class": "stones", "aria-hidden": "true" }, out);
  }

  /* ---------- things buried in the rock ---------- */
  function line(d, w, c) { return svg("path", { d: d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }); }
  function shell(cx, cy, size, c, dark) {
    var g = [], i, a, r, d = "";
    g.push(svg("circle", { cx: cx, cy: cy, r: size, fill: c }));
    for (i = 0; i <= 150; i++) { a = i / 150 * 6.283 * 2.9; r = size * Math.pow(i / 150, 1.25); d += (i ? " L" : "M") + (cx + Math.cos(a) * r).toFixed(1) + "," + (cy + Math.sin(a) * r).toFixed(1); }
    g.push(line(d, size * 0.045, dark));
    for (i = 0; i < 30; i++) { a = i / 30 * 6.283; g.push(line("M" + (cx + Math.cos(a) * size * 0.72) + "," + (cy + Math.sin(a) * size * 0.72) + " L" + (cx + Math.cos(a + 0.13) * size * 0.95) + "," + (cy + Math.sin(a + 0.13) * size * 0.95), size * 0.028, dark)); }
    return svg("g", {}, g);
  }
  function box(x, y, w, h, r, c) { return svg("rect", { x: x, y: y, width: w, height: h, rx: r, fill: c }); }
  function dot(x, y, r, c, cls) { return svg("circle", { cx: x, cy: y, r: r, fill: c, "class": cls || "" }); }

  var THINGS = {
    rack: function (c, k) {
      var g = [box(170, 20, 270, 420, 10, c)];
      for (var i = 0; i < 6; i++) {
        var y = 44 + i * 64;
        g.push(box(190, y, 230, 50, 4, k));
        for (var j = 0; j < 7; j++) g.push(box(204 + j * 19, y + 12, 10, 26, 2, c));
        g.push(dot(366, y + 25, 6, c), dot(390, y + 25, 7, i === 1 ? "#7dffa0" : c, i === 1 ? "led" : ""));
      }
      return g.concat([line("M170,300 L226,282 L212,330 L262,352", 6, k)]);
    },
    drive: function (c, k) {
      return [box(150, 40, 300, 390, 18, c), dot(300, 190, 124, k), dot(300, 190, 112, c), dot(300, 190, 74, k), dot(300, 190, 70, c), dot(300, 190, 30, k),
        line("M404,372 L330,236", 22, k), dot(404, 372, 32, k), dot(404, 372, 12, c),
        dot(176, 66, 9, k), dot(424, 66, 9, k), dot(176, 404, 9, k), box(206, 372, 110, 30, 4, k)];
    },
    monitor: function (c, k) {
      return [box(70, 50, 460, 300, 18, c), box(94, 74, 412, 252, 6, k), line("M300,350 V410", 54, c), line("M200,424 H400", 26, c),
        line("M130,120 H250 M130,156 H330 M130,192 H210", 10, c), line("M506,90 L410,150 L440,200 L350,262 L372,326", 5, c)];
    },
    "switch": function (c, k) {
      var g = [box(30, 130, 540, 170, 12, c)];
      for (var i = 0; i < 16; i++) { var x = 60 + (i % 8) * 52, y = 156 + Math.floor(i / 8) * 64; g.push(box(x, y, 40, 40, 3, k), box(x + 12, y + 28, 16, 12, 0, c)); }
      return g.concat([dot(510, 176, 9, "#7dffa0", "led"), dot(540, 176, 9, k), line("M132,264 C132,400 240,330 250,450", 13, c), line("M288,264 C290,380 400,340 440,440", 13, c)]);
    },
    // a python, for Python
    snake: function (c, k) {
      var g = [], i, d = "", n = 46;
      function at(t) { return [50 + 450 * t, 235 + Math.sin(t * 9.4) * 110 * (1 - t * 0.35)]; }
      for (i = 0; i <= n; i++) {
        var t = i / n, p = at(t), q = at(t + 0.01), a = Math.atan2(q[1] - p[1], q[0] - p[0]), len = 46 * Math.sin(Math.min(1, t * 1.25 + 0.1) * 2.6);
        d += (i ? " L" : "M") + p[0] + "," + p[1];
        if (i % 1 === 0 && i < n - 1) [1, -1].forEach(function (s) {
          var x = p[0] - Math.sin(a) * len * s, y = p[1] + Math.cos(a) * len * s;
          g.push(line("M" + p[0] + "," + p[1] + " Q" + (x + Math.cos(a) * 4) + "," + (y + Math.sin(a) * 4) + " " + (x - Math.cos(a) * 16) + "," + (y - Math.sin(a) * 16), 4.5, c));
        });
      }
      g.push(line(d, 12, c));
      var h = at(1);
      g.push(svg("path", { fill: c, d: "M" + (h[0] - 12) + "," + (h[1] - 22) + " q40,-26 78,0 q24,18 14,30 q-40,30 -92,14Z" }), dot(h[0] + 34, h[1] - 8, 9, k));
      return g;
    },
    shell: function (c, k) { return [shell(300, 230, 200, c, k)]; }
  };
  function buried(name, color, seed) {
    var tilt = (seeded("tilt" + seed)() - 0.5) * 26;
    var light = luminance(color) > 0.3;
    var c = mix(color, light ? "#000000" : "#ffffff", light ? 0.42 : 0.5), k = mix(color, "#000000", light ? 0.08 : 0.3);
    if (!light) k = mix(color, "#000000", 0.25);
    return svg("svg", { viewBox: "-40 -40 680 560", "class": "buried", "aria-hidden": "true" },
      [svg("g", { transform: "rotate(" + tilt.toFixed(1) + " 300 230)" }, (has(THINGS, name) ? THINGS[name] : THINGS.shell)(c, k))]);
  }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  // my house, at the surface, where the cable starts
  function house() {
    var c = "#54304f";
    return svg("svg", { viewBox: "0 0 260 150", "class": "house", "aria-hidden": "true" }, [
      saguaro(222, 146, 96, "#2b1428", false),
      svg("path", { fill: c, d: "M14,150 V74 H6 V62 H176 V74 H168 V150Z M120,62 V40 H138 V62Z" }),
      box(34, 88, 38, 28, 0, "#ffcf6b"), box(52, 88, 3, 28, 0, c), box(104, 92, 28, 58, 0, "#2b1428")
    ]);
  }

  return { svg: svg, sky: sky, moveSky: moveSky, fitSky: fitSky, rock: rock, ink: ink, mix: mix, edge: edge, beds: beds, stones: stones, buried: buried, house: house };
})();
