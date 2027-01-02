(function () {
  // Assemble the email address in the browser so scrapers don't pick it up.
  var addr = '';
  document.querySelectorAll('.mailto').forEach(function (a) {
    addr = a.dataset.user + String.fromCharCode(64) + a.dataset.domain;
    a.href = 'mailto:' + addr;
    if (a.dataset.show === 'true') a.textContent = addr;
  });


  // Reveal blocks as they scroll into view.
  var reveals = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('no-reveal');
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
    // Anything already on screen at load shows straight away.
    requestAnimationFrame(function () {
      reveals.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-in');
      });
    });
  }

  // Process images: fall back to the other common extension if one 404s.
  document.querySelectorAll('.step-media img').forEach(function (img) {
    img.addEventListener('error', function () {
      if (img.dataset.tried) return;
      img.dataset.tried = '1';
      img.src = /\.png$/i.test(img.src)
        ? img.src.replace(/\.png$/i, '.jpg')
        : img.src.replace(/\.jpe?g$/i, '.png');
    });
  });


  // --- Image protection: friction only, not real protection ---
  document.addEventListener('contextmenu', function (e) {
    var n = e.target && e.target.tagName;
    if (n === 'IMG' || n === 'VIDEO') e.preventDefault();
  });
  document.addEventListener('dragstart', function (e) {
    if (e.target && e.target.tagName === 'IMG') e.preventDefault();
  });

  // --- Lightbox: enlarge without exposing a direct file URL ---
  var triggers = document.querySelectorAll('.plate-link');
  if (triggers.length) {
    var box = document.createElement('div');
    box.className = 'lbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML =
      '<button class="lbox-close" type="button" aria-label="Close">&times;</button>' +
      '<img alt="" draggable="false">';
    document.body.appendChild(box);
    var bimg = box.querySelector('img');
    var opener = null;

    function openBox(src, alt) {
      bimg.src = src;
      bimg.alt = alt || '';
      box.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      box.querySelector('.lbox-close').focus();
    }
    function closeBox() {
      box.classList.remove('is-open');
      document.body.style.overflow = '';
      bimg.src = '';
      if (opener) opener.focus();
    }

    triggers.forEach(function (el) {
      function go() {
        var im = el.querySelector('img');
        if (!im) return;
        opener = el;
        openBox(im.currentSrc || im.src, im.alt);
      }
      el.addEventListener('click', go);
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
      });
    });

    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.classList.contains('lbox-close')) closeBox();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.classList.contains('is-open')) closeBox();
    });
  }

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
