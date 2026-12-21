// Rooted Vitality — i18next bootstrap (CDN UMD global `i18next`)
// Driven by /assets/i18n/translations.js (window.I18N). No backend required.
(function () {
  if (typeof i18next === 'undefined' || !window.I18N) {
    console.warn('i18n: i18next or window.I18N missing — skipping localization.');
    return;
  }

  var LANG_KEY = 'rv_lang';
  var SUPPORTED = Object.keys(window.I18N);

  function getInitialLang() {
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved && SUPPORTED.indexOf(saved) !== -1) return saved;
    } catch (e) {}
    var nav = (navigator.language || 'en').slice(0, 2);
    return SUPPORTED.indexOf(nav) !== -1 ? nav : 'en';
  }

  function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var val = i18next.t(key);
      if (val && val !== key) el.textContent = val;
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-html');
      var val = i18next.t(key);
      if (val && val !== key) el.innerHTML = val;
    });
  }

  function updateLangButton() {
    var btn = document.getElementById('lang-toggle');
    if (!btn) return;
    btn.textContent = i18next.t('nav.lang'); // shows the OTHER language
    btn.setAttribute('aria-label', 'Switch language');
  }

  i18next.init({
    lng: getInitialLang(),
    fallbackLng: 'en',
    debug: false,
    resources: SUPPORTED.reduce(function (acc, lng) {
      acc[lng] = { translation: window.I18N[lng] };
      return acc;
    }, {})
  }).then(function () {
    document.documentElement.lang = i18next.language;
    applyTranslations();
    updateLangButton();

    var btn = document.getElementById('lang-toggle');
    if (btn) {
      btn.addEventListener('click', function () {
        var next = i18next.language === 'en' ? 'es' : 'en';
        i18next.changeLanguage(next).then(function () {
          try { localStorage.setItem(LANG_KEY, next); } catch (e) {}
          document.documentElement.lang = next;
          applyTranslations();
          updateLangButton();
        });
      });
    }
  });
})();
