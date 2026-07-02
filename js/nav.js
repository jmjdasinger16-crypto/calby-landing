// Mobile nav toggle — self-contained, works on all pages
(function () {
  function initNav() {
    var btn = document.querySelector('.nav-toggle');
    var nav = document.querySelector('.nav');
    if (!btn || !nav) return;

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var isOpen = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      btn.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    });

    // Close when clicking outside
    document.addEventListener('click', function (e) {
      if (!nav.contains(e.target)) {
        nav.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', 'Open menu');
      }
    });

    // Close when a nav link is tapped
    var links = nav.querySelectorAll('.nav-links a');
    links.forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', 'Open menu');
      });
    });

    // Mark active page
    var here = location.pathname.split('/').pop() || 'index.html';
    nav.querySelectorAll('.nav-links a').forEach(function (a) {
      var target = (a.getAttribute('href') || '').split('/').pop();
      if (target === here) a.classList.add('active');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNav);
  } else {
    initNav();
  }
})();

// ─────────────────────────────────────────────
// Floating Facebook button — appears on every page
// ─────────────────────────────────────────────
(function () {
  function injectFacebookBtn() {
    var style = document.createElement('style');
    style.textContent = [
      '.fb-float {',
      '  position: fixed;',
      '  bottom: 24px;',
      '  right: 24px;',
      '  z-index: 9999;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 10px;',
      '  background: #1877F2;',
      '  color: #fff;',
      '  font-family: Inter, sans-serif;',
      '  font-size: 14px;',
      '  font-weight: 600;',
      '  text-decoration: none;',
      '  padding: 12px 18px;',
      '  border-radius: 50px;',
      '  box-shadow: 0 4px 18px rgba(24,119,242,0.45);',
      '  transition: background 180ms ease, box-shadow 180ms ease, transform 180ms ease;',
      '  white-space: nowrap;',
      '}',
      '.fb-float:hover {',
      '  background: #145dbf;',
      '  box-shadow: 0 6px 24px rgba(24,119,242,0.55);',
      '  transform: translateY(-2px);',
      '}',
      '.fb-float:active { transform: translateY(0); }',
      '.fb-float svg { flex-shrink: 0; }',
      '@media (max-width: 480px) {',
      '  .fb-float { bottom: 16px; right: 16px; padding: 11px 14px; font-size: 13px; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);

    var a = document.createElement('a');
    a.className = 'fb-float';
    a.href = 'https://www.facebook.com/share/1DKciyqurA/?mibextid=wwXIfr';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', 'Follow Calby on Facebook');
    a.innerHTML = [
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">',
      '  <path d="M24 12.073C24 5.406 18.627 0 12 0S0 5.406 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/>',
      '</svg>',
      '<span>Follow us on Facebook</span>'
    ].join('');

    document.body.appendChild(a);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectFacebookBtn);
  } else {
    injectFacebookBtn();
  }
})();
