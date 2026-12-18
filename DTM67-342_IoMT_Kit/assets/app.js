/*
 * DTM67-342 IoMT Offline Exam Kit - Main Hub Application (Zero-Setup file:// Native)
 * Pure classic JavaScript, zero ES modules, zero fetch(), zero external CDNs.
 */
(function () {
  'use strict';

  const KIT = window.IOMT_KIT || {};

  /* ===========================
     Safe Storage & Clipboard
     =========================== */

  function safeStorageGet(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val === null ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }

  function safeStorageSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      // Ignore restricted file:// localStorage environments
    }
  }

  function showToast(message, variant) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast' + (variant ? ' toast--' + variant : '');
    el.textContent = message;
    root.appendChild(el);
    window.setTimeout(function () {
      el.classList.add('is-leaving');
      window.setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 200);
    }, 2200);
  }

  function fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function copyToClipboard(text, successMsg) {
    const msg = successMsg || 'คัดลอกลงคลิปบอร์ดแล้ว';
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(msg, 'safe');
      }, function () {
        if (fallbackCopyText(text)) showToast(msg, 'safe');
        else showToast('ไม่สามารถคัดลอกได้ กรุณาเลือกข้อความแล้วกด Ctrl+C', 'warn');
      });
    } else {
      if (fallbackCopyText(text)) showToast(msg, 'safe');
      else showToast('ไม่สามารถคัดลอกได้ กรุณาเลือกข้อความแล้วกด Ctrl+C', 'warn');
    }
  }

  /* ===========================
     HTML Escape & Utilities
     =========================== */

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function slugify(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^\w\u0E00-\u0E7F\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 64) || 'section';
  }

  function getLabsOrdered() {
    if (typeof KIT.getLabsOrdered === 'function') return KIT.getLabsOrdered();
    return [];
  }

  function getBundle(labId) {
    return (KIT.bundlesById && KIT.bundlesById[labId]) || null;
  }

  function getManifest() {
    return KIT.manifest || {};
  }

  function normalizeOfflineAudit() {
    const m = getManifest();
    const oa = m.offlineAudit;
    if (!oa) {
      return { known: false, passed: true, issueCount: 0, checkedCount: 0, issues: [] };
    }
    const issues = Array.isArray(oa.issues) ? oa.issues : (Array.isArray(oa.externalHits) ? oa.externalHits : []);
    const passed = typeof oa.passed === 'boolean'
      ? oa.passed
      : (typeof oa.ok === 'boolean' ? oa.ok : issues.length === 0);
    const checkedCount = oa.filesScanned || oa.checkedFiles || oa.filesChecked || oa.totalChecked || 0;
    return {
      known: true,
      passed: passed,
      issueCount: issues.length,
      checkedCount: checkedCount,
      issues: issues
    };
  }

  function summarizeUsedIn(paths) {
    if (!Array.isArray(paths) || paths.length === 0) return [];
    const labels = [];
    const seen = {};
    paths.forEach(function (p) {
      const s = String(p || '');
      const labMatch = s.match(/Lab(\d+)/i);
      const tag = labMatch ? ('Lab ' + labMatch[1]) : (/arduino_toolbox/i.test(s) ? 'Toolbox' : s);
      if (!seen[tag]) {
        seen[tag] = true;
        labels.push(tag);
      }
    });
    return labels;
  }

  function normalizeLibraryAudit() {
    const m = getManifest();
    const la = m.libraryAudit;
    if (!la) {
      return { known: false, items: [], missing: [], present: [] };
    }
    let items = [];
    const rawList = Array.isArray(la.items) ? la.items : (Array.isArray(la.libraries) ? la.libraries : null);
    if (rawList) {
      items = rawList.map(function (it) {
        const present = typeof it.present === 'boolean'
          ? it.present
          : (typeof it.installed === 'boolean' ? it.installed : String(it.status || '').toUpperCase() === 'PRESENT');
        const rawUsed = Array.isArray(it.usedIn) ? it.usedIn : (Array.isArray(it.usedBy) ? it.usedBy : (Array.isArray(it.labs) ? it.labs : []));
        return {
          header: it.header || it.name || '',
          name: it.libraryName || it.name || it.library || it.header || '',
          present: present,
          folder: it.folder || it.libraryDir || '',
          usedBy: summarizeUsedIn(rawUsed)
        };
      });
    } else if (Array.isArray(la.present) || Array.isArray(la.missing)) {
      (la.present || []).forEach(function (x) {
        const obj = typeof x === 'string' ? { header: x, name: x } : x;
        items.push({ header: obj.header || obj.name || '', name: obj.libraryName || obj.name || obj.header || '', present: true, folder: obj.folder || '', usedBy: summarizeUsedIn(obj.usedIn || obj.usedBy || obj.labs || []) });
      });
      (la.missing || []).forEach(function (x) {
        const obj = typeof x === 'string' ? { header: x, name: x } : x;
        items.push({ header: obj.header || obj.name || '', name: obj.libraryName || obj.name || obj.header || '', present: false, folder: obj.folder || '', usedBy: summarizeUsedIn(obj.usedIn || obj.usedBy || obj.labs || []) });
      });
    }
    const missing = items.filter(function (i) { return !i.present; });
    const present = items.filter(function (i) { return i.present; });
    return { known: items.length > 0, items: items, missing: missing, present: present };
  }

  function isHeaderMissing(headerName) {
    if (!headerName) return false;
    const la = normalizeLibraryAudit();
    if (!la.known) return false;
    const hLow = String(headerName).toLowerCase();
    return la.missing.some(function (m) {
      return String(m.header || '').toLowerCase() === hLow || String(m.name || '').toLowerCase() === hLow;
    });
  }

  /* ===========================
     C++ / Arduino Syntax Highlighter
     =========================== */

  const CPP_KEYWORDS = new Set([
    'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue',
    'return', 'struct', 'enum', 'class', 'public', 'private', 'const', 'static', 'volatile',
    'extern', 'sizeof', 'true', 'false', 'NULL', 'nullptr', 'HIGH', 'LOW', 'INPUT', 'OUTPUT',
    'INPUT_PULLUP', 'INPUT_PULLDOWN_16', 'FALLING', 'RISING', 'CHANGE', 'IRAM_ATTR', 'PROGMEM'
  ]);

  const CPP_TYPES = new Set([
    'void', 'bool', 'char', 'byte', 'int', 'unsigned', 'long', 'short', 'float', 'double',
    'size_t', 'uint8_t', 'uint16_t', 'uint32_t', 'int8_t', 'int16_t', 'int32_t', 'String',
    'DHT', 'Adafruit_SSD1306', 'LiquidCrystal_I2C', 'WiFiClient', 'ESP8266WebServer'
  ]);

  function highlightCppLine(rawLine, state) {
    let out = '';
    let i = 0;
    const n = rawLine.length;

    // Preprocessor line
    if (!state.inBlockComment && /^\s*#/.test(rawLine)) {
      const cmtIdx = rawLine.indexOf('//');
      if (cmtIdx >= 0) {
        return '<span class="tok-pre">' + escHtml(rawLine.slice(0, cmtIdx)) + '</span>' +
               '<span class="tok-cmt">' + escHtml(rawLine.slice(cmtIdx)) + '</span>';
      }
      return '<span class="tok-pre">' + escHtml(rawLine) + '</span>';
    }

    while (i < n) {
      if (state.inBlockComment) {
        const end = rawLine.indexOf('*/', i);
        if (end === -1) {
          out += '<span class="tok-cmt">' + escHtml(rawLine.slice(i)) + '</span>';
          return out;
        }
        out += '<span class="tok-cmt">' + escHtml(rawLine.slice(i, end + 2)) + '</span>';
        i = end + 2;
        state.inBlockComment = false;
        continue;
      }

      const ch = rawLine[i];
      const next = rawLine[i + 1];

      if (ch === '/' && next === '/') {
        out += '<span class="tok-cmt">' + escHtml(rawLine.slice(i)) + '</span>';
        return out;
      }

      if (ch === '/' && next === '*') {
        const end = rawLine.indexOf('*/', i + 2);
        if (end === -1) {
          state.inBlockComment = true;
          out += '<span class="tok-cmt">' + escHtml(rawLine.slice(i)) + '</span>';
          return out;
        }
        out += '<span class="tok-cmt">' + escHtml(rawLine.slice(i, end + 2)) + '</span>';
        i = end + 2;
        continue;
      }

      if (ch === '"' || ch === "'") {
        let j = i + 1;
        while (j < n) {
          if (rawLine[j] === '\\') { j += 2; continue; }
          if (rawLine[j] === ch) { j++; break; }
          j++;
        }
        out += '<span class="tok-str">' + escHtml(rawLine.slice(i, j)) + '</span>';
        i = j;
        continue;
      }

      if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(rawLine[i - 1]))) {
        let j = i + 1;
        while (j < n && /[0-9A-Fa-fxX._fFlLuU]/.test(rawLine[j])) j++;
        out += '<span class="tok-num">' + escHtml(rawLine.slice(i, j)) + '</span>';
        i = j;
        continue;
      }

      if (/[A-Za-z_]/.test(ch)) {
        let j = i + 1;
        while (j < n && /[A-Za-z0-9_]/.test(rawLine[j])) j++;
        const word = rawLine.slice(i, j);
        if (CPP_KEYWORDS.has(word)) {
          out += '<span class="tok-kw">' + escHtml(word) + '</span>';
        } else if (CPP_TYPES.has(word)) {
          out += '<span class="tok-type">' + escHtml(word) + '</span>';
        } else if (rawLine[j] === '(') {
          out += '<span class="tok-fn">' + escHtml(word) + '</span>';
        } else {
          out += escHtml(word);
        }
        i = j;
        continue;
      }

      out += escHtml(ch);
      i++;
    }
    return out;
  }

  function renderCodeBlock(code, opts) {
    const options = opts || {};
    const title = options.title || options.lang || 'Arduino / C++';
    const sub = options.sub || '';
    const lang = (options.lang || 'cpp').toLowerCase();
    const isCpp = ['cpp', 'c', 'ino', 'arduino', 'c++', 'h'].indexOf(lang) !== -1;
    const lines = String(code || '').replace(/\r\n/g, '\n').split('\n');
    if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();

    const state = { inBlockComment: false };
    const rowsHtml = lines.map(function (line, idx) {
      const rendered = isCpp ? highlightCppLine(line, state) : escHtml(line);
      return '<tr><td class="code-ln">' + (idx + 1) + '</td><td class="code-line">' + (rendered || ' ') + '</td></tr>';
    }).join('');

    const copyId = 'copy_' + Math.random().toString(36).slice(2, 10);
    copyRegistry[copyId] = String(code || '');

    return (
      '<div class="code-block">' +
        '<div class="code-header">' +
          '<div class="code-header-meta">' +
            '<span class="code-header-title">' + escHtml(title) + '</span>' +
            (sub ? '<span class="code-header-sub" title="' + escHtml(sub) + '">' + escHtml(sub) + '</span>' : '') +
            '<span class="code-header-lines">(' + lines.length + ' บรรทัด)</span>' +
          '</div>' +
          '<button type="button" class="code-copy-btn" data-copy-id="' + copyId + '">' +
            escHtml(options.copyLabel || 'คัดลอกโค้ด') +
          '</button>' +
        '</div>' +
        '<div class="code-scroll">' +
          '<table class="code-table"><tbody>' + rowsHtml + '</tbody></table>' +
        '</div>' +
      '</div>'
    );
  }

  let copyRegistry = {};

  /* ===========================
     Offline Markdown Renderer
     =========================== */

  function formatMathText(tex) {
    return String(tex || '')
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1) / ($2)')
      .replace(/\\times/g, '×')
      .replace(/\\cdot/g, '·')
      .replace(/\\approx/g, '≈')
      .replace(/\\le/g, '≤')
      .replace(/\\leq/g, '≤')
      .replace(/\\ge/g, '≥')
      .replace(/\\geq/g, '≥')
      .replace(/\\pm/g, '±')
      .replace(/\\Omega/g, 'Ω')
      .replace(/\\mu/g, 'µ')
      .replace(/\\circ/g, '°')
      .replace(/\\rightarrow|\\to/g, '→')
      .replace(/\\text\{([^{}]+)\}/g, '$1')
      .replace(/\\mathrm\{([^{}]+)\}/g, '$1')
      .replace(/\\,/g, ' ')
      .replace(/\\;/g, ' ')
      .replace(/\\left|\\right/g, '')
      .replace(/\_\{([^{}]+)\}/g, '_$1')
      .replace(/\^\{([^{}]+)\}/g, '^$1');
  }

  function renderInlineMd(text) {
    const placeholders = [];
    function stash(html) {
      const idx = placeholders.length;
      placeholders.push(html);
      return '\u0000P' + idx + '\u0000';
    }

    let s = String(text || '');

    // Inline code `...`
    s = s.replace(/`([^`]+)`/g, function (_, code) {
      return stash('<code class="inline-code">' + escHtml(code) + '</code>');
    });

    // Inline math $...$
    s = s.replace(/\$([^\$\n]+)\$/g, function (_, tex) {
      return stash('<span class="math-inline">' + escHtml(formatMathText(tex.trim())) + '</span>');
    });

    // Escape remaining HTML
    s = escHtml(s);

    // Markdown links [text](url): only allow safe relative / hash / mailto links
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, url) {
      const cleanUrl = url.trim();
      const safe = !/^(javascript|vbscript|data):/i.test(cleanUrl);
      if (!safe) return label;
      const isExt = /^https?:\/\//i.test(cleanUrl);
      return '<a href="' + cleanUrl + '"' + (isExt ? ' target="_blank" rel="noopener"' : '') + '>' + label + '</a>';
    });

    // Bold **...**
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    // Italic *...*
    s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');

    // Restore placeholders
    s = s.replace(/\u0000P(\d+)\u0000/g, function (_, idx) {
      return placeholders[Number(idx)] || '';
    });

    return s;
  }

  function renderMarkdown(mdText) {
    const lines = String(mdText || '').replace(/\r\n/g, '\n').split('\n');
    const toc = [];
    const usedIds = {};
    const html = [];
    let i = 0;

    function nextHeadingId(text) {
      const base = slugify(text);
      if (!usedIds[base]) {
        usedIds[base] = 1;
        return base;
      }
      usedIds[base]++;
      return base + '-' + usedIds[base];
    }

    function isTableSeparator(line) {
      return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line || '');
    }

    function splitTableRow(line) {
      let trimmed = line.trim();
      if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
      if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
      return trimmed.split('|').map(function (c) { return c.trim(); });
    }

    while (i < lines.length) {
      const line = lines[i];

      // Blank line
      if (/^\s*$/.test(line)) {
        i++;
        continue;
      }

      // Fenced code block ```
      const fenceMatch = line.match(/^```(\w*)\s*$/);
      if (fenceMatch) {
        const lang = fenceMatch[1] || 'text';
        const codeLines = [];
        i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) {
          codeLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++;
        html.push(renderCodeBlock(codeLines.join('\n'), { lang: lang, title: lang.toUpperCase() }));
        continue;
      }

      // Block math $$ ... $$
      if (/^\s*\$\$\s*$/.test(line)) {
        const mathLines = [];
        i++;
        while (i < lines.length && !/^\s*\$\$\s*$/.test(lines[i])) {
          mathLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++;
        html.push('<div class="math-block">' + escHtml(formatMathText(mathLines.join('\n').trim())) + '</div>');
        continue;
      }
      if (/^\s*\$\$(.+)\$\$\s*$/.test(line)) {
        const m = line.match(/^\s*\$\$(.+)\$\$\s*$/);
        html.push('<div class="math-block">' + escHtml(formatMathText(m[1].trim())) + '</div>');
        i++;
        continue;
      }

      // Horizontal rule
      if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
        html.push('<hr>');
        i++;
        continue;
      }

      // Heading
      const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        const rawTitle = hMatch[2].replace(/\s+#+\s*$/, '').trim();
        const hid = nextHeadingId(rawTitle);
        if (level === 2 || level === 3) {
          toc.push({ id: hid, level: level, text: rawTitle.replace(/\*\*/g, '').replace(/`/g, '') });
        }
        html.push('<h' + level + ' id="' + escHtml(hid) + '">' + renderInlineMd(rawTitle) + '</h' + level + '>');
        i++;
        continue;
      }

      // Blockquote
      if (/^\s*>\s?/.test(line)) {
        const bqLines = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          bqLines.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        html.push('<blockquote><p>' + bqLines.map(renderInlineMd).join('<br>') + '</p></blockquote>');
        continue;
      }

      // GFM Table
      if (line.indexOf('|') !== -1 && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const headers = splitTableRow(line);
        i += 2;
        const bodyRows = [];
        while (i < lines.length && lines[i].indexOf('|') !== -1 && !/^\s*$/.test(lines[i])) {
          bodyRows.push(splitTableRow(lines[i]));
          i++;
        }
        let tbl = '<div class="table-wrap"><table><thead><tr>';
        headers.forEach(function (h) { tbl += '<th>' + renderInlineMd(h) + '</th>'; });
        tbl += '</tr></thead><tbody>';
        bodyRows.forEach(function (r) {
          tbl += '<tr>';
          headers.forEach(function (_, cIdx) {
            tbl += '<td>' + renderInlineMd(r[cIdx] || '') + '</td>';
          });
          tbl += '</tr>';
        });
        tbl += '</tbody></table></div>';
        html.push(tbl);
        continue;
      }

      // Unordered list
      if (/^\s*[-*+]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          let itemText = lines[i].replace(/^\s*[-*+]\s+/, '');
          itemText = itemText.replace(/^\[([ xX])\]\s+/, function (_, chk) {
            return (chk === ' ' ? '☐ ' : '☑ ');
          });
          items.push('<li>' + renderInlineMd(itemText) + '</li>');
          i++;
        }
        html.push('<ul>' + items.join('') + '</ul>');
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          const itemText = lines[i].replace(/^\s*\d+\.\s+/, '');
          items.push('<li>' + renderInlineMd(itemText) + '</li>');
          i++;
        }
        html.push('<ol>' + items.join('') + '</ol>');
        continue;
      }

      // Paragraph
      const pLines = [];
      while (
        i < lines.length &&
        !/^\s*$/.test(lines[i]) &&
        !/^```/.test(lines[i]) &&
        !/^#{1,4}\s+/.test(lines[i]) &&
        !/^\s*>\s?/.test(lines[i]) &&
        !/^\s*[-*+]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i]) &&
        !(lines[i].indexOf('|') !== -1 && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        pLines.push(lines[i]);
        i++;
      }
      html.push('<p>' + pLines.map(renderInlineMd).join('<br>') + '</p>');
    }

    return { html: html.join('\n'), toc: toc };
  }

  /* ===========================
     App State & Pinout Engine
     =========================== */

  const appState = {
    route: 'dashboard',
    labId: 1,
    labTab: 'guide',
    sketchIdx: 0,
    pdfIdx: 0,
    expanded3D: false,
    toolboxCategory: 'all',
    toolboxQuery: '',
    troubleLab: 'all',
    troubleQuery: '',
    catalogCategory: 'all',
    catalogQuery: '',
    catalogOnlyUnverified: false,
    catalogZoomId: null,
    pinout: {
      selectedDeviceIds: ['dht11', 'button_isr', 'led_red', 'led_green', 'buzzer', 'oled_i2c'],
      overrides: {},      // key: deviceId + ':' + role -> pinLabel
      inspectedPin: 'D5',
      lastRemapNotes: []
    },
    calc: {
      adc: 512,
      adcDark: 150,
      adcBright: 850,
      vref: 3.2,
      divVin: 3.3,
      divR1: 1000,
      divR2: 10000,
      ledVsup: 3.3,
      ledVf: 2.0,
      ledR: 330
    },
    checklist: (function () {
      try {
        return JSON.parse(safeStorageGet('iomt_exam_checklist', '{}')) || {};
      } catch (e) {
        return {};
      }
    })()
  };

  function getPinMap() {
    const map = {};
    const pins = (KIT.pinout && KIT.pinout.pins) || [];
    pins.forEach(function (p) { map[p.label] = p; });
    return map;
  }

  function getDeviceById(id) {
    const devs = (KIT.pinout && KIT.pinout.devices) || [];
    for (let i = 0; i < devs.length; i++) {
      if (devs[i].id === id) return devs[i];
    }
    return null;
  }

  function getAssignedPin(devId, reqPin) {
    const key = devId + ':' + reqPin.role;
    return appState.pinout.overrides[key] || reqPin.defaultPin;
  }

  function analyzePinout() {
    const pinMap = getPinMap();
    const byPin = {};      // pinLabel -> [{ dev, req, pin }]
    const conflicts = [];
    const cautions = [];
    const infos = [];
    let needs5V = false;

    const selectedDevs = appState.pinout.selectedDeviceIds
      .map(getDeviceById)
      .filter(Boolean);

    selectedDevs.forEach(function (dev) {
      if (/5V/i.test(dev.power || '')) needs5V = true;
      (dev.requiredPins || []).forEach(function (req) {
        const assigned = getAssignedPin(dev.id, req);
        if (!byPin[assigned]) byPin[assigned] = [];
        byPin[assigned].push({ dev: dev, req: req, pin: assigned });

        const pinInfo = pinMap[assigned];
        if (!pinInfo) return;

        if (req.needsInterrupt && !pinInfo.interrupt) {
          conflicts.push({
            pin: assigned,
            title: 'ขา ' + assigned + ' (' + pinInfo.gpio + ') ไม่รองรับ Interrupt!',
            detail: dev.name + ' (' + req.role + ') ต้องใช้ attachInterrupt() แต่ ' + assigned + ' บน ESP8266 ไม่รองรับ Interrupt'
          });
        }
        if (req.analog && assigned !== 'A0') {
          conflicts.push({
            pin: assigned,
            title: 'ขา ' + assigned + ' ไม่ใช่ขา Analog!',
            detail: dev.name + ' ต้องต่อเข้าขา A0 (ADC0) เท่านั้น'
          });
        }
        if (!req.analog && assigned === 'A0') {
          conflicts.push({
            pin: assigned,
            title: 'ขา A0 ใช้เป็น Digital GPIO ไม่ได้!',
            detail: dev.name + ' (' + req.role + ') ถูกกำหนดไปที่ A0 ซึ่งรับเฉพาะสัญญาณ Analog Input'
          });
        }
        if (pinInfo.bootHazard) {
          cautions.push({
            pin: assigned,
            title: 'ข้อควรระวัง Boot-Strapping ที่ขา ' + assigned + ' (' + pinInfo.gpio + ')',
            detail: dev.name + ': ' + (pinInfo.notes || 'อาจกระทบการบูต ESP8266 หากระดับลอจิกผิดตอนรีเซ็ต')
          });
        }
      });
    });

    // Check collisions per pin
    Object.keys(byPin).forEach(function (pinLabel) {
      const list = byPin[pinLabel];
      if (list.length <= 1) return;

      const allI2C = list.every(function (entry) { return Boolean(entry.req.i2c); });
      if (allI2C) {
        // Check if distinct devices have identical non-empty i2cAddr
        const addrs = list.map(function (e) { return e.dev.i2cAddr || e.dev.id; });
        const names = list.map(function (e) { return e.dev.name + (e.dev.i2cAddr ? ' [' + e.dev.i2cAddr + ']' : ''); });
        const uniqueAddrs = new Set(addrs);
        if (uniqueAddrs.size === addrs.length) {
          infos.push({
            pin: pinLabel,
            title: 'แชร์บัส I2C ที่ขา ' + pinLabel + ' ได้อย่างปลอดภัย',
            detail: names.join(' + ') + ' ใช้ Address ต่างกัน จึงต่อขนานร่วมบัส I2C (Wire.begin(D2, D1)) ได้ทันที'
          });
        } else {
          conflicts.push({
            pin: pinLabel,
            title: 'I2C Address ชนกันบนขา ' + pinLabel,
            detail: names.join(' + ') + ' มี I2C Address ซ้ำกัน ต้องเปลี่ยน Jumper Address หรือใช้ I2C Mux'
          });
        }
      } else {
        const names = list.map(function (e) { return e.dev.name + ' (' + e.req.role + ')'; });
        const extra = pinLabel === 'A0'
          ? ' · ESP8266 มีขา A0 เพียงขาเดียว ต้องเลือกใช้เซนเซอร์ Analog ทีละตัว หรือใช้ Analog Multiplexer'
          : ' · กดปุ่ม "จัดขาใหม่อัตโนมัติ (Auto-Remap)" เพื่อแยกขาปลอดภัยทันที';
        conflicts.push({
          pin: pinLabel,
          title: 'ขาชนกัน (Pin Collision) ที่ ' + pinLabel + '!',
          detail: names.join(' ชนกับ ') + extra
        });
      }
    });

    if (needs5V) {
      cautions.push({
        pin: 'GND',
        title: 'มีอุปกรณ์ไฟเลี้ยง 5V: ต้องเชื่อม Common GND!',
        detail: 'ตรวจพบอุปกรณ์ที่ใช้ไฟ 5V (เช่น LCD 16×2 / Relay / Servo) ให้จ่ายไฟจาก HW-228 และเชื่อม GND ร่วมกับ NodeMCU เสมอ ห้ามจ่าย 5V เข้า A0/GPIO'
      });
    }

    // Generate copyable Arduino #define block
    const defineLines = [
      '// === DTM67-342 IoMT Safe Pin Configuration (NodeMCU ESP8266) ==='
    ];
    const seenLine = {};
    selectedDevs.forEach(function (dev) {
      const lines = dev.defineLines || [];
      lines.forEach(function (tpl) {
        let resolved = tpl;
        (dev.requiredPins || []).forEach(function (req) {
          const pin = getAssignedPin(dev.id, req);
          resolved = resolved.split('{{' + req.role + '}}').join(pin);
        });
        if (!seenLine[resolved]) {
          seenLine[resolved] = true;
          defineLines.push(resolved);
        }
      });
    });

    return {
      selectedDevs: selectedDevs,
      byPin: byPin,
      conflicts: conflicts,
      cautions: cautions,
      infos: infos,
      defineCode: defineLines.join('\n')
    };
  }

  function autoRemapSafePins() {
    const pinMap = getPinMap();
    const selectedDevs = appState.pinout.selectedDeviceIds
      .map(getDeviceById)
      .filter(Boolean);

    const newOverrides = {};
    const usedNonI2C = {};
    let i2cUsed = false;
    const notes = [];

    // 1. Reserve I2C & Analog first
    selectedDevs.forEach(function (dev) {
      (dev.requiredPins || []).forEach(function (req) {
        if (req.i2c) {
          i2cUsed = true;
          newOverrides[dev.id + ':' + req.role] = req.defaultPin;
          usedNonI2C[req.defaultPin] = 'I2C';
        } else if (req.analog) {
          newOverrides[dev.id + ':' + req.role] = 'A0';
        }
      });
    });

    // Collect general GPIO requirements (Interrupt-required first, then safe defaults)
    const gpioReqs = [];
    selectedDevs.forEach(function (dev) {
      (dev.requiredPins || []).forEach(function (req) {
        if (!req.i2c && !req.analog) {
          gpioReqs.push({ dev: dev, req: req });
        }
      });
    });

    // Priority order: needsInterrupt first, then single-purpose devices
    gpioReqs.sort(function (a, b) {
      if (a.req.needsInterrupt && !b.req.needsInterrupt) return -1;
      if (!a.req.needsInterrupt && b.req.needsInterrupt) return 1;
      return 0;
    });

    const SAFE_NON_BOOT_INT = ['D5', 'D6', 'D7'];
    const SAFE_NON_BOOT_OUT = ['D5', 'D6', 'D7', 'D0'];
    const I2C_FALLBACK = i2cUsed ? [] : ['D2', 'D1'];
    const BOOT_CAUTION_FALLBACK = ['D3', 'D4', 'D8'];

    function isPinEligible(pinLabel, req) {
      if (usedNonI2C[pinLabel]) return false;
      const p = pinMap[pinLabel];
      if (!p || p.label === 'A0' || p.label === '3V3' || p.label === 'GND' || p.label === 'Vin') return false;
      if (req.needsInterrupt && !p.interrupt) return false;
      return true;
    }

    gpioReqs.forEach(function (item) {
      const dev = item.dev;
      const req = item.req;
      const key = dev.id + ':' + req.role;

      // Build ordered candidate list:
      // 1) defaultPin if non-boot & eligible
      // 2) preferredAlts that are non-boot & eligible
      // 3) safe non-boot pool
      // 4) free I2C pins (if I2C not used)
      // 5) boot-hazard fallback (D3, D4, D8)
      const candidates = [];
      function pushUnique(p) {
        if (p && candidates.indexOf(p) === -1) candidates.push(p);
      }

      const defInfo = pinMap[req.defaultPin];
      if (defInfo && !defInfo.bootHazard) pushUnique(req.defaultPin);

      (req.preferredAlts || []).forEach(function (alt) {
        const info = pinMap[alt];
        if (info && !info.bootHazard) pushUnique(alt);
      });

      (req.needsInterrupt ? SAFE_NON_BOOT_INT : SAFE_NON_BOOT_OUT).forEach(pushUnique);
      I2C_FALLBACK.forEach(pushUnique);

      (req.preferredAlts || []).forEach(pushUnique);
      BOOT_CAUTION_FALLBACK.forEach(pushUnique);

      let chosen = null;
      for (let i = 0; i < candidates.length; i++) {
        if (isPinEligible(candidates[i], req)) {
          chosen = candidates[i];
          break;
        }
      }

      if (chosen) {
        usedNonI2C[chosen] = dev.id;
        newOverrides[key] = chosen;
        if (chosen !== req.defaultPin) {
          notes.push('ย้าย ' + dev.name + ' (' + req.role + '): ' + req.defaultPin + ' → ' + chosen);
        }
      } else {
        newOverrides[key] = req.defaultPin;
        notes.push('ไม่มีขาว่างพอสำหรับ ' + dev.name + ' (' + req.role + ')');
      }
    });

    appState.pinout.overrides = newOverrides;
    appState.pinout.lastRemapNotes = notes;
    renderCurrentView();
    if (notes.length > 0) {
      showToast('จัดขาปลอดภัยใหม่แล้ว (' + notes.length + ' รายการ)', 'safe');
    } else {
      showToast('ขาที่เลือกไม่ชนกันอยู่แล้ว', 'safe');
    }
  }

  /* ===========================
     Views Rendering
     =========================== */

  function sanitizeUiText(str) {
    return String(str == null ? '' : str).replace(/\s*\u2014\s*/g, ' · ');
  }

  function openCatalogModal(itemId) {
    const catData = KIT.catalog;
    const modal = document.getElementById('catalog-modal');
    const dialog = document.getElementById('catalog-modal-dialog');
    if (!catData || !Array.isArray(catData.items) || !modal || !dialog) return;

    const item = catData.items.find(function (x) { return x.id === itemId; });
    if (!item) return;

    const categories = catData.categories || [];
    const cat = categories.find(function (c) { return c.id === item.categoryId; }) || { shortLabel: '' };
    const isUnv = item.status !== 'verified';
    const hasImg = Boolean(item.imageFile && String(item.imageFile).trim());

    let html = '';
    html += '<div class="catalog-detail-head">';
    html += '  <div style="min-width:0;flex:1;">';
    html += '    <div class="lab-meta-row" style="margin-bottom:6px;">';
    html += '      <span class="badge badge--primary mono">#' + String(item.order).padStart(2, '0') + '</span>';
    if (cat.shortLabel) html += '      <span class="badge">' + escHtml(cat.shortLabel) + '</span>';
    html += isUnv
      ? '      <span class="badge badge--warn">รอตรวจซองจริง</span>'
      : '      <span class="badge badge--safe">ยืนยันจากภาพ</span>';
    html += '    </div>';
    html += '    <h2 id="catalog-modal-title" class="catalog-detail-title">' + escHtml(sanitizeUiText(item.name)) + '</h2>';
    html += '    <div class="catalog-detail-sub">' + escHtml(sanitizeUiText(item.thaiName)) + '</div>';
    html += '  </div>';
    html += '  <button type="button" class="btn btn--subtle btn--sm" data-cat-modal-close="1" aria-label="ปิดรายละเอียดอุปกรณ์">ปิด</button>';
    html += '</div>';

    html += '<div class="catalog-detail-body">';
    if (hasImg) {
      html += '  <div class="catalog-detail-photo">';
      html += '    <img src="assets/components/' + escHtml(item.imageFile) + '" alt="' + escHtml(item.name) + '">';
      html += '  </div>';
    }

    html += '  <div class="catalog-specs-grid">';
    html += '    <div><span class="catalog-spec-label">รุ่น / โมเดล</span><span class="catalog-spec-val mono">' + escHtml(item.model || '-') + '</span></div>';
    html += '    <div><span class="catalog-spec-label">จำนวนโดยประมาณ</span><span class="catalog-spec-val">' + escHtml(item.qtyApprox || '-') + '</span></div>';
    html += '    <div><span class="catalog-spec-label">ตำแหน่งในกล่อง</span><span class="catalog-spec-val">' + escHtml(item.trayLocation || '-') + '</span></div>';
    html += '    <div><span class="catalog-spec-label">แรงดันไฟ</span><span class="catalog-spec-val mono">' + escHtml(item.voltage || '-') + '</span></div>';
    html += '  </div>';

    if (item.whatIsIt) {
      html += '  <div class="catalog-detail-sec">';
      html += '    <h3>คืออะไร</h3>';
      html += '    <p>' + escHtml(sanitizeUiText(item.whatIsIt)) + '</p>';
      html += '  </div>';
    }

    if (Array.isArray(item.whatItDoes) && item.whatItDoes.length > 0) {
      html += '  <div class="catalog-detail-sec">';
      html += '    <h3>ใช้ทำอะไร</h3>';
      html += '    <ul>';
      item.whatItDoes.forEach(function (u) {
        html += '      <li>' + escHtml(sanitizeUiText(u)) + '</li>';
      });
      html += '    </ul>';
      html += '  </div>';
    }

    if (Array.isArray(item.precautions) && item.precautions.length > 0) {
      html += '  <div class="catalog-caution-box">';
      html += '    <h3>ข้อควรระวังหลัก</h3>';
      html += '    <ul>';
      item.precautions.forEach(function (p) {
        html += '      <li>' + escHtml(sanitizeUiText(p)) + '</li>';
      });
      html += '    </ul>';
      html += '  </div>';
    }
    html += '</div>';

    dialog.innerHTML = html;
    appState.catalogZoomId = item.id;
    modal.hidden = false;
    const closeBtn = dialog.querySelector('[data-cat-modal-close]');
    if (closeBtn) closeBtn.focus();
  }

  function closeCatalogModal() {
    const modal = document.getElementById('catalog-modal');
    if (modal) modal.hidden = true;
    appState.catalogZoomId = null;
  }

  function renderCatalogView() {
    const catData = KIT.catalog;
    if (!catData || !Array.isArray(catData.items)) {
      return '<div class="empty-state"><p>ยังไม่มีข้อมูลคู่มืออุปกรณ์ (data/components_catalog_db.js)</p></div>';
    }
    const meta = catData.meta || {};
    const categories = catData.categories || [];

    const q = (appState.catalogQuery || '').trim().toLowerCase();
    const filtered = catData.items.filter(function (it) {
      if (appState.catalogCategory !== 'all' && it.categoryId !== appState.catalogCategory) return false;
      if (appState.catalogOnlyUnverified && it.status === 'verified') return false;
      if (!q) return true;
      const blob = [
        String(it.order), it.name, it.thaiName, it.model,
        it.trayLocation, it.voltage, it.whatIsIt,
        (it.whatItDoes || []).join(' '), (it.precautions || []).join(' ')
      ].join(' ').toLowerCase();
      return blob.indexOf(q) !== -1;
    });

    const subtitle = sanitizeUiText(meta.subtitle || 'สรุปอุปกรณ์ในกล่อง 34 รายการ พร้อมภาพจริง สเปก และข้อควรระวังสำหรับ NodeMCU ESP8266');

    let html = '<div class="view-container">';
    html += '<div class="page-header">';
    html += '  <div>';
    html += '    <h1 class="page-title">คู่มืออุปกรณ์ทั้งหมดในกล่อง (34 รายการ)</h1>';
    html += '    <p class="page-subtitle">' + escHtml(subtitle) + '</p>';
    html += '  </div>';
    html += '  <div class="catalog-stats-inline">';
    html += '    <span class="badge badge--safe">ยืนยันจากภาพ ' + escHtml(meta.verifiedItems || 32) + '</span>';
    html += '    <span class="badge badge--warn">รอตรวจซองจริง ' + escHtml(meta.unverifiedItems || 2) + '</span>';
    html += '  </div>';
    html += '</div>';

    // Toolbar
    html += '<div class="panel catalog-toolbar">';
    html += '  <div class="catalog-toolbar-top">';
    html += '    <input id="cat-search-input" type="text" class="text-input catalog-search-input" placeholder="ค้นหาอุปกรณ์ เช่น MAX30102, RFID, Buzzer, 3.3V, 7-Segment, SW-520D..." value="' + escHtml(appState.catalogQuery) + '" autocomplete="off">';
    html += '    <button type="button" class="btn btn--sm ' + (appState.catalogOnlyUnverified ? 'btn--primary' : 'btn--subtle') + '" data-cat-unverified="toggle">เฉพาะรอตรวจซอง (' + escHtml(meta.unverifiedItems || 2) + ')</button>';
    html += '  </div>';
    html += '  <div class="catalog-chips">';
    html += '    <button type="button" class="filter-chip' + (appState.catalogCategory === 'all' ? ' is-active' : '') + '" data-cat-filter="all">ทั้งหมด (' + catData.items.length + ')</button>';
    categories.forEach(function (c) {
      const cnt = catData.items.filter(function (i) { return i.categoryId === c.id; }).length;
      html += '    <button type="button" class="filter-chip' + (appState.catalogCategory === c.id ? ' is-active' : '') + '" data-cat-filter="' + escHtml(c.id) + '">' + escHtml(c.shortLabel) + ' (' + cnt + ')</button>';
    });
    html += '  </div>';
    html += '  <div class="catalog-result-meta">แสดง <strong>' + filtered.length + '</strong> จาก ' + catData.items.length + ' รายการ &middot; คลิกการ์ดเพื่อเปิดสเปกเต็มและข้อควรระวัง</div>';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state"><p>ไม่พบอุปกรณ์ที่ตรงกับคำค้นหา ลองล้างคำค้นหรือเลือกหมวด "ทั้งหมด"</p></div>';
    } else {
      html += '<div class="catalog-grid">';
      filtered.forEach(function (it) {
        const isUnv = it.status !== 'verified';
        const hasImg = Boolean(it.imageFile && String(it.imageFile).trim());
        html += '<button type="button" id="cat-item-' + escHtml(it.id) + '" class="catalog-card' + (isUnv ? ' is-unverified' : '') + '" data-cat-detail="' + escHtml(it.id) + '">';
        html += '  <div class="catalog-stage">';
        if (hasImg) {
          html += '    <img class="catalog-thumb" src="assets/components/' + escHtml(it.imageFile) + '" alt="' + escHtml(it.name) + '" loading="lazy">';
        } else {
          html += '    <div class="catalog-stage-placeholder">#' + String(it.order).padStart(2, '0') + '</div>';
        }
        html += '  </div>';
        html += '  <div class="catalog-card-body">';
        html += '    <div class="catalog-card-meta-row">';
        html += '      <span class="catalog-num mono">#' + String(it.order).padStart(2, '0') + '</span>';
        html += isUnv
          ? '      <span class="badge badge--warn">รอตรวจซองจริง</span>'
          : '      <span class="badge badge--safe">ยืนยันจากภาพ</span>';
        html += '    </div>';
        html += '    <h3 class="catalog-title">' + escHtml(sanitizeUiText(it.name)) + '</h3>';
        html += '    <div class="catalog-thai">' + escHtml(sanitizeUiText(it.thaiName)) + '</div>';
        if (it.whatIsIt) {
          html += '    <p class="catalog-snippet">' + escHtml(sanitizeUiText(it.whatIsIt)) + '</p>';
        }
        html += '    <div class="catalog-card-foot">';
        html += '      <span class="catalog-voltage">' + escHtml(it.voltage || '3.3V / 5V') + '</span>';
        html += '    </div>';
        html += '  </div>';
        html += '</button>';
      });
      html += '</div>';
    }

    html += '</div>';
    return html;
  }

  function renderDashboardView() {
    const labs = getLabsOrdered();
    const completed = labs.filter(function (l) { return l.status !== 'planned'; });
    const planned = labs.filter(function (l) { return l.status === 'planned'; });
    const offline = normalizeOfflineAudit();
    const libAudit = normalizeLibraryAudit();
    const m = getManifest();

    const checks = [
      { id: 'c_usb', text: 'ถอดสาย USB และปิดสวิตช์ HW-228 ทุกครั้งก่อนต่อหรือย้ายสายบน Breadboard' },
      { id: 'c_board', text: 'เลือกบอร์ด NodeMCU 1.0 (ESP-12E Module) และตั้ง Serial Monitor = 115200 baud' },
      { id: 'c_a0', text: 'ตรวจวงจร Analog เข้าขา A0: ใช้ไฟ 3V3 + R1 1kΩ / R2 10kΩ เสมอ (ห้ามเกิน 3.20V)' },
      { id: 'c_gnd', text: 'หากต่อจอ LCD 16×2 ด้วยไฟ 5V (HW-228) ต้องเชื่อม Common GND เข้ากับ NodeMCU' },
      { id: 'c_diag', text: 'อัปโหลด Bench_QuickCheck.ino กด [I] เช็ก I2C (0x3C / 0x27) และ [L] เทสต์ไฟ/Buzzer ก่อนเริ่มเขียนโค้ดสอบ' }
    ];
    const checkedCount = checks.filter(function (c) { return Boolean(appState.checklist[c.id]); }).length;

    let html = '';

    // Friendly concise header + search hint
    const latestLabId = completed.length > 0 ? completed[completed.length - 1].id : 1;
    html += '<div class="page-header">';
    html += '  <div>';
    html += '    <h1 class="page-title page-title--hero">DTM67-342 IoMT Kit</h1>';
    html += '    <p class="page-subtitle">คู่มือเรียนและต่อวงจร NodeMCU ESP8266 แบบ Offline พร้อมสื่อ 3 มิติ โค้ด .ino และตัวเช็กขาชน</p>';
    html += '  </div>';
    html += '  <div class="dash-hero-actions">';
    html += '    <button type="button" id="btn-dash-search" class="dash-search-hint" title="ค้นหาด่วนทั่วทั้งคอร์ส (กด /)">';
    html += '      <span>ค้นหาด่วนทั้งคอร์ส...</span>';
    html += '      <kbd class="kbd">/</kbd>';
    html += '    </button>';
    html += '    <a href="#lab/' + latestLabId + '/guide" class="btn btn--primary btn--sm">เปิด Lab ' + latestLabId + ' ล่าสุด</a>';
    html += '  </div>';
    html += '</div>';

    html += '<div class="stack">';

    // Surface critical audit warnings immediately if any
    if (libAudit.known && libAudit.missing.length > 0) {
      html += '<div class="alert alert--warn">';
      html += '  <div>';
      html += '    <div class="alert-title">พบไลบรารี Arduino ที่ยังไม่ได้ติดตั้ง (' + libAudit.missing.length + ' รายการ)</div>';
      html += '    <div>ติดตั้งก่อนเข้าห้องสอบ: ';
      html += libAudit.missing.map(function (it) {
        return '<code class="mono" style="font-weight:700;">' + escHtml(it.header || it.name) + '</code>' +
          (it.usedBy && it.usedBy.length ? ' (' + escHtml(it.usedBy.join(', ')) + ')' : '');
      }).join(' &middot; ');
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    }

    if (offline.known && !offline.passed) {
      html += '<div class="alert alert--danger">';
      html += '  <div>';
      html += '    <div class="alert-title">Offline Audit: พบการอ้างอิง External URL (' + offline.issueCount + ' จุด)</div>';
      html += '    <div>' + offline.issues.map(function (x) { return escHtml(typeof x === 'string' ? x : JSON.stringify(x)); }).join('<br>') + '</div>';
      html += '  </div>';
      html += '</div>';
    }

    // Active Labs 1-5 Cards (clean, no pin badge soup, 2 focused actions)
    html += '<section>';
    html += '  <div class="section-heading-row">';
    html += '    <h2 class="section-heading">ใบงานหลักพร้อมใช้งาน (Lab 1–' + completed.length + ')</h2>';
    html += '    <span class="section-caption mono">' + completed.length + ' / ' + labs.length + ' Labs</span>';
    html += '  </div>';
    html += '  <div class="lab-grid">';
    completed.forEach(function (lab) {
      html += '<article class="lab-card">';
      html += '  <div class="lab-card-top">';
      html += '    <span class="badge badge--primary mono">' + escHtml(lab.code || ('Lab ' + lab.id)) + '</span>';
      html += '    <span class="badge badge--safe">' + escHtml(lab.category || 'พร้อมใช้งาน') + '</span>';
      html += '  </div>';
      html += '  <div class="lab-card-title">' + escHtml(sanitizeUiText(lab.title)) + '</div>';
      html += '  <div class="lab-card-summary">' + escHtml(sanitizeUiText(lab.summary || '')) + '</div>';
      html += '  <div class="lab-card-actions">';
      html += '    <a href="#lab/' + lab.id + '/guide" class="btn btn--primary btn--sm">เปิดคู่มือ</a>';
      html += '    <a href="#lab/' + lab.id + '/3d" class="btn btn--subtle btn--sm">ต่อวงจร 3D</a>';
      html += '  </div>';
      html += '</article>';
    });
    html += '  </div>';
    html += '</section>';

    // 4-Item Quick Tools Strip
    html += '<section>';
    html += '  <div class="section-heading-row">';
    html += '    <h2 class="section-heading">เครื่องมือด่วน</h2>';
    html += '  </div>';
    html += '  <div class="quick-tool-grid">';
    html += '    <a href="#pinout" class="quick-tool-card"><div class="quick-tool-title">ตัวเช็กขาชน &amp; Auto-Remap</div><div class="quick-tool-desc">ตรวจ D5/A0 ชนกัน เช็ก Boot Hazard และสร้างโค้ด #define</div></a>';
    html += '    <a href="#toolbox" class="quick-tool-card"><div class="quick-tool-title">คลังโค้ด Modular (M01–M08)</div><div class="quick-tool-desc">โค้ด Non-Blocking แยกโมดูล + Bench_QuickCheck</div></a>';
    html += '    <a href="#troubleshoot" class="quick-tool-card"><div class="quick-tool-title">แก้ปัญหา 30 วินาที</div><div class="quick-tool-desc">รวมอาการพบบ่อยในห้องสอบ จอมืด NAN ค้าง Buzzer</div></a>';
    html += '    <a href="#formulas" class="quick-tool-card"><div class="quick-tool-title">สูตร &amp; ตัวต้านทาน</div><div class="quick-tool-desc">แถบสี 220/330/1k/10k และเครื่องคิดเลข ADC / Divider</div></a>';
    html += '  </div>';
    html += '</section>';

    // Collapsible Pre-Flight Checklist & System Audit
    const libStatusLabel = libAudit.known
      ? ('Libraries ' + libAudit.present.length + '/' + libAudit.items.length)
      : 'Libraries: รอซิงค์';
    const offlineStatusLabel = offline.passed ? 'Offline 100%' : ('Offline ' + offline.issueCount + ' จุด');

    html += '<details class="disclosure-panel">';
    html += '  <summary class="disclosure-summary">';
    html += '    <span class="disclosure-summary-left">';
    html += '      <span>เช็กลิสต์ก่อนต่อวงจร &amp; สถานะระบบ</span>';
    html += '      <span class="badge mono" id="dash-check-count">' + checkedCount + '/' + checks.length + '</span>';
    html += '    </span>';
    html += '    <span class="disclosure-summary-right">';
    html += '      <span class="badge ' + (offline.passed ? 'badge--safe' : 'badge--danger') + '">' + escHtml(offlineStatusLabel) + '</span>';
    html += '      <span class="badge ' + (libAudit.known && libAudit.missing.length === 0 ? 'badge--safe' : '') + ' mono">' + escHtml(libStatusLabel) + '</span>';
    html += '      <span class="disclosure-chevron" aria-hidden="true">▾</span>';
    html += '    </span>';
    html += '  </summary>';
    html += '  <div class="disclosure-body">';
    html += '    <div class="system-audit-grid">';

    // Pre-Flight Checklist
    html += '      <div class="audit-subcard">';
    html += '        <div class="audit-subcard-head"><h3 class="audit-subcard-title">เช็กลิสต์ก่อนต่อวงจร (Pre-Flight)</h3></div>';
    html += '        <ul class="checklist">';
    checks.forEach(function (c) {
      const checked = Boolean(appState.checklist[c.id]);
      html += '          <li><label class="checklist-item' + (checked ? ' is-checked' : '') + '">';
      html += '            <input type="checkbox" data-check-id="' + c.id + '"' + (checked ? ' checked' : '') + '>';
      html += '            <span>' + escHtml(c.text) + '</span>';
      html += '          </label></li>';
    });
    html += '        </ul>';
    html += '      </div>';

    // Library Audit + Offline Audit
    html += '      <div class="audit-subcard">';
    html += '        <div class="audit-subcard-head">';
    html += '          <h3 class="audit-subcard-title">สถานะไลบรารี &amp; Offline Audit</h3>';
    if (m.syncedAt) html += '          <span class="badge mono">Sync: ' + escHtml(m.syncedAt) + '</span>';
    html += '        </div>';
    html += '        <div class="alert ' + (offline.passed ? 'alert--safe' : 'alert--danger') + '">';
    html += '          <div><strong>Offline Audit:</strong> ' + (offline.passed
      ? ('ผ่าน 100% (' + (offline.known ? ('ตรวจ ' + offline.checkedCount + ' ไฟล์ HTML แล้ว') : 'Zero CDN / file:// Native') + ')')
      : ('พบ External URL ' + offline.issueCount + ' จุด')) + '</div>';
    html += '        </div>';
    if (libAudit.known) {
      html += '        <div class="table-wrap"><table class="data-table"><thead><tr><th>Header / Library</th><th>สถานะ</th><th>ใช้ใน</th></tr></thead><tbody>';
      libAudit.items.forEach(function (it) {
        html += '          <tr>';
        html += '            <td class="mono">' + escHtml(it.header || it.name) + '</td>';
        html += '            <td>' + (it.present ? '<span class="badge badge--safe">พร้อมใช้</span>' : '<span class="badge badge--danger">ยังไม่ได้ติดตั้ง</span>') + '</td>';
        html += '            <td>' + escHtml((it.usedBy || []).join(', ') || '-') + '</td>';
        html += '          </tr>';
      });
      html += '        </tbody></table></div>';
    } else {
      html += '        <p style="margin:0;color:var(--ink-muted);">ยังไม่มีข้อมูล Library Audit ใน manifest: รัน <code class="mono">.\\scripts\\sync_kit.ps1</code> เพื่ออัปเดต</p>';
    }
    html += '      </div>';

    html += '    </div>';
    html += '  </div>';
    html += '</details>';

    // Collapsible Planned Labs 6-10
    if (planned.length > 0) {
      html += '<details class="disclosure-panel">';
      html += '  <summary class="disclosure-summary">';
      html += '    <span class="disclosure-summary-left">';
      html += '      <span>แผนใบงานในอนาคต (Lab 7–10)</span>';
      html += '      <span class="badge mono">' + planned.length + ' Slots</span>';
      html += '    </span>';
      html += '    <span class="disclosure-summary-right">';
      html += '      <span>ดูวิธีเพิ่มใบงาน</span>';
      html += '      <span class="disclosure-chevron" aria-hidden="true">▾</span>';
      html += '    </span>';
      html += '  </summary>';
      html += '  <div class="disclosure-body">';
      html += '    <div class="lab-grid">';
      planned.forEach(function (lab) {
        html += '      <article class="lab-card is-planned">';
        html += '        <div class="lab-card-top">';
        html += '          <span class="badge mono">' + escHtml(lab.code || ('Lab ' + lab.id)) + '</span>';
        html += '          <span class="badge">รอดำเนินการ</span>';
        html += '        </div>';
        html += '        <div class="lab-card-title">' + escHtml(sanitizeUiText(lab.title)) + '</div>';
        html += '        <div class="lab-card-summary">' + escHtml(sanitizeUiText(lab.summary || '')) + '</div>';
        html += '        <div class="lab-card-actions">';
        html += '          <a href="#lab/' + lab.id + '/guide" class="btn btn--subtle btn--sm">วิธีเพิ่ม ' + escHtml(lab.code || ('Lab ' + lab.id)) + '</a>';
        html += '        </div>';
        html += '      </article>';
      });
      html += '    </div>';
      html += '  </div>';
      html += '</details>';
    }

    html += '</div>';
    return html;
  }

  function renderPinoutView() {
    const db = KIT.pinout;
    if (!db || !Array.isArray(db.pins)) {
      return '<div class="empty-state">ไม่พบฐานข้อมูล Pinout (<code>data/pinout_db.js</code>)</div>';
    }

    const analysis = analyzePinout();
    const leftPins = db.pins.filter(function (p) { return p.side === 'left'; }).sort(function (a, b) { return a.order - b.order; });
    const rightPins = db.pins.filter(function (p) { return p.side === 'right'; }).sort(function (a, b) { return a.order - b.order; });
    const selectablePinLabels = db.pins
      .filter(function (p) { return ['3V3', 'GND', 'Vin'].indexOf(p.label) === -1; })
      .map(function (p) { return p.label; });

    // Group devices by category
    const groups = {};
    (db.devices || []).forEach(function (dev) {
      const cat = dev.category || 'อื่นๆ';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(dev);
    });

    let html = '';
    html += '<div class="page-header">';
    html += '  <div>';
    html += '    <h1 class="page-title">ตัวเช็กขาชน &amp; จัดขาอัตโนมัติ (NodeMCU ESP8266)</h1>';
    html += '    <p class="page-subtitle">เลือกอุปกรณ์ที่ต้องต่อรวมกันในข้อสอบ ระบบจะตรวจขาชน, I2C แชร์บัส, ข้อห้าม Interrupt (D0) และขา Boot-Strapping (D3/D4/D8) ทันที</p>';
    html += '  </div>';
    html += '  <div class="lab-meta-row">';
    html += '    <button type="button" id="btn-auto-remap" class="btn btn--safe btn--sm">จัดขาใหม่อัตโนมัติ (Auto-Remap Safe Pins)</button>';
    html += '    <button type="button" id="btn-reset-overrides" class="btn btn--subtle btn--sm">คืนค่าขา Default</button>';
    html += '  </div>';
    html += '</div>';

    html += '<div class="stack">';

    // Quick Presets Bar
    html += '<div class="panel"><div class="panel-body" style="padding:10px 14px;">';
    html += '  <div class="preset-bar">';
    html += '    <span style="font-size:12px;font-weight:700;color:var(--ink-muted);">ชุดทดสอบด่วน (Presets):</span>';
    html += '    <button type="button" class="btn btn--subtle btn--xs" data-preset="lab5_plus_btn">Lab 5 + ปุ่ม ACK (Lab 2): โชว์ D5 ชน!</button>';
    html += '    <button type="button" class="btn btn--subtle btn--xs" data-preset="analog_i2c">LDR + VR 5k + OLED + LCD: โชว์ A0 ชน / I2C แชร์ได้</button>';
    html += '    <button type="button" class="btn btn--subtle btn--xs" data-preset="lab5_full">Lab 5 Full Monitor</button>';
    html += '    <button type="button" class="btn btn--subtle btn--xs" data-preset="exam_combo">Full IoMT Exam Combo</button>';
    html += '    <button type="button" class="btn btn--subtle btn--xs" data-preset="clear">ล้างทั้งหมด</button>';
    html += '  </div>';
    html += '</div></div>';

    // Live Diagnostic Banner
    if (analysis.conflicts.length > 0) {
      html += '<div class="alert alert--danger" data-role="pinout-status">';
      html += '  <div style="flex:1;">';
      html += '    <div class="alert-title">ตรวจพบปัญหาขาชน / ขาไม่รองรับ (' + analysis.conflicts.length + ' รายการ)</div>';
      analysis.conflicts.forEach(function (c) {
        html += '    <div>• <strong>' + escHtml(c.title) + '</strong>: ' + escHtml(c.detail) + '</div>';
      });
      html += '  </div>';
      html += '  <button type="button" class="btn btn--safe btn--sm" data-action="auto-remap">จัดขาใหม่อัตโนมัติ</button>';
      html += '</div>';
    } else if (analysis.selectedDevs.length > 0) {
      html += '<div class="alert alert--safe" data-role="pinout-status">';
      html += '  <div>';
      html += '    <div class="alert-title">ผ่านการตรวจสอบ! ไม่พบขาชนกัน (' + analysis.selectedDevs.length + ' อุปกรณ์)</div>';
      if (appState.pinout.lastRemapNotes.length > 0) {
        html += '    <div>สรุปการย้ายขา: ' + appState.pinout.lastRemapNotes.map(escHtml).join(' | ') + '</div>';
      } else {
        html += '    <div>สามารถนำชุดโค้ด #define ด้านล่างไปวางใน Arduino IDE ได้เลย</div>';
      }
      html += '  </div>';
      html += '</div>';
    }

    analysis.infos.forEach(function (inf) {
      html += '<div class="alert alert--info"><div><strong>' + escHtml(inf.title) + ':</strong> ' + escHtml(inf.detail) + '</div></div>';
    });

    analysis.cautions.forEach(function (cau) {
      html += '<div class="alert alert--warn"><div><strong>' + escHtml(cau.title) + ':</strong> ' + escHtml(cau.detail) + '</div></div>';
    });

    // Main 2-column Pinout Workspace
    html += '<div class="pinout-grid">';

    // Left: Device Selection
    html += '<section class="panel">';
    html += '  <div class="panel-header"><h2 class="panel-title">เลือกอุปกรณ์ในวงจร (' + analysis.selectedDevs.length + ')</h2></div>';
    html += '  <div class="panel-body pinout-device-scroll" style="max-height:700px;overflow-y:auto;">';
    Object.keys(groups).forEach(function (cat) {
      html += '<div class="device-group-title">' + escHtml(cat) + '</div>';
      groups[cat].forEach(function (dev) {
        const isSel = appState.pinout.selectedDeviceIds.indexOf(dev.id) !== -1;
        const defaultSummary = (dev.requiredPins || []).length === 0
          ? '0 ขา GPIO'
          : dev.requiredPins.map(function (r) { return r.role + ':' + r.defaultPin; }).join(', ');

        html += '<div class="device-item' + (isSel ? ' is-selected' : '') + '">';
        html += '  <label class="device-check-row">';
        html += '    <input type="checkbox" data-dev-toggle="' + escHtml(dev.id) + '"' + (isSel ? ' checked' : '') + '>';
        html += '    <div style="flex:1;min-width:0;">';
        html += '      <div class="device-name">' + escHtml(dev.name) + '</div>';
        html += '      <div class="device-meta mono">' + escHtml(defaultSummary) + ' &middot; ' + escHtml(dev.power || '') + '</div>';
        html += '    </div>';
        html += '  </label>';

        if (isSel && (dev.requiredPins || []).length > 0) {
          html += '  <div class="device-overrides">';
          dev.requiredPins.forEach(function (req) {
            const cur = getAssignedPin(dev.id, req);
            html += '    <div class="override-row">';
            html += '      <span class="mono">' + escHtml(req.role) + (req.needsInterrupt ? ' <span class="badge badge--warn">INT</span>' : '') + (req.i2c ? ' <span class="badge badge--i2c">I2C</span>' : '') + '</span>';
            html += '      <select class="override-select" data-pin-override="' + escHtml(dev.id + ':' + req.role) + '">';
            selectablePinLabels.forEach(function (pl) {
              html += '<option value="' + escHtml(pl) + '"' + (pl === cur ? ' selected' : '') + '>' + escHtml(pl) + (pl === req.defaultPin ? ' (default)' : '') + '</option>';
            });
            html += '      </select>';
            html += '    </div>';
          });
          html += '  </div>';
        }
        html += '</div>';
      });
    });
    html += '  </div>';
    html += '</section>';

    // Right: Visual NodeMCU Pinout + Generated Code
    html += '<div class="stack">';

    html += '<section class="panel">';
    html += '  <div class="panel-header">';
    html += '    <h2 class="panel-title">ผังขา NodeMCU ESP8266 แบบ Real-Time (คลิกที่ขาเพื่อดูสเปกไฟฟ้า)</h2>';
    html += '    <div class="lab-meta-row">';
    html += '      <span class="badge badge--safe">ปกติ</span>';
    html += '      <span class="badge badge--i2c">I2C แชร์บัส</span>';
    html += '      <span class="badge badge--warn">Boot Caution</span>';
    html += '      <span class="badge badge--danger">ชน / ผิดกฎ</span>';
    html += '    </div>';
    html += '  </div>';
    html += '  <div class="panel-body">';

    function renderPinRow(pin, isRight) {
      const assigned = analysis.byPin[pin.label] || [];
      const hasConflict = analysis.conflicts.some(function (c) { return c.pin === pin.label; });
      const hasI2CShared = !hasConflict && assigned.length > 1 && assigned.every(function (a) { return a.req.i2c; });
      const hasCaution = !hasConflict && assigned.length > 0 && pin.bootHazard;

      let stateCls = '';
      if (hasConflict) stateCls = ' state-conflict';
      else if (hasCaution) stateCls = ' state-caution';
      else if (hasI2CShared) stateCls = ' state-i2c';
      else if (assigned.length > 0) stateCls = ' state-ok';

      const inspected = appState.pinout.inspectedPin === pin.label ? ' is-inspected' : '';

      let flags = '';
      if (pin.label === 'A0') flags += '<span class="pin-flag pin-flag--adc">ADC 3.2V</span>';
      else if (pin.bootHazard) flags += '<span class="pin-flag pin-flag--boot">BOOT!</span>';
      else if (pin.safeGeneral) flags += '<span class="pin-flag pin-flag--safe">SAFE</span>';
      if (pin.label.charAt(0) === 'D') {
        flags += pin.interrupt
          ? '<span class="pin-flag">INT</span>'
          : '<span class="pin-flag pin-flag--noint">NO-INT</span>';
      }
      if (pin.activeLow) flags += '<span class="pin-flag pin-flag--boot">ACT-LOW</span>';

      let chips = '';
      if (assigned.length > 0) {
        chips = '<div class="pin-assigned-list">';
        assigned.forEach(function (entry) {
          let chipCls = 'pin-chip';
          if (hasConflict) chipCls += ' pin-chip--conflict';
          else if (entry.req.i2c) chipCls += ' pin-chip--i2c';
          else if (pin.bootHazard) chipCls += ' pin-chip--warn';
          const shortName = entry.dev.name.split('(')[0].trim().slice(0, 18);
          chips += '<span class="' + chipCls + '">' + escHtml(shortName + ' · ' + entry.req.role) + '</span>';
        });
        chips += '</div>';
      }

      return (
        '<div class="pin-row' + (isRight ? ' pin-right' : '') + stateCls + inspected + '" data-inspect-pin="' + escHtml(pin.label) + '" role="button" tabindex="0" aria-pressed="' + (appState.pinout.inspectedPin === pin.label ? 'true' : 'false') + '">' +
          '<div class="pin-head">' +
            '<span class="pin-label">' + escHtml(pin.label) + '</span>' +
            '<span class="pin-gpio">' + escHtml(pin.gpio) + '</span>' +
          '</div>' +
          '<div class="pin-body">' +
            '<div class="pin-flags">' + flags + '</div>' +
            chips +
          '</div>' +
        '</div>'
      );
    }

    html += '<div class="nodemcu-board">';
    html += '  <div class="nodemcu-col">';
    html +=      leftPins.map(function (p) { return renderPinRow(p, false); }).join('');
    html += '    <div class="nodemcu-left-specs">';
    html += '      <div class="nodemcu-spec-title">ขีดจำกัดไฟฟ้า ESP8266</div>';
    html += '      <div class="nodemcu-spec-grid">';
    html += '        <div class="nodemcu-spec-item"><span class="nodemcu-spec-k">Logic / A0 Max</span><span class="nodemcu-spec-v">3.3V / 3.20V</span></div>';
    html += '        <div class="nodemcu-spec-item"><span class="nodemcu-spec-k">GPIO Max Current</span><span class="nodemcu-spec-v">≤ 12 mA</span></div>';
    html += '        <div class="nodemcu-spec-item"><span class="nodemcu-spec-k">I2C Standard</span><span class="nodemcu-spec-v">D2(SDA) D1(SCL)</span></div>';
    html += '        <div class="nodemcu-spec-item"><span class="nodemcu-spec-k">No Interrupt</span><span class="nodemcu-spec-v">D0 (GPIO16)</span></div>';
    html += '      </div>';
    html += '    </div>';
    html += '  </div>';
    html += '  <div class="nodemcu-spine"><div class="nodemcu-chip">ESP-12E / NodeMCU</div><div class="nodemcu-usb">USB</div></div>';
    html += '  <div class="nodemcu-col">' + rightPins.map(function (p) { return renderPinRow(p, true); }).join('') + '</div>';
    html += '</div>';

    // Inspected Pin Detail Bar
    const inspPin = getPinMap()[appState.pinout.inspectedPin] || rightPins[0];
    if (inspPin) {
      html += '<div class="pin-inspector-box">';
      html += '  <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:4px;">';
      html += '    <strong class="mono" style="font-size:14px;color:var(--accent-ink);">' + escHtml(inspPin.label + ' (' + inspPin.gpio + ')') + '</strong>';
      html += '    <span class="badge mono">Max: ' + escHtml(inspPin.maxVoltage || '3.3V') + '</span>';
      if (inspPin.maxCurrentMa) html += '    <span class="badge mono">Imax: ' + escHtml(inspPin.maxCurrentMa) + ' mA</span>';
      html += '    <span class="badge">' + escHtml(inspPin.defaultRole || '') + '</span>';
      html += '  </div>';
      html += '  <div style="font-size:12.5px;color:var(--ink-secondary);">' + escHtml(inspPin.notes || '') + '</div>';
      html += '</div>';
    }

    html += '  </div>';
    html += '</section>';

    // Generated #define Block + Breadboard Hints
    html += '<section class="panel">';
    html += '  <div class="panel-header"><h2 class="panel-title">โค้ด #define Pin Block พร้อมคัดลอกเข้า Arduino IDE</h2></div>';
    html += '  <div class="panel-body">';
    if (analysis.selectedDevs.length > 0) {
      html += renderCodeBlock(analysis.defineCode, {
        lang: 'cpp',
        title: 'PinConfig_Generated.h',
        copyLabel: 'คัดลอก #define ทั้งหมด'
      });
      html += '<div style="margin-top:10px;">';
      html += '  <div style="font-size:12px;font-weight:700;color:var(--ink-muted);margin-bottom:6px;">ตำแหน่งแนะนำบน Breadboard สำหรับอุปกรณ์ที่เลือก:</div>';
      html += '  <div class="table-wrap"><table class="data-table"><thead><tr><th>อุปกรณ์</th><th>ตำแหน่ง Breadboard</th></tr></thead><tbody>';
      analysis.selectedDevs.forEach(function (dev) {
        html += '<tr><td><strong>' + escHtml(dev.name) + '</strong></td><td>' + escHtml(dev.breadboardHint || '-') + '</td></tr>';
      });
      html += '  </tbody></table></div>';
      html += '</div>';
    } else {
      html += '<p style="margin:0;color:var(--ink-muted);">ติ๊กเลือกอุปกรณ์ด้านซ้ายอย่างน้อย 1 รายการเพื่อสร้างชุด #define</p>';
    }
    html += '  </div>';
    html += '</section>';

    html += '</div>'; // end right stack
    html += '</div>'; // end pinout-grid

    // Rules & Breadboard Zones
    html += '<div class="grid-2">';
    html += '<section class="panel">';
    html += '  <div class="panel-header"><h2 class="panel-title">กฎความปลอดภัยทางไฟฟ้า ESP8266 (ห้ามลืม!)</h2></div>';
    html += '  <div class="panel-body"><div class="stack" style="gap:8px;">';
    (db.rules || []).forEach(function (r) {
      const cls = r.severity === 'danger' ? 'alert--danger' : (r.severity === 'warning' ? 'alert--warn' : 'alert--info');
      html += '<div class="alert ' + cls + '"><div><div class="alert-title">' + escHtml(r.title) + '</div><div>' + escHtml(r.detail) + '</div></div></div>';
    });
    html += '  </div></div>';
    html += '</section>';

    html += '<section class="panel">';
    html += '  <div class="panel-header"><h2 class="panel-title">ผังแบ่งโซน Breadboard มาตรฐาน (Lab 1–6)</h2></div>';
    html += '  <div class="panel-body">';
    html += '    <div class="table-wrap"><table class="data-table"><thead><tr><th>แถว (Rows)</th><th>อุปกรณ์</th><th>จุดเชื่อมต่อ</th></tr></thead><tbody>';
    (db.breadboardZones || []).forEach(function (z) {
      html += '<tr>';
      html += '  <td class="mono" style="white-space:nowrap;font-weight:700;">' + escHtml(z.rows) + '</td>';
      html += '  <td><strong>' + escHtml(z.device) + '</strong><div style="font-size:11px;color:var(--ink-muted);">' + escHtml((z.labs || []).join(', ')) + '</div></td>';
      html += '  <td>' + escHtml(z.pins) + '</td>';
      html += '</tr>';
    });
    html += '    </tbody></table></div>';
    html += '  </div>';
    html += '</section>';
    html += '</div>';

    html += '</div>';
    return html;
  }

  function renderToolboxView() {
    const tb = KIT.toolbox;
    const recipes = (tb && Array.isArray(tb.recipes)) ? tb.recipes : [];
    const rawCats = (tb && Array.isArray(tb.categories)) ? tb.categories : [];

    // Normalize categories
    const cats = [{ id: 'all', label: 'ทั้งหมด (' + recipes.length + ')' }];
    const seenCat = { all: true };
    rawCats.forEach(function (c) {
      const id = typeof c === 'string' ? c : (c.id || c.name || c.label);
      const label = typeof c === 'string' ? c : (c.label || c.name || c.id);
      if (id && !seenCat[id]) {
        seenCat[id] = true;
        cats.push({ id: id, label: label });
      }
    });
    recipes.forEach(function (r) {
      if (r.category && !seenCat[r.category]) {
        seenCat[r.category] = true;
        cats.push({ id: r.category, label: r.category });
      }
    });

    const q = appState.toolboxQuery.trim().toLowerCase();
    const filtered = recipes.filter(function (r) {
      if (appState.toolboxCategory !== 'all' && r.category !== appState.toolboxCategory) return false;
      if (!q) return true;
      const hay = [r.id, r.title, r.category, r.whenToUse, r.gotcha, (r.labs || []).join(' '), (r.pins || []).join(' '), r.code].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    let html = '';
    html += '<div class="page-header">';
    html += '  <div>';
    html += '    <h1 class="page-title">คลังโค้ด Modular พร้อมก๊อปวาง (Arduino Non-Blocking)</h1>';
    html += '    <p class="page-subtitle">รวม Bench_QuickCheck, โมดูลมาตรฐาน M01–M08 และ Exam Starter Template พร้อม Compile-Time Pin Collision Guard</p>';
    html += '  </div>';
    html += '</div>';

    html += '<div class="filter-bar">';
    html += '  <div class="filter-chips">';
    cats.forEach(function (c) {
      html += '<button type="button" class="filter-chip' + (appState.toolboxCategory === c.id ? ' is-active' : '') + '" data-tb-cat="' + escHtml(c.id) + '">' + escHtml(c.label) + '</button>';
    });
    html += '  </div>';
    html += '  <input type="text" id="tb-search-input" class="input" style="max-width:260px;" placeholder="กรองโมดูล เช่น ISR, OLED, Hysteresis..." value="' + escHtml(appState.toolboxQuery) + '">';
    html += '</div>';

    if (recipes.length === 0) {
      html += '<div class="empty-state">ยังไม่พบข้อมูลคลังโค้ด (<code>data/toolbox_db.js</code>)</div>';
      return html;
    }

    if (filtered.length === 0) {
      html += '<div class="empty-state">ไม่พบโมดูลที่ตรงกับคำค้น "' + escHtml(appState.toolboxQuery) + '"</div>';
      return html;
    }

    html += '<div class="stack">';
    filtered.forEach(function (r) {
      html += '<section class="panel" id="recipe-' + escHtml(r.id) + '">';
      html += '  <div class="panel-header">';
      html += '    <h2 class="panel-title"><span class="badge badge--primary mono">' + escHtml(r.id) + '</span> ' + escHtml(r.title) + '</h2>';
      html += '    <div class="lab-meta-row">';
      if (r.category) html += '<span class="badge">' + escHtml(r.category) + '</span>';
      (r.labs || []).forEach(function (lb) { html += '<span class="badge badge--safe">' + escHtml(lb) + '</span>'; });
      html += '    </div>';
      html += '  </div>';
      html += '  <div class="panel-body">';
      if (r.whenToUse) {
        html += '    <p style="margin:0 0 8px;"><strong>ใช้เมื่อไร:</strong> ' + escHtml(r.whenToUse) + '</p>';
      }
      html += '    <div class="lab-meta-row" style="margin-bottom:8px;">';
      (r.pins || []).forEach(function (p) { html += '<span class="badge mono">' + escHtml(p) + '</span>'; });
      (r.libraries || []).forEach(function (lib) {
        const miss = isHeaderMissing(lib);
        html += '<span class="badge ' + (miss ? 'badge--warn' : 'badge--i2c') + ' mono">' + escHtml(lib) + (miss ? ' (ขาด)' : '') + '</span>';
      });
      html += '    </div>';
      if (r.gotcha) {
        html += '    <div class="alert alert--warn" style="margin-bottom:10px;"><div><strong>จุดพลาดพบบ่อย (Gotcha):</strong> ' + escHtml(r.gotcha) + '</div></div>';
      }
      html += renderCodeBlock(r.code || '', {
        lang: 'cpp',
        title: r.relPath || (r.id + '.ino'),
        copyLabel: 'คัดลอกโค้ด 1-Click'
      });
      html += '  </div>';
      html += '</section>';
    });
    html += '</div>';
    return html;
  }

  function renderTroubleshootView() {
    const items = typeof KIT.getAllTroubleshooting === 'function' ? KIT.getAllTroubleshooting() : [];
    const q = appState.troubleQuery.trim().toLowerCase();
    const filtered = items.filter(function (it) {
      if (appState.troubleLab !== 'all' && String(it.labId) !== String(appState.troubleLab)) return false;
      if (!q) return true;
      const hay = [it.labCode, it.symptom, it.issue, it.cause, it.fix, it.solution].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    const labIds = Array.from(new Set(items.map(function (i) { return i.labId; }))).sort(function (a, b) { return a - b; });

    let html = '';
    html += '<div class="page-header">';
    html += '  <div>';
    html += '    <h1 class="page-title">แก้ปัญหาใน 30 วินาที (Troubleshooting Matrix)</h1>';
    html += '    <p class="page-subtitle">รวมทุกอาการเสียพบบ่อยตอนสอบ พร้อมสาเหตุหลักและวิธีแก้ทันทีแบบไม่ต้องเดา</p>';
    html += '  </div>';
    html += '</div>';

    html += '<div class="filter-bar">';
    html += '  <div class="filter-chips">';
    html += '    <button type="button" class="filter-chip' + (appState.troubleLab === 'all' ? ' is-active' : '') + '" data-tr-lab="all">ทุก Lab (' + items.length + ')</button>';
    labIds.forEach(function (lid) {
      html += '    <button type="button" class="filter-chip' + (String(appState.troubleLab) === String(lid) ? ' is-active' : '') + '" data-tr-lab="' + lid + '">Lab ' + lid + '</button>';
    });
    html += '  </div>';
    html += '  <input type="text" id="tr-search-input" class="input" style="max-width:280px;" placeholder="พิมพ์อาการ เช่น จอมืด, NAN, ค้าง, 1024, LCD..." value="' + escHtml(appState.troubleQuery) + '">';
    html += '</div>';

    if (filtered.length === 0) {
      html += '<div class="empty-state">ไม่พบรายการปัญหาที่ตรงกับตัวกรอง</div>';
      return html;
    }

    html += '<div class="panel"><div class="table-wrap"><table class="data-table">';
    html += '<thead><tr><th style="width:76px;">Lab</th><th style="width:26%;">อาการที่พบ (Symptom)</th><th style="width:28%;">สาเหตุหลัก (Cause)</th><th>วิธีแก้ใน 30 วินาที (Fix)</th></tr></thead><tbody>';
    filtered.forEach(function (it) {
      html += '<tr>';
      html += '  <td><a href="#lab/' + it.labId + '/guide" class="badge badge--primary mono">' + escHtml(it.labCode || ('Lab ' + it.labId)) + '</a></td>';
      html += '  <td><strong style="color:var(--danger);">' + escHtml(it.symptom || it.issue || it.problem || '') + '</strong></td>';
      html += '  <td>' + escHtml(it.cause || '') + '</td>';
      html += '  <td><strong style="color:var(--safe);">แก้:</strong> ' + escHtml(it.fix || it.solution || '') + '</td>';
      html += '</tr>';
    });
    html += '</tbody></table></div></div>';
    return html;
  }

  function renderFormulasView() {
    const resistors = Array.isArray(KIT.resistors) ? KIT.resistors : [];
    const formulas = typeof KIT.getAllFormulas === 'function' ? KIT.getAllFormulas() : [];
    const c = appState.calc;

    // Live calculations
    const adc = Math.max(0, Math.min(1023, Number(c.adc) || 0));
    const vref = Number(c.vref) || 3.2;
    const adcDark = Number(c.adcDark);
    const adcBright = Number(c.adcBright);
    const vA0 = (adc * vref) / 1023.0;
    const span = (adcBright - adcDark) || 1;
    const pct = Math.max(0, Math.min(100, ((adc - adcDark) / span) * 100));
    const bar8 = Math.round((pct / 100) * 8);

    const divVin = Number(c.divVin) || 0;
    const divR1 = Math.max(1, Number(c.divR1) || 1);
    const divR2 = Math.max(1, Number(c.divR2) || 1);
    const divVout = divVin * (divR2 / (divR1 + divR2));
    const divI = (divVin / (divR1 + divR2)) * 1000;
    const divAdc = Math.min(1023, Math.round((divVout / 3.2) * 1023));
    const divSafe = divVout <= 3.20;

    const ledVsup = Number(c.ledVsup) || 3.3;
    const ledVf = Number(c.ledVf) || 2.0;
    const ledR = Math.max(1, Number(c.ledR) || 330);
    const ledI = Math.max(0, ((ledVsup - ledVf) / ledR) * 1000);
    const ledSafe = ledI <= 12.0;

    let html = '';
    html += '<div class="page-header">';
    html += '  <div>';
    html += '    <h1 class="page-title">สูตรคำนวณ, รหัสสีตัวต้านทาน &amp; เครื่องคิดเลขวงจร</h1>';
    html += '    <p class="page-subtitle">คำนวณค่าจริงในห้องสอบได้ทันที: ADC ↔ แรงดัน ↔ Light%, ตรวจความปลอดภัย Voltage Divider ขา A0 และกระแส LED</p>';
    html += '  </div>';
    html += '</div>';

    html += '<div class="stack">';

    // 4-Band Resistors
    html += '<section class="panel">';
    html += '  <div class="panel-header"><h2 class="panel-title">ตารางแถบสีตัวต้านทาน 4 แถบ (ใช้จริงใน Lab 1–6)</h2></div>';
    html += '  <div class="panel-body">';
    html += '    <div class="grid-4">';
    resistors.forEach(function (res) {
      html += '<div class="resistor-card">';
      html += '  <div style="display:flex;justify-content:space-between;align-items:center;">';
      html += '    <strong class="mono" style="font-size:16px;color:var(--accent-ink);">' + escHtml(res.value) + '</strong>';
      html += '    <span class="badge mono">±5%</span>';
      html += '  </div>';
      html += '  <div class="resistor-graphic" aria-hidden="true">';
      html += '    <div class="resistor-lead"></div>';
      html += '    <div class="resistor-body">';
      (res.colors || []).forEach(function (hex) {
        html += '<div class="resistor-band" style="background:' + escHtml(hex) + ';"></div>';
      });
      html += '    </div>';
      html += '    <div class="resistor-lead"></div>';
      html += '  </div>';
      html += '  <div style="font-size:12px;font-weight:700;text-align:center;">' + escHtml((res.bands || []).join(' – ')) + '</div>';
      html += '  <div style="font-size:12px;color:var(--ink-secondary);">' + escHtml(res.use || '') + '</div>';
      html += '</div>';
    });
    html += '    </div>';
    html += '  </div>';
    html += '</section>';

    // Live Interactive Calculators
    html += '<div class="grid-2">';

    // Calc 1: ADC <-> Voltage <-> Light%
    html += '<section class="panel">';
    html += '  <div class="panel-header"><h2 class="panel-title">เครื่องคิดเลข ADC ↔ แรงดัน ↔ Light % (Lab 3 &amp; 4)</h2></div>';
    html += '  <div class="panel-body">';
    html += '    <div class="calc-form">';
    html += '      <div class="field"><label>Raw ADC (0–1023)</label><input type="number" min="0" max="1023" class="input mono" data-calc="adc" value="' + adc + '"></div>';
    html += '      <div class="field"><label>adcDark (มืด 0%)</label><input type="number" min="0" max="1023" class="input mono" data-calc="adcDark" value="' + adcDark + '"></div>';
    html += '      <div class="field"><label>adcBright (สว่าง 100%)</label><input type="number" min="0" max="1023" class="input mono" data-calc="adcBright" value="' + adcBright + '"></div>';
    html += '      <div class="field"><label>V_FS NodeMCU (V)</label><input type="number" step="0.05" min="1" max="5" class="input mono" data-calc="vref" value="' + vref + '"></div>';
    html += '    </div>';
    html += '    <div class="calc-outputs">';
    html += '      <div class="calc-box"><div class="calc-box-label">แรงดันขา A0</div><div class="calc-box-val" id="out-va0">' + vA0.toFixed(3) + ' V</div></div>';
    html += '      <div class="calc-box"><div class="calc-box-label">ความสว่าง (Light %)</div><div class="calc-box-val" id="out-pct">' + pct.toFixed(1) + ' %</div></div>';
    html += '      <div class="calc-box"><div class="calc-box-label">LCD 8-Bar Level</div><div class="calc-box-val" id="out-bar-num">' + bar8 + ' / 8</div><div class="lcd-bar-viz" id="out-bar-viz">' +
      [1,2,3,4,5,6,7,8].map(function (b) { return '<span class="lcd-bar-cell' + (b <= bar8 ? ' is-on' : '') + '"></span>'; }).join('') +
    '</div></div>';
    html += '    </div>';
    html += '  </div>';
    html += '</section>';

    // Calc 2: Voltage Divider Safety Checker (A0 <= 3.20V)
    html += '<section class="panel">';
    html += '  <div class="panel-header"><h2 class="panel-title">ตัวเช็ก Voltage Divider เข้าขา A0 (≤ 3.20V)</h2></div>';
    html += '  <div class="panel-body">';
    html += '    <div class="calc-form">';
    html += '      <div class="field"><label>Vin (V)</label><input type="number" step="0.1" min="0" max="12" class="input mono" data-calc="divVin" value="' + divVin + '"></div>';
    html += '      <div class="field"><label>R1 ตัวบน (Ω)</label><input type="number" step="100" min="1" class="input mono" data-calc="divR1" value="' + divR1 + '"></div>';
    html += '      <div class="field"><label>R2 ตัวล่าง (Ω)</label><input type="number" step="100" min="1" class="input mono" data-calc="divR2" value="' + divR2 + '"></div>';
    html += '    </div>';
    html += '    <div class="calc-outputs">';
    html += '      <div class="calc-box"><div class="calc-box-label">Vout เข้าขา A0</div><div class="calc-box-val" id="out-div-vout" style="color:' + (divSafe ? 'var(--safe)' : 'var(--danger)') + ';">' + divVout.toFixed(3) + ' V</div></div>';
    html += '      <div class="calc-box"><div class="calc-box-label">กระแสผ่าน Divider</div><div class="calc-box-val" id="out-div-i">' + divI.toFixed(2) + ' mA</div></div>';
    html += '      <div class="calc-box"><div class="calc-box-label">สถานะความปลอดภัย</div><div class="calc-box-val" id="out-div-status" style="font-size:13px;color:' + (divSafe ? 'var(--safe)' : 'var(--danger)') + ';">' + (divSafe ? 'SAFE (≤ 3.20V) · ADC ≈ ' + divAdc : 'DANGER! เกิน 3.20V') + '</div></div>';
    html += '    </div>';
    html += '  </div>';
    html += '</section>';

    html += '</div>'; // end grid-2

    // Calc 3: LED Current Limiting Checker
    html += '<section class="panel">';
    html += '  <div class="panel-header"><h2 class="panel-title">คำนวณกระแส LED (ลิมิตขา GPIO ESP8266 ≤ 12 mA)</h2></div>';
    html += '  <div class="panel-body">';
    html += '    <div class="calc-form">';
    html += '      <div class="field"><label for="calc-led-vsup">แรงดันขา GPIO (V)</label><input id="calc-led-vsup" type="number" step="0.1" class="input mono" data-calc="ledVsup" value="' + ledVsup + '"></div>';
    html += '      <div class="field"><label for="calc-led-vf">Vf ของ LED (แดง 2.0 / เขียว 2.2V)</label><input id="calc-led-vf" type="number" step="0.1" class="input mono" data-calc="ledVf" value="' + ledVf + '"></div>';
    html += '      <div class="field"><label for="calc-led-r">ตัวต้านทาน R (Ω)</label><input id="calc-led-r" type="number" step="10" min="1" class="input mono" data-calc="ledR" value="' + ledR + '"></div>';
    html += '    </div>';
    html += '    <div class="calc-outputs">';
    html += '      <div class="calc-box"><div class="calc-box-label">กระแสผ่าน LED (I = (Vs − Vf) / R)</div><div class="calc-box-val" id="out-led-i" style="color:' + (ledSafe ? 'var(--safe)' : 'var(--danger)') + ';">' + ledI.toFixed(2) + ' mA ' + (ledSafe ? '(SAFE)' : '(เกิน 12mA!)') + '</div></div>';
    html += '      <div class="calc-box"><div class="calc-box-label">เกณฑ์ปลอดภัย ESP8266 GPIO</div><div class="calc-box-val" style="font-size:13.5px;color:var(--ink-secondary);">แนะนำ R = 220–330 Ω (กระแส 3.9–5.9 mA)</div></div>';
    html += '    </div>';
    html += '  </div>';
    html += '</section>';

    // All Course Formulas Table
    html += '<section class="panel">';
    html += '  <div class="panel-header"><h2 class="panel-title">รวมสูตรคำนวณ &amp; เกณฑ์ตัดสินใจทั้งหมดในคอร์ส (Lab 1–6)</h2></div>';
    html += '  <div class="panel-body">';
    if (formulas.length > 0) {
      html += '    <div class="table-wrap"><table class="data-table"><thead><tr><th style="width:76px;">Lab</th><th style="width:24%;">หัวข้อ</th><th style="width:36%;">สูตร / เกณฑ์</th><th>คำอธิบาย / ข้อควรระวัง</th></tr></thead><tbody>';
      formulas.forEach(function (f) {
        html += '<tr>';
        html += '  <td><a href="#lab/' + f.labId + '/guide" class="badge badge--primary mono">' + escHtml(f.labCode || ('Lab ' + f.labId)) + '</a></td>';
        html += '  <td><strong>' + escHtml(f.title || f.name || '') + '</strong></td>';
        html += '  <td class="formula-expr">' + escHtml(f.formula || f.expr || f.expression || '') + '</td>';
        html += '  <td>' + escHtml(f.note || f.notes || '') + '</td>';
        html += '</tr>';
      });
      html += '    </tbody></table></div>';
    } else {
      html += '<p style="margin:0;color:var(--ink-muted);">ยังไม่มีข้อมูลสูตรคำนวณในฐานข้อมูล Lab</p>';
    }
    html += '  </div>';
    html += '</section>';

    html += '</div>';
    return html;
  }

  function renderLabWorkspaceView(labId, tab, sketchIdx) {
    const labs = getLabsOrdered();
    const lab = labs.find(function (l) { return l.id === labId; });
    if (!lab) {
      return '<div class="empty-state">ไม่พบข้อมูล Lab ' + escHtml(labId) + '</div>';
    }

    // Planned Lab 6-10 Onboarding Card
    if (lab.status === 'planned') {
      const syncCmd = '.\\scripts\\sync_kit.ps1';
      const copyId = 'copy_sync_cmd';
      copyRegistry[copyId] = syncCmd;
      let pHtml = '';
      pHtml += '<div class="page-header">';
      pHtml += '  <div>';
      pHtml += '    <h1 class="page-title">' + escHtml(lab.title) + '</h1>';
      pHtml += '    <p class="page-subtitle">สล็อตพร้อมรองรับใบงานใหม่ในอนาคต (Folder เป้าหมาย: <span class="mono">' + escHtml(lab.folderName) + '</span>)</p>';
      pHtml += '  </div>';
      pHtml += '  <span class="badge">Planned Slot</span>';
      pHtml += '</div>';

      pHtml += '<section class="panel"><div class="panel-header"><h2 class="panel-title">วิธีเพิ่ม ' + escHtml(lab.code) + ' เข้า Offline Hub ภายใน 5 นาที</h2></div>';
      pHtml += '<div class="panel-body"><div class="stack">';
      pHtml += '  <p style="margin:0;">ระบบนี้ถูกออกแบบให้เพิ่ม Lab 7–10 ได้อัตโนมัติโดยไม่ต้องแก้โค้ดหน้าเว็บเอง ทำตาม 4 ขั้นตอนด้านล่าง:</p>';
      pHtml += '  <ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px;">';
      pHtml += '    <li>สร้างโฟลเดอร์ <code class="mono">D:\\IoMT2569\\' + escHtml(lab.folderName) + '\\</code> แล้ววางไฟล์ <code>Lab' + lab.id + '_Reference_Guide.md</code>, โค้ด <code>.ino</code>, ไฟล์ใบงาน PDF/DOCX และสื่อ 3D <code>Lab' + lab.id + '_3D_Wiring_Guide.html</code> (คัดลอกจาก <code>templates/LabX_3D_Wiring_Guide_Template.html</code>)</li>';
      pHtml += '    <li>คัดลอกไฟล์ <code>data/labs/_lab_template.js</code> เป็น <code>data/labs/lab' + String(lab.id).padStart(2, '0') + '.js</code> แล้วกรอกข้อมูลสรุป/พิน/สูตร/คำสั่ง Serial (รองรับ <code>networkConfig</code> สำหรับ Wi-Fi/MQTT)</li>';
      pHtml += '    <li>รันคำสั่งซิงค์ใน PowerShell ที่โฟลเดอร์ <code>D:\\IoMT2569\\DTM67-342_IoMT_Kit</code>: <code class="mono" style="background:var(--bg-subtle);padding:2px 6px;border-radius:3px;">' + escHtml(syncCmd) + '</code> <button type="button" class="btn btn--xs btn--primary" data-copy-id="' + copyId + '">คัดลอกคำสั่ง</button></li>';
      pHtml += '    <li>รีเฟรชหน้านี้: ระบบจะแสดงคู่มือฉบับเต็ม, สื่อ 3D, โค้ด <code>.ino</code> และใบงานของ ' + escHtml(lab.code) + ' อัตโนมัติ พร้อมอัปเดตแผ่นพิมพ์ A4!</li>';
      pHtml += '  </ol>';
      pHtml += '  <div class="lab-meta-row">';
      pHtml += '    <a href="docs/ADD_NEW_LAB_GUIDE.md" target="_blank" class="btn btn--subtle btn--sm">เปิด docs/ADD_NEW_LAB_GUIDE.md ↗</a>';
      pHtml += '    <a href="docs/AI_LAB_PROMPT_TEMPLATE.md" target="_blank" class="btn btn--subtle btn--sm">เปิด AI Prompt Template ↗</a>';
      pHtml += '  </div>';
      pHtml += '</div></div></section>';
      return pHtml;
    }

    const bundle = getBundle(lab.id) || { has3DGuide: false, referenceMarkdown: '', sketches: [], reports: [] };
    const sketches = Array.isArray(bundle.sketches) ? bundle.sketches : [];
    const reports = Array.isArray(bundle.reports) ? bundle.reports : [];
    const activeTab = ['guide', '3d', 'code', 'reports'].indexOf(tab) !== -1 ? tab : 'guide';

    let html = '';

    // Unified Lab Header (clean, compact; Quick Info drawer closed by default to save space)
    const isCompactTab = activeTab !== 'guide';
    const pinCount = Array.isArray(lab.pinsUsed) ? lab.pinsUsed.length : 0;
    const libCount = Array.isArray(lab.libraries) ? lab.libraries.length : 0;
    const cmdCount = Array.isArray(lab.serialCommands) ? lab.serialCommands.length : 0;
    const hasDetails = pinCount > 0 || libCount > 0 || cmdCount > 0;

    html += '<section class="lab-hero' + (isCompactTab ? ' lab-hero--compact' : '') + '">';
    html += '  <div class="lab-hero-top">';
    html += '    <div style="min-width:0;flex:1;">';
    html += '      <div class="lab-meta-row" style="margin-bottom:6px;">';
    html += '        <span class="badge badge--primary mono">' + escHtml(lab.code) + '</span>';
    html += '        <span class="badge badge--safe">' + escHtml(lab.category || 'Completed') + '</span>';
    html += '        <span class="section-caption mono">' + escHtml(lab.board || 'NodeMCU ESP8266') + ' · ' + escHtml(lab.baudRate || 115200) + ' baud</span>';
    html += '      </div>';
    html += '      <h1 class="page-title">' + escHtml(sanitizeUiText(lab.title)) + '</h1>';
    if (lab.summary && !isCompactTab) html += '      <p class="page-subtitle">' + escHtml(sanitizeUiText(lab.summary)) + '</p>';
    html += '    </div>';
    html += '  </div>';

    if (hasDetails) {
      const summaryParts = [];
      if (pinCount > 0) summaryParts.push('ขาพิน (' + pinCount + ')');
      if (libCount > 0) summaryParts.push('ไลบรารี (' + libCount + ')');
      if (cmdCount > 0) summaryParts.push('Serial Commands (' + cmdCount + ')');

      html += '  <details class="lab-details-drawer">';
      html += '    <summary class="lab-details-summary">';
      html += '      <span>ข้อมูลเร็ว: ' + escHtml(summaryParts.join(' · ')) + '</span>';
      html += '      <span class="disclosure-chevron" aria-hidden="true">▾</span>';
      html += '    </summary>';
      html += '    <div class="lab-details-body">';

      if (pinCount > 0) {
        html += '      <div class="lab-meta-row">';
        html += '        <span style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">ขาพิน:</span>';
        lab.pinsUsed.forEach(function (p) {
          const text = typeof p === 'string' ? p : (p.pin + ' (' + (p.role || p.device || '') + ')');
          html += '        <span class="badge mono">' + escHtml(text) + '</span>';
        });
        html += '      </div>';
      }

      if (libCount > 0) {
        html += '      <div class="lab-meta-row">';
        html += '        <span style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">ไลบรารี:</span>';
        lab.libraries.forEach(function (lib) {
          const name = typeof lib === 'string' ? lib : (lib.header || lib.name);
          const label = typeof lib === 'string' ? lib : (lib.name + (lib.header ? ' (' + lib.header + ')' : ''));
          const miss = isHeaderMissing(name);
          html += '        <span class="badge ' + (miss ? 'badge--warn' : 'badge--i2c') + '">' + escHtml(label) + (miss ? ' (ยังไม่ได้ติดตั้ง!)' : '') + '</span>';
        });
        html += '      </div>';
      }

      if (cmdCount > 0) {
        html += '      <div class="serial-bar">';
        html += '        <span class="serial-bar-label">Serial Commands (คลิกเพื่อคัดลอก):</span>';
        lab.serialCommands.forEach(function (sc) {
          const key = sc.cmd || sc.key || sc.command || '';
          const desc = sc.desc || sc.description || sc.action || '';
          const cid = 'sc_' + Math.random().toString(36).slice(2, 9);
          copyRegistry[cid] = key;
          html += '        <button type="button" class="cmd-pill" data-copy-id="' + cid + '" title="' + escHtml(desc + (sc.response ? ' → ' + sc.response : '')) + '">';
          html += '          <span class="cmd-pill-key">' + escHtml(key) + '</span>';
          html += '          <span>' + escHtml(desc.slice(0, 38) + (desc.length > 38 ? '…' : '')) + '</span>';
          html += '        </button>';
        });
        html += '      </div>';
      }

      html += '    </div>';
      html += '  </details>';
    }
    html += '</section>';

    // 4 Segmented Sub-Tabs
    html += '<div class="tabs-bar" role="tablist" aria-label="แท็บการทำงานของ ' + escHtml(lab.code) + '">';
    html += '  <a href="#lab/' + lab.id + '/guide" role="tab" aria-selected="' + (activeTab === 'guide' ? 'true' : 'false') + '" class="tab-btn' + (activeTab === 'guide' ? ' is-active' : '') + '">1. คู่มือ</a>';
    html += '  <a href="#lab/' + lab.id + '/3d" role="tab" aria-selected="' + (activeTab === '3d' ? 'true' : 'false') + '" class="tab-btn' + (activeTab === '3d' ? ' is-active' : '') + '">2. ต่อวงจร 3D</a>';
    html += '  <a href="#lab/' + lab.id + '/code/0" role="tab" aria-selected="' + (activeTab === 'code' ? 'true' : 'false') + '" class="tab-btn' + (activeTab === 'code' ? ' is-active' : '') + '">3. โค้ด .ino <span class="tab-count">' + sketches.length + '</span></a>';
    html += '  <a href="#lab/' + lab.id + '/reports" role="tab" aria-selected="' + (activeTab === 'reports' ? 'true' : 'false') + '" class="tab-btn' + (activeTab === 'reports' ? ' is-active' : '') + '">4. ใบงาน <span class="tab-count">' + reports.length + '</span></a>';
    html += '</div>';

    // Tab 1: Reference Guide
    if (activeTab === 'guide') {
      if (bundle.referenceMarkdown) {
        const parsed = renderMarkdown(bundle.referenceMarkdown);
        html += '<div class="guide-layout">';
        html += '  <div class="stack">';

        // Exam Tips Callout on top if available
        if (Array.isArray(lab.examTips) && lab.examTips.length > 0) {
          html += '<section class="panel">';
          html += '  <div class="panel-header"><h2 class="panel-title">จุดออกสอบ &amp; เกร็ดสำคัญ (' + escHtml(lab.code) + ')</h2></div>';
          html += '  <div class="panel-body"><ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px;">';
          lab.examTips.forEach(function (tip) {
            html += '<li>' + escHtml(tip) + '</li>';
          });
          html += '  </ul></div>';
          html += '</section>';
        }

        html += '    <article class="md-body" id="md-article">' + parsed.html + '</article>';
        html += '  </div>';

        // Mini TOC (open on desktop > 1100px, collapsible on narrow split-screen so guide prose appears immediately)
        const tocOpen = window.innerWidth > 1100;
        html += '  <aside class="guide-toc" aria-label="สารบัญคู่มือ">';
        html += '    <details class="guide-toc-details"' + (tocOpen ? ' open' : '') + '>';
        html += '      <summary class="guide-toc-summary"><span>สารบัญด่วน (TOC · ' + parsed.toc.length + ')</span><span class="disclosure-chevron" aria-hidden="true">▾</span></summary>';
        if (parsed.toc.length > 0) {
          html += '      <ul class="toc-list">';
          parsed.toc.forEach(function (h) {
            html += '        <li><button type="button" class="toc-link' + (h.level === 3 ? ' toc-link--h3' : '') + '" data-scroll-to="' + escHtml(h.id) + '">' + escHtml(h.text) + '</button></li>';
          });
          html += '      </ul>';
        } else {
          html += '      <div style="font-size:12px;color:var(--ink-muted);">ไม่มีหัวข้อย่อย</div>';
        }
        html += '    </details>';
        html += '  </aside>';
        html += '</div>';
      } else {
        html += '<div class="empty-state">ยังไม่พบเนื้อหาคู่มือใน Bundle (<code>lab' + String(lab.id).padStart(2, '0') + '_bundle.js</code>): รัน <code>.\\scripts\\sync_kit.ps1</code> เพื่อสร้างไฟล์ Bundle</div>';
      }
    }

    // Tab 2: Live 3D Wiring Guide (Lazy-mounted iframe)
    if (activeTab === '3d') {
      const guidePath = (lab.paths && lab.paths.guide3d) || ('../DTM67-342_Lab' + lab.id + '_IoMT/Lab' + lab.id + '_3D_Wiring_Guide.html');
      const has3D = bundle.has3DGuide !== false;
      if (!has3D) {
        html += '<div class="empty-state">ยังไม่พบไฟล์สื่อต่อวงจร 3D ที่ <code>' + escHtml(guidePath) + '</code></div>';
      } else {
        html += '<div class="guide3d-shell' + (appState.expanded3D ? ' is-expanded' : '') + '" id="guide3d-shell">';
        html += '  <div class="guide3d-toolbar">';
        html += '    <div class="lab-meta-row">';
        html += '      <span class="badge badge--safe">3D Offline Live</span>';
        html += '      <span class="mono" style="font-size:12px;color:var(--ink-muted);">' + escHtml(guidePath) + '</span>';
        html += '    </div>';
        html += '    <div class="lab-meta-row">';
        html += '      <button type="button" id="btn-toggle-3d-expand" class="btn btn--primary btn--xs">' + (appState.expanded3D ? 'ย่อกลับหน้าปกติ (Esc)' : 'ขยายเต็มจอ (Fullscreen)') + '</button>';
        html += '      <button type="button" id="btn-reload-3d" class="btn btn--subtle btn--xs">รีโหลด 3D</button>';
        html += '      <a href="' + escHtml(guidePath) + '" target="_blank" rel="noopener" class="btn btn--subtle btn--xs">เปิดแท็บแยก ↗</a>';
        html += '    </div>';
        html += '  </div>';
        html += '  <iframe id="guide3d-iframe" class="guide3d-frame" src="' + escHtml(guidePath) + '" title="สื่อต่อวงจร 3D ' + escHtml(lab.code) + '"></iframe>';
        html += '</div>';
      }
    }

    // Tab 3: All .ino Sketches
    if (activeTab === 'code') {
      if (sketches.length === 0) {
        html += '<div class="empty-state">ยังไม่พบไฟล์โค้ด <code>.ino</code> ใน Bundle ของ ' + escHtml(lab.code) + '</div>';
      } else {
        const sIdx = Math.max(0, Math.min(sketches.length - 1, Number(sketchIdx) || 0));
        const activeSketch = sketches[sIdx];
        html += '<div class="sketch-tabs">';
        sketches.forEach(function (sk, idx) {
          html += '<a href="#lab/' + lab.id + '/code/' + idx + '" class="sketch-pill' + (idx === sIdx ? ' is-active' : '') + '">' + escHtml(sk.name) + '</a>';
        });
        html += '</div>';
        html += renderCodeBlock(activeSketch.code || '', {
          lang: 'cpp',
          title: activeSketch.name,
          sub: activeSketch.relPath || '',
          copyLabel: 'คัดลอกโค้ดทั้งไฟล์ (1-Click Copy)'
        });
      }
    }

    // Tab 4: Reports (PDF & DOCX)
    if (activeTab === 'reports') {
      if (reports.length === 0) {
        html += '<div class="empty-state">ยังไม่พบไฟล์ใบงาน/รายงาน (PDF หรือ DOCX) ในโฟลเดอร์ของ ' + escHtml(lab.code) + '</div>';
      } else {
        const pdfs = reports.filter(function (r) { return String(r.ext || '').toLowerCase().replace('.', '') === 'pdf'; });
        const others = reports.filter(function (r) { return String(r.ext || '').toLowerCase().replace('.', '') !== 'pdf'; });

        html += '<div class="stack">';
        html += '<section class="panel">';
        html += '  <div class="panel-header"><h2 class="panel-title">ไฟล์ใบงาน &amp; รายงานทั้งหมด (' + reports.length + ' ไฟล์)</h2></div>';
        html += '  <div class="panel-body">';
        html += '    <div class="table-wrap"><table class="data-table"><thead><tr><th>ชื่อไฟล์</th><th>ชนิด</th><th>การทำงาน</th></tr></thead><tbody>';
        reports.forEach(function (rep) {
          const ext = String(rep.ext || '').toUpperCase().replace('.', '');
          html += '<tr>';
          html += '  <td class="mono">' + escHtml(rep.name) + '</td>';
          html += '  <td><span class="badge ' + (ext === 'PDF' ? 'badge--danger' : 'badge--primary') + ' mono">' + escHtml(ext || 'FILE') + '</span></td>';
          html += '  <td><a href="' + escHtml(rep.relPath) + '" target="_blank" rel="noopener" class="btn btn--subtle btn--xs">เปิดไฟล์ ↗</a></td>';
          html += '</tr>';
        });
        html += '    </tbody></table></div>';
        if (others.length > 0) {
          html += '    <p style="margin:8px 0 0;font-size:12px;color:var(--ink-muted);">หมายเหตุ: ไฟล์ DOCX จะเปิดหรือดาวน์โหลดเข้า Microsoft Word โดยตรงเมื่อคลิก "เปิดไฟล์"</p>';
        }
        html += '  </div>';
        html += '</section>';

        if (pdfs.length > 0) {
          const pIdx = Math.max(0, Math.min(pdfs.length - 1, appState.pdfIdx || 0));
          const curPdf = pdfs[pIdx];
          html += '<section class="panel">';
          html += '  <div class="panel-header">';
          html += '    <h2 class="panel-title">พรีวิว PDF: ' + escHtml(curPdf.name) + '</h2>';
          html += '    <div class="lab-meta-row">';
          if (pdfs.length > 1) {
            pdfs.forEach(function (pf, idx) {
              html += '<button type="button" class="btn btn--xs ' + (idx === pIdx ? 'btn--primary' : 'btn--subtle') + '" data-pdf-idx="' + idx + '">' + escHtml(pf.name) + '</button>';
            });
          }
          html += '      <a href="' + escHtml(curPdf.relPath) + '" target="_blank" rel="noopener" class="btn btn--subtle btn--xs">เปิด PDF เต็มหน้า ↗</a>';
          html += '    </div>';
          html += '  </div>';
          html += '  <div class="panel-body" style="padding:10px;">';
          html += '    <iframe class="pdf-frame" src="' + escHtml(curPdf.relPath) + '" title="' + escHtml(curPdf.name) + '"></iframe>';
          html += '  </div>';
          html += '</section>';
        }
        html += '</div>';
      }
    }

    return html;
  }

  /* ===========================
     Global Instant Search (/)
     =========================== */

  let searchIndex = [];
  let searchState = { open: false, cat: 'all', query: '', focusIdx: 0, results: [] };

  function buildSearchIndex() {
    const idx = [];
    const labs = getLabsOrdered();

    labs.forEach(function (lab) {
      if (lab.status === 'planned') return;
      idx.push({
        cat: 'lab',
        badge: lab.code,
        title: lab.title,
        text: [lab.summary, (lab.examTips || []).join(' '), (lab.pinsUsed || []).map(function (p) { return typeof p === 'string' ? p : (p.pin + ' ' + p.role + ' ' + p.device); }).join(' ')].join(' '),
        route: '#lab/' + lab.id + '/guide'
      });

      const bundle = getBundle(lab.id);
      if (bundle && bundle.referenceMarkdown) {
        // Index sections by ## headings
        const sections = bundle.referenceMarkdown.split(/\n(?=##\s+)/);
        sections.forEach(function (sec) {
          const firstLine = (sec.split('\n')[0] || '').replace(/^#+\s*/, '').trim();
          if (!firstLine) return;
          idx.push({
            cat: 'lab',
            badge: lab.code + ' คู่มือ',
            title: firstLine,
            text: sec.slice(0, 1800),
            route: '#lab/' + lab.id + '/guide',
            headingSlug: slugify(firstLine)
          });
        });
      }

      if (bundle && Array.isArray(bundle.sketches)) {
        bundle.sketches.forEach(function (sk, sIdx) {
          idx.push({
            cat: 'sketch',
            badge: lab.code + ' .ino',
            title: sk.name,
            text: sk.code || '',
            route: '#lab/' + lab.id + '/code/' + sIdx
          });
        });
      }

      (lab.serialCommands || []).forEach(function (sc) {
        idx.push({
          cat: 'formula',
          badge: lab.code + ' Serial',
          title: 'คำสั่ง Serial "' + (sc.cmd || sc.key || '') + '": ' + (sc.desc || sc.description || ''),
          text: (sc.cmd || '') + ' ' + (sc.desc || '') + ' ' + (sc.response || ''),
          route: '#lab/' + lab.id + '/guide'
        });
      });

      (lab.formulas || []).forEach(function (f) {
        idx.push({
          cat: 'formula',
          badge: lab.code + ' สูตร',
          title: f.title || f.name || '',
          text: (f.formula || f.expr || '') + ' ' + (f.note || ''),
          route: '#formulas'
        });
      });

      (lab.troubleshooting || []).forEach(function (t) {
        idx.push({
          cat: 'troubleshoot',
          badge: lab.code + ' แก้ปัญหา',
          title: t.symptom || t.issue || '',
          text: (t.cause || '') + ' ' + (t.fix || t.solution || ''),
          route: '#troubleshoot'
        });
      });
    });

    // Pinout pins & devices
    if (KIT.pinout) {
      (KIT.pinout.pins || []).forEach(function (p) {
        idx.push({
          cat: 'pin',
          badge: 'Pin ' + p.label,
          title: p.label + ' (' + p.gpio + '): ' + (p.defaultRole || ''),
          text: (p.notes || '') + ' ' + (p.maxVoltage || ''),
          route: '#pinout',
          pinLabel: p.label
        });
      });
      (KIT.pinout.devices || []).forEach(function (d) {
        idx.push({
          cat: 'pin',
          badge: 'อุปกรณ์',
          title: d.name,
          text: (d.notes || '') + ' ' + (d.breadboardHint || '') + ' ' + (d.i2cAddr || '') + ' ' + (d.defineLines || []).join(' '),
          route: '#pinout'
        });
      });
    }

    // Toolbox recipes
    if (KIT.toolbox && Array.isArray(KIT.toolbox.recipes)) {
      KIT.toolbox.recipes.forEach(function (r) {
        idx.push({
          cat: 'recipe',
          badge: 'Modular ' + r.id,
          title: r.title,
          text: (r.whenToUse || '') + ' ' + (r.gotcha || '') + ' ' + (r.code || '').slice(0, 2000),
          route: '#toolbox',
          recipeId: r.id
        });
      });
    }

    // Component Catalog items
    if (KIT.catalog && Array.isArray(KIT.catalog.items)) {
      KIT.catalog.items.forEach(function (it) {
        idx.push({
          cat: 'catalog',
          badge: 'อุปกรณ์ #' + String(it.order).padStart(2, '0'),
          title: it.name + ' (' + it.thaiName + ')',
          text: [it.model, it.voltage, it.trayLocation, it.whatIsIt, (it.whatItDoes || []).join(' '), (it.precautions || []).join(' ')].join(' '),
          route: '#catalog',
          catalogItemId: it.id
        });
      });
    }

    searchIndex = idx;
  }

  function highlightMatch(text, query) {
    if (!query) return escHtml(text);
    const safeQ = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('(' + safeQ + ')', 'ig');
    return escHtml(text).replace(re, '<mark>$1</mark>');
  }

  function extractSnippet(text, query) {
    const clean = String(text || '')
      .replace(/^#+\s+/gm, '')
      .replace(/\|?[\s:-]*-{3,}[\s:-]*\|/g, ' ')
      .replace(/[*`>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!query) return clean.slice(0, 120);
    const pos = clean.toLowerCase().indexOf(query.toLowerCase());
    if (pos === -1) return clean.slice(0, 120);
    const start = Math.max(0, pos - 40);
    const end = Math.min(clean.length, pos + query.length + 75);
    return (start > 0 ? '…' : '') + clean.slice(start, end) + (end < clean.length ? '…' : '');
  }

  function runSearch() {
    const q = searchState.query.trim().toLowerCase();
    const cat = searchState.cat;
    const scored = [];

    for (let i = 0; i < searchIndex.length; i++) {
      const item = searchIndex[i];
      if (cat !== 'all' && item.cat !== cat) continue;
      if (!q) {
        if (scored.length < 18) scored.push({ item: item, score: 1 });
        continue;
      }
      const titleLow = item.title.toLowerCase();
      const badgeLow = item.badge.toLowerCase();
      const textLow = item.text.toLowerCase();
      let score = 0;
      if (titleLow.indexOf(q) !== -1) score += 10;
      if (badgeLow.indexOf(q) !== -1) score += 6;
      if (textLow.indexOf(q) !== -1) score += 3;
      if (score > 0) scored.push({ item: item, score: score });
    }

    scored.sort(function (a, b) { return b.score - a.score; });
    searchState.results = scored.slice(0, 30).map(function (s) { return s.item; });
    searchState.focusIdx = 0;
    renderSearchResults();
  }

  function renderSearchResults() {
    const container = document.getElementById('search-results');
    if (!container) return;
    const q = searchState.query.trim();
    if (searchState.results.length === 0) {
      container.innerHTML = '<div style="padding:20px;text-align:center;color:var(--ink-muted);">ไม่พบผลลัพธ์สำหรับ "' + escHtml(q) + '"</div>';
      return;
    }
    container.innerHTML = searchState.results.map(function (item, idx) {
      const snippet = extractSnippet(item.text, q);
      return (
        '<div class="search-item' + (idx === searchState.focusIdx ? ' is-focused' : '') + '" data-search-idx="' + idx + '" role="option">' +
          '<div class="search-item-top">' +
            '<span class="search-item-title">' + highlightMatch(item.title, q) + '</span>' +
            '<span class="badge badge--primary mono">' + escHtml(item.badge) + '</span>' +
          '</div>' +
          '<div class="search-item-snippet">' + highlightMatch(snippet, q) + '</div>' +
        '</div>'
      );
    }).join('');
  }

  function openSearchModal() {
    const modal = document.getElementById('search-modal');
    const input = document.getElementById('search-input');
    if (!modal || !input) return;
    searchState.open = true;
    modal.hidden = false;
    input.value = searchState.query;
    runSearch();
    window.setTimeout(function () { input.focus(); input.select(); }, 10);
  }

  function closeSearchModal() {
    const modal = document.getElementById('search-modal');
    if (!modal) return;
    searchState.open = false;
    modal.hidden = true;
  }

  function selectSearchResult(idx) {
    const item = searchState.results[idx];
    if (!item) return;
    closeSearchModal();
    if (item.pinLabel) appState.pinout.inspectedPin = item.pinLabel;
    window.location.hash = item.route;
    handleHashChange();

    if (item.headingSlug) {
      window.setTimeout(function () {
        const el = document.getElementById(item.headingSlug);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
    if (item.recipeId) {
      window.setTimeout(function () {
        const el = document.getElementById('recipe-' + item.recipeId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
    if (item.catalogItemId) {
      appState.catalogCategory = 'all';
      appState.catalogQuery = '';
      appState.catalogOnlyUnverified = false;
      renderCurrentView();
      window.setTimeout(function () {
        const el = document.getElementById('cat-item-' + item.catalogItemId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('is-flash-highlight');
          window.setTimeout(function () { el.classList.remove('is-flash-highlight'); }, 1800);
        }
      }, 60);
    }
  }

  /* ===========================
     Sidebar, Routing & Event Wiring
     =========================== */

  function syncActive3DIframeTheme() {
    const iframe = document.getElementById('guide3d-iframe');
    if (iframe && window.IOMT_THEME && typeof window.IOMT_THEME.syncIframe === 'function') {
      window.IOMT_THEME.syncIframe(iframe);
    }
  }

  function renderSidebar() {
    const labs = getLabsOrdered();
    const activeLabs = labs.filter(function (l) { return l.status !== 'planned'; });
    const plannedLabs = labs.filter(function (l) { return l.status === 'planned'; });

    // Offline Audit Badge
    const offline = normalizeOfflineAudit();
    const badge = document.getElementById('offline-badge');
    const badgeText = document.getElementById('offline-badge-text');
    if (badge && badgeText) {
      badge.className = 'status-pill ' + (offline.passed ? 'status-pill--safe' : 'status-pill--danger');
      badgeText.textContent = offline.passed
        ? 'Offline 100%'
        : ('Offline Alert: ' + offline.issueCount);
    }

    // Sync date
    const m = getManifest();
    const syncEl = document.getElementById('sidebar-sync-date');
    if (syncEl && m.syncedAt) {
      syncEl.textContent = String(m.syncedAt).split(' ')[0];
    }

    function renderLabNavItem(lab) {
      const planned = lab.status === 'planned';
      return (
        '<li>' +
          '<a href="#lab/' + lab.id + '/guide" class="nav-item' + (planned ? ' is-planned' : '') + '" data-route="lab-' + lab.id + '">' +
            '<span class="nav-lab-num">L' + lab.id + '</span>' +
            '<span class="nav-label">' + escHtml(sanitizeUiText(lab.shortTitle || lab.title)) + '</span>' +
          '</a>' +
        '</li>'
      );
    }

    // Active Labs (Lab 1-5)
    const listEl = document.getElementById('nav-labs-list');
    if (listEl) {
      listEl.innerHTML = activeLabs.map(renderLabNavItem).join('');
    }

    // Planned Labs (Lab 6-10) in collapsible <details>
    const plannedDetails = document.getElementById('nav-labs-planned-details');
    const plannedListEl = document.getElementById('nav-labs-planned-list');
    if (plannedDetails && plannedListEl) {
      if (plannedLabs.length === 0) {
        plannedDetails.hidden = true;
      } else {
        plannedDetails.hidden = false;
        plannedListEl.innerHTML = plannedLabs.map(renderLabNavItem).join('');
      }
    }
  }

  function updateActiveNavAndBreadcrumb() {
    const activeKey = appState.route === 'lab' ? ('lab-' + appState.labId) : appState.route;
    document.querySelectorAll('.sidebar .nav-item[data-route]').forEach(function (el) {
      const isMatch = el.getAttribute('data-route') === activeKey;
      el.classList.toggle('is-active', isMatch);
      if (isMatch) {
        const parentDetails = el.closest('details');
        if (parentDetails) parentDetails.open = true;
      }
    });

    const bc = document.getElementById('topbar-breadcrumb');
    if (!bc) return;
    const labels = {
      dashboard: 'ภาพรวม',
      pinout: 'ตัวเช็กขาชน · NodeMCU ESP8266',
      catalog: 'คู่มืออุปกรณ์ 34 รายการ',
      toolbox: 'คลังโค้ด Modular',
      troubleshoot: 'แก้ปัญหา 30 วิ',
      formulas: 'สูตร & ตัวต้านทาน'
    };
    if (appState.route === 'lab') {
      const lab = getLabsOrdered().find(function (l) { return l.id === appState.labId; });
      const tabNames = { guide: 'คู่มือ', '3d': 'ต่อวงจร 3D', code: 'โค้ด .ino', reports: 'ใบงาน' };
      bc.textContent = (lab ? (lab.code + ': ' + sanitizeUiText(lab.shortTitle || lab.title)) : ('Lab ' + appState.labId)) + ' · ' + (tabNames[appState.labTab] || '');
    } else {
      bc.textContent = labels[appState.route] || 'DTM67-342 IoMT Kit';
    }
  }

  let lastViewSignature = '';

  function renderCurrentView() {
    copyRegistry = {};
    const main = document.getElementById('main-view');
    if (!main) return;

    const sig = appState.route + ':' + appState.labId + ':' + appState.labTab;
    const isRouteSwitch = sig !== lastViewSignature;
    lastViewSignature = sig;

    let html = '';
    if (appState.route === 'dashboard') html = renderDashboardView();
    else if (appState.route === 'pinout') html = renderPinoutView();
    else if (appState.route === 'catalog') html = renderCatalogView();
    else if (appState.route === 'toolbox') html = renderToolboxView();
    else if (appState.route === 'troubleshoot') html = renderTroubleshootView();
    else if (appState.route === 'formulas') html = renderFormulasView();
    else if (appState.route === 'lab') html = renderLabWorkspaceView(appState.labId, appState.labTab, appState.sketchIdx);
    else html = renderDashboardView();

    main.innerHTML = html;
    updateActiveNavAndBreadcrumb();

    // Sync theme into 3D Wiring Guide iframe on load
    const iframe3d = document.getElementById('guide3d-iframe');
    if (iframe3d) {
      iframe3d.addEventListener('load', function () {
        syncActive3DIframeTheme();
      });
      syncActive3DIframeTheme();
    }

    if (isRouteSwitch) {
      main.classList.remove('is-transitioning');
      void main.offsetWidth;
      main.classList.add('is-transitioning');
    }
  }

  function parseHash() {
    const raw = (window.location.hash || '#dashboard').replace(/^#/, '');
    const parts = raw.split('/').filter(Boolean);
    const head = parts[0] || 'dashboard';

    if (head === 'lab') {
      appState.route = 'lab';
      appState.labId = Math.max(1, Math.min(10, Number(parts[1]) || 1));
      appState.labTab = parts[2] || 'guide';
      appState.sketchIdx = Number(parts[3]) || 0;
      appState.expanded3D = false;
    } else if (['dashboard', 'pinout', 'catalog', 'toolbox', 'troubleshoot', 'formulas'].indexOf(head) !== -1) {
      appState.route = head;
      appState.expanded3D = false;
    } else {
      appState.route = 'dashboard';
    }
  }

  function handleHashChange() {
    closeCatalogModal();
    parseHash();
    renderCurrentView();
    window.scrollTo(0, 0);
    // Auto-close sidebar overlay on narrow screens
    if (window.innerWidth <= 860) {
      setSidebarCollapsed(true);
    }
  }

  function setSidebarCollapsed(collapsed) {
    const shell = document.getElementById('app-shell');
    if (!shell) return;
    const isCol = Boolean(collapsed);
    const isMobile = window.innerWidth <= 860;
    shell.classList.toggle('sidebar-collapsed', isCol);
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
      sidebar.setAttribute('aria-hidden', (isCol && isMobile) ? 'true' : 'false');
    }
    const btnToggle = document.getElementById('btn-sidebar-toggle');
    if (btnToggle) btnToggle.setAttribute('aria-expanded', isCol ? 'false' : 'true');
    if (!isMobile) {
      safeStorageSet('iomt_sidebar_collapsed', isCol ? '1' : '0');
    }
  }

  function toggleSidebar() {
    const shell = document.getElementById('app-shell');
    if (!shell) return;
    setSidebarCollapsed(!shell.classList.contains('sidebar-collapsed'));
  }

  function applyPinoutPreset(name) {
    appState.pinout.overrides = {};
    appState.pinout.lastRemapNotes = [];
    if (name === 'lab5_plus_btn') {
      appState.pinout.selectedDeviceIds = ['dht11', 'button_isr', 'led_red', 'led_green', 'buzzer', 'oled_i2c'];
      appState.pinout.inspectedPin = 'D5';
    } else if (name === 'analog_i2c') {
      appState.pinout.selectedDeviceIds = ['ldr_adc', 'pot_vr5k', 'oled_i2c', 'lcd_i2c'];
      appState.pinout.inspectedPin = 'A0';
    } else if (name === 'lab5_full') {
      appState.pinout.selectedDeviceIds = ['dht11', 'oled_i2c', 'led_red', 'led_green', 'buzzer'];
      appState.pinout.inspectedPin = 'D5';
    } else if (name === 'exam_combo') {
      appState.pinout.selectedDeviceIds = ['dht11', 'button_isr', 'ldr_adc', 'oled_i2c', 'led_red', 'led_green', 'buzzer'];
      appState.pinout.inspectedPin = 'D5';
    } else if (name === 'clear') {
      appState.pinout.selectedDeviceIds = [];
    }
    renderCurrentView();
  }

  function updateLiveCalculatorOutputs() {
    const c = appState.calc;
    const adc = Math.max(0, Math.min(1023, Number(c.adc) || 0));
    const vref = Number(c.vref) || 3.2;
    const adcDark = Number(c.adcDark);
    const adcBright = Number(c.adcBright);
    const vA0 = (adc * vref) / 1023.0;
    const span = (adcBright - adcDark) || 1;
    const pct = Math.max(0, Math.min(100, ((adc - adcDark) / span) * 100));
    const bar8 = Math.round((pct / 100) * 8);

    const elVa0 = document.getElementById('out-va0');
    const elPct = document.getElementById('out-pct');
    const elBarNum = document.getElementById('out-bar-num');
    const elBarViz = document.getElementById('out-bar-viz');
    if (elVa0) elVa0.textContent = vA0.toFixed(3) + ' V';
    if (elPct) elPct.textContent = pct.toFixed(1) + ' %';
    if (elBarNum) elBarNum.textContent = bar8 + ' / 8';
    if (elBarViz) {
      elBarViz.innerHTML = [1,2,3,4,5,6,7,8].map(function (b) {
        return '<span class="lcd-bar-cell' + (b <= bar8 ? ' is-on' : '') + '"></span>';
      }).join('');
    }

    const divVin = Number(c.divVin) || 0;
    const divR1 = Math.max(1, Number(c.divR1) || 1);
    const divR2 = Math.max(1, Number(c.divR2) || 1);
    const divVout = divVin * (divR2 / (divR1 + divR2));
    const divI = (divVin / (divR1 + divR2)) * 1000;
    const divAdc = Math.min(1023, Math.round((divVout / 3.2) * 1023));
    const divSafe = divVout <= 3.20;

    const elDivV = document.getElementById('out-div-vout');
    const elDivI = document.getElementById('out-div-i');
    const elDivS = document.getElementById('out-div-status');
    if (elDivV) {
      elDivV.textContent = divVout.toFixed(3) + ' V';
      elDivV.style.color = divSafe ? 'var(--safe)' : 'var(--danger)';
    }
    if (elDivI) elDivI.textContent = divI.toFixed(2) + ' mA';
    if (elDivS) {
      elDivS.textContent = divSafe ? ('SAFE (≤ 3.20V) · ADC ≈ ' + divAdc) : 'DANGER! เกิน 3.20V';
      elDivS.style.color = divSafe ? 'var(--safe)' : 'var(--danger)';
    }

    const ledVsup = Number(c.ledVsup) || 3.3;
    const ledVf = Number(c.ledVf) || 2.0;
    const ledR = Math.max(1, Number(c.ledR) || 330);
    const ledI = Math.max(0, ((ledVsup - ledVf) / ledR) * 1000);
    const ledSafe = ledI <= 12.0;
    const elLedI = document.getElementById('out-led-i');
    if (elLedI) {
      elLedI.textContent = ledI.toFixed(2) + ' mA ' + (ledSafe ? '(SAFE)' : '(เกิน 12mA!)');
      elLedI.style.color = ledSafe ? 'var(--safe)' : 'var(--danger)';
    }
  }

  function bindGlobalEvents() {
    // Sidebar toggles
    const btnToggle = document.getElementById('btn-sidebar-toggle');
    const btnClose = document.getElementById('btn-sidebar-close');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (btnToggle) {
      btnToggle.addEventListener('click', function (e) {
        e.preventDefault();
        toggleSidebar();
      });
    }
    if (btnClose) {
      btnClose.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        setSidebarCollapsed(true);
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', function (e) {
        e.preventDefault();
        setSidebarCollapsed(true);
      });
    }
    // Auto-collapse drawer when resizing across mobile breakpoint
    let wasMobile = window.innerWidth <= 860;
    window.addEventListener('resize', function () {
      const nowMobile = window.innerWidth <= 860;
      if (nowMobile && !wasMobile) {
        setSidebarCollapsed(true);
      } else if (!nowMobile && wasMobile) {
        const savedCol = safeStorageGet('iomt_sidebar_collapsed', null);
        setSidebarCollapsed(savedCol === '1');
      }
      wasMobile = nowMobile;
    });

    // Search triggers
    const btnSearchSide = document.getElementById('btn-open-search');
    const btnSearchTop = document.getElementById('btn-topbar-search');
    const btnSearchClose = document.getElementById('btn-close-search');
    if (btnSearchSide) btnSearchSide.addEventListener('click', openSearchModal);
    if (btnSearchTop) btnSearchTop.addEventListener('click', openSearchModal);
    if (btnSearchClose) btnSearchClose.addEventListener('click', closeSearchModal);

    // Search modal interactions
    const modal = document.getElementById('search-modal');
    const searchInput = document.getElementById('search-input');
    const searchFilters = document.getElementById('search-filters');
    const searchResults = document.getElementById('search-results');

    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeSearchModal();
      });
    }
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        searchState.query = searchInput.value;
        runSearch();
      });
    }
    if (searchFilters) {
      searchFilters.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-cat]');
        if (!btn) return;
        searchState.cat = btn.getAttribute('data-cat');
        searchFilters.querySelectorAll('[data-cat]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        runSearch();
      });
    }
    if (searchResults) {
      searchResults.addEventListener('click', function (e) {
        const row = e.target.closest('[data-search-idx]');
        if (!row) return;
        selectSearchResult(Number(row.getAttribute('data-search-idx')));
      });
    }

    // Catalog Detail Modal backdrop & close button
    const catalogModal = document.getElementById('catalog-modal');
    if (catalogModal) {
      catalogModal.addEventListener('click', function (e) {
        if (e.target === catalogModal || e.target.closest('[data-cat-modal-close]')) {
          closeCatalogModal();
        }
      });
    }

    // Sync theme changes to embedded 3D guide iframe
    window.addEventListener('iomt-theme-change', syncActive3DIframeTheme);

    // Keyboard shortcuts: /, Ctrl+K, Esc, [, Search arrows/Enter
    document.addEventListener('keydown', function (e) {
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      const inInput = tag === 'input' || tag === 'textarea' || tag === 'select';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearchModal();
        return;
      }
      if (e.key === '/' && !inInput && !searchState.open) {
        e.preventDefault();
        openSearchModal();
        return;
      }
      if (e.key === '[' && !inInput && !searchState.open) {
        e.preventDefault();
        toggleSidebar();
        return;
      }
      if (e.key === 'Escape') {
        if (searchState.open) {
          e.preventDefault();
          closeSearchModal();
          return;
        }
        if (appState.catalogZoomId) {
          closeCatalogModal();
          return;
        }
        if (appState.expanded3D) {
          appState.expanded3D = false;
          const shell = document.getElementById('guide3d-shell');
          const btn = document.getElementById('btn-toggle-3d-expand');
          if (shell) shell.classList.remove('is-expanded');
          if (btn) btn.textContent = 'ขยายเต็มจอ (Fullscreen)';
          return;
        }
        const shellEl = document.getElementById('app-shell');
        if (window.innerWidth <= 860 && shellEl && !shellEl.classList.contains('sidebar-collapsed')) {
          e.preventDefault();
          setSidebarCollapsed(true);
          return;
        }
      }
      if (searchState.open) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (searchState.results.length > 0) {
            searchState.focusIdx = (searchState.focusIdx + 1) % searchState.results.length;
            renderSearchResults();
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (searchState.results.length > 0) {
            searchState.focusIdx = (searchState.focusIdx - 1 + searchState.results.length) % searchState.results.length;
            renderSearchResults();
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          selectSearchResult(searchState.focusIdx);
        }
      }
    });

    // Delegated clicks inside #main-view
    const main = document.getElementById('main-view');
    if (main) {
      main.addEventListener('click', function (e) {
        // Copy buttons (with inline checkmark confirmation)
        const copyBtn = e.target.closest('[data-copy-id]');
        if (copyBtn) {
          const cid = copyBtn.getAttribute('data-copy-id');
          if (copyRegistry[cid] !== undefined) {
            copyToClipboard(copyRegistry[cid], 'คัดลอกเรียบร้อยแล้ว!');
            if (copyBtn.classList.contains('code-copy-btn')) {
              const orig = copyBtn.getAttribute('data-orig-label') || copyBtn.textContent;
              copyBtn.setAttribute('data-orig-label', orig);
              copyBtn.textContent = 'คัดลอกแล้ว ✓';
              copyBtn.classList.add('is-copied');
              window.setTimeout(function () {
                copyBtn.classList.remove('is-copied');
                copyBtn.textContent = orig;
              }, 1400);
            }
          }
          return;
        }

        // TOC smooth jump
        const tocLink = e.target.closest('[data-scroll-to]');
        if (tocLink) {
          const targetId = tocLink.getAttribute('data-scroll-to');
          const targetEl = document.getElementById(targetId);
          if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }

        // 3D Expand toggle
        if (e.target.closest('#btn-toggle-3d-expand')) {
          appState.expanded3D = !appState.expanded3D;
          const shell = document.getElementById('guide3d-shell');
          const btn = document.getElementById('btn-toggle-3d-expand');
          if (shell) shell.classList.toggle('is-expanded', appState.expanded3D);
          if (btn) btn.textContent = appState.expanded3D ? 'ย่อกลับหน้าปกติ (Esc)' : 'ขยายเต็มจอ (Fullscreen)';
          return;
        }

        // 3D Reload
        if (e.target.closest('#btn-reload-3d')) {
          const frame = document.getElementById('guide3d-iframe');
          if (frame) frame.src = frame.getAttribute('src');
          return;
        }

        // PDF switcher
        const pdfBtn = e.target.closest('[data-pdf-idx]');
        if (pdfBtn) {
          appState.pdfIdx = Number(pdfBtn.getAttribute('data-pdf-idx')) || 0;
          renderCurrentView();
          return;
        }

        // Pinout presets
        const presetBtn = e.target.closest('[data-preset]');
        if (presetBtn) {
          applyPinoutPreset(presetBtn.getAttribute('data-preset'));
          return;
        }

        // Pinout auto-remap
        if (e.target.closest('#btn-auto-remap') || e.target.closest('[data-action="auto-remap"]')) {
          autoRemapSafePins();
          return;
        }

        // Pinout reset overrides
        if (e.target.closest('#btn-reset-overrides')) {
          appState.pinout.overrides = {};
          appState.pinout.lastRemapNotes = [];
          renderCurrentView();
          showToast('คืนค่าขา Default ของทุกอุปกรณ์แล้ว');
          return;
        }

        // Inspect pin
        const pinRow = e.target.closest('[data-inspect-pin]');
        if (pinRow) {
          appState.pinout.inspectedPin = pinRow.getAttribute('data-inspect-pin');
          renderCurrentView();
          return;
        }

        // Toolbox category filter
        const tbCat = e.target.closest('[data-tb-cat]');
        if (tbCat) {
          appState.toolboxCategory = tbCat.getAttribute('data-tb-cat');
          renderCurrentView();
          return;
        }

        // Troubleshoot lab filter
        const trLab = e.target.closest('[data-tr-lab]');
        if (trLab) {
          appState.troubleLab = trLab.getAttribute('data-tr-lab');
          renderCurrentView();
          return;
        }

        // Catalog category filter
        const catFilter = e.target.closest('[data-cat-filter]');
        if (catFilter) {
          appState.catalogCategory = catFilter.getAttribute('data-cat-filter');
          renderCurrentView();
          return;
        }

        // Catalog unverified toggle
        if (e.target.closest('[data-cat-unverified]')) {
          appState.catalogOnlyUnverified = !appState.catalogOnlyUnverified;
          renderCurrentView();
          return;
        }

        // Dashboard search hint button
        if (e.target.closest('#btn-dash-search')) {
          openSearchModal();
          return;
        }

        // Catalog detail modal open
        const catDetailBtn = e.target.closest('[data-cat-detail]');
        if (catDetailBtn) {
          openCatalogModal(catDetailBtn.getAttribute('data-cat-detail'));
          return;
        }
      });

      main.addEventListener('change', function (e) {
        // Dashboard checklist
        const chk = e.target.closest('[data-check-id]');
        if (chk) {
          const id = chk.getAttribute('data-check-id');
          appState.checklist[id] = chk.checked;
          safeStorageSet('iomt_exam_checklist', JSON.stringify(appState.checklist));
          const lbl = chk.closest('.checklist-item');
          if (lbl) lbl.classList.toggle('is-checked', chk.checked);
          const countEl = document.getElementById('dash-check-count');
          if (countEl) {
            const allBoxes = main.querySelectorAll('[data-check-id]');
            let done = 0;
            allBoxes.forEach(function (b) { if (b.checked) done++; });
            countEl.textContent = done + '/' + allBoxes.length;
          }
          return;
        }

        // Pinout device toggle
        const devChk = e.target.closest('[data-dev-toggle]');
        if (devChk) {
          const did = devChk.getAttribute('data-dev-toggle');
          const list = appState.pinout.selectedDeviceIds;
          const pos = list.indexOf(did);
          if (devChk.checked && pos === -1) list.push(did);
          else if (!devChk.checked && pos !== -1) list.splice(pos, 1);
          appState.pinout.lastRemapNotes = [];
          renderCurrentView();
          return;
        }

        // Pinout manual override select
        const sel = e.target.closest('[data-pin-override]');
        if (sel) {
          const key = sel.getAttribute('data-pin-override');
          appState.pinout.overrides[key] = sel.value;
          appState.pinout.lastRemapNotes = [];
          renderCurrentView();
          return;
        }
      });

      main.addEventListener('input', function (e) {
        // Live calculators (update outputs without re-rendering full DOM so focus stays smooth!)
        const calcInput = e.target.closest('[data-calc]');
        if (calcInput) {
          const field = calcInput.getAttribute('data-calc');
          appState.calc[field] = calcInput.value;
          updateLiveCalculatorOutputs();
          return;
        }

        // Toolbox search
        if (e.target && e.target.id === 'tb-search-input') {
          appState.toolboxQuery = e.target.value;
          const caret = e.target.selectionStart;
          renderCurrentView();
          const newInp = document.getElementById('tb-search-input');
          if (newInp) { newInp.focus(); newInp.setSelectionRange(caret, caret); }
          return;
        }

        // Troubleshoot search
        if (e.target && e.target.id === 'tr-search-input') {
          appState.troubleQuery = e.target.value;
          const caret = e.target.selectionStart;
          renderCurrentView();
          const newInp = document.getElementById('tr-search-input');
          if (newInp) { newInp.focus(); newInp.setSelectionRange(caret, caret); }
          return;
        }

        // Catalog search
        if (e.target && e.target.id === 'cat-search-input') {
          appState.catalogQuery = e.target.value;
          const caret = e.target.selectionStart;
          renderCurrentView();
          const newInp = document.getElementById('cat-search-input');
          if (newInp) { newInp.focus(); newInp.setSelectionRange(caret, caret); }
          return;
        }
      });

      // Keyboard activation on role="button" pin rows
      main.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const pinRow = e.target.closest('[data-inspect-pin]');
        if (pinRow) {
          e.preventDefault();
          appState.pinout.inspectedPin = pinRow.getAttribute('data-inspect-pin');
          renderCurrentView();
          const refreshed = main.querySelector('[data-inspect-pin="' + CSS.escape(appState.pinout.inspectedPin) + '"]');
          if (refreshed) refreshed.focus();
        }
      });
    }

    window.addEventListener('hashchange', handleHashChange);
  }

  /* ===========================
     Bootstrap
     =========================== */

  function init() {
    // Restore sidebar collapsed state (or start collapsed on narrow screens)
    const savedCol = safeStorageGet('iomt_sidebar_collapsed', null);
    if (window.innerWidth <= 860 || savedCol === '1') {
      setSidebarCollapsed(true);
    }

    renderSidebar();
    buildSearchIndex();
    bindGlobalEvents();
    parseHash();
    renderCurrentView();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
