/*
 * DTM67-342 IoMT Kit — Offline-Safe Theme Manager
 * Classic IIFE (zero ES modules, zero fetch, safe under file:// and cross-iframe).
 */
(function (window, document) {
  'use strict';

  var STORAGE_KEY = 'iomt_theme';
  var THEME_COLORS = {
    light: '#f7f8fa',
    dark: '#111318'
  };

  var listeners = [];
  var currentTheme = 'light';

  function isValidTheme(val) {
    return val === 'light' || val === 'dark';
  }

  function readStorage() {
    try {
      var saved = window.localStorage ? window.localStorage.getItem(STORAGE_KEY) : null;
      return isValidTheme(saved) ? saved : null;
    } catch (e) {
      return null;
    }
  }

  function writeStorage(theme) {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, theme);
      }
    } catch (e) {
      /* Ignore storage restriction errors on file:// or private mode */
    }
  }

  function getSystemPreference() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch (e) {
      /* Fallback to light */
    }
    return 'light';
  }

  function updateMetaThemeColor(theme) {
    var color = THEME_COLORS[theme] || THEME_COLORS.light;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta && document.head) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    if (meta) {
      meta.setAttribute('content', color);
    }
  }

  function syncToggleButtons(theme) {
    if (!document.querySelectorAll) return;
    var buttons = document.querySelectorAll('[data-theme-toggle]');
    var isDark = theme === 'dark';
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.setAttribute('data-theme-state', theme);
      btn.setAttribute(
        'aria-label',
        isDark ? 'สลับเป็นโหมดสว่าง (Light Mode)' : 'สลับเป็นโหมดมืด (Dark Mode)'
      );
      btn.setAttribute(
        'title',
        isDark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'
      );

      var labelEl = btn.querySelector('[data-theme-label]');
      if (labelEl) {
        labelEl.textContent = isDark ? 'โหมดสว่าง' : 'โหมดมืด';
      }

      var iconLight = btn.querySelector('[data-theme-icon="light"]');
      var iconDark = btn.querySelector('[data-theme-icon="dark"]');
      if (iconLight && iconDark) {
        iconLight.style.display = isDark ? 'inline-flex' : 'none';
        iconDark.style.display = isDark ? 'none' : 'inline-flex';
      }
    }
  }

  function syncIframe(iframeEl) {
    if (!iframeEl || !iframeEl.contentWindow) return;
    try {
      iframeEl.contentWindow.postMessage(
        { type: 'iomt-theme', theme: currentTheme },
        '*'
      );
    } catch (e) {
      /* Ignore cross-frame postMessage errors */
    }
  }

  function syncAllIframes() {
    if (!document.querySelectorAll) return;
    var iframes = document.querySelectorAll('iframe');
    for (var i = 0; i < iframes.length; i++) {
      syncIframe(iframes[i]);
    }
  }

  function notifyListeners(theme) {
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](theme);
      } catch (e) {
        /* Keep listener errors isolated */
      }
    }
    try {
      var evt;
      if (typeof window.CustomEvent === 'function') {
        evt = new CustomEvent('iomt-theme-change', { detail: { theme: theme } });
      } else {
        evt = document.createEvent('CustomEvent');
        evt.initCustomEvent('iomt-theme-change', false, false, { theme: theme });
      }
      window.dispatchEvent(evt);
    } catch (e) {
      /* Ignore event dispatch error in legacy environments */
    }
  }

  function applyTheme(theme, options) {
    if (!isValidTheme(theme)) return currentTheme;
    var opts = options || {};
    var changed = theme !== currentTheme || document.documentElement.getAttribute('data-theme') !== theme;
    currentTheme = theme;

    document.documentElement.setAttribute('data-theme', theme);
    updateMetaThemeColor(theme);

    if (opts.persist !== false) {
      writeStorage(theme);
    }

    syncToggleButtons(theme);

    if (opts.broadcastIframes !== false) {
      syncAllIframes();
    }

    if (changed && opts.silent !== true) {
      notifyListeners(theme);
    }
    return currentTheme;
  }

  function get() {
    return currentTheme;
  }

  function set(theme) {
    return applyTheme(theme, { persist: true, broadcastIframes: true, silent: false });
  }

  function toggle() {
    return set(currentTheme === 'dark' ? 'light' : 'dark');
  }

  function onChange(cb) {
    if (typeof cb !== 'function') {
      return function () {};
    }
    listeners.push(cb);
    return function unsubscribe() {
      var idx = listeners.indexOf(cb);
      if (idx !== -1) listeners.splice(idx, 1);
    };
  }

  /* Apply initial theme synchronously before paint (default to crisp light canvas when unset) */
  var initialTheme = readStorage() || 'light';
  applyTheme(initialTheme, { persist: false, broadcastIframes: false, silent: true });

  /* Bind delegated click handler for any [data-theme-toggle] button */
  document.addEventListener('click', function (e) {
    var target = e.target;
    while (target && target !== document) {
      if (target.hasAttribute && target.hasAttribute('data-theme-toggle')) {
        e.preventDefault();
        toggle();
        return;
      }
      target = target.parentNode;
    }
  });

  /* Sync toggle state and embedded iframes when DOM is ready */
  function onReady() {
    updateMetaThemeColor(currentTheme);
    syncToggleButtons(currentTheme);
    syncAllIframes();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onReady);
  } else {
    onReady();
  }

  /* Receive theme updates from parent window (e.g., Hub -> 3D Guide iframe on file://) */
  window.addEventListener('message', function (e) {
    var data = e && e.data;
    if (data && data.type === 'iomt-theme' && isValidTheme(data.theme)) {
      applyTheme(data.theme, { persist: true, broadcastIframes: true, silent: false });
    }
  });

  /* Sync across tabs when localStorage changes */
  window.addEventListener('storage', function (e) {
    if (e && e.key === STORAGE_KEY && isValidTheme(e.newValue)) {
      applyTheme(e.newValue, { persist: false, broadcastIframes: true, silent: false });
    }
  });

  /* Follow system preference changes only if the user has not saved an explicit choice */
  try {
    if (window.matchMedia) {
      var mql = window.matchMedia('(prefers-color-scheme: dark)');
      var onMediaChange = function (ev) {
        if (!readStorage()) {
          applyTheme(ev.matches ? 'dark' : 'light', {
            persist: false,
            broadcastIframes: true,
            silent: false
          });
        }
      };
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', onMediaChange);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(onMediaChange);
      }
    }
  } catch (e) {
    /* Ignore matchMedia listener errors */
  }

  window.IOMT_THEME = {
    get: get,
    set: set,
    toggle: toggle,
    syncIframe: syncIframe,
    onChange: onChange
  };
})(window, document);
