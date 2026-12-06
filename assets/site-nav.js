(function () {
  'use strict';
  if (document.querySelector('.site-nav')) return;

  var I = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/><path d="M9 12h12"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 20V5"/><path d="M6 11l6-6 6 6"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
    bars: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>',
    article: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6-5.4-2.9-5.4 2.9 1-6L3.2 9.5l6.1-.9z"/></svg>',
    archive: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8"/><path d="M10 12h4"/></svg>',
    about: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>',
    images: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5-5-6 6"/></svg>',
    shuoshuo: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-8 8H7l-4 3v-6a8 8 0 1 1 18-5z"/></svg>',
    liuyan: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>',
    youlian: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l2.3-2.3a4 4 0 0 0-5.7-5.7L11 7"/><path d="M14 10a4 4 0 0 0-5.7 0L6 12.3a4 4 0 0 0 5.7 5.7L13 17"/></svg>',
    download: '<svg viewBox="0 0 24 24"><path d="M12 4v10"/><path d="M8 10l4 4 4-4"/><path d="M5 19h14"/></svg>',
    swap: '<svg viewBox="0 0 24 24"><path d="M4 8h13l-3-3"/><path d="M20 16H7l3 3"/></svg>'
  };

  // 真实站点清单（下载项用「软件名 + 下载」）
  var ITEMS = [
    { href: '/', icon: I.home, label: '首页', key: 'home' },
    { href: '/#articles', icon: I.article, label: '文章', key: 'articles' },
    { href: '/#recommend', icon: I.star, label: '推荐', key: 'recommend' },
    { href: '/#archive', icon: I.archive, label: '归档', key: 'archive' },
    { href: '/#about', icon: I.about, label: '关于', key: 'about' },
    { sep: true },
    { href: '/album.html', icon: I.images, label: '相册', key: 'album' },
    { href: '/shuoshuo.html', icon: I.shuoshuo, label: '说说', key: 'shuoshuo' },
    { href: '/liuyan.html', icon: I.liuyan, label: '留言', key: 'liuyan' },
    { href: '/youlian.html', icon: I.youlian, label: '友链', key: 'youlian' },
    { sep: true },
    { href: '/nordownload.html', icon: I.download, label: 'nor叔 下载', key: 'nordownload' },
    { href: '/zhuanhuandownload.html', icon: I.swap, label: '特殊字符转换器 下载', key: 'zhuanhuandownload' }
  ];

  var body = document.body;
  var path = location.pathname.replace(/index\.html$/, '/');
  var hash = (location.hash || '').replace('#', '');
  var dataPage = (body.getAttribute('data-page') || '').toLowerCase();
  var active = dataPage;
  if (!active) {
    var m = location.pathname.match(/^\/([a-z0-9-]+)\.html$/i);
    if (m) active = m[1].toLowerCase();
  }
  if (path === '/') active = ['articles', 'recommend', 'about', 'archive'].indexOf(hash) >= 0 ? hash : 'home';

  var isHomeView = ['home', 'articles', 'recommend', 'about', 'archive'].indexOf(active) >= 0;
  var showBack = !isHomeView;

  var nav = document.createElement('nav');
  nav.className = 'site-nav';
  nav.innerHTML =
    '<div class="sn-left">' +
      (showBack ? '<a class="sn-back" href="/" aria-label="返回">' + I.back + '</a>' : '') +
      '<a class="sn-brand" href="/">' +
        '<img src="https://www.cuizi.top/logo.png" alt="" onerror="this.parentNode.classList.add(\'no-logo\')">' +
        '<span class="sn-fallback">ks</span>' +
        '<span class="sn-name">ks blog</span>' +
      '</a>' +
    '</div>' +
    '<div class="sn-right">' +
      '<button class="sn-icon" id="snTop" aria-label="回到顶部">' + I.up + '</button>' +
      '<button class="sn-icon" id="snTheme" aria-label="切换主题">' + I.moon + '</button>' +
      '<button class="sn-icon" id="snMenuBtn" aria-label="页面菜单" aria-expanded="false">' + I.bars + '</button>' +
    '</div>';

  var menu = document.createElement('div');
  menu.className = 'sn-menu';
  menu.innerHTML = ITEMS.map(function (it) {
    if (it.sep) return '<div class="sn-sep"></div>';
    return '<a class="sn-link' + (it.key === active ? ' active' : '') + '" href="' + it.href + '">' + it.icon + it.label + '</a>';
  }).join('');

  body.insertBefore(nav, body.firstChild);
  body.appendChild(menu);
  body.classList.add('has-site-nav');

  /* 关键：用内联 !important 强制隐藏重复按钮，避免被各页更具体的规则顶掉 */
  function forceHide(el) {
    if (!el) return;
    el.style.setProperty('display', 'none', 'important');
  }
  ['#themeToggle', '#backToTopBtn', '.back-to-top-btn'].forEach(function (sel) {
    document.querySelectorAll(sel).forEach(forceHide);
  });
  document.querySelectorAll('.theme-toggle').forEach(function (el) {
    if (!el.classList.contains('sn-icon')) forceHide(el);
  });
  document.querySelectorAll('.top-buttons .back-btn, .top-bar .back-btn, .top-buttons .backButton, .top-bar .backButton').forEach(forceHide);
  document.querySelectorAll('body > a.back-btn, body > div > a.back-btn').forEach(forceHide);

  /* 把页面剩下的功能性按钮并入顶部栏右侧，统一成栏内按钮样式 */
  (function mergePageButtons() {
    var bar = document.querySelector('.top-buttons') || document.querySelector('.top-bar');
    if (!bar) return;
    var keep = [];
    bar.querySelectorAll('button, a').forEach(function (el) {
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || el.style.display === 'none') return;
      keep.push(el);
    });
    bar.remove();
    if (!keep.length) return;
    var right = nav.querySelector('.sn-right');
    var div = document.createElement('span');
    div.className = 'sn-div';
    right.insertBefore(div, right.firstChild);
    keep.reverse().forEach(function (el) {
      el.classList.add('sn-icon');
      el.classList.add('sn-pagebtn');
      right.insertBefore(el, div);
    });
  })();

  var themeBtn = nav.querySelector('#snTheme');
  function paint() {
    var dark = body.classList.contains('dark');
    themeBtn.innerHTML = dark ? I.sun : I.moon;
    themeBtn.classList.toggle('on', dark);
  }
  paint();
  new MutationObserver(paint).observe(body, { attributes: true, attributeFilter: ['class'] });

  themeBtn.addEventListener('click', function () {
    var dark = !body.classList.contains('dark');
    body.classList.toggle('dark', dark);
    try { localStorage.setItem('ks-theme', dark ? 'dark' : 'light'); } catch (e) {}
    paint();
  });

  nav.querySelector('#snTop').addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  var menuBtn = nav.querySelector('#snMenuBtn');
  function close() { menu.classList.remove('open'); menuBtn.classList.remove('on'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = !menu.classList.contains('open');
    menu.classList.toggle('open', open);
    menuBtn.classList.toggle('on', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', function (e) {
    if (!menu.contains(e.target) && e.target !== menuBtn) close();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  /* 向下滚动收起顶部栏，向上滚动或回到顶部时展开 */
  var lastY = window.scrollY || 0;
  var hidden = false;
  var ticking = false;
  function apply(down) {
    if (down === hidden) return;
    hidden = down;
    nav.classList.toggle('nav-hidden', hidden);
    if (hidden) close();
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY || 0;
      if (menu.classList.contains('open')) { apply(false); lastY = y; ticking = false; return; }
      if (y <= 40) apply(false);
      else if (y > lastY + 4) apply(true);
      else if (y < lastY - 4) apply(false);
      lastY = y;
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
})();
