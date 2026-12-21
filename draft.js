/* Dogsolution draft - progressive enhancement only. Page content works without this file. */
(function () {
  'use strict';

  /* Year in footer */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Close mobile menu after choosing a link */
  var toggle = document.getElementById('nav-toggle');
  if (toggle) {
    document.querySelectorAll('.main-nav a').forEach(function (a) {
      a.addEventListener('click', function () { toggle.checked = false; });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.checked) { toggle.checked = false; toggle.focus(); }
    });
  }

  /* Course preselect: buttons with data-course fill the form select */
  var courseSelect = document.getElementById('f-kurzus');
  document.querySelectorAll('[data-course]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (courseSelect) { courseSelect.value = a.getAttribute('data-course'); courseSelect.dispatchEvent(new Event('change')); }
    });
  });

  /* Custom dropdown replacing the native select popup */
  if (courseSelect) {
    var wrap = document.createElement('div'); wrap.className = 'dd';
    courseSelect.parentNode.insertBefore(wrap, courseSelect); wrap.appendChild(courseSelect);
    courseSelect.tabIndex = -1; courseSelect.setAttribute('aria-hidden', 'true');
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dd-btn';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-labelledby', 'f-kurzus-label f-kurzus-btn-text');
    var lbl = document.querySelector('label[for="f-kurzus"]'); if (lbl) { lbl.id = 'f-kurzus-label'; }
    var txt = document.createElement('span'); txt.id = 'f-kurzus-btn-text';
    var caret = document.createElement('span'); caret.className = 'dd-caret'; caret.setAttribute('aria-hidden', 'true');
    btn.appendChild(txt); btn.appendChild(caret);
    var list = document.createElement('ul'); list.className = 'dd-list'; list.setAttribute('role', 'listbox'); list.hidden = true; list.tabIndex = -1;
    var opts = Array.prototype.slice.call(courseSelect.options).map(function (o, i) {
      var li = document.createElement('li'); li.className = 'dd-opt'; li.setAttribute('role', 'option'); li.id = 'f-kurzus-o' + i;
      li.textContent = o.text; li.dataset.value = o.value; list.appendChild(li); return li;
    });
    wrap.appendChild(btn); wrap.appendChild(list);
    var act = 0;
    function sync() {
      var i = courseSelect.selectedIndex; txt.textContent = courseSelect.options[i].text;
      btn.dataset.empty = courseSelect.value === '' ? 'true' : 'false';
      opts.forEach(function (li, n) { li.setAttribute('aria-selected', n === i ? 'true' : 'false'); });
    }
    function setActive(n) {
      act = Math.max(0, Math.min(opts.length - 1, n));
      opts.forEach(function (li, k) { li.classList.toggle('active', k === act); });
      list.setAttribute('aria-activedescendant', opts[act].id); opts[act].scrollIntoView({ block: 'nearest' });
    }
    function open() { list.hidden = false; wrap.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); setActive(courseSelect.selectedIndex); list.focus(); }
    function close(refocus) { list.hidden = true; wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); if (refocus) { btn.focus(); } }
    function pick(n) {
      courseSelect.selectedIndex = n; sync(); close(true);
      courseSelect.dispatchEvent(new Event('input', { bubbles: true })); courseSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
    btn.addEventListener('click', function () { if (list.hidden) { open(); } else { close(); } });
    btn.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } });
    opts.forEach(function (li, n) { li.addEventListener('click', function () { pick(n); }); li.addEventListener('mousemove', function () { setActive(n); }); });
    list.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(act + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(act - 1); }
      else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
      else if (e.key === 'End') { e.preventDefault(); setActive(opts.length - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(act); }
      else if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'Tab') { close(); }
    });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) { close(); } });
    courseSelect.addEventListener('change', sync);
    var f = courseSelect.form; if (f) { f.addEventListener('reset', function () { setTimeout(sync, 0); }); }
    sync();
  }

  /* Email address button: click copies the address to the clipboard, shows a tiny "Másolva!" that fades after ~2 s */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    var timer;
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      var status = document.getElementById(btn.getAttribute('data-status'));
      function done(ok) {
        if (!status) { return; }
        clearTimeout(timer);
        status.textContent = ok ? 'Másolva!' : 'Nem sikerült, jelöld ki és másold ki kézzel.';
        status.classList.add('is-shown');
        timer = setTimeout(function () {
          status.classList.remove('is-shown');
          setTimeout(function () { status.textContent = ''; }, 450);
        }, 2000);
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        document.body.removeChild(ta);
        done(ok);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
      } else { fallback(); }
    });
  });

  /* Review cards: compact by default, "Továbbolvasom" / "Kevesebb" toggles via aria-expanded */
  var reviews = document.querySelectorAll('.review');
  function measureReviews() {
    reviews.forEach(function (card) {
      if (card.classList.contains('is-open')) { return; }
      var p = card.querySelector('blockquote p');
      var hasMore = !!card.querySelector('blockquote p + p') || !!card.querySelector('.rev-extra') || (p && p.scrollHeight > p.clientHeight + 1);
      card.classList.toggle('has-more', hasMore);
    });
  }
  reviews.forEach(function (card) {
    var btn = card.querySelector('.rev-toggle');
    if (!btn) { return; }
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Kevesebb' : 'Továbbolvasom';
      card.classList.toggle('is-open', open);
      card.classList.add('has-more');
    });
  });
  measureReviews();
  window.addEventListener('resize', measureReviews);
  window.addEventListener('load', measureReviews);

  /* Enrollment form: validation + confirmation (NOT sent anywhere yet) */
  var form = document.getElementById('jelentkezesi-urlap');
  if (form) {
    var msgs = {
      'f-kurzus': 'Válaszd ki, melyik tanfolyam érdekel.',
      'f-nev': 'Add meg a neved.',
      'f-email': 'Adj meg egy érvényes e-mail-címet.',
      'f-telefon': 'Adj meg egy érvényes telefonszámot.',
      'f-kutya': 'Add meg a kutyád nevét.',
      'f-gdpr': 'A jelentkezéshez el kell fogadnod az adatkezelési tájékoztatót.'
    };
    function check(input) {
      var field = input.closest('.field, .check');
      var err = document.getElementById(input.id + '-hiba');
      var ok = input.checkValidity();
      if (field) { field.classList.toggle('invalid', !ok); }
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (err) { err.textContent = ok ? '' : (msgs[input.id] || 'Ellenőrizd ezt a mezőt.'); }
      return ok;
    }
    var inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach(function (i) {
      i.addEventListener('blur', function () { if (i.value !== '' || i.type === 'checkbox') { check(i); } });
      i.addEventListener('input', function () { if (i.getAttribute('aria-invalid') === 'true') { check(i); } });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      inputs.forEach(function (i) { if (!check(i) && !firstBad) { firstBad = i; } });
      var status = document.getElementById('form-status');
      if (firstBad) {
        status.textContent = '';
        var ddBtn = firstBad.parentNode && firstBad.parentNode.querySelector('.dd-btn');
        (ddBtn || firstBad).focus();
        return;
      }
      /* TODO: POST new FormData(form) to form.dataset.endpoint (Formspree / Netlify Forms / own backend).
         The submission should also reach dogsolutionbudapest@gmail.com or info@dogsolution.hu. */
      status.textContent = 'Köszönöm, megkaptam a jelentkezésed! Hamarosan jelentkezem a megadott elérhetőségeken.';
      form.reset();
      inputs.forEach(function (i) { i.removeAttribute('aria-invalid'); });
      form.querySelectorAll('.invalid').forEach(function (f) { f.classList.remove('invalid'); });
    });
  }

  /* Book cover fallback (works also if the error fired before this script ran) */
  var cover = document.getElementById('book-cover');
  var ph = document.getElementById('book-ph');
  function showPh() { if (cover && ph) { cover.style.display = 'none'; ph.style.display = 'grid'; } }
  if (cover) {
    cover.addEventListener('error', showPh);
    if (cover.complete && cover.naturalWidth === 0) { showPh(); }
  }
  /* Video carousel: native scroll + mouse drag. A transparent shield over each embed lets the drag start anywhere;
     a plain click (no drag) removes the shield from that video so it can be played. */
  document.querySelectorAll('.vcar-track').forEach(function (track) {
    var slides = track.querySelectorAll('.vcar-slide');
    slides.forEach(function (s) {
      var sh = document.createElement('span');
      sh.className = 'vcar-shield';
      sh.setAttribute('aria-hidden', 'true');
      s.insertBefore(sh, s.firstChild);
    });
    var down = false, moved = false, startX = 0, startLeft = 0;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) { return; }
      down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) { return; }
      var dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 5) { moved = true; track.classList.add('is-dragging'); }
      if (moved) { track.scrollLeft = startLeft - dx; }
    });
    window.addEventListener('pointerup', function () {
      if (!down) { return; }
      down = false;
      track.classList.remove('is-dragging');
    });
    track.addEventListener('click', function (e) {
      var s = e.target.closest('.vcar-slide');
      if (!s || moved) { moved = false; return; }
      slides.forEach(function (o) { o.classList.remove('is-active'); });
      s.classList.add('is-active');
    });
    var fade = function () {
      track.classList.toggle('scrolled', track.scrollLeft > 4);
      track.classList.toggle('at-end', track.scrollLeft + track.clientWidth >= track.scrollWidth - 4);
    };
    track.addEventListener('scroll', function () {
      slides.forEach(function (o) { o.classList.remove('is-active'); });
      fade();
    }, { passive: true });
    window.addEventListener('resize', fade);
    fade();
  });
})();

/* Mit tanulunk: flip cards. One open at a time; click outside, Esc or another card flips back. */
(function () {
  document.documentElement.classList.add('js');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.learn-card.flip'));
  if (!cards.length) { return; }
  var set = function (card, on) {
    card.classList.toggle('is-flipped', on);
    card.querySelector('.flip-btn').setAttribute('aria-expanded', on ? 'true' : 'false');
  };
  cards.forEach(function (card) {
    card.querySelector('.flip-btn').addEventListener('click', function () {
      var on = !card.classList.contains('is-flipped');
      cards.forEach(function (o) { set(o, false); });
      set(card, on);
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.learn-card.flip')) { cards.forEach(function (o) { set(o, false); }); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { cards.forEach(function (o) { set(o, false); }); }
  });
})();

/* FAQ: opening one item closes the others, with a soft height animation */
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('.faq details'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var DUR = 280, EASE = 'cubic-bezier(.4,0,.2,1)';

  function stop(d) { var a = d._anim; d._anim = null; if (a) { a.cancel(); } }
  function run(d, from, to, done) {
    stop(d);
    d.style.overflow = 'hidden';
    var a = d._anim = d.animate({ height: [from + 'px', to + 'px'] }, { duration: DUR, easing: EASE });
    a.onfinish = a.oncancel = function () {
      if (d._anim !== a) { return; }
      d._anim = null; d.style.overflow = ''; done();
    };
  }
  function close(d) {
    if (!d.open) { return; }
    if (reduce.matches) { d.open = false; return; }
    var from = d.offsetHeight;
    var to = d.querySelector('summary').offsetHeight + 2;
    run(d, from, to, function () { d.open = false; });
  }
  function open(d) {
    var from = d.offsetHeight;
    stop(d);
    d.open = true;
    if (reduce.matches) { return; }
    run(d, from, d.offsetHeight, function () {});
  }

  items.forEach(function (d) {
    d.querySelector('summary').addEventListener('click', function (e) {
      e.preventDefault();
      if (d.open && !(d._anim && d._closing)) {
        d._closing = true; close(d);
      } else {
        d._closing = false;
        items.forEach(function (o) { if (o !== d) { o._closing = true; close(o); } });
        open(d);
      }
    });
  });
})();
