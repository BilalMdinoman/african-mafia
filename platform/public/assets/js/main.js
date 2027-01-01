(function () {
  'use strict';

  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fmtClock(tz) {
    return new Date().toLocaleTimeString('en-US', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }

  function updateClocks() {
    var map = [
      ['ed-clock-lag', 'Africa/Lagos'],
      ['ed-clock-nbo', 'Africa/Nairobi'],
      ['ed-clock-dxb', 'Asia/Dubai']
    ];
    map.forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (el) {
        var code = pair[0].replace('ed-clock-', '').toUpperCase();
        el.textContent = code + ' ' + fmtClock(pair[1]);
      }
    });
  }
  updateClocks();
  setInterval(updateClocks, 1000);

  var menuBtn = document.getElementById('edMenuBtn');
  var curtain = document.getElementById('edNavCurtain');
  var open = false;

  function setMenu(next) {
    open = next;
    if (!curtain || !menuBtn) return;
    curtain.classList.toggle('is-open', open);
    curtain.hidden = !open;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? '( Close )' : '( Menu )';
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (menuBtn && curtain) {
    menuBtn.addEventListener('click', function () {
      setMenu(!open);
    });
    curtain.querySelectorAll('.ed-nav-link').forEach(function (link) {
      link.addEventListener('click', function () {
        setMenu(false);
      });
    });
  }

  if (!prefersReduced && typeof Lenis !== 'undefined' && typeof gsap !== 'undefined') {
    var lenis = new Lenis({ lerp: 0.08, smoothWheel: true });
    gsap.ticker.add(function (time) {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('.line-inner').forEach(function (el, i) {
      gsap.to(el, {
        yPercent: 0,
        duration: 0.9,
        ease: 'power4.out',
        delay: 0.12 + i * 0.08
      });
    });

    gsap.utils.toArray('.ed-reveal').forEach(function (el) {
      gsap.from(el, {
        scrollTrigger: { trigger: el, start: 'top 88%' },
        opacity: 0,
        y: 28,
        duration: 0.75,
        ease: 'power3.out'
      });
    });
  } else {
    document.querySelectorAll('.line-inner').forEach(function (el) {
      el.style.transform = 'none';
    });
  }

  function modal(id) {
    return document.getElementById(id);
  }

  function openModal(backdropId) {
    var bd = modal(backdropId);
    if (!bd) return;
    bd.classList.add('is-open');
    bd.setAttribute('aria-hidden', 'false');
    var first = bd.querySelector('input, button, textarea, select');
    if (first) first.focus();
  }

  function closeModal(backdropId) {
    var bd = modal(backdropId);
    if (!bd) return;
    bd.classList.remove('is-open');
    bd.setAttribute('aria-hidden', 'true');
  }

  document.querySelectorAll('[data-open-modal]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openModal(btn.getAttribute('data-open-modal'));
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      closeModal(btn.getAttribute('data-close-modal'));
    });
  });

  document.querySelectorAll('.ed-modal-backdrop').forEach(function (bd) {
    bd.addEventListener('click', function (e) {
      if (e.target === bd) closeModal(bd.id);
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      document.querySelectorAll('.ed-modal-backdrop.is-open').forEach(function (bd) {
        closeModal(bd.id);
      });
      setMenu(false);
    }
  });

  var clearanceApi =
    (typeof window !== 'undefined' && window.AM_CLEARANCE_API) ||
    (window.location.hostname === 'bilalmdinoman.github.io'
      ? 'https://african-mafia-desk.netlify.app/api/clearance'
      : window.location.origin + '/api/clearance');

  var clearanceForm = document.getElementById('clearanceForm');
  if (clearanceForm) {
    clearanceForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = document.getElementById('clearanceError');
      var ok = document.getElementById('clearanceSuccess');
      var summary = document.getElementById('clearanceSummary');
      var submitBtn = clearanceForm.querySelector('button[type="submit"]');
      var handleInput = clearanceForm.handle;
      var handle = handleInput ? handleInput.value.trim() : '';
      var focus = clearanceForm.focus ? clearanceForm.focus.value : '';

      if (!handle) {
        if (err) {
          err.textContent = 'Enter a handle or direct contact channel.';
          err.classList.add('is-visible');
        }
        return;
      }
      if (err) err.classList.remove('is-visible');

      var payload = {
        handle: handle,
        focus: focus,
        note: clearanceForm.note ? clearanceForm.note.value.trim() : ''
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting…';
      }

      fetch(clearanceApi, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            throw new Error((result.data && result.data.error) || 'Submission failed.');
          }
          if (summary) {
            summary.textContent =
              'Recorded non-binding clearance request for ' +
              handle +
              ' under "' +
              focus +
              '". Reference ' +
              (result.data.id || 'queued') +
              '.';
          }
          var noteEl = ok ? ok.querySelector('p.mono:last-of-type') : null;
          if (noteEl) {
            noteEl.textContent = 'Received by house intake. Review is manual — not a guarantee of admission.';
          }
          clearanceForm.hidden = true;
          if (ok) ok.classList.add('is-visible');
        })
        .catch(function (submitErr) {
          if (err) {
            err.textContent =
              submitErr.message ||
              'Could not reach house intake. Try again or use your direct channel.';
            err.classList.add('is-visible');
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Inquiry';
          }
        });
    });
  }
  function applyMemberCtas(signedIn, cleared) {
    document.querySelectorAll('.ed-cta-join').forEach(function (el) {
      el.style.display = signedIn ? 'none' : '';
    });
    document.querySelectorAll('.ed-cta-signin').forEach(function (el) {
      var href = signedIn && cleared ? '/app' : '/login';
      el.setAttribute('href', href);
      var label = signedIn
        ? cleared
          ? el.getAttribute('data-label-desk') || 'Open desk'
          : 'Sign in'
        : 'Sign in';
      if (el.classList.contains('ed-nav-link')) {
        var idx = el.querySelector('.ed-nav-index');
        el.textContent = '';
        if (idx) el.appendChild(idx);
        el.appendChild(document.createTextNode(' ' + label));
      } else {
        el.textContent = label;
      }
    });
    var tag = document.getElementById('edBuildTag');
    if (tag && signedIn) {
      tag.textContent = cleared
        ? 'Member session · Open desk ready'
        : 'Signed in · finish clearance to open desk';
    }
  }
  function wireSmartMemberCtas() {
    document.querySelectorAll('.ed-cta-signin').forEach(function (el) {
      if (/\{\{[A-Z0-9_]+\}\}/.test(el.textContent)) el.textContent = 'Sign in';
      if (el.getAttribute('href') && /\{\{/.test(el.getAttribute('href'))) {
        el.setAttribute('href', '/login');
      }
    });
    var preset = window.__AM_CTA__;
    if (preset && typeof preset.signedIn === 'boolean') {
      applyMemberCtas(preset.signedIn, Boolean(preset.cleared));
      if (preset.signedIn) return;
    }
    fetch('/api/auth/member-hint', { credentials: 'include' })
      .then(function (res) {
        return res.json();
      })
      .then(function (data) {
        applyMemberCtas(Boolean(data && data.signedIn), Boolean(data && data.cleared));
      })
      .catch(function () {
        applyMemberCtas(false, false);
      });
  }
  wireSmartMemberCtas();
})();
