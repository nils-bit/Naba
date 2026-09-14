/* Purasu Design 3 — Off The Record.
   Ported from design/off-the-record.html:345-433. One change: everything the
   reference hard-coded — the event, the endpoint, the copy — now comes from
   data- attributes on #otr-form, which the register module writes from its
   fields. That keeps the "one source of truth" property the original comment
   claimed while making the source of truth editable.

   Times are UTC. 08:30 Europe/Stockholm is 06:30Z in summer, 07:30Z in winter,
   so the start and end are entered as UTC in the module and the calendar entry
   carries the display timezone alongside them. */
(function () {
  /* Picking a date in the list preselects it in the form, so the later
     sessions are real conversion paths and not decoration. */
  [].forEach.call(document.querySelectorAll('[data-pick]'), function (a) {
    a.addEventListener('click', function () {
      var sel = document.getElementById('f-dt');
      if (sel) sel.value = a.getAttribute('data-pick');
    });
  });

  var card = document.getElementById('otr-form');
  var form = document.getElementById('otr-reg');
  if (!card || !form) return;

  var d = card.dataset;
  /* Defaulted because these are editor-editable and a cleared field would throw
     in the success path — which the catch below would then report to the visitor
     as a failed registration, after the contact had already been created. */
  var EVENT = {
    title: d.eventTitle || 'Off The Record',
    start: d.eventStart || '', end: d.eventEnd || '',
    location: d.eventLocation || '', details: d.eventDetails || '',
    uid: d.eventUid || 'otr@purasu.se', organizer: d.eventOrganizer || 'hej@purasu.se',
    tz: d.eventTz || 'Europe/Stockholm'
  };

  function gcalUrl() {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE'
      + '&text=' + encodeURIComponent(EVENT.title)
      + '&dates=' + EVENT.start + '/' + EVENT.end
      + '&details=' + encodeURIComponent(EVENT.details)
      + '&location=' + encodeURIComponent(EVENT.location)
      + '&ctz=' + encodeURIComponent(EVENT.tz);
  }

  function icsUrl() {
    var ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Purasu//Off The Record//SV',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:' + EVENT.uid,
      'DTSTAMP:' + EVENT.start,
      'DTSTART:' + EVENT.start,
      'DTEND:' + EVENT.end,
      'SUMMARY:' + EVENT.title,
      'DESCRIPTION:' + EVENT.details.replace(/,/g, '\\,'),
      'LOCATION:' + EVENT.location.replace(/,/g, '\\,'),
      'ORGANIZER;CN=Purasu:mailto:' + EVENT.organizer,
      'STATUS:CONFIRMED', 'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
  }

  if (!d.portalId || !d.formGuid) {
    console.warn('[purasu] Registration form has no HubSpot portal ID or form GUID; submissions will not be delivered.');
    return;
  }
  var ENDPOINT = 'https://api-' + (d.region || 'eu1') + '.hsforms.com/submissions/v3/integration/submit/'
    + d.portalId + '/' + d.formGuid;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var em = document.getElementById('f-em'), err = document.getElementById('f-em-err');
    if (!em.checkValidity()) {
      em.setAttribute('aria-invalid', 'true');
      err.textContent = d.errEmail;
      em.focus();
      return;
    }
    em.removeAttribute('aria-invalid'); err.textContent = '';
    if (!form.checkValidity()) { form.reportValidity(); return; }

    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true; btn.textContent = d.submittingLabel;

    var fields = [];
    ['firstname', 'lastname', 'email', 'company', 'jobtitle', d.dateProperty].forEach(function (n) {
      var el = form.elements[n];
      var v = el && el.value && el.value.trim();
      if (v) fields.push({ name: n, value: v });
    });

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: fields,
        context: { pageUri: location.href, pageName: document.title },
        legalConsentOptions: { consent: { consentToProcess: true, text: d.consent } }
      })
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      /* Built with the DOM rather than concatenated into innerHTML: every value
         here is editor-supplied, and one apostrophe or angle bracket in a field
         would otherwise break out of the markup. */
      card.classList.add('f-done');
      card.textContent = '';
      var h = document.createElement('h3');
      h.textContent = d.successHeading || '';
      h.tabIndex = -1;
      var body = document.createElement('p');
      body.className = 'pu-body';
      body.style.color = 'var(--text-secondary)';
      body.textContent = d.successBody || '';
      var cal = document.createElement('div');
      cal.className = 'cal';
      var g = document.createElement('a');
      g.href = gcalUrl(); g.target = '_blank'; g.rel = 'noopener';
      g.textContent = d.successGcal || '';
      var i = document.createElement('a');
      i.href = icsUrl();
      i.setAttribute('download', d.successFilename || 'event.ics');
      i.textContent = d.successIcs || '';
      cal.appendChild(g); cal.appendChild(i);
      var note = document.createElement('p');
      note.className = 'f-note';
      note.textContent = d.successNote || '';
      card.appendChild(h); card.appendChild(body); card.appendChild(cal); card.appendChild(note);
      /* Focus was on the submit button, which no longer exists. Move it to the
         heading so a keyboard or screen-reader user is told what happened. */
      h.focus();
    }).catch(function () {
      btn.disabled = false; btn.textContent = d.submitLabel;
      err.textContent = d.errSubmit;
    });
  });
})();
