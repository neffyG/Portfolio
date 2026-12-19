/* app.js - what goes on the page, where it comes from, and the scrolling.
   The drawings are in scene.js.

   Projects are read from my it-lab-journal repository on GitHub, so a new
   writeup there becomes a new layer without editing this file. */

// If another site loads this page inside a frame, break out of it. A CSP in a
// meta tag can't block framing, and GitHub Pages doesn't allow custom headers.
(function () {
  if (window.top !== window.self) {
    try { window.top.location = window.self.location; }
    catch (e) { document.body.innerHTML = ""; }
  }
})();

(function () {
  "use strict";

  /* ---------- 1. settings ---------- */
  var GH_USER = "neffyG";

  // The only repo the site reads. Each writeup inside one of its folders is a
  // project:  homelab/03-domain-controller-vm.md  or  python/log-parser/README.md
  // A folder's own README (homelab/README.md) is an overview, so it's skipped.
  var JOURNAL = "it-lab-journal";

  // What each folder is called on the site, and what is buried in its layers.
  // With more than one drawing, the lab's number picks which one it gets.
  var AREAS = {
    homelab:  { name: "Home lab", art: ["monitor", "drive", "rack", "switch"] },
    linux:    { name: "Linux",    art: ["shell"] },
    python:   { name: "Python",   art: ["snake"] },
    sql:      { name: "SQL",      art: ["drive"] },
    security: { name: "Security", art: ["switch"] },
    cloud:    { name: "Cloud",    art: ["rack"] },
    web:      { name: "Web",      art: ["monitor"] }
  };

  var CACHE_MINUTES = 10;

  /* ---------- 2. my info ---------- */
  var LINKS = {
    email: ["neftaligarcialopez2914@gmail.com", "mailto:neftaligarcialopez2914@gmail.com"],
    phone: ["(602) 733-8776", "tel:+16027338776"],
    github: ["github.com/neffyG", "https://github.com/neffyG"],
    linkedin: ["linkedin.com/in/neftaligarcialopez2914", "https://www.linkedin.com/in/neftaligarcialopez2914"]
  };

  var JOBS = [
    { role: "IT Coordinator", where: "DLC Resources", when: "Nov 2026 to now", did: [
      "Manage user accounts and access in on-premises Active Directory and Entra ID, and join computers to the domain.",
      "Manage Exchange mailboxes and email for staff.",
      "Review security policies and manage endpoint protection with BitLocker and Microsoft Defender.",
      "Manage company iPhones and Macs with Apple Business Manager and Mosyle MDM, moving staff from personal iCloud to Managed Apple Accounts.",
      "Scoped upgrades for two drone-imagery and AI workstations, choosing a custom 64 GB build and a RAM upgrade over buying new machines.",
      "Write a monthly security-awareness newsletter for staff on phishing, business email compromise, and safe AI use.",
      "Run and terminate Ethernet cable for new desks and patch them into the switch.",
      "Built a web app for the company holiday giveaway (Vercel, Neon Postgres) and help maintain the company WordPress site.",
      "Support staff in English and Spanish."
    ]},
    { role: "IT Intern", where: "Mission Healthcare, Phoenix", when: "Mar 2025 to Nov 2025", did: [
      "Administered Microsoft 365 and Azure for 150+ users: accounts, licensing, and group-based access.",
      "Automated routine diagnostics and patch deployment with PowerShell.",
      "Set up endpoint security and compliance policies for Windows and macOS.",
      "Supported clinical staff in English and Spanish."
    ]},
    { role: "Technical Assistant", where: "Hospice of the Valley, Phoenix", when: "Jul 2024 to Nov 2025", did: [
      "Supported clinical staff with device and software issues, mostly Citrix, in English and Spanish.",
      "Worked tickets across tiers 1 to 3, mostly account and Exchange email problems.",
      "Investigated suspicious email with Exchange message trace and Proofpoint, checked sender IPs, and blocked malicious senders.",
      "Set up remote access for users with RDP files and Duo two-factor authentication into the domain.",
      "Exported mailboxes to PST and archived them on the server when users left.",
      "Ran and terminated Ethernet cable for new desks and patched them into the switch."
    ]},
    { role: "Instructional Aide", where: "Arizona State University, Tempe", when: "Aug 2023 to May 2024", did: [
      "Helped 80+ students through C++ and Python labs, mostly with debugging and algorithm design.",
      "Wrote scripts that cut down grading time."
    ]}
  ];

  var SKILLS = [
    ["Networking", "TCP/IP, DNS, DHCP, NAT, and firewall rules. pfSense in my home lab."],
    ["Identity", "Active Directory, Entra ID, and Microsoft 365."],
    ["Systems", "Windows, Windows Server, Ubuntu Server, and VMware Workstation."],
    ["Code", "PowerShell, Python, and Bash day to day. C++, Java, and JavaScript from school."],
    ["Tools", "Git, Wireshark, and Nmap."]
  ];

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }

  // el("a", {href: "#/about"}, "About") builds an element. Text always goes in
  // as text, never as markup, so nothing from GitHub can turn into HTML here.
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    [].concat(kids == null ? [] : kids).forEach(function (k) {
      n.appendChild(typeof k === "string" ? document.createTextNode(k) : k);
    });
    return n;
  }
  function ext(text, href) {
    return el("a", /^http/.test(href) ? { href: href, target: "_blank", rel: "noopener noreferrer" } : { href: href }, text);
  }
  function slugify(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function when(iso) {
    return iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "";
  }
  function has(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }

  /* ---------- 3. GitHub ---------- */
  var projects = null;       // the finished list, once loaded
  var loading = null;        // the promise, so we only ever load once per visit
  var readmes = {};

  var API = "https://api.github.com/repos/" + GH_USER + "/" + JOURNAL;

  function getJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("GitHub returned " + r.status);
      return r.json();
    });
  }
  function rawURL(repo, branch, path) {
    return "https://raw.githubusercontent.com/" + [GH_USER, repo, branch].concat(path.split("/")).map(encodeURIComponent).join("/");
  }
  function getText(repo, branch, path) {
    var url = rawURL(repo, branch, path);
    if (!readmes[url]) {
      readmes[url] = fetch(url).then(function (r) {
        if (r.status === 404) return "";
        if (!r.ok) throw new Error("GitHub returned " + r.status);
        return r.text();
      });
      readmes[url].catch(function () { delete readmes[url]; });
    }
    return readmes[url];
  }

  // Title and first real paragraph of a markdown file.
  // A writeup can set its own one-line summary for the site with
  // <!-- summary: ... --> under the title. Otherwise the first paragraph is used.
  function skim(md) {
    var title = "", para = "", set = /<!--\s*summary:\s*([\s\S]*?)-->/i.exec(md || "");
    marked.lexer(md || "").some(function (t) {
      if (t.type === "heading" && !title) title = t.text;
      if (t.type === "paragraph" && !/^\s*[!<]|^\[!/.test(t.text)) para = t.text;
      return para;
    });
    function plain(s) {
      return s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*`]|<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    }
    para = plain(set ? set[1] : para);
    if (para.length > 180) para = para.slice(0, 180).replace(/\s+\S*$/, "") + "…";
    return { title: plain(title), para: para };
  }

  // The day a writeup was first added. That never changes, so it is only looked
  // up once: known dates come from projects.json or this browser's saved copy.
  function dateAdded(path, known) {
    if (known[path]) return Promise.resolve(known[path]);
    return getJSON(API + "/commits?per_page=100&path=" + encodeURIComponent(path)).then(function (c) {
      return c.length ? c[c.length - 1].commit.author.date : "";
    }).catch(function () { return ""; });
  }

  function fromJournal(repo, known) {
    var branch = repo.default_branch;
    return getJSON(API + "/git/trees/" + branch + "?recursive=1").then(function (t) {
      return Promise.all(t.tree.filter(function (f) {
        return f.type === "blob" && /^[^.\/][^\/]*\/.+\.md$/i.test(f.path) && !/^[^\/]+\/readme\.md$/i.test(f.path);
      }).map(function (f) {
        var parts = f.path.split("/");
        var file = parts.pop().replace(/\.md$/i, "");
        var name = /^readme$/i.test(file) ? parts[parts.length - 1] : file;
        var number = parseInt(name, 10) || 1;
        name = name.replace(/^\d+[-_ ]*/, "");
        var area = (has(AREAS, parts[0]) && AREAS[parts[0]]) || { name: parts[0], art: ["shell"] };
        return Promise.all([
          getText(JOURNAL, branch, f.path).catch(function () { return ""; }),
          dateAdded(f.path, known)
        ]).then(function (r) {
          var s = skim(r[0]);
          return {
            slug: slugify(name),
            title: s.title.replace(/^(lab|project)\s*\d+\s*[:.-]\s*/i, "") || name.replace(/[-_]+/g, " "),
            blurb: s.para, tag: area.name, art: area.art[(number - 1) % area.art.length],
            date: r[1], number: number,
            repo: JOURNAL, branch: branch, path: f.path,
            url: "https://github.com/" + GH_USER + "/" + JOURNAL + "/blob/" + branch + "/" + encodeURI(f.path)
          };
        });
      }));
    });
  }

  function remember(list, pushed) {
    try { localStorage.setItem("projects-v3", JSON.stringify({ at: Date.now(), list: list, pushed: pushed })); } catch (e) { /* private mode */ }
  }
  function recall() {
    try { return JSON.parse(localStorage.getItem("projects-v3")); } catch (e) { return null; }
  }

  // Fresh copy from GitHub. If GitHub says no (anonymous visitors get 60 calls
  // an hour), use this browser's last copy, then the one committed to the repo.
  var lastPush = null;
  function load() {
    if (loading) return loading;
    var saved = recall(), backup = getJSON("projects.json").catch(function () { return null; });
    var fresh = saved && Date.now() - saved.at < CACHE_MINUTES * 60000;
    loading = (fresh ? Promise.resolve(saved) : backup.then(function (copy) {
      var known = {};
      [copy, saved].forEach(function (c) { if (c) c.list.forEach(function (p) { if (p.date) known[p.path] = p.date; }); });
      return getJSON(API).then(function (repo) {
        return fromJournal(repo, known).then(function (list) {
          remember(list, repo.pushed_at);
          return { list: list, pushed: repo.pushed_at };
        });
      }).catch(function (e) { if (saved || copy) return saved || copy; throw e; });
    })).then(function (got) {
      var seen = {};
      // newest first. labs added the same day go by their number
      projects = got.list.slice().sort(function (a, b) {
        var x = (a.date || "9").slice(0, 10), y = (b.date || "9").slice(0, 10);
        return x === y ? b.number - a.number : x < y ? 1 : -1;
      }).map(function (p) {
        // two writeups with the same name: the second gets its folder in front
        var slug = has(seen, p.slug) ? slugify(p.tag + "-" + p.slug) : p.slug;
        seen[slug] = true;
        return Object.assign({}, p, { slug: slug });
      });
      lastPush = got.pushed;
      return projects;
    });
    loading.catch(function () { loading = null; });
    return loading;
  }

  // All the home lab writeups are one ongoing project, so they share one layer
  // and one page. It sits where its newest lab would have been.
  var LAB_TAG = AREAS.homelab.name;
  var HOME_LAB = {
    slug: "home-lab", art: "rack",
    title: "Home Lab: A Small Company Network",
    blurb: "A Windows Server domain behind a pfSense firewall, built and documented one lab at a time: remote access, Active Directory, DNS, users and groups."
  };
  function labsOf(list) {
    return list.filter(function (p) { return p.tag === LAB_TAG; }).sort(function (a, b) { return a.number - b.number; });
  }
  function shown(list) {
    var labs = labsOf(list), out = [], placed = false;
    list.forEach(function (p) {
      if (p.tag !== LAB_TAG) return out.push(p);
      if (placed) return;
      placed = true;
      out.push(Object.assign({}, HOME_LAB, { labs: labs, date: p.date }));
    });
    return out;
  }

  /* ---------- 4. the layers ---------- */
  var ground = $("ground"), moving = [], layers = [];

  function band(opts, kids) {
    var b = el("section", { "class": "band " + (opts.cls || "") }, kids);
    if (opts.id) b.id = opts.id;
    b.dataset.seed = opts.seed || opts.id || layers.length;
    b.art = opts.art;
    layers.push(b);
    return b;
  }

  function build(list) {
    ground.textContent = "";
    layers = [];

    band({ id: "about", cls: "intro about" }, [el("div", { "class": "text" }, [
      el("h2", {}, "About"),
      el("p", {}, "I'm 21, with a B.S. in Computer Science from Arizona State University and a concentration in software engineering. I got into this field because I loved to code, and I still do."),
      el("p", {}, "Along the way I noticed that the part I cared about most wasn't writing the next feature. It was everything after: keeping systems running, keeping people's information safe, and understanding how things break so I can stop it before it happens. That's when I knew I wanted to work in security."),
      el("p", {}, "So I practice the way I learned to code, by building. My home lab is a small company network running on my own PC, with a firewall, a domain controller, and Linux servers. I write up every lab, including what went wrong, because that's where most of the learning is."),
      el("p", {}, "This is my career, and it's also what I do for fun. I want to build software and servers people can trust, and stay curious enough to keep them that way.")
    ])]);

    band({ id: "projects", cls: "intro" }, [el("div", { "class": "text" }, [
      el("h2", {}, "Projects"),
      el("p", {}, "Home lab and technical projects, documented from setup through troubleshooting. Most recent first."),
      el("p", { "class": "small" }, !list ? ["GitHub is not responding right now. You can still see my work at ", ext(LINKS.github[0], LINKS.github[1]), "."] :
        lastPush ? "Last update: " + new Date(lastPush).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "")
    ])]);

    (list ? shown(list) : []).forEach(function (p) {
      band({ seed: p.slug, art: p.art || "shell", cls: "project" }, [el("div", { "class": "text" }, p.labs ? [
        el("h3", {}, el("a", { href: "#/" + p.slug }, p.title)),
        el("p", {}, p.blurb),
        el("ol", { "class": "chapters" }, p.labs.map(function (l) { return el("li", {}, el("a", { href: "#/" + l.slug }, l.title)); })),
        el("p", { "class": "small" }, [p.labs.length + " labs", "updated " + when(p.date)].join(", "))
      ] : [
        el("h3", {}, el("a", { href: "#/" + p.slug }, p.title)),
        el("p", {}, p.blurb),
        el("p", { "class": "small" }, [p.tag, when(p.date)].filter(Boolean).join(", "))
      ])]);
    });

    JOBS.forEach(function (j, i) {
      var b = band({ id: i ? "" : "experience", seed: "job" + i, cls: "job" }, [
        el("div", { "class": "year", "aria-hidden": "true" }, j.when.match(/\d{4}/)[0]),
        el("div", { "class": "text" }, [
          i ? "" : el("h2", {}, "Work"),
          el("h3", {}, j.role), el("p", { "class": "small" }, j.where + ", " + j.when),
          el("ul", {}, j.did.map(function (d) { return el("li", {}, d); }))
        ])
      ]);
      return b;
    });

    band({ seed: "school", cls: "school" }, [el("div", { "class": "text" }, [
      el("h2", {}, "School and skills"),
      facts([
        ["Bachelor's", "Computer Science (Software Engineering), Arizona State University, May 2026. GPA 3.72."],
        ["Master's", "Cybersecurity, Arizona State University. In progress."],
        ["Studying for", "CompTIA Security+"],
        ["Training", "Cisco Networking Academy, Introduction to Cybersecurity"],
        ["Activities", "Society of Hispanic Professional Engineers (E-Board), Cybersecurity Club, Dean's List"]
      ].concat(SKILLS))
    ])]);

    band({ id: "contact", cls: "contact", art: "rack" }, [el("div", { "class": "text" }, [
      el("h2", {}, "Contact"),
      el("p", {}, "Open to IT and security roles. I speak English and Spanish."),
      el("p", { "class": "big" }, ext(LINKS.email[0], LINKS.email[1])),
      el("p", {}, [ext(LINKS.phone[0], LINKS.phone[1]), el("br"), ext("Resume (PDF)", "resume.pdf"), el("br"), ext("GitHub", LINKS.github[1]), el("br"), ext("LinkedIn", LINKS.linkedin[1])])
    ])]);

    // color every layer by how deep it is, then add the scenery
    moving = [];
    layers.forEach(function (b, i) {
      var color = Scene.rock(i / (layers.length - 1)), seed = b.dataset.seed;
      b.color = color; b.ink = Scene.ink(color);
      b.style.backgroundColor = color;
      b.style.color = b.ink;
      var art = el("div", { "class": "art", "aria-hidden": "true" });
      var beds = Scene.beds(color, seed), stones = Scene.stones(color, seed);
      art.appendChild(beds); art.appendChild(stones);
      b.insertBefore(art, b.firstChild);
      b.insertBefore(Scene.edge(color, seed), b.firstChild);
      b.core = el("div", { "class": "core", "aria-hidden": "true" });
      b.appendChild(b.core);
      var parts = [[beds, 0.10], [stones, -0.14]];
      if (b.art) { var f = Scene.buried(b.art, color, seed); b.insertBefore(f, b.lastChild); parts.push([f, -0.2]); }
      var year = b.querySelector(".year");
      if (year) { year.style.color = Scene.mix(color, b.ink, 0.12); parts.push([year, -0.28]); }
      parts.push([b.querySelector(".text"), 0.05]);
      moving.push({ band: b, parts: parts });
      ground.appendChild(b);
    });
    ground.appendChild(Scene.house());
    ground.appendChild(cable);
    ground.appendChild(packet);
    ground.appendChild(gauge);
    measure();
  }

  function facts(rows) {
    return el("dl", { "class": "facts" }, rows.map(function (r) { return el("div", {}, [el("dt", {}, r[0]), el("dd", {}, r[1])]); }));
  }

  /* ---------- 5. scrolling ---------- */
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var hero = $("top"), sky = Scene.sky($("stage"), $("title"));
  var cable = Scene.svg("svg", { "class": "cable", "aria-hidden": "true" }, [Scene.svg("path", { "class": "ticks" }), Scene.svg("path", { "class": "sheath" }), Scene.svg("path", { "class": "lit" })]);
  var packet = el("div", { "class": "packet", "aria-hidden": "true" });
  var gauge = el("div", { "class": "gauge", "aria-hidden": "true" });
  var size = { vh: 0, hero: 0, ground: 0, height: 0, x: 0, sway: 0, end: 0 }, mouse = 0, aim = 0, queued = false;

  // depth for the labels: one screen of scrolling is about 40 feet
  function feet(px) { return Math.max(0, Math.round(px / Math.max(size.vh, 1) * 40)); }

  // where the network cable is at a given depth
  function cableX(y) { return size.x + (Math.sin(y / 310) * 0.6 + Math.sin(y / 127 + 1) * 0.4) * size.sway * Math.max(0, Math.min(1, y / 260)); }

  function measure() {
    var w = document.documentElement.clientWidth;
    size.vh = window.innerHeight;
    Scene.fitSky($("stage"), w, size.vh);
    size.hero = hero.offsetHeight;
    size.ground = ground.offsetTop;
    size.height = ground.offsetHeight;
    size.x = w > 700 ? w * 0.065 : 17;
    size.sway = w > 700 ? w * 0.026 : 7;
    layers.forEach(function (b, i) {
      b.at = b.offsetTop; b.tall = b.offsetHeight;
      if (b.core) b.core.textContent = String(i + 1).padStart(2, "0") + "  \u2014  " + feet(b.at) + " ft";
    });
    if (layers.length) {
      size.end = size.height - size.vh * 0.28;
      var d = "M" + cableX(0) + ",-70";
      for (var y = 0; y <= size.end; y += 24) d += " L" + cableX(y).toFixed(1) + "," + y;
      cable.setAttribute("width", w); cable.setAttribute("height", size.height);
      cable.querySelectorAll("path:not(.ticks)").forEach(function (p) { p.setAttribute("d", d); });
      var t = "", step = size.vh / 8;
      for (var ty = step; ty <= size.end; ty += step) {
        var big = Math.round(ty / step) % 4 === 0, tx = cableX(ty) + 9;
        t += " M" + tx.toFixed(1) + "," + ty.toFixed(1) + " h" + (big ? 16 : 7);
      }
      cable.querySelector(".ticks").setAttribute("d", t);
      var len = cable.querySelector(".lit").getTotalLength();
      cable.lastChild.style.strokeDasharray = len;
      size.len = len;
    }
    draw();
  }

  function draw() {
    queued = false;
    var y = window.scrollY, calm = still.matches;
    mouse += (aim - mouse) * 0.12;
    if (Math.abs(aim - mouse) > 0.004) ask();

    if (y < size.hero) Scene.moveSky(sky, calm ? 0 : Math.max(0, Math.min(1, y / (size.hero - size.vh))), calm ? 0 : mouse);

    var deep = y - size.ground;
    moving.forEach(function (m) {
      var off = (m.band.at + m.band.tall / 2) - (deep + size.vh / 2);   // distance from the middle of the screen
      var near = Math.abs(off) < size.vh / 2 + m.band.tall / 2 + 200;
      m.band.classList.toggle("shown", near);
      if (!near) return;
      m.parts.forEach(function (p) { p[0].style.transform = calm ? "" : "translate3d(0," + (-off * p[1]).toFixed(1) + "px,0)"; });
    });

    // the light running down the cable keeps pace with you
    var py = Math.max(-70, Math.min(size.end, deep + size.vh * 0.55));
    packet.style.transform = "translate3d(" + cableX(py).toFixed(1) + "px," + py.toFixed(1) + "px,0)";
    gauge.style.transform = "translate3d(" + (cableX(py) + 22).toFixed(1) + "px," + py.toFixed(1) + "px,0)";
    gauge.textContent = feet(Math.max(0, py)) + " ft";
    gauge.style.opacity = py > 20 ? 1 : 0;
    if (size.len) cable.lastChild.style.strokeDashoffset = size.len * (1 - (py + 70) / (size.end + 70));

    // menu color follows whatever is behind it
    var under = layers.filter(function (b) { return b.at <= deep + 40; }).pop();
    if (getComputedStyle($("nav")).position === "fixed") $("nav").style.color = deep > -40 && under ? under.ink : "#ffffff";
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }

  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || window.scrollY > size.hero) return;
    aim = e.clientX / window.innerWidth * 2 - 1; ask();
  }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(function () { if (ground.offsetHeight !== size.height) measure(); }).observe(ground);

  /* ---------- 6. reading a project ---------- */
  var reader = $("reader"), opened = false;

  function openProject(p) {
    var seed = p.tag === LAB_TAG ? HOME_LAB.slug : p.slug;
    var b = layers.filter(function (x) { return x.dataset.seed === seed; })[0];
    var close = el("button", { type: "button", "class": "close" }, "Close");
    close.addEventListener("click", function () { reader.close(); });
    var body = el("div", { "class": "page" }, [el("h2", { id: "reader-title", tabindex: "-1" }, p.title)]);
    reader.textContent = "";
    reader.appendChild(el("div", { "class": "top" }, close));
    reader.appendChild(body);
    // the page is a dark shade of the layer it was dug out of
    reader.style.backgroundColor = b ? Scene.mix(b.color, "#08060f", 0.8) : "#0a0c20";
    reader.style.setProperty("--tint", b ? Scene.mix(b.color, "#ffd9a0", 0.68) : "#9fc4ff");
    if (p.labs) hubPage(p, body); else projectPage(p, body);
    if (!reader.open) reader.showModal();
    reader.scrollTop = 0;
    document.documentElement.classList.add("reading");
    document.title = p.title + " | Neftali Garcia Lopez";
    body.firstChild.focus({ preventScroll: true });
  }
  reader.addEventListener("close", function () {
    document.documentElement.classList.remove("reading");
    document.title = "Neftali Garcia Lopez";
    if (!/^#\//.test(location.hash)) return;
    if (opened) history.back(); else history.replaceState(null, "", location.pathname);
  });
  reader.addEventListener("click", function (e) { if (e.target === reader) reader.close(); });

  function route() {
    var m = /^#\/([a-z0-9-]+)$/.exec(location.hash);
    var p = m && (projects || []).filter(function (x) { return x.slug === m[1]; })[0];
    if (m && m[1] === HOME_LAB.slug && projects) p = Object.assign({}, HOME_LAB, { labs: labsOf(projects) });
    if (p) openProject(p); else if (reader.open) reader.close();
  }
  window.addEventListener("hashchange", function () { if (/^#\//.test(location.hash)) opened = true; route(); });

  function failed(slot) {
    slot.textContent = "";
    slot.appendChild(el("p", {}, ["GitHub is not responding right now. Try again in a few minutes, or read it at ", ext(LINKS.github[0], LINKS.github[1]), "."]));
  }

  function hubPage(p, box) {
    box.appendChild(el("p", { "class": "lead" }, p.blurb));
    box.appendChild(el("p", {}, "Everything runs on my own PC in VMware Workstation: a pfSense firewall, a Windows Server 2025 domain controller for lab.internal, and an Ubuntu server on an isolated network. Each lab covers what I set up, what broke, and how I fixed it."));
    box.appendChild(el("ol", { "class": "lablist" }, p.labs.map(function (l) {
      return el("li", {}, [
        el("h3", {}, el("a", { href: "#/" + l.slug }, l.title)),
        el("p", {}, l.blurb),
        el("p", { "class": "small" }, when(l.date))
      ]);
    })));
    var links = el("p", { "class": "links" });
    links.appendChild(ext("View on GitHub", "https://github.com/" + GH_USER + "/" + JOURNAL + "/tree/main/homelab"));
    box.appendChild(links);
  }

  function projectPage(p, box) {
    if (p.tag === LAB_TAG) {
      var labs = labsOf(projects || []), i = labs.indexOf(labs.filter(function (l) { return l.slug === p.slug; })[0]);
      var nav = el("p", { "class": "links labnav" }, [el("a", { href: "#/" + HOME_LAB.slug }, "\u2190 All home lab work")]);
      if (labs[i - 1]) nav.appendChild(el("a", { href: "#/" + labs[i - 1].slug }, "Previous: " + labs[i - 1].title));
      if (labs[i + 1]) nav.appendChild(el("a", { href: "#/" + labs[i + 1].slug }, "Next: " + labs[i + 1].title));
      box.appendChild(nav);
    }
    var links = el("p", { "class": "links" });
    links.appendChild(ext("View on GitHub", p.url));
    box.appendChild(links);
    var slot = el("div", { "class": "readme" }, el("p", {}, "Loading…"));
    box.appendChild(slot);
    getText(p.repo, p.branch, p.path).then(function (md) {
      slot.textContent = "";
      if (skim(md).para) slot.appendChild(readme(md, p)); else slot.remove();
    }).catch(function () { failed(slot); });
  }

  // Markdown from GitHub is untrusted input, so it is sanitized before it gets
  // anywhere near the page. Then relative links and images are pointed back at
  // the repo, because here they would resolve against my domain and break.
  function readme(md, p) {
    var frag = DOMPurify.sanitize(marked.parse(md), {
      RETURN_DOM_FRAGMENT: true, USE_PROFILES: { html: true },
      FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select"],
      FORBID_ATTR: ["style", "id", "class", "name"]
    });
    var blob = "https://github.com/" + GH_USER + "/" + p.repo + "/blob/" + p.branch + "/" + p.path;
    var raw = rawURL(p.repo, p.branch, p.path);

    var first = frag.querySelector("h1");
    if (first) first.remove();           // the page already has the title
    frag.querySelectorAll("h1").forEach(function (h) { h.replaceWith(el("h3", {}, h.textContent)); });

    frag.querySelectorAll("a[href]").forEach(function (a) {
      var url = new URL(a.getAttribute("href"), blob);
      var local = (projects || []).filter(function (x) { return x.url === url.href.split("#")[0]; })[0];
      if (local && url.href.split("#")[0] !== p.url) { a.setAttribute("href", "#/" + local.slug); return; }
      a.setAttribute("href", url.href);
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    });
    frag.querySelectorAll("img[src]").forEach(function (i) {
      i.setAttribute("src", new URL(i.getAttribute("src"), raw).href);
      i.setAttribute("loading", "lazy");
    });
    frag.querySelectorAll("table").forEach(function (t) {
      var wrap = el("div", { "class": "scroll", tabindex: "0" });
      t.replaceWith(wrap);
      wrap.appendChild(t);
    });
    // GitHub draws mermaid diagrams, this site doesn't
    frag.querySelectorAll("pre > code").forEach(function (c) {
      if (/^\s*(flowchart|graph|sequenceDiagram|stateDiagram|classDiagram|erDiagram)\b/.test(c.textContent))
        c.parentNode.replaceWith(el("p", {}, ext("See the diagram on GitHub", blob)));
    });
    return frag;
  }

  /* ---------- 7. start ---------- */
  draw();
  measure();
  load().then(build, function () { build(null); }).then(function () {
    route();
    // a link like #contact can only be followed once the layers exist
    var t = /^#[a-z]+$/.test(location.hash) && $(location.hash.slice(1));
    if (t && t !== hero) t.scrollIntoView();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
})();
