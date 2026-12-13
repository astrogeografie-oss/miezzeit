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
     Ausgebucht bis Ende März 2027, verfügbar ab April 2027. */
  var BOOKED_UNTIL = new Date(2027, 2, 31); // 31. März 2027 (Monat 0-basiert)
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

  /* ---------- Anfrage-Formular (mailto) ---------- */
  var form = document.getElementById('anfrage');
  var success = document.getElementById('form-success');

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var name = (data.get('name') || '').toString().trim();
      var email = (data.get('email') || '').toString().trim();
      var katze = (data.get('katze') || '').toString().trim();
      var zeitraum = (data.get('zeitraum') || '').toString().trim();
      var nachricht = (data.get('nachricht') || '').toString().trim();

      if (!name || !email || email.indexOf('@') === -1) {
        var firstInvalid = form.querySelector('input[name="name"]');
        if (!name) {
          firstInvalid.focus();
          return;
        }
        form.querySelector('input[name="email"]').focus();
        return;
      }

      var body = 'Hallo Anna,\n\n'
        + 'Mein Name: ' + name + '\n'
        + 'Meine Katze(n): ' + (katze || '–') + '\n'
        + 'Wunschzeitraum: ' + (zeitraum || '–') + '\n\n'
        + (nachricht ? nachricht + '\n\n' : '')
        + 'Viele Grüße\n' + name;

     
fetch('https://formspree.io/f/xeakggaw', {
  method: 'POST',
  body: new FormData(form),
  headers: {
    'Accept': 'application/json'
  }
})
.then(function(response) {
  if (response.ok) {
    if (success) {
      success.textContent = 'Vielen Dank! Deine Anfrage ist bei mir eingegangen.';
      success.classList.add('form__success--visible');
    }
    form.reset();
  } else {
    alert('Deine Anfrage konnte nicht gesendet werden. Bitte versuche es erneut.');
  }
})
.catch(function() {
  alert('Verbindungsfehler. Bitte versuche es später erneut.');
});

        + '?subject=' + encodeURIComponent('Katzen-Sitting Anfrage' + (zeitraum ? ' (' + zeitraum + ')' : ''))
        + '&body=' + encodeURIComponent(body);

      if (success) success.classList.add('form__success--visible');
      window.location.href = mailto;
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
