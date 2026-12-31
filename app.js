/* Miezzeit – Kalender, Navigation, Anfrage-Formular */
(function () {
  'use strict';

  /* ---------- Mobile Navigation ---------- */
  var navToggle = document.getElementById('nav-toggle');
  var siteNav = document.getElementById('site-nav');

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', function () {
      var open = siteNav.classList.toggle('site-nav--open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    });

    siteNav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        siteNav.classList.remove('site-nav--open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Verfügbarkeits-Kalender ----------
     Ausgebucht bis einschließlich BOOKED_UNTIL, dazwischen frei im FREE_WINDOW. */
  var BOOKED_UNTIL = new Date(2027, 1, 19); // 19. Februar 2027 (Monat 0-basiert)
  var FREE_WINDOW = { from: new Date(2027, 0, 12), to: new Date(2027, 1, 15) };
  var MONTHS_SHOWN = 14;

  var today = new Date();
  today.setHours(0, 0, 0, 0);

  var currentYear = today.getFullYear();
  var currentMonth = today.getMonth();
  var viewYear = currentYear;
  var viewMonth = currentMonth;

  var MONTH_NAMES = [
    'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
  ];
  var WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  var grid = document.getElementById('calendar');
  var titleEl = document.getElementById('cal-title');
  var statusEl = document.getElementById('cal-status');
  var prevBtn = document.getElementById('cal-prev');
  var nextBtn = document.getElementById('cal-next');

  function monthDiff(from, to) {
    return (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  }

  function statusOf(date) {
    if (date < today) return 'past';
    if (date >= FREE_WINDOW.from && date <= FREE_WINDOW.to) return 'free';
    if (date <= BOOKED_UNTIL) return 'booked';
    return 'free';
  }

  function render() {
    if (!grid) return;
    grid.innerHTML = '';

    titleEl.textContent = MONTH_NAMES[viewMonth] + ' ' + viewYear;

    if (prevBtn) prevBtn.disabled = monthDiff(new Date(currentYear, currentMonth, 1), new Date(viewYear, viewMonth, 1)) <= 0;
    if (nextBtn) nextBtn.disabled = monthDiff(new Date(currentYear, currentMonth, 1), new Date(viewYear, viewMonth, 1)) >= MONTHS_SHOWN - 1;

    WEEKDAYS.forEach(function (d) {
      var el = document.createElement('div');
      el.className = 'calendar__weekday';
      el.textContent = d;
      grid.appendChild(el);
    });

    var first = new Date(viewYear, viewMonth, 1);
    var offset = (first.getDay() + 6) % 7; // Woche startet am Montag
    var daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (var i = 0; i < offset; i++) {
      var spacer = document.createElement('div');
      spacer.className = 'calendar__day calendar__day--other';
      spacer.setAttribute('aria-hidden', 'true');
      grid.appendChild(spacer);
    }

    for (var day = 1; day <= daysInMonth; day++) {
      var date = new Date(viewYear, viewMonth, day);
      var status = statusOf(date);
      var cell = document.createElement(status === 'free' ? 'button' : 'div');
      cell.type = status === 'free' ? 'button' : undefined;
      cell.className = 'calendar__day calendar__day--' + status;
      cell.setAttribute('role', 'gridcell');
      var label = day + '. ' + MONTH_NAMES[viewMonth] + ' ' + viewYear;

      if (status === 'free') {
        cell.setAttribute('aria-label', label + ' – verfügbar');
        (function (btn, dateObj) {
          btn.addEventListener('click', function () {
            var zeitraum = document.getElementById('zeitraum');
            if (zeitraum) {
              zeitraum.value = 'ab ' + dateObj.getDate() + '. ' + MONTH_NAMES[dateObj.getMonth()] + ' ' + dateObj.getFullYear();
            }
            if (statusEl) {
              statusEl.innerHTML =
                '<strong>' + dateObj.getDate() + '. ' + MONTH_NAMES[dateObj.getMonth()] + ' ' +
                dateObj.getFullYear() + '</strong> ist verfügbar – das Formular ist schon vorbereitet. ' +
                'Erzähl mir noch kurz von deiner Katze.';
            }
            document.getElementById('kontakt').scrollIntoView({ behavior: 'smooth' });
            setTimeout(function () {
              var name = document.querySelector('#anfrage input[name="name"]');
              if (name) name.focus();
            }, 600);
          });
        })(cell, date);
      } else if (status === 'booked') {
        cell.setAttribute('aria-label', label + ' – ausgebucht');
      } else {
        cell.setAttribute('aria-label', label);
      }

      var num = document.createElement('span');
      num.textContent = day;
      cell.appendChild(num);

      if (status !== 'past') {
        var dot = document.createElement('span');
        dot.className = 'dot';
        dot.setAttribute('aria-hidden', 'true');
        cell.appendChild(dot);
      }

      grid.appendChild(cell);
    }
  }

  /* Kalender beim ersten Monat öffnen, in dem noch ein Tag frei ist */
  function hasFreeDay(year, month) {
    var days = new Date(year, month + 1, 0).getDate();
    for (var d = 1; d <= days; d++) {
      if (statusOf(new Date(year, month, d)) === 'free') return true;
    }
    return false;
  }

  for (var step = 0; step < MONTHS_SHOWN && !hasFreeDay(viewYear, viewMonth); step++) {
    viewMonth++;
    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
  }

  if (prevBtn) prevBtn.addEventListener('click', function () {
    viewMonth--;
    if (viewMonth < 0) { viewMonth = 11; viewYear--; }
    render();
  });
  if (nextBtn) nextBtn.addEventListener('click', function () {
    viewMonth++;
    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
    render();
  });

  render();

  /* ---------- Hinweis auf freie Zeit ----------
     data-show-until: letzter Tag, an dem der Hinweis erscheint (JJJJ-MM-TT). */
  document.querySelectorAll('[data-show-until]').forEach(function (el) {
    var p = el.getAttribute('data-show-until').split('-');
    if (today > new Date(p[0], p[1] - 1, p[2])) el.hidden = true;
  });

  document.querySelectorAll('[data-zeitraum]').forEach(function (el) {
    el.addEventListener('click', function () {
      var zeitraum = document.getElementById('zeitraum');
      if (zeitraum) zeitraum.value = el.getAttribute('data-zeitraum');
    });
  });

  /* ---------- Anfrage-Formular (Formspree) ---------- */
  var form = document.getElementById('anfrage');
  var success = document.getElementById('form-success');

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var submitButton = form.querySelector('button[type="submit"]');
      var originalButtonText = submitButton ? submitButton.textContent : '';

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Anfrage wird gesendet …';
      }
      if (success) {
        success.textContent = '';
        success.classList.remove('form__success--visible');
      }

      fetch('https://formspree.io/f/xeakggaw', {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' }
      })
        .then(function (response) {
          if (!response.ok) {
            throw new Error('Die Anfrage konnte nicht übermittelt werden.');
          }
          if (success) {
            success.textContent = 'Vielen Dank! Deine Anfrage ist bei mir eingegangen. Ich melde mich so bald wie möglich.';
            success.classList.add('form__success--visible');
          }
          form.reset();
        })
        .catch(function () {
          if (success) {
            success.textContent = 'Leider konnte deine Anfrage gerade nicht gesendet werden. Bitte versuche es erneut oder schreibe direkt an thomaanna79@gmail.com.';
            success.classList.add('form__success--visible');
          }
        })
        .finally(function () {
          if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = originalButtonText;
          }
        });
    });
  }

  /* ---------- Scroll-Reveal ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal--visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('reveal--visible'); });
  }
})();
