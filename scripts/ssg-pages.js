// 首页/友链页/相册页 SSG：构建期把数据源内联进 HTML，注入 fetch shim。
// 页面渲染与交互逻辑完全不变，只是所有数据请求改为读内联快照，首屏零网络请求。
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PAGE_SIZE = 10;

function readJSON(rel) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; }
}

function safeJson(obj) {
  // 防止 </script> 提前闭合，以及 U+2028/U+2029
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

// 从 wenzhang.json 构造首页需要的 articles/*.json 快照（等价 split.go 核心产物）
function buildArticleData() {
  const src = readJSON('wenzhang.json') || { announcements: [] };
  const raw = Array.isArray(src.announcements) ? src.announcements : [];
  const withId = raw.map((a, i) => Object.assign({}, a, { id: i }));
  const list = withId.filter(a => a.delete !== true);
  list.sort((a, b) => String(b.date || '1970-01-01').localeCompare(String(a.date || '1970-01-01')));

  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const data = {};
  // meta.json：首页只读 total / totalPages，但保留完整字段兼容其它消费方
  data['articles/meta.json'] = { total, totalPages, pageSize: PAGE_SIZE, sort: { by: 'date', order: 'desc' } };
  // page-N.json
  for (let p = 1; p <= totalPages; p++) {
    const start = (p - 1) * PAGE_SIZE;
    data['articles/page-' + p + '.json'] = {
      total, totalPages, page: p, list: list.slice(start, start + PAGE_SIZE)
    };
  }
  // all.json
  data['articles/all.json'] = { total, list };
  // archive.json：无正文，保留 id/title/date/tags/all
  const archiveList = list.map(a => ({
    id: a.id,
    title: a.title || '',
    date: a.date || '',
    tags: a.tags || [],
    all: a.all === undefined ? '' : a.all
  }));
  data['articles/archive.json'] = { total, list: archiveList };
  return data;
}

function buildHomeData() {
  const data = buildArticleData();
  const ss = readJSON('shuoshuo.json');
  data['shuoshuo.json'] = Array.isArray(ss) ? ss : [];
  return data;
}
function buildFriendData() {
  const yl = readJSON('youlian.json');
  return { 'youlian.json': Array.isArray(yl) ? yl : [] };
}
function buildAlbumData() {
  const ab = readJSON('albums/albums.json');
  return { 'albums/albums.json': ab && Array.isArray(ab.albums) ? ab : { albums: [] } };
}

// 构造 fetch shim：对内联的 key 直接返回快照，其余请求走原生 fetch
function buildShim(dataMap) {
  const payload = safeJson(dataMap);
  return [
    '<script id="ssg-data">',
    'window.__SSG_DATA__=' + payload + ';',
    '(function(){',
    'var D=window.__SSG_DATA__||{};',
    'var nativeFetch=window.fetch?window.fetch.bind(window):function(){return Promise.reject(new Error("fetch unavailable"))};',
    'function norm(u){try{return decodeURIComponent(String(u)).replace(/[?#].*$/,"").replace(/^\\/+/,"")}catch(e){return String(u)}}',
    'window.fetch=function(u,o){',
    '  var k=norm(u),hit=null;',
    '  for(var p in D){if(k===p||k.slice(-p.length-1)==="/"+p){hit=D[p];break}}',
    '  if(hit===null)return nativeFetch(u,o);',
    '  return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve(hit)},text:function(){return Promise.resolve(JSON.stringify(hit))}});',
    '};',
    '})();',
    '</script>'
  ].join('');
}

function inject(file, dataMap) {
  const p = path.join(ROOT, file);
  let html = fs.readFileSync(p, 'utf8');
  const shim = buildShim(dataMap);
  const START = '<!-- SSG:DATA:START -->';
  const END = '<!-- SSG:DATA:END -->';
  const block = START + shim + END;
  // 幂等：先移除旧块
  const re = new RegExp(START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\s\\S]*?' + END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  html = html.replace(re, '');
  // 插到 </head> 前，确保在任何页面脚本执行前 shim 已生效
  if (html.indexOf('</head>') < 0) throw new Error(file + ' 缺少 </head>');
  html = html.replace('</head>', block + '</head>');
  fs.writeFileSync(p, html, 'utf8');
  const keys = Object.keys(dataMap);
  console.log('SSG ' + file + '：内联 ' + keys.length + ' 份数据（' + keys.join(', ') + '）');
}

function injectSSGPages() {
  inject('index.html', buildHomeData());
  inject('youlian.html', buildFriendData());
  inject('album.html', buildAlbumData());
  console.log('SSG 三页完成：数据已固化进 HTML，首屏零网络请求');
}

if (require.main === module) {
  try { injectSSGPages(); } catch (e) { console.error('SSG 失败:', e.stack || e.message); process.exit(1); }
}
module.exports = { buildShim, buildHomeData, buildFriendData, buildAlbumData, injectSSGPages };
