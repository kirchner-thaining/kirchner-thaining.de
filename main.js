
(function(){
  "use strict";
  var doc = document, html = doc.documentElement, body = doc.body;
  var ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var G = window.gsap, ST = window.ScrollTrigger;
  var bewegt = !!(G && ST) && !ruhig;
  var breit = window.matchMedia("(min-width: 1000px)").matches;
  var zeiger = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function alle(s, w){ return Array.prototype.slice.call((w || doc).querySelectorAll(s)); }
  if (bewegt) { G.registerPlugin(ST); ST.config({ignoreMobileResize:true}); }
  else { html.classList.remove("bewegt"); }

  /* ---------- Kopf ---------- */
  var kopf = doc.getElementById("kopf");
  var balken = doc.querySelector(".fortschritt span");
  function beimScrollen(){
    var y = window.scrollY;
    if (kopf) kopf.classList.toggle("gescrollt", y > 24);
    if (balken) {
      var h = doc.documentElement.scrollHeight - window.innerHeight;
      balken.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
    }
  }
  window.addEventListener("scroll", beimScrollen, {passive:true});
  beimScrollen();

  /* ---------- Mobilmenü ---------- */
  var burger = doc.getElementById("burger"), mobilmenu = doc.getElementById("mobilmenu");
  if (burger && mobilmenu) {
    burger.addEventListener("click", function(){
      var offen = body.classList.toggle("menu-offen");
      burger.setAttribute("aria-expanded", offen ? "true" : "false");
      burger.setAttribute("aria-label", offen ? "Menü schließen" : "Menü öffnen");
      if (offen && bewegt) G.from(alle("a, .mob-leistungen > span", mobilmenu), {x:120, opacity:0, duration:.45, stagger:.035, ease:"power3.out", delay:.15});
    });
  }

  /* ---------- Wörter teilen ---------- */
  function teile(el){
    if (!el || el.dataset.geteilt) return alle(".wort", el);
    el.dataset.geteilt = "1";
    (function lauf(k){
      Array.prototype.slice.call(k.childNodes).forEach(function(n){
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          n.textContent.split(/([ \t\r\n]+)/).forEach(function(t){
            if (!t) return;
            if (/^[ \t\r\n]+$/.test(t)) { frag.appendChild(doc.createTextNode(" ")); return; }
            var s = doc.createElement("span"); s.className = "wort"; s.textContent = t; frag.appendChild(s);
          });
          k.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== "BR" && !n.classList.contains("wort")) { lauf(n); }
      });
    })(el);
    return alle(".wort", el);
  }

  /* ---------- Scroll-Text (Leitsatz füllt sich wortweise; gemessen am Textelement, 78 % -> 32 %) ---------- */
  var leitsaetze = alle("[data-scroll-text]");
  leitsaetze.forEach(teile);
  function leitsatz(){
    var vh = window.innerHeight;
    leitsaetze.forEach(function(el){
      var r = el.getBoundingClientRect();
      var mitte = r.top + r.height / 2;
      var p = (vh * .78 - mitte) / (vh * .78 - vh * .32);
      p = Math.max(0, Math.min(1, p));
      var w = alle(".wort", el), n = Math.round(p * w.length);
      w.forEach(function(x, i){ x.classList.toggle("an", i < n); });
    });
  }
  if (leitsaetze.length) {
    if (!bewegt) leitsaetze.forEach(function(el){ alle(".wort", el).forEach(function(x){ x.classList.add("an"); }); });
    else { window.addEventListener("scroll", leitsatz, {passive:true}); window.addEventListener("resize", leitsatz); leitsatz(); }
  }

  /* ---------- Videos ---------- */
  /* Jedes Video im Bild laeuft, auch nach dem Wegscrollen wieder. Sperrt das Handy den Selbststart (Stromsparmodus),
     startet die erste Beruehrung alle sichtbaren Videos. */
  var sichtbar = [];
  function starte(v){
    if (ruhig) return;
    if (!v.src && v.dataset.src) { v.src = v.dataset.src; v.load(); }
    v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function(){});
  }
  alle("[data-lazyvideo],[data-sichtvideo]").forEach(function(v){
    /* Standbild erst laden, wenn das Feld in die Naehe kommt */
    if (v.dataset.poster) {
      if ("IntersectionObserver" in window) new IntersectionObserver(function(e, io){ if (e[0].isIntersecting) { v.poster = v.dataset.poster; io.disconnect(); } }, {rootMargin:"900px 0px"}).observe(v);
      else v.poster = v.dataset.poster;
    }
    if (!("IntersectionObserver" in window)) { starte(v); return; }
    new IntersectionObserver(function(e){
      if (e[0].isIntersecting && !v.src && v.dataset.src) { v.preload = "auto"; v.src = v.dataset.src; v.load(); }
    }, {rootMargin:"500px 0px"}).observe(v);
    new IntersectionObserver(function(e){
      var n = sichtbar.indexOf(v);
      if (e[0].isIntersecting) { if (n < 0) sichtbar.push(v); starte(v); }
      else { if (n >= 0) sichtbar.splice(n, 1); v.pause(); }
    }, {threshold:.05}).observe(v);
    v.addEventListener("canplay", function(){ if (sichtbar.indexOf(v) >= 0 && v.paused) starte(v); });
  });
  ["touchend", "click", "keydown"].forEach(function(art){ doc.addEventListener(art, function(){ sichtbar.forEach(function(v){ if (v.paused) starte(v); }); }, {passive:true}); });
  doc.addEventListener("visibilitychange", function(){ if (!doc.hidden) sichtbar.forEach(starte); });
  /* Kachel-Videos: Leistungen erst beim Draufgehen (sonst wechseln die Fotos), Instagram-Clips laufen im Bild von selbst */
  alle("[data-kachelvideo]").forEach(function(v){
    var kachel = v.closest("a") || v.parentNode;
    function an(){ if (ruhig) return; if (!v.src) { v.src = v.dataset.src; } v.play().then(function(){ v.classList.add("laeuft"); }).catch(function(){}); }
    function ab(){ v.pause(); }
    if (v.dataset.kachelvideo === "hover") {
      if (zeiger) { kachel.addEventListener("pointerenter", an); kachel.addEventListener("pointerleave", function(){ ab(); v.classList.remove("laeuft"); }); }
    } else if ("IntersectionObserver" in window) {
      new IntersectionObserver(function(e){ if (e[0].isIntersecting) an(); else ab(); }, {threshold:.25}).observe(kachel);
    }
  });
  /* Kreislauf (Abbruch): die vier Stationen fahren nacheinander ein */
  if (bewegt) alle(".kreislauf").forEach(function(k){
    G.from(k, {y:64, opacity:0, duration:.5, ease:"power3.out", scrollTrigger:{trigger:k, start:"top 88%", once:true}});
    G.from(alle("li", k), {y:40, opacity:0, duration:.45, stagger:.12, ease:"back.out(1.6)", scrollTrigger:{trigger:k, start:"top 88%", once:true}});
  });
  /* Zufall: Reihenfolge der Fotos bei jedem Aufruf neu (Baender mit doppelter Spur bleiben in beiden Haelften gleich) */
  alle("[data-misch]").forEach(function(r){
    var k = Array.prototype.slice.call(r.children), doppelt = r.dataset.misch === "doppelt", n = doppelt ? k.length / 2 : k.length, f = [], i, z, t;
    for (i = 0; i < n; i++) f.push(i);
    /* gleiches Setting/gleiche Person (data-g, mehrere Marken moeglich) nie direkt nebeneinander, moeglichst auch nicht mit nur einem Foto dazwischen:
       Platz fuer Platz aufbauen, haeufige Marken zuerst unterbringen */
    function marken(x){ return (k[x].dataset.g || "").split(" ").filter(Boolean); }
    function gleich(a, b){ var m = marken(b); return marken(a).some(function(y){ return m.indexOf(y) >= 0; }); }
    function versuch(){
      var rest = f.slice(), aus = [], schlecht = 0;
      while (rest.length) {
        var anzahl = {}; rest.forEach(function(x){ marken(x).forEach(function(m){ anzahl[m] = (anzahl[m] || 0) + 1; }); });
        var best = null, wert = -1e9, vor = aus[aus.length - 1], davor = aus[aus.length - 2];
        rest.forEach(function(x){
          var w = Math.random() * 3 + Math.max.apply(null, [0].concat(marken(x).map(function(m){ return anzahl[m]; })));
          if (vor !== undefined && gleich(vor, x)) w -= 1000;
          if (davor !== undefined && gleich(davor, x)) w -= 20;
          if (w > wert) { wert = w; best = x; }
        });
        if (vor !== undefined && gleich(vor, best)) schlecht++;
        aus.push(best); rest.splice(rest.indexOf(best), 1);
      }
      return {f:aus, schlecht:schlecht};
    }
    for (i = n - 1; i > 0; i--) { z = Math.floor(Math.random() * (i + 1)); t = f[i]; f[i] = f[z]; f[z] = t; }
    if (k.some(function(x){ return x.dataset.g; })) {
      var erg = versuch();
      for (var v = 0; v < 30 && erg.schlecht; v++) { var e2 = versuch(); if (e2.schlecht < erg.schlecht) erg = e2; }
      /* der Anfang der Reihe soll nicht immer dieselbe Marke zeigen: manchmal umdrehen */
      f = Math.random() < .5 ? erg.f : erg.f.reverse();
    }
    f.forEach(function(x){ r.appendChild(k[x]); });
    if (doppelt) f.forEach(function(x){ r.appendChild(k[n + x]); });
  });
  /* Kulissen-Reihe laeuft immer langsam weiter: auch unter der Maus und nach dem Ziehen (Noah, 30.11.2026); am Ende laeuft sie zurueck */
  alle(".zieh-reihe").forEach(function(r){
    if (ruhig) return;
    var sicht = false, finger = false, richtung = 1, pos = 0, gesetzt = 0, zuletzt = 0, TEMPO = 34;
    /* mit der Maus ziehen: die Reihe folgt der Hand, danach laeuft sie von dort weiter */
    var zieht = false, x0 = 0, s0 = 0;
    r.addEventListener("mousedown", function(e){ if (e.button) return; zieht = finger = true; x0 = e.clientX; s0 = r.scrollLeft; r.classList.add("zieht"); e.preventDefault(); });
    window.addEventListener("mousemove", function(e){ if (zieht) r.scrollLeft = s0 - (e.clientX - x0); });
    window.addEventListener("mouseup", function(){ if (!zieht) return; zieht = finger = false; r.classList.remove("zieht"); });
    r.addEventListener("touchstart", function(){ finger = true; }, {passive:true});
    r.addEventListener("touchend", function(){ finger = false; }, {passive:true});
    r.addEventListener("touchcancel", function(){ finger = false; }, {passive:true});
    if ("IntersectionObserver" in window) new IntersectionObserver(function(e){ sicht = e[0].isIntersecting; zuletzt = 0; }, {rootMargin:"100px"}).observe(r); else sicht = true;
    r.classList.add("laeuft"); pos = gesetzt = r.scrollLeft;
    (function tick(t){
      if (sicht && !doc.hidden) {
        var dt = zuletzt ? Math.min(64, t - zuletzt) : 0, max = r.scrollWidth - r.clientWidth;
        /* hat jemand gezogen oder gewischt, laeuft es von dort weiter */
        if (Math.abs(r.scrollLeft - gesetzt) > 1.5) pos = r.scrollLeft;
        if (!finger) {
          pos += richtung * TEMPO * dt / 1000;
          if (pos >= max) { pos = max; richtung = -1; } else if (pos <= 0) { pos = 0; richtung = 1; }
          /* scrollLeft kennt nur ganze Pixel: der Rest laeuft als Verschiebung mit, sonst ruckelt es bei langsamem Tempo */
          var ganz = Math.floor(pos); r.scrollLeft = ganz;
          r.style.setProperty("--rest", (ganz - pos).toFixed(3) + "px");
        } else { r.style.setProperty("--rest", "0px"); }
        gesetzt = r.scrollLeft;
      }
      zuletzt = t; requestAnimationFrame(tick);
    })(0);
  });
  /* Rezensionen: alle Karten gleich lang, langer Text klappt per „Mehr anzeigen“ auf */
  alle(".bw-karte").forEach(function(k){
    var q = k.querySelector("blockquote"), b = k.querySelector("[data-bw-mehr]");
    if (!q || !b) return;
    if (q.scrollHeight > q.clientHeight + 4) b.hidden = false;
    b.addEventListener("click", function(){ var auf = k.classList.toggle("offen"); b.textContent = auf ? "Weniger anzeigen" : "Mehr anzeigen"; });
  });
  /* Fotos anklicken: grosses Bild, mit Pfeilen durch die Bilder derselben Sektion */
  (function(){
    var WAHL = ".galerie-bild img, .galerie-clip video, .sorte img, .alltag-collage img, .reiterhof-stufe-bilder img, .galerie-grid-klein img, .duo-bild img, .stelle-bild img";
    var bilder = alle(WAHL).filter(function(i){ return !i.closest("a"); });
    if (!bilder.length) return;
    bilder.forEach(function(img){
      var taste_ = img.tagName === "VIDEO" ? img.parentNode : img;
      img.classList.add("klickbild"); taste_.setAttribute("tabindex", "0"); taste_.setAttribute("role", "button");
      if (img.tagName === "VIDEO") { taste_.setAttribute("aria-label", img.getAttribute("aria-label") + ", groß ansehen"); img.setAttribute("aria-hidden", "true"); }
      function auf(){
        var sek = img.closest("section") || doc.body, liste = alle(WAHL, sek).filter(function(i){ return !i.closest("a"); }), n = liste.indexOf(img);
        var h = doc.createElement("div"); h.className = "bild-fenster"; h.setAttribute("role", "dialog"); h.setAttribute("aria-label", "Foto groß");
        h.innerHTML = '<button type="button" class="ig-zu" aria-label="Schließen">×</button><button type="button" class="bf-pfeil bf-zurueck" aria-label="Vorheriges Foto">‹</button><img alt=""><button type="button" class="bf-pfeil bf-weiter" aria-label="Nächstes Foto">›</button>';
        var gross = h.querySelector("img");
        function zeig(){
          var q = liste[n], neu = doc.createElement(q.tagName);
          if (q.tagName === "VIDEO") { neu.muted = true; neu.loop = true; neu.autoplay = true; neu.controls = true; neu.setAttribute("playsinline", ""); neu.poster = q.poster || q.dataset.poster || ""; neu.src = q.dataset.src; }
          else { neu.src = q.getAttribute("src"); neu.alt = q.alt; }
          gross.replaceWith(neu); gross = neu;
          if (q.tagName === "VIDEO" && !ruhig) { var p = neu.play(); if (p && p.catch) p.catch(function(){}); }
        }
        function zu(){ h.remove(); doc.removeEventListener("keydown", taste); img.focus(); }
        function schritt(d){ n = (n + d + liste.length) % liste.length; zeig(); }
        function taste(e){ if (e.key === "Escape") zu(); else if (e.key === "ArrowRight") schritt(1); else if (e.key === "ArrowLeft") schritt(-1); }
        h.addEventListener("click", function(e){
          if (e.target.classList.contains("bf-weiter")) schritt(1); else if (e.target.classList.contains("bf-zurueck")) schritt(-1); else if (e.target !== gross) zu();
        });
        if (liste.length < 2) alle(".bf-pfeil", h).forEach(function(b){ b.hidden = true; });
        zeig(); doc.addEventListener("keydown", taste); doc.body.appendChild(h); h.querySelector(".ig-zu").focus();
      }
      img.addEventListener("click", auf);
      taste_.addEventListener("keydown", function(e){ if (e.key === "Enter" || e.key === " ") { e.preventDefault(); auf(); } });
    });
  })();
  /* Instagram-Videos: Klick oeffnet das Original ueber Instagrams eigene Einbettung (erst dann wird Instagram geladen) */
  alle("[data-ig-video]").forEach(function(a){
    a.addEventListener("click", function(e){
      e.preventDefault();
      var h = doc.createElement("div"); h.className = "ig-fenster"; h.setAttribute("role", "dialog"); h.setAttribute("aria-label", "Instagram-Video");
      h.innerHTML = '<button type="button" class="ig-zu" aria-label="Schließen">×</button><iframe src="https://www.instagram.com/p/' + a.dataset.igVideo + '/embed/" title="Instagram-Video von Kirchner Thaining" allow="autoplay; encrypted-media; fullscreen" allowfullscreen loading="eager"></iframe>';
      function zu(){ h.remove(); doc.removeEventListener("keydown", taste); a.focus(); }
      function taste(ev){ if (ev.key === "Escape") zu(); }
      h.addEventListener("click", function(ev){ if (ev.target === h || ev.target.className === "ig-zu") zu(); });
      doc.addEventListener("keydown", taste); doc.body.appendChild(h); h.querySelector(".ig-zu").focus();
    });
  });
  /* Instagram: der neueste Beitrag bleibt, die uebrigen Plaetze zeigen bei jedem Aufruf andere aktuelle Beitraege */
  alle("[data-ig-topf]").forEach(function(r){
    var topf = [], i, z, t;
    try { topf = JSON.parse(r.dataset.igTopf); } catch(e){}
    for (i = topf.length - 1; i > 0; i--) { z = Math.floor(Math.random() * (i + 1)); t = topf[i]; topf[i] = topf[z]; topf[z] = t; }
    alle("[data-ig-platz]", r).forEach(function(a, n){
      var p = topf[n], img = a.querySelector("img"); if (!p || !img) return;
      img.removeAttribute("srcset"); img.src = p.bild; img.alt = p.titel;
      a.setAttribute("aria-label", "Beitrag auf Instagram ansehen: " + p.titel);
    });
  });
  /* Bildwechsel: mehrere Fotos an einer Stelle blenden ruhig durch */
  alle("[data-wechsel]").forEach(function(w, i){
    var b = alle("img", w), n = 0;
    if (b.length < 2 || ruhig) return;
    setTimeout(function(){
      setInterval(function(){ b[n].classList.remove("an"); n = (n + 1) % b.length; b[n].classList.add("an"); }, +w.dataset.wechsel || 3600);
    }, (i % 5) * 720);
  });
  /* Bewertungen: das Band startet bei jedem Aufruf an einer anderen Stelle */
  alle(".bw-spur").forEach(function(s){ s.style.animationDelay = (-Math.random() * 70).toFixed(1) + "s"; });
  /* Abfragen zum Anklicken: der naechste Schritt oeffnet sich, sobald der vorige beantwortet ist */
  alle("[data-abfrage]").forEach(function(form){
    var schritte = alle("[data-schritt]", form), strich = form.querySelector(".abfrage-balken i");
    form.classList.add("abfrage-js");
    function stand(){
      var fertig = schritte.filter(function(s){ return s.classList.contains("fertig"); }).length;
      if (strich) strich.style.transform = "scaleX(" + (fertig / schritte.length) + ")";
    }
    schritte.forEach(function(s, i){
      if (i > 0) s.classList.add("zu");
      s.addEventListener("change", function(){
        s.classList.add("fertig");
        var n = schritte[i + 1];
        if (n && n.classList.contains("zu")) {
          n.classList.remove("zu");
          if (bewegt) G.from(n, {y:24, duration:.4, ease:"power3.out", clearProps:"transform"});
        }
        stand();
      });
    });
    stand();
  });
  /* Kopfvideos erst laden, wenn die Seite selbst fertig ist (das Standbild steht solange) */
  function nachLaden(f){
    /* beim allerersten Aufruf am Handy erst nach dem Auftakt, sonst bremst das Video die Seite */
    var neu = true; try { neu = !sessionStorage.getItem("kt-auftakt"); } catch(e){}
    var pause = neu && window.matchMedia("(max-width:900px)").matches ? 2100 : 250;
    function los(){ setTimeout(f, pause); }
    if (doc.readyState === "complete") los(); else window.addEventListener("load", los);
  }
  alle("[data-kopfvideo]").forEach(function(v){
    if (ruhig) return;
    v.addEventListener("playing", function(){ v.classList.add("laeuft"); });
    nachLaden(function(){ v.src = (v.dataset.hoch && window.matchMedia("(max-width: 700px)").matches) ? v.dataset.hoch : v.dataset.kopfvideo; sichtbar.push(v); starte(v); });
  });
  var kinoVideo = doc.querySelector(".kino-fenster video");
  if (kinoVideo && !ruhig) {
    kinoVideo.addEventListener("playing", function(){ kinoVideo.classList.add("laeuft"); });
    nachLaden(function(){
      kinoVideo.src = window.matchMedia("(max-width: 700px)").matches ? kinoVideo.dataset.hoch : kinoVideo.dataset.quer;
      kinoVideo.play().catch(function(){});
    });
  }
  var streifen = alle(".streif"), aktiv = -1, takt = null, angehalten = false;
  function streif(i){
    if (!streifen.length) return;
    aktiv = (i + streifen.length) % streifen.length;
    streifen.forEach(function(s, k){
      var an = k === aktiv, v = s.querySelector("video");
      s.classList.toggle("aktiv", an);
      if (v) {
        if (an && !ruhig && !angehalten) { if (!v.src) { v.src = v.dataset.src; } v.play().catch(function(){}); }
        else v.pause();
      }
      if (bewegt) G.to(s, {flexGrow: an ? 2.4 : 1, duration:.9, ease:"power3.inOut", overwrite:"auto"});
      else s.style.flexGrow = an ? 2.4 : 1;
    });
  }
  function streifTakt(){ clearInterval(takt); if (!ruhig && !angehalten) takt = setInterval(function(){ streif(aktiv + 1); }, 4600); }
  if (streifen.length) {
    streif(0); streifTakt();
    if (zeiger) streifen.forEach(function(s, k){ s.addEventListener("mouseenter", function(){ if (k !== aktiv) { streif(k); streifTakt(); } }); });
  }
  alle("[data-video-pause]").forEach(function(btn){
    var hero = btn.closest(".hero");
    btn.addEventListener("click", function(){
      angehalten = !angehalten;
      btn.classList.toggle("pausiert", angehalten);
      btn.setAttribute("aria-label", angehalten ? "Video abspielen" : "Video pausieren");
      alle("video", hero).forEach(function(v){
        var laeuft = !streifen.length || v.closest(".streif.aktiv");
        if (angehalten) v.pause(); else if (laeuft) v.play().catch(function(){});
      });
      streifTakt();
    });
  });
  if (ruhig) alle("video").forEach(function(v){ v.pause(); v.removeAttribute("autoplay"); });

  /* ---------- Formulare: echter POST an den Formular-Worker, Danke/Fehler kommen per ?gesendet=1 / ?fehler=1 zurueck ---------- */
  function meldung(form, text, html){
    var h = form.querySelector(".formular-gesendet");
    if (!h) { h = doc.createElement("p"); h.className = "formular-gesendet"; h.setAttribute("role", "status"); form.appendChild(h); }
    if (html) h.innerHTML = html; else h.textContent = text;
    if (bewegt) G.from(h, {x:-60, opacity:0, duration:.45, ease:"power3.out"});
    return h;
  }
  var tel = doc.querySelector('a[href^="tel:"]');
  alle("[data-ts]").forEach(function(t){ t.value = String(Date.now()); });
  alle("form.formular[action]").forEach(function(form){
    form.addEventListener("submit", function(ev){
      var hp = form.querySelector("[name=firma_url]");
      if (hp && hp.value) { ev.preventDefault(); return; }
      var fehlt = alle("[required]", form).filter(function(e){ return !e.checkValidity() || !String(e.value || "").trim(); });
      if (fehlt.length) {
        ev.preventDefault();
        fehlt[0].focus();
        meldung(form, "Bitte Name und Telefonnummer bzw. E-Mail eintragen, dann klappt es.");
        return;
      }
      var btn = form.querySelector("[data-formular-senden]");
      if (btn) { btn.disabled = true; btn.classList.add("sendet"); }
    });
  });
  (function(){
    var f = doc.querySelector("form.formular[action]"), q = new URLSearchParams(location.search);
    if (!f || !(q.has("gesendet") || q.has("fehler"))) return;
    if (q.has("gesendet")) {
      meldung(f, "Danke, Ihre Anfrage ist angekommen. Wir melden uns bei Ihnen. Für Dringendes gerne direkt anrufen: " + (tel ? tel.textContent : ""));
    } else {
      var m = f.getAttribute("data-mail") || "";
      var h = meldung(f, "Das hat leider nicht geklappt. Bitte rufen Sie uns an: " + (tel ? tel.textContent : "") + (m ? " oder schreiben Sie an " + m : "") + ".");
      h.setAttribute("role", "alert");
    }
    try { history.replaceState(null, "", location.pathname + location.hash); } catch(e){}
  })();

  /* ---------- Leistungs-Fächer: aktives Feld klappt auf, Kipper fährt mit ---------- */
  var bahn = doc.querySelector(".bahn"), faecher = alle(".fach"), fachAktiv = 0;
  var kipper = doc.querySelector(".fahrspur-kipper"), linie = doc.querySelector(".fahrspur-linie"), fahrspur = doc.querySelector(".fahrspur");
  var zaehler = doc.querySelector(".bahn-zaehler em");
  function fahr(p){
    if (!fahrspur) return;
    var cs = getComputedStyle(fahrspur);
    var weg = fahrspur.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - (kipper ? kipper.offsetWidth : 0);
    if (kipper) kipper.style.transform = "translateX(" + (weg * p) + "px) rotate(" + (Math.sin(p * 60) * 1.4) + "deg)";
    if (linie) linie.style.transform = "scaleX(" + p + ")";
  }
  function fach(i, sofort){
    if (!faecher.length) return;
    fachAktiv = Math.max(0, Math.min(faecher.length - 1, i));
    if (zaehler) zaehler.textContent = ("0" + (fachAktiv + 1)).slice(-2);
    if (!breit) return;
    faecher.forEach(function(f, k){
      var an = k === fachAktiv, war = f.classList.contains("aktiv");
      f.classList.toggle("aktiv", an);
      if (bewegt && !sofort) {
        G.to(f, {flexGrow: an ? 7 : 1, duration:.6, ease:"power3.inOut", overwrite:"auto"});
        if (an && !war) G.fromTo(alle(".fach-inhalt > *", f), {y:70, opacity:0}, {y:0, opacity:1, duration:.45, stagger:.07, delay:.2, ease:"power3.out", overwrite:"auto"});
      } else { f.style.flexGrow = an ? 7 : 1; }
    });
  }
  if (faecher.length) {
    fach(0, true); fahr(0);
    if (breit) faecher.forEach(function(f, k){
      f.addEventListener("pointerenter", function(){ if (zeiger && k !== fachAktiv) fach(k); });
      f.addEventListener("focus", function(){ if (k !== fachAktiv) fach(k); });
    });
  }

  /* ---------- FAQ: Antwort gleitet ein ---------- */
  alle(".faq-item").forEach(function(d){
    d.addEventListener("toggle", function(){
      if (d.open && bewegt) G.fromTo(d.querySelector(".faq-antwort"), {opacity:0, y:-24}, {opacity:1, y:0, duration:.4, ease:"power3.out"});
    });
  });

  /* ---------- Lichtkegel auf Karten ---------- */
  if (zeiger) alle(".spot").forEach(function(k){
    k.addEventListener("pointermove", function(e){
      var r = k.getBoundingClientRect();
      k.style.setProperty("--mx", (e.clientX - r.left) + "px"); k.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  var vorhang = doc.querySelector(".vorhang");
  if (!bewegt) { if (vorhang) vorhang.style.display = "none"; return; }

  /* =====================================================================
     Ab hier: Bewegung (GSAP + ScrollTrigger)
     ===================================================================== */
  var aus = "power4.out";

  /* ---------- Vorhang: Auftakt + Seitenwechsel ---------- */
  var bahnen = alle("span", vorhang), vlogo = vorhang.querySelector(".vlogo");
  var erst = false;
  try { erst = !sessionStorage.getItem("kt-auftakt"); sessionStorage.setItem("kt-auftakt", "1"); } catch(e){}
  /* am Handy laeuft der Auftakt zuegiger */
  var schnell = window.matchMedia("(max-width:900px)").matches ? 1.5 : 1;
  var auftakt = G.timeline({defaults:{ease:"power4.inOut"}});
  auftakt.timeScale(schnell);
  if (erst && vlogo) {
    auftakt.fromTo(vlogo, {opacity:0, scale:.6, xPercent:-50, yPercent:-50, x:-160, skewX:-18}, {opacity:1, scale:1, x:0, skewX:0, duration:.55, ease:"back.out(1.6)"})
           .fromTo(vlogo.querySelector(".vl-arm"), {rotation:13}, {rotation:0, duration:.75, ease:"back.out(2.4)"}, .3)
           .fromTo(vlogo.querySelector(".vl-mulde"), {rotation:-14}, {rotation:0, duration:.8, ease:"back.out(2)"}, .4)
           .to(vlogo, {opacity:0, x:200, skewX:14, duration:.3, ease:"power3.in"}, "+=.3");
  }
  auftakt.to(bahnen.slice().reverse(), {scaleX:0, duration:.7, stagger:.09}, erst ? "-=.1" : 0)
         .set(vorhang, {display:"none"});
  function wechsel(ziel){
    G.set(vorhang, {display:"block"});
    G.set(bahnen, {transformOrigin:"left center", scaleX:0});
    G.to(bahnen, {scaleX:1, duration:.45, stagger:.07, ease:"power4.inOut", onComplete:function(){ window.location.href = ziel; }});
  }
  doc.addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var h = a.getAttribute("href");
    if (!h || h.charAt(0) === "#" || a.target === "_blank" || /^(tel:|mailto:|https?:)/i.test(h)) return;
    e.preventDefault(); body.classList.remove("menu-offen"); wechsel(a.href);
  });
  window.addEventListener("pageshow", function(e){ if (e.persisted) { G.set(vorhang, {display:"none"}); } });

  /* ---------- Hero ---------- */
  var hero = doc.querySelector(".hero");
  if (hero) {
    var h1 = hero.querySelector("h1"), zeilen = alle(".zeile", h1);
    var t = G.timeline({delay: (erst ? 1.35 : .45) / schnell}); t.timeScale(schnell > 1 ? 1.25 : 1);
    var fenster = hero.querySelector(".kino-fenster"), riesig = hero.querySelector(".kino-riesig span");
    var VOLL = "polygon(-30% 0%, 130% 0%, 130% 100%, -30% 100%)";
    if (fenster) {
      /* Kino-Hero: das Video reisst als schraege Klinge auf (Schraege aus dem Logo) */
      t.fromTo(fenster, {clipPath:"polygon(48% 0%, 58% 0%, 52% 100%, 42% 100%)"}, {clipPath:VOLL, duration:1.2, ease:"power4.inOut"}, 0)
       .fromTo(alle("img, video", fenster), {scale:1.5}, {scale:1, duration:2, ease:"power3.out"}, 0);
      if (riesig) t.from(riesig, {xPercent:30, opacity:0, duration:1.2, ease:"power3.out"}, .3);
    }
    else if (streifen.length) t.from(streifen, {yPercent:function(i){ return i % 2 ? -110 : 110; }, duration:1, stagger:.09, ease:"power4.out"}, 0);
    else t.from(alle(".hero-medium img, .hero-medium video", hero), {scale:1.5, duration:1.6, ease:"power3.out"}, 0);
    if (zeilen.length) t.from(zeilen, {yPercent:130, opacity:.01, skewX:-28, rotation:6, duration:.7, stagger:.16, ease:"back.out(1.4)", clearProps:"transform"}, fenster ? .6 : .25);
    else if (h1) t.from(teile(h1), {yPercent:120, opacity:.01, rotation:8, skewX:-20, duration:.6, stagger:.07, ease:"back.out(1.5)", clearProps:"transform"}, .25);
    t.from(alle(".hero-chip, .hero .kicker", hero), {x:-80, opacity:.01, duration:.5, ease:aus}, .2)
     .from(alle(".hero-in > p", hero), {y:60, opacity:.01, duration:.5, ease:aus}, "-=.35")
     .from(alle(".hero-knoepfe .knopf", hero), {y:80, opacity:0, duration:.5, stagger:.1, ease:"back.out(1.8)"}, "-=.3")
     .from(alle(".hero-fakten span", hero), {y:40, opacity:0, duration:.4, stagger:.08, ease:aus}, "-=.3")
     .from(alle(".hero-klinge", hero), {scaleX:0, duration:.8, ease:"power4.inOut"}, .5);
    /* Beim Scrollen bleibt alles ruhig: Text und Video schieben sich nur leicht gegeneinander */
    G.to(alle(".hero-in", hero), {yPercent:-22, opacity:.2, ease:"none", scrollTrigger:{trigger:hero, start:"top top", end:"bottom top", scrub:true}});
    G.to(alle(".hero-medium, .streifen", hero), {yPercent:14, ease:"none", scrollTrigger:{trigger:hero, start:"top top", end:"bottom top", scrub:true}});
  }

  /* ---------- Überschriften: Wörter schlagen ein ---------- */
  alle("main h2:not([data-scroll-text])").forEach(function(h){
    if (h.closest(".hero")) return;
    if (h.querySelector(".ue")) {
      /* Überschrift mit geschütztem Wortpaar: als Ganzes einschlagen, damit der Umbruch stimmt */
      G.from(h, {y:110, opacity:0, skewX:-18, duration:.5, ease:"back.out(1.6)", scrollTrigger:{trigger:h, start:"top 88%", once:true}});
      G.from(h.querySelector(".ue"), {opacity:0, duration:.4, delay:.35, ease:"power2.out", scrollTrigger:{trigger:h, start:"top 88%", once:true}});
      return;
    }
    G.from(teile(h), {yPercent:110, opacity:0, rotation:6, skewX:-18, duration:.5, stagger:.05, ease:"back.out(1.6)", clearProps:"transform",
      scrollTrigger:{trigger:h, start:"top 88%", once:true}});
  });
  alle(".kicker").forEach(function(k){
    if (k.closest(".hero")) return;
    G.from(k, {x:-90, opacity:0, duration:.45, ease:aus, scrollTrigger:{trigger:k, start:"top 92%", once:true}});
  });
  alle(".schwung").forEach(function(s){
    alle("path", s).forEach(function(p, i){
      var l = p.getTotalLength();
      G.fromTo(p, {strokeDasharray:l, strokeDashoffset:l}, {strokeDashoffset:0, duration:.9, delay:.15 + i * .12, ease:"power4.inOut",
        scrollTrigger:{trigger:s, start:"top 92%", once:true}});
    });
  });

  /* ---------- Gruppen: gestaffelt einfliegen ---------- */
  function gruppe(sel, von, staffel){
    alle(sel).forEach(function(g){
      var k = Array.prototype.slice.call(g.children);
      if (!k.length) return;
      G.from(k, Object.assign({opacity:0, duration:.5, stagger:staffel || .11, ease:"back.out(1.4)", clearProps:"transform,opacity",
        scrollTrigger:{trigger:g, start: breit ? "top 82%" : "top 90%", once:true}}, von));
    });
  }
  gruppe(".detail-grid", {y:140, rotation:5, scale:.86});
  gruppe(".l-grid", {y:160, rotation:-4, scale:.86}, .1);
  gruppe(".lk-grid", {y:140, rotation:3, scale:.9}, .06);
  gruppe(".galerie-grid", {y:120, scale:.86}, .035);
  gruppe(".reiterhof-stufe-bilder", {y:180, rotation:6, scale:.86});
  gruppe(".bw-grid", {y:140, rotation:3});
  gruppe(".team-grid", {y:120, rotation:-3}, .04);
  gruppe(".team-fotos", {y:160, rotation:4, scale:.86}, .07);
  gruppe(".ll-liste", {y:90, skewX:-12}, .05);
  gruppe(".einsatz-liste", {y:60}, .06);
  alle(".reel-rahmen").forEach(function(r){
    G.from(r, {y:220, rotation:14, opacity:0, duration:.7, ease:"back.out(1.3)", scrollTrigger:{trigger:r, start:"top 92%", once:true}});
  });
  gruppe(".jobs-argumente", {y:140, rotation:4, scale:.86});
  gruppe(".jobs-liste", {y:100, skewX:-14}, .08);
  gruppe(".faq-liste", {y:120, rotation:2}, .08);
  gruppe(".zahlen-grid", {y:120, skewX:-10}, .12);
  gruppe(".kontakt-grid", {y:140, scale:.9}, .15);
  gruppe(".fuss-in", {y:80}, .1);
  alle(".duo-text, .zusatz-grid > div:first-child, .einsatz-grid > div:first-child, .jubilaeum-text, .team-teaser-text, .faq-kopf, .reiterhof-stufe-kopf, .rechts-wrap, .cta-in").forEach(function(b){
    var k = Array.prototype.slice.call(b.children).filter(function(x){ return !/^H[12]$/.test(x.tagName) && !x.classList.contains("kicker") && !x.classList.contains("schwung"); });
    if (k.length) G.from(k, {y:70, opacity:0, duration:.5, stagger:.09, ease:aus, scrollTrigger:{trigger:b, start:"top 82%", once:true}});
  });

  /* ---------- Bilder: schräg aufziehen + Parallaxe ---------- */
  alle(".bild-rahmen").forEach(function(r){
    var img = r.querySelector("img");
    G.from(r, {xPercent:-30, skewX:-14, opacity:0, duration:.6, ease:aus, scrollTrigger:{trigger:r, start:"top 86%", once:true}});
    if (img && r.classList.contains("duo-bild")) G.fromTo(img, {yPercent:-6}, {yPercent:6, ease:"none", scrollTrigger:{trigger:r, start:"top bottom", end:"bottom top", scrub:true}});
  });

  /* ---------- Laufbänder: Tempo und Schräge folgen dem Scrollen ---------- */
  alle(".laufband-spur").forEach(function(s, i){
    var richtung = s.dataset.richtung === "rechts" ? 1 : -1;
    var halb = s.scrollWidth / 2, x = richtung > 0 ? -halb : 0, tempo = 1, schraeg = 0;
    var setX = G.quickSetter(s, "x", "px"), setS = G.quickSetter(s, "skewX", "deg");
    ST.create({trigger:s, start:"top bottom", end:"bottom top", onUpdate:function(self){
      var v = self.getVelocity() / 260; tempo = 1 + Math.min(9, Math.abs(v)); schraeg = Math.max(-14, Math.min(14, v * 1.4));
    }});
    /* anhalten: Maus drauf haelt an, am Handy haelt ein Tipp an und der naechste laesst weiterlaufen */
    var halt = false, lauf = 1, band = s.parentNode;
    band.addEventListener("pointerenter", function(e){ if (e.pointerType === "mouse") halt = true; });
    band.addEventListener("pointerleave", function(e){ if (e.pointerType === "mouse") halt = false; });
    band.addEventListener("click", function(){ if (!zeiger) halt = !halt; });
    G.ticker.add(function(zeit, delta){
      lauf += ((halt ? 0 : 1) - lauf) * .12;
      x += richtung * tempo * lauf * delta * .07;
      if (x <= -halb) x += halb; if (x >= 0) x -= halb;
      tempo += (1 - tempo) * .06; schraeg += (0 - schraeg) * .1;
      setX(x); setS(-schraeg * richtung * -1);
    });
  });

  /* ---------- Leistungs-Fächer: Scrollen blättert durch alle zehn, der Kipper fährt mit ---------- */
  if (bahn && faecher.length) {
    if (breit) {
      G.from(faecher, {yPercent:function(i){ return i % 2 ? -120 : 120; }, opacity:0, duration:.6, stagger:.05, ease:"power4.out", scrollTrigger:{trigger:bahn, start:"top 70%", once:true}});
      ST.create({trigger:bahn, start:"top top", end:"+=2400", pin:true, anticipatePin:1,
        onUpdate:function(self){ fahr(self.progress); var i = Math.min(faecher.length - 1, Math.floor(self.progress * faecher.length)); if (i !== fachAktiv) fach(i); }});
    } else {
      faecher.forEach(function(f, i){
        G.from(f, {y:160, rotation:i % 2 ? 5 : -5, scale:.86, opacity:0, duration:.5, ease:"back.out(1.3)", scrollTrigger:{trigger:f, start:"top 92%", once:true}});
        ST.create({trigger:f, start:"top 60%", end:"bottom 60%", onToggle:function(self){ if (self.isActive) fach(i); }});
      });
      ST.create({trigger:".faecher", start:"top 70%", end:"bottom 60%", onUpdate:function(self){ fahr(self.progress); }});
    }
  }

  /* ---------- Schicht für Schicht: sechs Lagen bauen sich von unten auf ---------- */
  alle(".schicht-buehne").forEach(function(b){
    var stufen = alle(".schicht-stufe", b), zahl = b.querySelector(".schicht-anzeige b");
    var tl = G.timeline({scrollTrigger:{trigger:b, start:"top top", end:"+=" + (breit ? 2400 : 1800), pin:true, scrub:.5, anticipatePin:1}});
    stufen.forEach(function(s, i){
      tl.fromTo(s, {xPercent: i % 2 ? 110 : -110, skewX: i % 2 ? -24 : 24, opacity:0}, {xPercent:0, skewX:0, opacity:1, duration:1, ease:"power3.out"}, i)
        .fromTo(alle(".schicht-nr, .schicht-name, .schicht-text", s), {y:40, opacity:0}, {y:0, opacity:1, duration:.5, stagger:.08}, i + .45)
        .call(function(){ if (zahl) zahl.textContent = "0" + (i + 1); }, null, i + .3);
      if (i > 0) tl.to(stufen.slice(0, i), {scaleY:.94, transformOrigin:"center bottom", duration:.18, yoyo:true, repeat:1, ease:"power2.inOut"}, i + .82);
    });
    tl.to(stufen, {scaleX:1.03, duration:.25, yoyo:true, repeat:1, ease:"power2.inOut"}, stufen.length)
      .to({}, {duration:.6});
  });
  alle(".zusatz-schicht").forEach(function(z){
    G.from(z.children, {xPercent:function(i){ return i % 2 ? 110 : -110; }, skewX:-20, duration:.55, stagger:.1, ease:aus, scrollTrigger:{trigger:z, start:"top 80%", once:true}});
  });

  /* ---------- Zahlen zählen hoch ---------- */
  alle("[data-zahl]").forEach(function(el){
    var ziel = parseFloat(el.dataset.zahl), von = parseFloat(el.dataset.von || "0"), nach = el.dataset.nach || "", o = {v:von};
    el.textContent = Math.round(von) + nach;
    G.to(o, {v:ziel, duration:2, ease:"power2.out", scrollTrigger:{trigger:el, start:"top 88%", once:true},
      onUpdate:function(){ el.textContent = Math.round(o.v) + nach; }});
  });
  alle(".jub-gross").forEach(function(j){
    G.from(j, {scale:.4, xPercent:-40, skewX:-20, opacity:0, duration:.7, ease:"back.out(1.4)", scrollTrigger:{trigger:j, start:"top 85%", once:true}});
  });

  /* ---------- Einsatzgebiet: Orte springen auf die Karte ---------- */
  alle(".radar").forEach(function(r){
    G.from(alle(".ort", r), {scale:0, opacity:0, duration:.45, stagger:.12, ease:"back.out(2.4)", scrollTrigger:{trigger:r, start:"top 78%", once:true}});
    G.from(r, {opacity:0, duration:.5, ease:"power2.out", scrollTrigger:{trigger:r, start:"top 86%", once:true}});
  });

  /* ---------- CTA: Riesenschrift zieht quer ---------- */
  alle(".cta-band").forEach(function(c){
    var r = c.querySelector(".cta-riesig");
    if (r) G.fromTo(r, {xPercent:8}, {xPercent:-48, ease:"none", scrollTrigger:{trigger:c, start:"top bottom", end:"bottom top", scrub:.4}});
    G.from(alle(".cta-knoepfe .knopf", c), {y:90, opacity:0, duration:.5, stagger:.12, ease:"back.out(2)", scrollTrigger:{trigger:c, start:"top 62%", once:true}});
  });

  /* ---------- Fuß: Schriftzug steigt Buchstabe für Buchstabe ---------- */
  alle(".fuss-riesig").forEach(function(f){
    G.from(alle("span", f), {yPercent:110, rotation:12, opacity:0, duration:.6, stagger:.04, ease:"back.out(1.5)", clearProps:"transform", scrollTrigger:{trigger:f, start:"top 98%", once:true}});
  });

  /* ---------- Magnetische Knöpfe ---------- */
  if (zeiger) alle(".knopf, .fuss-social a").forEach(function(k){
    k.addEventListener("pointermove", function(e){
      var r = k.getBoundingClientRect();
      G.to(k, {x:(e.clientX - r.left - r.width / 2) * .3, y:(e.clientY - r.top - r.height / 2) * .4, duration:.3, ease:"power2.out", overwrite:"auto"});
    });
    k.addEventListener("pointerleave", function(){ G.to(k, {x:0, y:0, duration:.7, ease:"elastic.out(1,.4)", overwrite:"auto"}); });
  });

  /* ---------- Ueberschriften: nie ein einzelnes Wort allein in der letzten Zeile ---------- */
  function waisen(){
    alle("h1, h2").forEach(function(h){
      var w = alle(".wort", h).filter(function(x){ return !x.closest(".paar"); });
      h.style.fontSize = "";
      var alte = h.querySelector(".paar");
      if (alte) { while (alte.firstChild) alte.parentNode.insertBefore(alte.firstChild, alte); alte.remove(); w = alle(".wort", h); }
      if (w.length < 3 || !h.offsetParent) return;
      var t = w.map(function(x){ return x.offsetTop; });   /* offsetTop ignoriert die Animations-Transformationen */
      var verschieden = t.filter(function(y, i){ return t.findIndex(function(o){ return Math.abs(o - y) < 3; }) === i; });
      if (verschieden.length < 2) return;
      var letzte = w[w.length - 1], vorletzte = w[w.length - 2];
      if (Math.abs(t[t.length - 1] - t[t.length - 2]) < 3) return;   /* letzte Zeile hat schon mehrere Woerter */
      if (verschieden.length === w.length) return;   /* gestapelter Dreiklang */
      var verfuegbar = h.clientWidth;   /* vor dem Einwickeln messen: das Paar selbst weitet den Kasten sonst mit */
      var paar = doc.createElement("span"); paar.className = "paar";
      vorletzte.parentNode.insertBefore(paar, vorletzte);
      paar.appendChild(vorletzte); paar.appendChild(doc.createTextNode(" ")); paar.appendChild(letzte);
      /* passt das Paar nicht in die Breite, wieder aufloesen */
      var fs0 = parseFloat(getComputedStyle(h).fontSize), fs = fs0;
      var luft = function(){ return verfuegbar - 2; };
      while (paar.offsetWidth > luft() && fs > fs0 * .7) { fs -= 1; h.style.fontSize = fs + "px"; }
      if (paar.offsetWidth > luft()) {
        h.style.fontSize = "";
        while (paar.firstChild) paar.parentNode.insertBefore(paar.firstChild, paar); paar.remove();
      }
    });
  }
  var waisenTimer;
  function waisenSpaeter(){ clearTimeout(waisenTimer); waisenTimer = setTimeout(waisen, 120); }
  window.addEventListener("resize", waisenSpaeter);
  window.addEventListener("scroll", waisenSpaeter, {passive:true});
  if (ST && ST.addEventListener) ST.addEventListener("refresh", waisenSpaeter);
  window.addEventListener("load", function(){ ST.refresh(); waisenSpaeter(); setTimeout(waisen, 900); setTimeout(waisen, 2200); });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function(){ ST.refresh(); waisenSpaeter(); });
})();

/* „Erstellt von HandwerksManufaktur“ im Fuß jeder Kundenseite (Noah, 30.11.2026).
   Fährt man mit der Maus über den Namen, klappt eine kleine Live-Vorschau unserer Startseite auf (mit laufenden Videos).
   Die Vorschau lädt erst beim ersten Drüberfahren; am Handy bleibt es ein normaler Link.
   Einbau: <a class="erstellt-von" data-erstellt-von href="https://handwerksmanufaktur.digital/" target="_blank" rel="noopener">Erstellt von <b>HandwerksManufaktur</b></a>
   + diese Datei laden (oder an das Seiten-Skript anhängen). Farben über --ev-rand / --ev-grund / --ev-text anpassbar. */
(function () {
  var ZIEL = "https://handwerksmanufaktur.digital/", B = 1280, H = 800, MASS = 0.3;
  var links = document.querySelectorAll("[data-erstellt-von]");
  if (!links.length) return;
  var stil = document.createElement("style");
  stil.textContent =
    ".erstellt-von{position:relative;display:inline-flex;align-items:center;gap:.35em;min-height:44px;text-decoration:none;color:inherit;white-space:nowrap}" +
    ".erstellt-von b{font-weight:700;color:var(--ev-text,#fff);border-bottom:1px solid currentColor}" +
    ".ev-vorschau{position:absolute;right:0;bottom:calc(100% + 12px);z-index:300;width:" + B * MASS + "px;height:" + H * MASS + "px;overflow:hidden;" +
    "border:1px solid var(--ev-rand,rgba(255,255,255,.3));border-radius:8px;background:var(--ev-grund,#0b0f18);box-shadow:0 24px 64px rgba(0,0,0,.6);" +
    "opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .2s ease,transform .2s ease,visibility 0s .2s;pointer-events:none}" +
    ".erstellt-von.ev-auf .ev-vorschau{opacity:1;visibility:visible;transform:none;transition:opacity .2s ease,transform .2s ease}" +
    ".ev-vorschau iframe{width:" + B + "px;height:" + H + "px;border:0;transform:scale(" + MASS + ");transform-origin:0 0;pointer-events:none}" +
    "@media (max-width:700px){.ev-vorschau{display:none}}" +
    "@media (prefers-reduced-motion:reduce){.ev-vorschau{transition:none}}";
  document.head.appendChild(stil);
  var kannMaus = window.matchMedia && window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  Array.prototype.forEach.call(links, function (a) {
    if (!kannMaus) return;
    var kasten = null;
    function auf() {
      if (!kasten) {
        kasten = document.createElement("span"); kasten.className = "ev-vorschau"; kasten.setAttribute("aria-hidden", "true");
        var f = document.createElement("iframe"); f.src = ZIEL; f.title = "Vorschau handwerksmanufaktur.digital"; f.loading = "eager"; f.tabIndex = -1;
        f.setAttribute("scrolling", "no"); kasten.appendChild(f); a.appendChild(kasten);
        // links ausrichten, wenn rechts kein Platz ist
        var r = a.getBoundingClientRect(); if (r.right - B * MASS < 8) { kasten.style.right = "auto"; kasten.style.left = "0"; }
        void kasten.offsetWidth;
      }
      a.classList.add("ev-auf");
    }
    function zu() { a.classList.remove("ev-auf"); }
    a.addEventListener("mouseenter", auf); a.addEventListener("focus", auf);
    a.addEventListener("mouseleave", zu); a.addEventListener("blur", zu);
  });
})();
