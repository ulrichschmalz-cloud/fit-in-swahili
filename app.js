/* Fit in... Swahili – interaktive Zusatzübungen (Ulrich Schmalz)
   Läuft ohne Server: Daten in data.js, Fortschritt im localStorage. */
(function () {
  "use strict";
  const D = window.FIS;
  const RATE = { A1: 0.72, A2: 0.82, B1: 0.92, B2: 1.0, C1: 1.05 };
  const LVC = { A1: "#2E8B57", A2: "#1F7FA8", B1: "#D49A00", B2: "#D35E26", C1: "#8E1F3F" };
  const $ = (s, el = document) => el.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k === "html") e.innerHTML = v; else e.setAttribute(k, v);
    }
    kids.flat().forEach(k => e.append(k && k.nodeType ? k : document.createTextNode(k == null ? "" : k)));
    return e;
  };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const strip = s => s.replace(/\*\*|\*/g, "");
  const norm = s => strip(s).toLowerCase().replace(/[’`´]/g, "'").replace(/[.,!?;:"„“”«»()\[\]–—…]/g, " ").replace(/\s+/g, " ").trim();
  function lev(a, b) { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let p = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
  const sim = (a, b) => { a = norm(a); b = norm(b); return 1 - lev(a, b) / Math.max(1, a.length, b.length); };
  function alts(ans) {
    let a = strip(ans).replace(/^Muster:\s*/i, "");
    const out = [];
    const m = a.match(/\((?:auch|oder):\s*([^)]+)\)/i);
    if (m) { m[1].split(/[,/]| oder /).forEach(x => out.push(x.trim())); a = a.replace(m[0], "").trim(); }
    a.split(/\s+\/\s+|\s+oder\s+/).forEach(x => out.push(x.trim()));
    return out.filter(Boolean);
  }

  // ---------- Fortschritt ----------
  const KEY = "fis-swahili-v1";
  const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
  function prog(n) { store[n] = store[n] || { stars: 0, done: {} }; return store[n]; }
  function star(n, k = 1) { prog(n).stars += k; save(); const s = $("#stars"); if (s) s.textContent = "⭐ " + prog(n).stars + " Nyota"; }
  function done(n, area) { prog(n).done[area] = true; save(); }
  function pop(msg) { const p = h("div", { class: "pop" }, msg); document.body.append(p); setTimeout(() => p.style.opacity = 0, 1400); setTimeout(() => p.remove(), 1900); }
  const PRAISE = ["Hongera! 🎉", "Safi sana! ⭐", "Vizuri! 👏", "Hodari! 💪", "Umepata! ✔"];
  const praise = () => PRAISE[Math.random() * PRAISE.length | 0];

  // ---------- Stimmen ----------
  let swVoices = [], userVoice = localStorage.getItem("fis-voice") || "", rateFactor = parseFloat(localStorage.getItem("fis-rate") || "1");
  function loadVoices() {
    const all = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    swVoices = all.filter(v => /^sw/i.test(v.lang) || /swahili|kiswahili/i.test(v.name));
    const sel = $("#voiceSel");
    if (sel) { sel.innerHTML = ""; sel.append(h("option", { value: "" }, swVoices.length ? "automatisch (je nach Person)" : "keine Swahili-Stimme gefunden"));
      swVoices.forEach(v => sel.append(h("option", { value: v.name }, v.name + " (" + v.lang + ")"))); sel.value = userVoice; }
    const nt = $("#voiceNotice"); if (nt) nt.style.display = swVoices.length ? "none" : "block";
  }
  if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; setTimeout(loadVoices, 600); }
  const FEM = /zuri|rehema|female|woman|frau|sauti ya kike/i, MAL = /rafiki|daudi|male|man\b|mwanaume/i;
  function pickVoice(g, region) {
    if (userVoice) { const v = swVoices.find(x => x.name === userVoice); if (v) return v; }
    if (!swVoices.length) return null;
    let c = swVoices.filter(v => g === "m" ? MAL.test(v.name) : g === "f" ? FEM.test(v.name) : true);
    if (region) { const r = c.filter(v => v.lang.toUpperCase().endsWith(region)); if (r.length) c = r; }
    const nat = c.filter(v => /natural|online|neural/i.test(v.name));
    return (nat[0] || c[0] || swVoices[0]);
  }
  let level = "A1";
  function speak(text, opt = {}) {
    return new Promise(res => {
      if (!window.speechSynthesis) { pop("Sprachausgabe wird von diesem Browser nicht unterstützt."); return res(); }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(strip(text));
      const sp = D.speakers[opt.s] || {};
      const v = pickVoice(opt.g || sp.g, sp.r);
      if (v) u.voice = v; u.lang = v ? v.lang : "sw-TZ";
      u.rate = (opt.rate || RATE[level]) * rateFactor * (opt.slow ? 0.75 : 1);
      u.onend = u.onerror = () => res();
      speechSynthesis.speak(u);
    });
  }

  // ---------- Aufnahme & Ausspracheprüfung ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function recorder(target, opt = {}) {
    const box = h("div", { class: "rec" });
    const out = h("div", { class: "muted", style: "width:100%" });
    let mr, chunks = [], stream, recog, heard = [], url;
    const bRec = h("button", { class: "b red", onclick: start }, "🎙 Aufnehmen");
    const bStop = h("button", { class: "b", onclick: stop, disabled: "" }, "■ Stopp");
    const bMe = h("button", { class: "b alt", disabled: "", onclick: () => new Audio(url).play() }, "▶ Ich");
    const bModel = target ? h("button", { class: "b lc", onclick: () => speak(target, opt) }, "▶ Muster") : "";
    const dl = h("a", { class: "b alt", style: "display:none", download: "aufnahme.webm" }, "⬇ Speichern");
    box.append(bModel, bRec, bStop, bMe, dl, out);
    async function start() {
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) { out.textContent = "Kein Mikrofonzugriff. Bitte erlaube das Mikrofon in den Browsereinstellungen (die Seite muss über https geöffnet sein)."; return; }
      chunks = []; mr = new MediaRecorder(stream); mr.ondataavailable = e => chunks.push(e.data);
      mr.onstop = () => { const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" }); url = URL.createObjectURL(blob); bMe.disabled = false; dl.href = url; dl.style.display = "inline-block"; stream.getTracks().forEach(t => t.stop()); };
      mr.start(); heard = [];
      if (SR && target) { recog = new SR(); recog.lang = (opt.lang || "sw-TZ"); recog.interimResults = false; recog.maxAlternatives = 3; recog.continuous = true;
        recog.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) heard.push(Array.from(e.results[i]).map(a => a.transcript)); };
        recog.onerror = () => {}; try { recog.start(); } catch (e) {} }
      bRec.disabled = true; bStop.disabled = false; out.innerHTML = '<span class="recdot"></span> Aufnahme läuft … sprich jetzt.';
    }
    function stop() {
      bRec.disabled = false; bStop.disabled = true; if (mr && mr.state !== "inactive") mr.stop();
      if (recog) { recog.onend = () => evaluate(); try { recog.stop(); } catch (e) { evaluate(); } } else evaluate();
    }
    function evaluate() {
      if (!target) { out.textContent = "Fertig! Hör dir deine Aufnahme an."; return; }
      if (!SR) { out.innerHTML = "Hör dir Muster und Aufnahme im Wechsel an. <b>Selbstcheck:</b> Vokale rein? Betonung auf der vorletzten Silbe? (Automatische Prüfung: Chrome oder Edge.)"; return; }
      const cands = heard.length ? heard.map(r => r).reduce((acc, alt) => acc.flatMap(a => alt.map(b => (a + " " + b).trim())), [""]) : [];
      const tw = norm(target).split(" ");
      let best = { score: 0, marks: tw.map(() => false), text: "" };
      cands.slice(0, 12).forEach(c => {
        const cw = norm(c).split(" ");
        const marks = tw.map(w => cw.some(x => x === w || (w.length > 3 && sim(x, w) > 0.75)));
        const sc = marks.filter(Boolean).length / tw.length;
        if (sc > best.score) best = { score: sc, marks, text: c };
      });
      const pct = Math.round(best.score * 100);
      out.innerHTML = "";
      out.append(h("div", { class: "meter" }, h("i", { style: "width:" + pct + "%" })),
        h("div", { class: "diff sw" }, tw.map((w, i) => h("span", { class: best.marks[i] ? "ok" : "bad" }, w))),
        h("div", {}, best.text ? "Erkannt: „" + best.text + "“" : "Es wurde nichts erkannt – sprich etwas lauter oder näher am Mikrofon."),
        h("div", { class: "fb " + (pct >= 80 ? "ok" : "bad") }, pct >= 80 ? praise() + " " + pct + " % erkannt" : pct + " % erkannt – hör dir das Muster an und versuch es noch einmal. Rot markierte Wörter genau üben."));
      if (pct >= 80 && opt.n) { star(opt.n); done(opt.n, "ongea"); }
    }
    return box;
  }

  // ---------- Lektionsseite ----------
  function lessonPage(n) {
    const L = D.lessons.find(x => x.n === n); level = L.level;
    document.documentElement.style.setProperty("--lc", LVC[L.level]);
    document.title = "Somo la " + n + " – " + strip(L.title_sw) + " | Fit in... Swahili";
    const lines = L.dialogs.flatMap(d => d.lines);
    const app = $("#app"); app.innerHTML = "";
    app.append(h("header", { class: "top" },
      h("div", { class: "num" }, "Somo la " + n + " · Lektion " + n + " · ", h("a", { href: "index.html" }, "alle Lektionen")),
      h("h1", {}, strip(L.title_sw)), h("div", { class: "de" }, strip(L.title_de)),
      h("div", { class: "meta" }, h("span", { class: "badge" }, L.level), h("div", { class: "stars", id: "stars" }, "⭐ " + prog(n).stars + " Nyota"))), h("div", { class: "kanga" }));
    const tabs = [["sikiliza", "Sikiliza", "Hören"], ["msamiati", "Msamiati", "Wörter"], ["imla", "Imla", "Diktat"], ["panga", "Panga", "Satzbau"], ["ongea", "Ongea", "Sprechen"], ["mazoezi", "Mazoezi", "Heftübungen"], ["utamaduni", "Utamaduni", "Kultur"]];
    const nav = h("nav", { class: "tabs" });
    const main = h("main");
    tabs.forEach(([id, sw, de]) => nav.append(h("button", { "data-t": id, onclick: () => show(id) }, sw, h("small", {}, de + (prog(n).done[id] ? " ✔" : "")))));
    app.append(nav, main, h("footer", {}, "Fit in... Swahili · Ulrich Schmalz · Fortschritt wird nur auf diesem Gerät gespeichert"));
    function settings() {
      const c = h("div", { class: "card settings" },
        h("label", {}, "Stimme: ", h("select", { id: "voiceSel", onchange: e => { userVoice = e.target.value; localStorage.setItem("fis-voice", userVoice); } })),
        h("label", {}, "Tempo: ", h("input", { type: "range", min: "0.6", max: "1.3", step: "0.05", value: rateFactor, oninput: e => { rateFactor = parseFloat(e.target.value); localStorage.setItem("fis-rate", rateFactor); } })),
        h("span", { class: "muted" }, "Grundtempo " + L.level + ": " + Math.round(RATE[L.level] * 100) + " %"));
      const nt = h("div", { class: "notice", id: "voiceNotice", style: "display:none" }, "Auf diesem Gerät ist keine Swahili-Stimme installiert. Für authentische ostafrikanische Stimmen öffne die Seite in ", h("b", {}, "Microsoft Edge"), " (Rafiki, Zuri – Kenia; Daudi, Rehema – Tansania) oder in ", h("b", {}, "Chrome auf Android"), " (Google Kiswahili). Unter Windows kannst du Swahili auch als Sprache für die Sprachausgabe hinzufügen.");
      setTimeout(loadVoices, 50);
      return [nt, c];
    }
    const views = {
      sikiliza() {
        const box = h("div", { class: "card" });
        L.dialogs.forEach(d => {
          box.append(h("h2", {}, strip(d.title)), h("div", { class: "muted" }, strip(d.title_de)));
          d.lines.forEach(x => {
            const row = h("div", { class: "line" }, h("button", { class: "play", title: "anhören", onclick: async () => { row.classList.add("speaking"); await speak(x.sw, { s: x.s }); row.classList.remove("speaking"); } }, "▶"),
              x.s ? h("div", { class: "sp" }, x.s) : "", h("div", { class: "tx" }, h("div", { class: "sw" }, strip(x.sw)), h("div", { class: "de" }, x.de)));
            box.append(row);
          });
        });
        let stopAll = false;
        const ctrl = h("div", {}, h("button", { class: "b lc", onclick: async () => { stopAll = false; const rows = box.querySelectorAll(".line"); for (let i = 0; i < lines.length && !stopAll; i++) { rows[i].classList.add("speaking"); await speak(lines[i].sw, { s: lines[i].s }); rows[i].classList.remove("speaking"); await new Promise(r => setTimeout(r, 350)); } done(n, "sikiliza"); } }, "▶ Alles abspielen"),
          h("button", { class: "b alt", onclick: () => { stopAll = true; speechSynthesis.cancel(); } }, "■ Stopp"),
          h("button", { class: "b alt", onclick: () => box.classList.toggle("showde") }, "Tafsiri – Übersetzung ein/aus"));
        box.prepend(ctrl);
        // Hörquiz
        const q = h("div", { class: "card" }, h("h2", {}, "Hörquiz – Was hast du gehört?"), h("p", { class: "muted" }, "Hör den Satz (ohne Text) und wähle die richtige Bedeutung."));
        const pool = shuffle(lines.filter(x => x.de)).slice(0, 6); let qi = 0, right = 0;
        const area = h("div"); q.append(area);
        function next() {
          area.innerHTML = "";
          if (qi >= pool.length) { area.append(h("p", { class: "fb ok" }, `${right} von ${pool.length} richtig. ` + (right >= pool.length - 1 ? praise() : "Hör dir den Dialog noch einmal an.")), h("button", { class: "b", onclick: () => { qi = 0; right = 0; next(); } }, "Nochmal")); if (right >= pool.length - 1) done(n, "sikiliza"); return; }
          const x = pool[qi]; const ds = shuffle([x, ...shuffle(lines.filter(y => y !== x && y.de)).slice(0, 2)]);
          area.append(h("div", { class: "muted" }, `Satz ${qi + 1} / ${pool.length}`), h("button", { class: "b lc", onclick: () => speak(x.sw, { s: x.s }) }, "▶ Anhören"), h("button", { class: "b alt", onclick: () => speak(x.sw, { s: x.s, slow: true }) }, "🐢 langsam"));
          const o = h("div", { class: "opts" });
          ds.forEach(y => o.append(h("button", { class: "opt", onclick: e => { if (o.dataset.d) return; o.dataset.d = 1; if (y === x) { e.target.classList.add("ok"); right++; star(n); } else { e.target.classList.add("bad"); [...o.children].find(c => c.textContent === x.de).classList.add("ok"); }
            area.append(h("div", { class: "sw", style: "margin-top:8px" }, strip(x.sw)), h("button", { class: "b", onclick: () => { qi++; next(); } }, "weiter →")); } }, y.de)));
          area.append(o); speak(x.sw, { s: x.s });
        }
        next();
        return [box, q];
      },
      msamiati() {
        const V = L.vocab; let i = 0, known = new Set();
        const c = h("div", { class: "card" }, h("h2", {}, "Karteikarten"), h("p", { class: "muted" }, "Tippe auf die Karte zum Umdrehen. ✔ = kann ich, ↺ = kommt wieder."));
        const fl = h("div", { class: "flash" }, h("div", { class: "in" }, h("div", { class: "f" }), h("div", { class: "bk" })));
        const cnt = h("div", { class: "muted" });
        fl.onclick = () => fl.classList.toggle("flip");
        function draw() { const rest = V.filter((_, k) => !known.has(k)); if (!rest.length) { fl.querySelector(".f").textContent = "Hongera! Alle Wörter gelernt 🎉"; fl.querySelector(".bk").textContent = ""; done(n, "msamiati"); cnt.textContent = ""; return; }
          while (known.has(i % V.length)) i++; i %= V.length; fl.classList.remove("flip"); fl.querySelector(".f").textContent = strip(V[i][0]); fl.querySelector(".bk").textContent = strip(V[i][1]); cnt.textContent = `${known.size} / ${V.length} gelernt`; }
        c.append(fl, cnt, h("button", { class: "b lc", onclick: () => speak(V[i][0]) }, "🔊 Aussprache"), h("button", { class: "b", onclick: () => { known.add(i); star(n); i++; draw(); } }, "✔ kann ich"), h("button", { class: "b alt", onclick: () => { i++; draw(); } }, "↺ nochmal"));
        draw();
        // Quiz
        const q = h("div", { class: "card" }, h("h2", {}, "Wörter-Quiz"));
        const area = h("div"); q.append(area);
        const items = shuffle(V.map((v, k) => k)).slice(0, Math.min(10, V.length)); let qi = 0, right = 0;
        function next() {
          area.innerHTML = "";
          if (qi >= items.length) { area.append(h("p", { class: "fb ok" }, `${right} / ${items.length} richtig. ${right >= items.length * 0.8 ? praise() : ""}`), h("button", { class: "b", onclick: () => { qi = 0; right = 0; next(); } }, "Nochmal")); if (right >= items.length * 0.8) done(n, "msamiati"); return; }
          const k = items[qi], v = V[k];
          if (qi % 2 === 0) { // sw -> de Auswahl
            area.append(h("div", { class: "muted" }, "Was bedeutet …"), h("div", { class: "sw", style: "font-size:24px;font-weight:700" }, strip(v[0])), h("button", { class: "b alt", onclick: () => speak(v[0]) }, "🔊"));
            const o = h("div", { class: "opts" });
            shuffle([k, ...shuffle(V.map((_, j) => j).filter(j => j !== k)).slice(0, 3)]).forEach(j => o.append(h("button", { class: "opt", onclick: e => { if (o.dataset.d) return; o.dataset.d = 1;
              if (j === k) { e.target.classList.add("ok"); right++; star(n); } else { e.target.classList.add("bad"); [...o.children].find(c => c.textContent === strip(v[1])).classList.add("ok"); }
              area.append(h("button", { class: "b", onclick: () => { qi++; next(); } }, "weiter →")); } }, strip(V[j][1]))));
            area.append(o);
          } else { // de -> sw tippen
            const inp = h("input", { class: "t", placeholder: "auf Swahili …", autocomplete: "off" });
            const fb = h("div", { class: "fb" });
            const target = strip(v[0]).replace(/\s*[–-]\s.*$/, "").replace(/\(.*?\)/g, "").split(" / ")[0].trim();
            const check = () => { if (inp.dataset.d) { qi++; next(); return; } inp.dataset.d = 1; const s = sim(inp.value, target.replace(/^-/, ""));
              if (s > 0.85 || norm(inp.value) === norm(target.replace(/^-/, ""))) { inp.classList.add("ok"); fb.className = "fb ok"; fb.textContent = praise() + " " + target; right++; star(n); } else { inp.classList.add("bad"); fb.className = "fb bad"; fb.textContent = "Richtig: " + target; }
              speak(target); btn.textContent = "weiter →"; };
            const btn = h("button", { class: "b", onclick: check }, "prüfen");
            inp.onkeydown = e => { if (e.key === "Enter") check(); };
            area.append(h("div", { class: "muted" }, "Wie heißt auf Swahili …"), h("div", { style: "font-size:21px;font-weight:700" }, strip(v[1])), inp, btn, fb); inp.focus();
          }
        }
        next();
        return [c, q];
      },
      imla() {
        const pool = shuffle(lines.filter(x => x.sw.split(" ").length <= 14)).slice(0, 6); let qi = 0, right = 0;
        const c = h("div", { class: "card" }, h("h2", {}, "Imla – Diktat"), h("p", { class: "muted" }, "Hör den Satz und schreib ihn auf. Satzzeichen und Großschreibung zählen nicht."));
        const area = h("div"); c.append(area);
        function next() {
          area.innerHTML = "";
          if (qi >= pool.length) { area.append(h("p", { class: "fb ok" }, `${right} / ${pool.length} fehlerfrei. ${right >= pool.length - 1 ? praise() : ""}`), h("button", { class: "b", onclick: () => { qi = 0; right = 0; next(); } }, "Nochmal")); if (right >= pool.length - 1) done(n, "imla"); return; }
          const x = pool[qi]; const inp = h("input", { class: "t", autocomplete: "off", spellcheck: "false" }); const fb = h("div");
          const check = () => { if (inp.dataset.d) { qi++; next(); return; } inp.dataset.d = 1;
            const tw = strip(x.sw).split(/\s+/), iw = norm(inp.value).split(" ");
            const ok = norm(inp.value) === norm(x.sw); if (ok) { right++; star(n, 2); }
            fb.append(h("div", { class: "fb " + (ok ? "ok" : "bad") }, ok ? praise() : "Vergleiche:"), h("div", { class: "diff sw" }, tw.map((w, i) => h("span", { class: iw[i] === norm(w) ? "ok" : "bad" }, w))), h("div", { class: "muted" }, x.de));
            b.textContent = "weiter →"; };
          const b = h("button", { class: "b", onclick: check }, "prüfen");
          inp.onkeydown = e => { if (e.key === "Enter") check(); };
          area.append(h("div", { class: "muted" }, `Satz ${qi + 1} / ${pool.length}`), h("button", { class: "b lc", onclick: () => speak(x.sw, { s: x.s }) }, "▶ Anhören"), h("button", { class: "b alt", onclick: () => speak(x.sw, { s: x.s, slow: true }) }, "🐢 langsam"), inp, b, fb);
          speak(x.sw, { s: x.s });
        }
        next(); return [c];
      },
      panga() {
        const pool = shuffle(lines.filter(x => { const k = strip(x.sw).split(" ").length; return k >= 3 && k <= 11; })).slice(0, 6); let qi = 0, right = 0;
        const c = h("div", { class: "card" }, h("h2", {}, "Panga – Sätze bauen"), h("p", { class: "muted" }, "Tippe die Wörter in der richtigen Reihenfolge an. Tippe ein Wort oben an, um es zurückzulegen."));
        const area = h("div"); c.append(area);
        function next() {
          area.innerHTML = "";
          if (qi >= pool.length) { area.append(h("p", { class: "fb ok" }, `${right} / ${pool.length} richtig gebaut. ${praise()}`), h("button", { class: "b", onclick: () => { qi = 0; right = 0; next(); } }, "Nochmal")); if (right >= pool.length - 1) done(n, "panga"); return; }
          const x = pool[qi]; const words = strip(x.sw).split(/\s+/); let order = [];
          const tgt = h("div", { class: "tiles target" }), src = h("div", { class: "tiles" }); const fb = h("div");
          const tiles = shuffle(words.map((w, i) => ({ w, i })));
          function draw() { tgt.innerHTML = ""; src.innerHTML = "";
            order.forEach((t, k) => tgt.append(h("span", { class: "tile", onclick: () => { order.splice(k, 1); draw(); } }, t.w)));
            tiles.forEach(t => src.append(h("span", { class: "tile" + (order.includes(t) ? " used" : ""), onclick: () => { order.push(t); draw(); } }, t.w))); }
          draw();
          const check = () => { if (fb.dataset.d) { qi++; next(); return; } const ok = norm(order.map(t => t.w).join(" ")) === norm(words.join(" "));
            fb.dataset.d = 1; fb.append(h("div", { class: "fb " + (ok ? "ok" : "bad") }, ok ? praise() : "Richtig: " + strip(x.sw)), h("div", { class: "muted" }, x.de)); if (ok) { right++; star(n); } speak(x.sw, { s: x.s }); b.textContent = "weiter →"; };
          const b = h("button", { class: "b", onclick: check }, "prüfen");
          area.append(h("div", { class: "muted" }, `Satz ${qi + 1} / ${pool.length} – Bedeutung: ${x.de}`), tgt, src, b, fb);
        }
        next(); return [c];
      },
      ongea() {
        const c = h("div", { class: "card" }, h("h2", {}, "Ongea – Nachsprechen und aufnehmen"),
          h("p", { class: "muted" }, "1. Muster anhören · 2. Aufnehmen und den Satz sprechen · 3. Stopp · 4. Dich selbst anhören und mit dem Muster vergleichen. In Chrome und Edge prüft die Spracherkennung deine Aussprache: grün = verstanden, rot = noch üben."));
        if (!SR) c.append(h("div", { class: "notice" }, "Die automatische Ausspracheprüfung ist in diesem Browser nicht verfügbar (z. B. Firefox, ältere Safari-Versionen). Aufnehmen und Vergleichen funktioniert trotzdem."));
        const sel = shuffle(lines).slice(0, 8);
        sel.forEach(x => c.append(h("div", { class: "line", style: "display:block" }, h("div", { class: "sw", style: "font-size:18px" }, (x.s ? x.s + ": " : "") + strip(x.sw)), h("div", { class: "muted" }, x.de), recorder(x.sw, { s: x.s, n }))));
        c.append(h("button", { class: "b alt", onclick: () => show("ongea") }, "↻ andere Sätze"));
        const v = h("div", { class: "card" }, h("h2", {}, "Wörter sprechen"));
        shuffle(L.vocab).slice(0, 6).forEach(w => { const t = strip(w[0]).split(/\s[–/]\s/)[0].replace(/\(.*?\)/g, "").replace(/^-/, "ku"); v.append(h("div", { class: "line", style: "display:block" }, h("div", { class: "sw" }, t + "  ·  ", h("span", { class: "muted" }, strip(w[1]))), recorder(t, { n }))); });
        const fr = h("div", { class: "card" }, h("h2", {}, "Freie Aufnahme"), h("p", { class: "muted" }, "Für die freien Sprech- und Schreibaufgaben aus dem Heft: Sprich deinen eigenen Text ein und speichere die Aufnahme, um später deinen Fortschritt zu hören."));
        L.ex.filter(e => e.type === "free").forEach(e => fr.append(h("p", {}, strip(e.instr))));
        fr.append(recorder(null, {}));
        return [c, v, fr];
      },
      mazoezi() {
        const out = [];
        L.ex.forEach((ex, ei) => {
          const c = h("div", { class: "card ex" }, h("h2", {}, "Übung " + "ABCDEFGH"[ei]), h("p", {}, strip(ex.instr)));
          const ol = h("ol");
          ex.items.forEach(it => {
            const li = h("li", {}, h("div", { class: ex.type === "trans" ? "" : "sw" }, strip(it.p)));
            if (ex.type === "mc") {
              const o = h("div", { class: "opts" }); const opts = it.a.split(";").map(s => s.trim());
              shuffle(opts).forEach(op => o.append(h("button", { class: "opt sw", onclick: e => { if (o.dataset.d) return; o.dataset.d = 1; if (op.startsWith("*")) { e.target.classList.add("ok"); star(n); } else { e.target.classList.add("bad"); [...o.children].find(b => b.textContent === op.replace(/^\*/, "")).classList.add("ok"); } } }, op.replace(/^\*/, ""))));
              li.append(o);
            } else if (ex.type === "free") {
              const m = h("div", { class: "sw", style: "display:none;margin-top:6px" }, strip(it.a));
              li.append(h("textarea", { class: "t", rows: "4", style: "width:100%;font:16px Bitter,serif;padding:8px;border-radius:10px;border:2px solid #e0d5bd" }), h("button", { class: "b alt", onclick: () => { m.style.display = "block"; } }, "Muster zeigen"), m);
            } else {
              const inp = h("input", { class: "t", autocomplete: "off", spellcheck: "false" }); const fb = h("div", { class: "fb" });
              const A = alts(it.a);
              const check = () => { const ok = A.some(a => norm(a) === norm(inp.value)); const near = !ok && A.some(a => sim(a, inp.value) > 0.85);
                inp.classList.toggle("ok", ok); inp.classList.toggle("bad", !ok);
                fb.className = "fb " + (ok ? "ok" : "bad"); fb.textContent = ok ? praise() : near ? "Fast! Achte auf die Schreibweise." : "Noch nicht.";
                if (ok && !inp.dataset.s) { inp.dataset.s = 1; star(n); } };
              inp.onkeydown = e => { if (e.key === "Enter") check(); };
              li.append(inp, h("button", { class: "b", onclick: check }, "prüfen"), h("button", { class: "b alt", onclick: () => { fb.className = "fb"; fb.textContent = "Lösung: " + strip(it.a); } }, "Lösung"), fb);
            }
            ol.append(li);
          });
          c.append(ol); out.push(c);
        });
        return out;
      },
      utamaduni() {
        const c = L.culture || {};
        return [h("div", { class: "card" }, h("h2", {}, "Methali ya somo hili"), h("div", { class: "methali" }, h("div", { class: "s" }, strip(L.methali[0])), h("div", {}, strip(L.methali[1]))),
          h("p", {}, h("button", { class: "b lc", onclick: () => speak(L.methali[0], { rate: 0.8 }) }, "🔊 anhören")), recorder(L.methali[0], { n })),
          h("div", { class: "card" }, h("h2", {}, strip(c.title || "")), h("p", {}, h("a", { class: "b red", href: c.video, target: "_blank", rel: "noopener" }, "▶ Videos zum Thema (YouTube)"), h("span", { class: "muted" }, " " + (c.note || ""))),
            h("h3", {}, "Kazi ya utamaduni – Kulturaufgabe"), h("p", {}, strip(c.task || "")), h("textarea", { rows: "5", style: "width:100%;font:16px inherit;padding:8px;border-radius:10px;border:2px solid #e0d5bd", placeholder: "Deine Notizen …" }),
            h("p", { class: "muted" }, "Den vollständigen Kulturtext findest du im Heft. Die Musterlösung steht im Lösungsheft."))];
      }
    };
    function show(id) {
      speechSynthesis && speechSynthesis.cancel();
      nav.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.t === id));
      main.innerHTML = ""; main.append(...settings(), ...views[id]());
      history.replaceState(null, "", "#" + id); window.scrollTo(0, 0);
    }
    show((location.hash || "#sikiliza").slice(1) in views ? location.hash.slice(1) || "sikiliza" : "sikiliza");
  }

  // ---------- Übersicht ----------
  function indexPage() {
    const app = $("#app");
    app.append(h("header", { class: "top", style: "background:#1B2A41" }, h("div", { class: "num" }, "Fit in ..."), h("h1", {}, "Swahili – Mazoezi ya ziada"), h("div", { class: "de" }, "Interaktive Zusatzübungen zu allen 40 Lektionen · Ulrich Schmalz")), h("div", { class: "kanga" }));
    const m = h("main");
    m.append(h("div", { class: "card" }, h("div", { class: "methali" }, h("div", { class: "s" }, "Haba na haba hujaza kibaba."), h("div", {}, "Stück für Stück füllt sich das Maß.")),
      h("p", { class: "muted" }, "Wähle eine Lektion. Jede Lektion hat sieben Bereiche: Hören, Wörter, Diktat, Satzbau, Sprechen mit Aufnahme, Heftübungen und Kultur. Deine Sterne (Nyota) werden auf diesem Gerät gespeichert.")));
    let last = "", grid;
    D.lessons.forEach(L => {
      if (L.level !== last) { last = L.level; m.append(h("div", { class: "lvh", style: "background:" + LVC[last] }, last + " – " + D.levelNames[last])); grid = h("div", { class: "grid" }); m.append(grid); }
      const p = prog(L.n); const k = Object.keys(p.done).length;
      grid.append(h("a", { class: "lcard", href: "l" + String(L.n).padStart(2, "0") + ".html", style: "--c:" + LVC[L.level] }, h("small", {}, "Somo la " + L.n), h("b", {}, strip(L.title_sw)), h("small", {}, strip(L.title_de)), h("div", { class: "muted" }, "⭐ " + p.stars + " · " + k + "/7 Bereiche")));
      D.exams.filter(e => e.after === L.n).forEach(e => grid.append(h("a", { class: "lcard", href: "k" + e.id + ".html", style: "--c:#1B2A41" }, h("small", {}, "Klausur"), h("b", {}, e.title), h("small", {}, "Hörtexte & Sprechteil"))));
    });
    app.append(m, h("footer", {}, "Fit in... Swahili · Ulrich Schmalz"));
  }

  // ---------- Klausurseite ----------
  function examPage(id) {
    const K = D.exams.find(e => e.id === id); level = K.level;
    document.documentElement.style.setProperty("--lc", "#1B2A41");
    const app = $("#app");
    app.append(h("header", { class: "top", style: "background:#1B2A41" }, h("div", { class: "num" }, "Fit in... Swahili · ", h("a", { href: "index.html" }, "Übersicht")), h("h1", {}, K.title), h("div", { class: "de" }, K.meta)), h("div", { class: "kanga" }));
    const m = h("main");
    m.append(h("div", { class: "notice", id: "voiceNotice", style: "display:none" }, "Keine Swahili-Stimme gefunden – bitte Microsoft Edge oder Chrome auf Android verwenden."));
    setTimeout(loadVoices, 100);
    K.parts.forEach(P => {
      if (!P.audio.length && !P.speak.length) return;
      const c = h("div", { class: "card" }, h("h2", {}, P.title));
      P.info.forEach(i => c.append(h("p", { class: "muted" }, strip(i))));
      P.audio.forEach((a, k) => { let plays = 0; const lab = h("span", { class: "muted" }, " 0 / 2 Durchgänge");
        const b = h("button", { class: "b lc", onclick: async () => { if (plays >= 2) return; plays++; lab.textContent = ` ${plays} / 2 Durchgänge`; b.disabled = true;
          for (const seg of a) { await speak(seg.t, { s: seg.s }); await new Promise(r => setTimeout(r, 300)); } b.disabled = plays >= 2; } }, "▶ Hörtext " + (k + 1));
        c.append(h("div", { class: "line", style: "display:block" }, b, lab)); });
      P.speak.forEach(s => c.append(h("div", { class: "line", style: "display:block" }, h("p", {}, strip(s)), recorder(null, {}))));
      m.append(c);
    });
    m.append(h("div", { class: "card" }, h("p", { class: "sw", style: "font-size:22px;text-align:center;color:#2E8B57" }, "Good luck! · Bahati njema! 🍀")));
    app.append(m);
  }

  window.FISApp = { lessonPage, indexPage, examPage };
})();
