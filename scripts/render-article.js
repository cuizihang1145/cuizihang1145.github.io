// 文章静态页渲染核心：构建时用 markdown.js（upkram-all.js）预渲染正文，
// 浏览器只调 hydrateMarkdown() 绑交互。
const fs = require('fs');
const path = require('path');
const { renderMarkdown, markdownToPlainText } = require('../assets/markdown/markdown.js');

// 文章页外链 CSS/JS 的版本号（内容 hash，改了就自动换 URL，避免缓存）
const crypto = require('crypto');
const ARTICLE_ASSET_DIR = path.join(__dirname, '..', 'assets', 'article');
function assetVersion(name) {
  try {
    return crypto.createHash('sha1').update(fs.readFileSync(path.join(ARTICLE_ASSET_DIR, name))).digest('hex').slice(0, 10);
  } catch (e) {
    return '1';
  }
}
let _assetVer = null;
function articleAssetVer() {
  if (!_assetVer) {
    _assetVer = { css: assetVersion('article.css'), js: assetVersion('article.js') };
  }
  return _assetVer;
}

function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  return String(text).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

// 与前端 countWords 同口径
function stripMarkdownForPlain(md) {
  if (!md) return '';
  var lines = md.split('\n'), out = [], skipDepth = 0, inHei = false;
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    var m = line.match(/^[ \t]*:::([a-z]+)/);
    if (skipDepth > 0) {
      if (m) skipDepth++;
      else if (/^[ \t]*:::[ \t]*$/.test(line)) skipDepth--;
      continue;
    }
    if (m && (m[1] === 'chat' || m[1] === 'users' || m[1] === 'link')) { skipDepth = 1; continue; }
    if (/^[ \t]*::hei[ \t]*$/.test(line)) { inHei = true; continue; }
    if (inHei && /^[ \t]*::[ \t]*$/.test(line)) { inHei = false; continue; }
    out.push(line);
  }
  md = out.join('\n');
  md = md.replace(/^[ \t]*:::[a-z]+\+?[^\n]*$/gm, '');
  md = md.replace(/^[ \t]*:::[ \t]*$/gm, '');
  md = md.replace(/::hei[ \t]+([\s\S]*?)[ \t]*::(?!:)/g, '$1');
  md = md.replace(/```[\s\S]*?```/g, '');
  md = md.replace(/`([^`]+)`/g, '$1');
  md = md.replace(/!video\[[^\]]*\]\([^)]*\)/g, '');
  md = md.replace(/!audio\[[^\]]*\]\([^)]*\)/g, '');
  md = md.replace(/!\[[^\]]*\]\([^)]*\)/g, '');
  md = md.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  md = md.replace(/^\[\^[^\]]+\]:\s*.*$/gm, '');
  md = md.replace(/\[\^[^\]]+\]/g, '');
  md = md.replace(/^[ \t]*\[\[toc\]\][ \t]*$/gim, '');
  md = md.replace(/==([^=]+)==/g, '$1');
  md = md.replace(/\*\*(.*?)\*\*/g, '$1');
  md = md.replace(/\*([^*]+)\*/g, '$1');
  md = md.replace(/~~(.*?)~~/g, '$1');
  md = md.replace(/\^([^\^]+)\^/g, '$1');
  md = md.replace(/~([^~]+)~/g, '$1');
  md = md.replace(/^#{1,6}\s+/gm, '');
  md = md.replace(/^\s*[-*+]\s+\[[ xX]\]\s+/gm, '');
  md = md.replace(/^\s*[-*+]\s+/gm, '');
  md = md.replace(/^\s*\d+\.\s+/gm, '');
  md = md.replace(/^(>[ \t]*)+/gm, '');
  md = md.replace(/^[ \t]*(-{3,}|\*{3,}|_{3,})[ \t]*$/gm, '');
  md = md.replace(/^[ \t]*\|[\s\-:|]+\|[ \t]*$/gm, '');
  md = md.replace(/^[ \t]*\|(.+)\|[ \t]*$/gm, function (_, c) { return c.replace(/\|/g, ' '); });
  md = md.replace(/^:\s+/gm, '');
  return md;
}
function countWords(markdown) {
  if (!markdown) return 0;
  return stripMarkdownForPlain(markdown).replace(/\s+/g, ' ').trim().length;
}
function calculateReadTime(wordCount) {
  if (wordCount === 0) return 114514;
  const minutes = Math.ceil(wordCount / 300);
  return minutes < 1 ? 1 : minutes;
}
function formatWordCount(count) { return count === 0 ? '没有字哦' : count + ' 字'; }
function formatReadTime(minutes) { return minutes === 114514 ? '114514 分钟' : '大约 ' + minutes + ' 分钟'; }

// 与前端 buildAnimatedTitle 一致：逐字 span + 递增延迟
function buildAnimatedTitle(title) {
  const chars = Array.from(String(title || ''));
  let html = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const safe = ch === ' ' ? '&nbsp;' : escapeHtml(ch);
    const delay = Math.min(i, 40) * 22 + 80;
    html += '<span class="title-char" style="animation-delay:' + delay + 'ms">' + safe + '</span>';
  }
  return html;
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function buildArticlePage(template, article, id) {
  const parts = article.encParts && Object.keys(article.encParts).length ? article.encParts : null;
  const isEncrypted = !!parts || (article.encrypted === true && article.enc && article.enc.payload);
  const contentLocked = isEncrypted && !(parts && !parts.content);
  const summaryLocked = !!(parts && parts.summary);
  const metaLocked = !!(parts && parts.meta);
  const titleLocked = !!(parts && (parts.title || parts.meta));
  const tagsLocked = !!(parts && (parts.tags || parts.meta));
  const coverLocked = !!(parts && parts.cover);
  const titleUnlock = metaLocked ? 'meta' : 'title';
  const tagsUnlock = metaLocked ? 'meta' : 'tags';
  const content = contentLocked ? '' : (article.content || '（暂无内容）');
  const title = titleLocked ? '标题已加密' : (article.title || '无标题');
  const date = article.date || '';
  const tags = Array.isArray(article.tags) ? article.tags : [];

  // 就地解锁：正文/简介锁放在正文区，封面/标题/标签锁放在各自位置
  const summaryBtn = summaryLocked
    ? '<button class="locked-unlock-btn secondary" type="button" data-unlock-part="summary"><i class="fas fa-key"></i> 解锁简介</button>'
    : '';
  const contentBtn = contentLocked
    ? '<button class="locked-unlock-btn" id="lockedUnlockBtn" type="button" data-unlock-part="content"><i class="fas fa-key"></i> 输入密码解锁正文</button>'
    : '';
  const lockHtml = contentLocked
    ? '<div class="article-locked" id="articleLocked"><div class="locked-icon"><i class="fas fa-lock"></i></div><div class="locked-title">这篇文章已加密</div><div class="locked-desc">输入正确密码即可解锁阅读完整内容</div>' + contentBtn + '</div>'
    : '';
  // 简介入口放在正文区外，正文解锁重建 DOM 时不会把它一起冲掉
  const summaryBarHtml = summaryLocked
    ? '<div class="article-locked partial" id="articleLockedSummary"><div class="locked-desc">简介已加密</div>' + summaryBtn + '</div>'
    : '';
  const bodyHtml = contentLocked ? lockHtml : renderMarkdown(content, { html: false });
  const wordCount = countWords(content);
  const displayWord = formatWordCount(wordCount);
  const displayTime = formatReadTime(calculateReadTime(wordCount));
  // 加密文章未解锁时不该显示字数/阅读时间（否则是 "114514 分钟 · 没有字哦"）
  const metaHtml = contentLocked
    ? (date ? escapeHtml(date) + '  ·  ' : '') + '<i class="fas fa-lock"></i> 加密内容'
    : (date ? escapeHtml(date) + '  ·  ' : '') + displayTime + ' · ' + displayWord;
  const plain = markdownToPlainText(content).replace(/\s+/g, ' ').trim();
  const publicSummary = (parts && parts.summary) ? '' : (article.summary || '');
  const description = Array.from((publicSummary || plain)).slice(0, 80).join('');

  const inlineLock = function (part, text) {
    return '<button type="button" class="locked-inline-btn" data-unlock-part="' + part + '"><i class="fas fa-lock"></i> ' + text + ' · 点此解锁</button>';
  };
  const tagsHtml = tagsLocked
    ? '<div class="detail-tags locked-part" data-locked-part="tags">' + inlineLock(tagsUnlock, '标签已加密') + '</div>'
    : (tags.length
      ? '<div class="detail-tags">' + tags.map(function (tag) {
          return '<span class="tag" data-tag="' + escapeHtml(tag) + '">' + escapeHtml(tag) + '</span>';
        }).join('') + '</div>'
      : '');

  const coverHtml = coverLocked
    ? '<div class="detail-cover locked-part" data-locked-part="cover"><button type="button" class="locked-visual" data-unlock-part="cover"><i class="fas fa-lock"></i><span>封面已加密 · 点此解锁</span></button></div>'
    : (article.cover
      ? '<div class="detail-cover"><span class="cover-skeleton"></span><img src="' + escapeHtml(article.cover) + '" alt="" loading="lazy"></div>'
      : '');
  const emojiHtml = article.emoji
    ? '<span class="detail-emoji">' + escapeHtml(article.emoji) + '</span>'
    : '';
  const titleHtml = titleLocked
    ? '<h1 class="detail-title locked-part" data-locked-part="title">' + inlineLock(titleUnlock, '标题已加密') + '</h1>'
    : '<h1 class="detail-title">' + buildAnimatedTitle(title) + '</h1>';
  const detailHtml =
    '<div class="article-detail">' +
      coverHtml +
      titleHtml +
      '<span class="detail-date">' + metaHtml + '</span>' + emojiHtml +
      tagsHtml +
      '<hr class="detail-divider">' +
      '<div class="detail-content markdown-body" id="detailContent">' + bodyHtml + '</div>' +
      summaryBarHtml +
      '<div class="article-nav" id="articleNav"></div>' +
    '</div>';

  const __ver = articleAssetVer();
  let html = template
    .split('__ARTICLE_CSS_V__').join(__ver.css)
    .split('__ARTICLE_JS_V__').join(__ver.js);
  const start = html.indexOf('<div id="appContent">');
  const end = html.indexOf('<div id="waline-comments">', start);
  if (start < 0 || end < 0) throw new Error('article.template.html 模板结构异常');
  html = html.slice(0, start) + '<div id="appContent">' + detailHtml + '</div>' + html.slice(end);

  const ssrData = {
    id: id, title: title, date: date, tags: tags,
    content: isEncrypted ? '' : (article.content || ''),
    encrypted: isEncrypted ? true : false,
    cover: article.cover || '',
    emoji: article.emoji || '',
    enc: isEncrypted ? (parts && parts.content ? parts.content : article.enc) : null,
    encParts: parts || null,
    encMode: article.encMode || 'same'
  };
  const marker = '<script src="/assets/markdown/markdown.js"></script>';
  const inject = '<script>window.__SSR_ARTICLE__=' + safeJsonForScript(ssrData) + ';</script>';
  if (html.indexOf(marker) < 0) throw new Error('article.template.html 缺少 markdown.js 引用');
  html = html.replace(marker, inject + marker);

  html = html.replace('<title>文章详情 · ks</title>', '<title>' + escapeHtml(title) + ' · ks</title>');
  html = html.replace(
    '<meta name="description" content="ks 的个人博客文章详情页" />',
    '<meta name="description" content="' + escapeHtml(description) + '" />'
  );
  // 静态页 canonical 指向自身，利于 SEO
  html = html.replace('</head>', '<link rel="canonical" href="https://www.cuizi.top/post/' + id + '.html" /></head>');
  return html;
}

module.exports = { buildArticlePage, escapeHtml };
