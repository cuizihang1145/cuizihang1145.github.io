// SSG 构建：生成 post/<id>.html 静态文章页 + 旧链接 301 规则。
// 在 npm run build 中于 split.go 之后执行。
const fs = require('fs');
const path = require('path');
const { buildArticlePage } = require('./render-article.js');
const { injectSSGPages } = require('./ssg-pages.js');

const ROOT = path.join(__dirname, '..');
const POST_DIR = path.join(ROOT, 'post');

function main() {
  const template = fs.readFileSync(path.join(ROOT, 'article.template.html'), 'utf8');
  const source = JSON.parse(fs.readFileSync(path.join(ROOT, 'wenzhang.json'), 'utf8'));
  const list = Array.isArray(source.announcements) ? source.announcements : [];

  fs.mkdirSync(POST_DIR, { recursive: true });
  // 清理旧的静态产物，避免删除文章后残留
  for (const f of fs.readdirSync(POST_DIR)) {
    if (/^\d+\.html$/.test(f)) fs.unlinkSync(path.join(POST_DIR, f));
  }

  let built = 0;
  list.forEach((article, id) => {
    if (article.delete === true) return;
    const html = buildArticlePage(template, article, id);
    fs.writeFileSync(path.join(POST_DIR, id + '.html'), html, 'utf8');
    built++;
  });
  console.log('SSG 完成：生成 ' + built + ' 个静态文章页 → post/*.html');
  // 首页/友链/相册：把数据源固化进 HTML（首屏零网络请求）
  injectSSGPages();
}

try { main(); } catch (e) { console.error('SSG 构建失败:', e.stack || e.message); process.exit(1); }
