/* ──────────────────────────────────────────────────────────────
   Edit mode. Press Cmd/Ctrl+E on any page.
   Click text to retype it. Alt+click a link to change where it goes.
   "Download" gives you back the whole page as a file — drop that
   file over the old one in GitHub and the site updates.
   Nothing is saved automatically. No server, no account.
   ────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  var SEL = 'h1,h2,h3,p,li,a,b,i,span,figcaption';
  var on = false, bar = null, dirty = 0;
  var FILE = (location.pathname.split('/').pop() || 'index.html');
  if (!/\.html?$/.test(FILE)) FILE = 'index.html';

  function fields() {
    return Array.prototype.filter.call(document.body.querySelectorAll(SEL), function (el) {
      return el.id !== 'ed-bar' && !el.closest('#ed-bar') && !el.querySelector(SEL);
    });
  }
  function count() {
    bar.querySelector('.ed-n').textContent = dirty === 0 ? 'no changes yet'
      : dirty + ' edit' + (dirty === 1 ? '' : 's');
  }
  function onInput(e) { e.currentTarget.classList.add('ed-dirty'); dirty++; count(); }
  function onPaste(e) {
    e.preventDefault();
    var t = (e.clipboardData || window.clipboardData).getData('text');
    document.execCommand('insertText', false, t.replace(/\s*\n\s*/g, ' '));
  }
  function onClick(e) {
    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a || a.hasAttribute('download')) return;   /* let Download through */
    if (!e.altKey) { e.preventDefault(); return; }   /* don't navigate while editing */
    e.preventDefault();
    var next = window.prompt('Link target for "' + a.textContent.trim() + '"', a.getAttribute('href') || '');
    if (next === null) return;
    a.setAttribute('href', next.trim()); dirty++; count();
  }
  function enable(yes) {
    fields().forEach(function (el) {
      if (yes) {
        el.setAttribute('data-ed', ''); el.setAttribute('contenteditable', 'true');
        el.addEventListener('input', onInput); el.addEventListener('paste', onPaste);
      } else {
        el.removeAttribute('data-ed'); el.removeAttribute('contenteditable');
        el.removeEventListener('input', onInput); el.removeEventListener('paste', onPaste);
      }
    });
    document.body[(yes ? 'add' : 'remove') + 'EventListener']('click', onClick, true);
  }
  function serialise() {
    var c = document.documentElement.cloneNode(true);
    var b = c.querySelector('#ed-bar'); if (b) b.remove();
    Array.prototype.forEach.call(c.querySelectorAll('[data-ed]'), function (el) {
      el.removeAttribute('data-ed'); el.removeAttribute('contenteditable');
      el.classList.remove('ed-dirty');
      if (el.getAttribute('class') === '') el.removeAttribute('class');
    });
    c.querySelector('body').classList.remove('ed-on');
    if (c.querySelector('body').getAttribute('class') === '') c.querySelector('body').removeAttribute('class');
    return '<!DOCTYPE html>\n' + c.outerHTML + '\n';
  }
  function clean() {
    dirty = 0;
    Array.prototype.forEach.call(document.querySelectorAll('.ed-dirty'), function (el) {
      el.classList.remove('ed-dirty');
    });
    count();
  }
  function flash(m) { bar.querySelector('.ed-n').textContent = m; setTimeout(count, 2600); }
  function copy() {
    var out = serialise();
    function fb() {
      var ta = document.createElement('textarea');
      ta.value = out; ta.style.cssText = 'position:fixed;top:-9999px';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (err) {}
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(out).then(function () {
        clean(); flash('copied - ' + Math.round(out.length / 1024) + ' kB of HTML');
      }, function () { fb(); clean(); flash('copied'); });
    } else { fb(); clean(); flash('copied'); }
  }
  function download() {
    var out = serialise();
    var url = URL.createObjectURL(new Blob([out], { type: 'text/html' }));
    var a = document.createElement('a');
    a.href = url; a.download = FILE;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    clean(); flash('downloaded ' + FILE + ' - upload it over the old one');
  }
  function toggle(yes) {
    if (yes === on) return;
    on = yes;
    document.body.classList.toggle('ed-on', on);
    if (on) {
      var n = fields().length;
      enable(true);
      bar = document.createElement('div');
      bar.id = 'ed-bar';
      bar.innerHTML = '<span class="ed-t">EDIT MODE</span><span class="ed-n"></span>' +
        '<span class="ed-h">click text to retype &middot; alt+click a link &middot; ' + n + ' fields &middot; ' + FILE + '</span>' +
        '<span class="ed-sp"></span><button class="ed-go" type="button">Copy HTML</button>' +
        '<button class="ed-dl" type="button">Download</button>' +
        '<button class="ed-off" type="button">Exit</button>';
      bar.querySelector('.ed-go').addEventListener('click', copy);
      bar.querySelector('.ed-dl').addEventListener('click', download);
      bar.querySelector('.ed-off').addEventListener('click', function () { toggle(false); });
      document.body.appendChild(bar);
      count();
    } else {
      enable(false);
      if (bar) { bar.remove(); bar = null; }
      dirty = 0;
    }
  }
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'e') {
      e.preventDefault(); toggle(!on);
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && on) { e.preventDefault(); copy(); }
    if (e.key === 'Escape' && on) { toggle(false); }
  });
  if (/(^|[?&])edit($|[=&])/.test(location.search)) { toggle(true); }
})();
