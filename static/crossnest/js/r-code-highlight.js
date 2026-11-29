/* CrossNest v2.6.3: ChatGPT-like R syntax highlighting with line numbers. */
(function () { 'use strict';
  const ids = ['mcCode', 'mcRPreview'];
  const nativeValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');

  const esc = (s) => s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  function findCommentStart(line) {
    let inSingle = false, inDouble = false, escaped = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (!inDouble && ch === "'") { inSingle = !inSingle; continue; }
      if (!inSingle && ch === '"') { inDouble = !inDouble; continue; }
      if (!inSingle && !inDouble && ch === '#') return i;
    }
    return -1;
  }

  function classifyOperator(op) {
    return '<span class="cn-r-operator">' + esc(op) + '</span>';
  }

  function classifyToken(token) {
    if (!token) return '';
    if (/^\s+$/.test(token)) return token;
    if (/^"(?:\\.|[^"\\])*"$/.test(token) || /^'(?:\\.|[^'\\])*'$/.test(token)) {
      return '<span class="cn-r-string">' + esc(token) + '</span>';
    }
    if (/^\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b$/.test(token)) {
      return '<span class="cn-r-number">' + esc(token) + '</span>';
    }
    if (/^(?:TRUE|FALSE|NULL|NA(?:_(?:real|integer|character|complex)_)?|NaN|Inf)$/.test(token)) {
      return '<span class="cn-r-constant">' + esc(token) + '</span>';
    }
    if (/^(?:if|else|for|while|repeat|function|in|next|break|return)$/.test(token)) {
      return '<span class="cn-r-keyword">' + esc(token) + '</span>';
    }
    if (/^[A-Za-z.][A-Za-z0-9._]*$/.test(token)) {
      return '<span class="cn-r-symbol">' + esc(token) + '</span>';
    }
    return esc(token);
  }

  function highlightCode(code) {
    const regex = /(\s+|:::+|::|<-|<<-|->>|->|<=|>=|==|!=|&&|\|\||\^|~|\$|@|=|\+|-|\*|\/|<|>|!|:|%[^%]*%|[(){}\[\],;]|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b|\b(?:TRUE|FALSE|NULL|NA(?:_(?:real|integer|character|complex)_)?|NaN|Inf)\b|\b(?:if|else|for|while|repeat|function|in|next|break|return)\b|\b[A-Za-z.][A-Za-z0-9._]*(?=\s*\()|\b[A-Za-z.][A-Za-z0-9._]*\b|.)/g;
    let html = '';
    for (const token of code.match(regex) || []) {
      if (/^(:::+|::|<-|<<-|->>|->|<=|>=|==|!=|&&|\|\||\^|~|\$|@|=|\+|-|\*|\/|<|>|!|:|%[^%]*%|[(){}\[\],;])$/.test(token)) {
        html += classifyOperator(token);
        continue;
      }
      html += classifyToken(token);
    }
    html = html.replace(/<span class="cn-r-symbol">([A-Za-z.][A-Za-z0-9._]*)<\/span>(\s*)(?=<span class="cn-r-operator">\(<\/span>)/g,
      '<span class="cn-r-function">$1</span>$2');
    return html;
  }

  function highlightLine(line) {
    const idx = findCommentStart(line);
    if (idx < 0) return highlightCode(line);
    const code = line.slice(0, idx);
    const comment = line.slice(idx);
    return highlightCode(code) + '<span class="cn-r-comment">' + esc(comment) + '</span>';
  }

  for (const id of ids) {
    const editor = document.getElementById(id);
    if (!editor || editor.tagName !== 'TEXTAREA' || editor.dataset.cnRHighlighted) continue;
    editor.dataset.cnRHighlighted = 'true';

    const wrapper = document.createElement('div');
    wrapper.className = 'cn-r-code-wrap';
    editor.parentNode.insertBefore(wrapper, editor);
    wrapper.appendChild(editor);

    const gutter = document.createElement('pre');
    gutter.className = 'cn-r-line-numbers';
    gutter.setAttribute('aria-hidden', 'true');
    wrapper.insertBefore(gutter, editor);

    const preview = document.createElement('pre');
    preview.className = 'cn-r-code-highlight';
    preview.setAttribute('aria-hidden', 'true');
    wrapper.insertBefore(preview, editor);

    editor.classList.add('cn-r-code-source');
    editor.setAttribute('wrap', 'off');

    const cs = window.getComputedStyle(editor);
    // Reserve the line-number gutter on BOTH layers. A page-specific textarea ID
    // may override the shared CSS padding, so enforce matching inline padding.
    const horizontalPadding = 'calc(3.4em + 4px)';
    editor.style.setProperty('padding-left', horizontalPadding, 'important');
    Object.assign(preview.style, {
      fontFamily: "\"Courier New\", Courier, monospace",
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      fontStyle: cs.fontStyle,
      lineHeight: cs.lineHeight,
      letterSpacing: cs.letterSpacing,
      padding: cs.padding,
      paddingLeft: horizontalPadding,
      tabSize: cs.tabSize || '4'
    });
    Object.assign(gutter.style, {
      fontFamily: "\"Courier New\", Courier, monospace",
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      fontStyle: cs.fontStyle,
      lineHeight: cs.lineHeight,
      letterSpacing: cs.letterSpacing,
      tabSize: cs.tabSize || '4',
      paddingTop: cs.paddingTop,
      paddingBottom: cs.paddingBottom
    });

    let oldText = null;
    const syncScroll = () => {
      preview.scrollTop = editor.scrollTop;
      preview.scrollLeft = editor.scrollLeft;
      gutter.scrollTop = editor.scrollTop;
    };

    const update = () => {
      const value = nativeValue.get.call(editor);
      if (value === oldText) { syncScroll(); return; }
      oldText = value;
      const lines = value.split('\n');
      preview.innerHTML = lines.map(highlightLine).join('\n');
      gutter.textContent = lines.map((_, i) => String(i + 1)).join('\n');
      syncScroll();
    };

    Object.defineProperty(editor, 'value', {
      configurable: true,
      enumerable: true,
      get() { return nativeValue.get.call(this); },
      set(value) { nativeValue.set.call(this, value); update(); }
    });
    editor.addEventListener('input', update);
    editor.addEventListener('scroll', syncScroll, { passive: true });
    update();
  }
})();
