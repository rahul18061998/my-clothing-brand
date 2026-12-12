/* HIFUN 3 — shared polish: announcement bar, intro splash + voice, music, scroll animations */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LS = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
             set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var SS = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
             set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };

  var LOGO = '<svg class="hf-splash-logo" viewBox="0 0 52 52" fill="none" aria-hidden="true">' +
    '<path class="hex" d="M26 3L46 14.5V36.5L26 48L6 36.5V14.5L26 3Z" stroke="#D4AF37" stroke-width="2.6"/>' +
    '<path class="h" d="M16 17V34M36 17V34M16 25.5H36" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/></svg>';
  var NOTE_ON = '<svg id="musicIconOn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
  var NOTE_OFF = '<svg id="musicIconOff" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none;"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><path d="M2 2l20 20"/></svg>';

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var body = document.body;

    /* ---------- announcement bar ---------- */
    var bar = document.createElement('div');
    bar.className = 'hf-bar';
    var msgs = ['Launching soon', 'HIFUN 3 — Wear your joy', 'Our store opens shortly', 'Streetwear made for everyday comfort', 'Shipping across India'];
    var track = '';
    for (var r = 0; r < 2; r++) msgs.forEach(function (m) { track += '<span>' + m + '</span>'; });
    bar.innerHTML = '<div class="hf-track">' + track + '</div>';
    bar.setAttribute('role', 'note');
    body.insertBefore(bar, body.firstChild);

    /* ---------- music ---------- */
    var audio = document.getElementById('bgMusic');
    var ownButton = !!document.getElementById('musicToggle');
    if (!audio) {
      audio = document.createElement('audio');
      audio.id = 'bgMusic'; audio.loop = true; audio.preload = 'auto';
      audio.innerHTML = '<source src="./theme-song.mp3" type="audio/mpeg">';
      body.appendChild(audio);
    }
    var VOL = 0.35;
    audio.volume = VOL;
    var btn = document.getElementById('musicToggle');
    if (!btn) {
      btn = document.createElement('button');
      btn.className = 'music-toggle'; btn.id = 'musicToggle'; btn.setAttribute('aria-label', 'Toggle music');
      btn.innerHTML = NOTE_ON + NOTE_OFF;
      body.appendChild(btn);
    }
    function icon(on) {
      var a = document.getElementById('musicIconOn'), b = document.getElementById('musicIconOff');
      if (a) a.style.display = on ? 'block' : 'none';
      if (b) b.style.display = on ? 'none' : 'block';
      btn.classList.toggle('playing', on);
    }
    function play() {
      if (LS.get('hf_muted') === '1') return Promise.resolve();
      return audio.play().then(function () { icon(true); }).catch(function () { icon(false); });
    }
    if (!ownButton) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (audio.paused) { LS.set('hf_muted', '0'); audio.play().then(function () { icon(true); }); }
        else { audio.pause(); icon(false); }
      });
    }
    /* remember mute choice across pages (works with the home page's own button too) */
    btn.addEventListener('click', function () { setTimeout(function () { LS.set('hf_muted', audio.paused ? '1' : '0'); }, 60); });
    /* continue the song where the previous page stopped */
    var t0 = parseFloat(SS.get('hf_t') || '0');
    if (t0 > 0) audio.addEventListener('loadedmetadata', function () { try { audio.currentTime = t0 % (audio.duration || 1e9); } catch (e) {} }, { once: true });
    window.addEventListener('pagehide', function () { SS.set('hf_t', String(audio.currentTime || 0)); });
    function firstTouch() {
      if (!document.getElementById('hfSplash') && audio.paused) play();
      ['click', 'keydown', 'touchstart'].forEach(function (ev) { document.removeEventListener(ev, firstTouch); });
    }
    ['click', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, firstTouch); });

    /* ---------- voice announcement ---------- */
    function speak() {
      if (!('speechSynthesis' in window) || LS.get('hf_muted') === '1') return;
      try {
        var synth = window.speechSynthesis; synth.cancel();
        var voices = synth.getVoices() || [];
        var hi = voices.filter(function (v) { return /^hi/i.test(v.lang); })[0];
        var en = voices.filter(function (v) { return /^en[-_]IN/i.test(v.lang); })[0] || voices.filter(function (v) { return /^en/i.test(v.lang); })[0];
        var u = new SpeechSynthesisUtterance(hi
          ? 'नमस्ते! बहुत जल्द हमारी वेबसाइट लॉन्च होने वाली है। हिफन थ्री, वीयर योर जॉय।'
          : 'Namaste! Our website is launching very soon. HIFUN 3. Wear your joy.');
        u.voice = hi || en || null; u.lang = hi ? hi.lang : (en ? en.lang : 'en-IN');
        u.rate = 0.95; u.pitch = 1; u.volume = 1;
        u.onstart = function () { audio.volume = 0.12; };
        u.onend = u.onerror = function () { fade(audio, VOL, 900); };
        synth.speak(u);
      } catch (e) {}
    }
    if ('speechSynthesis' in window) { try { speechSynthesis.getVoices(); } catch (e) {} }
    function fade(el, to, ms) {
      var from = el.volume, t = performance.now();
      (function step(n) {
        var k = Math.min(1, (n - t) / ms); el.volume = Math.max(0, Math.min(1, from + (to - from) * k));
        if (k < 1) requestAnimationFrame(step);
      })(t);
    }

    /* ---------- intro splash (once per visit) ---------- */
    if (!SS.get('hf_splash')) {
      var sp = document.createElement('div');
      sp.className = 'hf-splash'; sp.id = 'hfSplash'; sp.setAttribute('role', 'dialog'); sp.setAttribute('aria-label', 'HIFUN 3 launching soon');
      sp.innerHTML = '<button class="hf-skip" type="button">Skip &rarr;</button>' + LOGO +
        '<h1>HIFUN <em>3</em></h1>' +
        '<div class="hf-tag">Wear your joy</div>' +
        '<div class="hf-soon"><i></i>Launching soon</div>' +
        '<p class="hf-line">Hamari website bahut jaldi launch hone wali hai. Tab tak look around karein, aur jude rahein.</p>' +
        '<button class="hf-enter" type="button">Enter site</button>' +
        '<div class="hf-note">Sound on for the full experience</div>';
      body.appendChild(sp);
      body.style.overflow = 'hidden';
      var closed = false;
      function closeSplash(withSound) {
        if (closed) return; closed = true;
        SS.set('hf_splash', '1');
        if (withSound) { LS.set('hf_muted', '0'); audio.volume = VOL; play(); speak(); }
        sp.classList.add('hf-out'); body.style.overflow = '';
        setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 1000);
      }
      sp.querySelector('.hf-enter').addEventListener('click', function () { closeSplash(true); });
      sp.querySelector('.hf-skip').addEventListener('click', function () { closeSplash(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSplash(false); });
      sp.querySelector('.hf-enter').focus({ preventScroll: true });
    } else {
      play();
    }

    /* ---------- header shadow ---------- */
    var header = document.querySelector('header');
    function onScroll() { if (header) header.classList.toggle('hf-scrolled', window.scrollY > 8); }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    /* ---------- scroll reveal ---------- */
    if (!reduce && 'IntersectionObserver' in window) {
      var sel = '.section-head, .cat-card, .prod, .shoe, .shoe-filters, .founder-card, .contact-card, details.faq-item, .faq-group-title, ' +
                '.story-img, .story-text, .story-block, .about-cta .wrap > *, .cta-banner .wrap > *, .cta-strip .wrap > *, .footer-grid > div';
      var items = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (el) { return !el.closest('.hf-splash'); });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var el = en.target; io.unobserve(el);
          el.classList.add('hf-in');
          setTimeout(function () { el.classList.remove('hf-rv', 'hf-in'); el.style.removeProperty('--d'); }, 1500);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      items.forEach(function (el) {
        var sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        el.style.setProperty('--d', (Math.min(sibs, 7) * 0.08) + 's');
        el.classList.add('hf-rv'); io.observe(el);
      });
    }
  });
})();
