(function () {
  // Assemble the email address in the browser so scrapers don't pick it up.
  var addr = '';
  document.querySelectorAll('.mailto').forEach(function (a) {
    addr = a.dataset.user + String.fromCharCode(64) + a.dataset.domain;
    a.href = 'mailto:' + addr;
    if (a.dataset.show === 'true') a.textContent = addr;
  });

  var form = document.getElementById('cform');
  if (!form) return;
  var status = document.getElementById('fstatus');
  var action = form.getAttribute('action') || '';
  var configured = action.indexOf('YOUR_FORM_ID') === -1;

  function val(name) {
    var el = form.querySelector('[name="' + name + '"]');
    return el ? el.value.trim() : '';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    // No form service set up yet: fall back to opening the user's mail app.
    if (!configured) {
      var name = (val('first_name') + ' ' + val('last_name')).trim();
      var body =
        val('message') +
        '\n\n---\n' +
        (name ? 'From: ' + name + '\n' : '') +
        (val('email') ? 'Reply to: ' + val('email') + '\n' : '');
      window.location.href =
        'mailto:' + addr +
        '?subject=' + encodeURIComponent(val('subject') || 'Portfolio enquiry') +
        '&body=' + encodeURIComponent(body);
      status.className = 'f-status';
      status.textContent = 'Opening your email app\u2026';
      return;
    }

    status.className = 'f-status';
    status.textContent = 'Sending\u2026';

    fetch(action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' }
    })
      .then(function (r) {
        if (r.ok) {
          form.reset();
          status.className = 'f-status ok';
          status.textContent = 'Thank you \u2014 your message has been sent.';
        } else {
          throw new Error('bad response');
        }
      })
      .catch(function () {
        status.className = 'f-status err';
        status.textContent = 'Something went wrong. Please email me directly at ' + addr + '.';
      });
  });
})();
