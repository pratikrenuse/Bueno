#!/usr/bin/env node
// Writes one static HTML file per published URL, after vite build.
//
// HOW IT WORKS, AND WHY IT IS THIS BORING
// There is no server rendering and no new framework. Each file is dist/index.html with two
// things swapped: the <head>, and the contents of <div id="root">. createRoot().render()
// replaces the children of #root when the app boots, so the block written here is a
// genuine no JavaScript fallback that React paints over a moment later. The app never sees
// it, so this cannot break the app.
//
// It is not cloaking, and it must stay that way: the block says the same thing the rendered
// page says. The method, language and honesty sentences are the ones the app itself prints.
//
// THE COMPLIANCE LINE
// No Google Places content goes into a static file. No business names, no addresses, no
// phone numbers, no ratings, no review text. Google's terms cap caching of Places content
// at 30 days and a file on a CDN indexed by a search engine is permanent publication. The
// listings load client side from /api/directory exactly as they do now. Every block this
// script writes is scanned before it is written, and anything that looks like a phone
// number or a review credit fails the build rather than shipping.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRoutes, NOINDEX_PATHS } from './routes.js';
import { buildHead } from './head.js';
import { loadTools } from './tools.mjs';
import { escapeHtml, HREFLANG, BLOCK, SITE_NAME } from './copy.js';
import { assertClean } from './compliance.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

function crumbs(route, locale) {
  if (!route.breadcrumbs || route.breadcrumbs.length < 2) return '';
  const items = route.breadcrumbs.map((b, i) => {
    const last = i === route.breadcrumbs.length - 1;
    const inner = last
      ? `<span aria-current="page">${escapeHtml(b.name)}</span>`
      : `<a href="${escapeHtml(b.path)}">${escapeHtml(b.name)}</a>`;
    return `<li>${inner}</li>`;
  }).join('');
  return `<nav aria-label="${escapeHtml(BLOCK[locale].crumb)}"><ol>${items}</ol></nav>`;
}

export function staticBlock(route) {
  const locale = route.locale;
  const b = BLOCK[locale];
  const parts = [];
  parts.push('<div class="seo-static">');
  parts.push(crumbs(route, locale));
  parts.push(`<h1>${escapeHtml(route.h1)}</h1>`);
  for (const p of route.intro || []) parts.push(`<p>${escapeHtml(p)}</p>`);

  // An answer's official sources, as links to the pages they were read on.
  if (Array.isArray(route.sourceLinks) && route.sourceLinks.length) {
    parts.push('<div class="source-links"><ul>' + route.sourceLinks.map(l =>
      `<li><a href="${escapeHtml(l.url)}" rel="noopener">${escapeHtml(l.text)}</a></li>`).join('') + '</ul></div>');
  }

  // A data page's table (seo/dataPages.js), as a real HTML table so it can be lifted as one.
  if (route.table && Array.isArray(route.table.rows)) {
    const tb = route.table;
    parts.push('<table class="data-table">'
      + (tb.caption ? `<caption>${escapeHtml(tb.caption)}</caption>` : '')
      + '<thead><tr>' + tb.head.map(h => `<th scope="col">${escapeHtml(h)}</th>`).join('') + '</tr></thead>'
      + '<tbody>' + tb.rows.map(r => '<tr>' + r.map((c, i) => i === 0
        ? `<th scope="row">${escapeHtml(c)}</th>` : `<td>${escapeHtml(c)}</td>`).join('') + '</tr>').join('') + '</tbody>'
      + '</table>');
    if (tb.foot) parts.push(`<p class="data-foot">${escapeHtml(tb.foot)}</p>`);
  }

  // A guide's body: real headed sections of prose, then the sources it rests on.
  if (Array.isArray(route.body) && route.body.length) {
    parts.push('<section class="guide-body">');
    for (const sec of route.body) {
      parts.push(`<h2>${escapeHtml(sec.h2)}</h2>`);
      for (const para of sec.paras || []) parts.push(`<p>${escapeHtml(para)}</p>`);
    }
    if (route.sources && route.sources.length) {
      parts.push(`<h2>${escapeHtml(route.sourcesLabel || 'Sources')}</h2>`);
      for (const src of route.sources) {
        const t = escapeHtml(typeof src === 'string' ? src : src.text);
        parts.push(src.url
          ? `<p class="guide-source"><a href="${escapeHtml(src.url)}" rel="noopener">${t}</a></p>`
          : `<p class="guide-source">${t}</p>`);
      }
    }
    parts.push('</section>');
  }

  // A data page has no body, so its sources print here.
  if (route.kind === 'data' && route.sources && route.sources.length) {
    parts.push(`<h2>${escapeHtml(route.sourcesLabel || 'Sources')}</h2>`);
    for (const src of route.sources) {
      const t = escapeHtml(typeof src === 'string' ? src : src.text);
      parts.push(src.url
        ? `<p class="guide-source"><a href="${escapeHtml(src.url)}" rel="noopener">${t}</a></p>`
        : `<p class="guide-source">${t}</p>`);
    }
  }

  // A tool page's questions: the reader's question as a heading, the verified short answer
  // right under it, and a link to the full answer and its sources.
  if (Array.isArray(route.faq) && route.faq.length) {
    parts.push('<section class="tool-faq">' + route.faq.map(f =>
      `<h2>${escapeHtml(f.q)}</h2><p>${escapeHtml(f.a)}</p><p><a href="${escapeHtml(f.href)}">${escapeHtml(b.more)}</a></p>`).join('') + '</section>');
  }

  // A directory page's written guidance (seo/townGuide.js): what to check before hiring, then two
  // verified answers. Same .tool-faq section, so SiteFooter shows visitors the same text.
  if (route.townGuide && (route.townGuide.blocks.length || route.townGuide.faq.length)) {
    const g = route.townGuide;
    const out = [];
    for (const blk of g.blocks) {
      out.push(`<h2>${escapeHtml(blk.h2)}</h2>`);
      for (const p of blk.p || []) out.push(`<p>${escapeHtml(p)}</p>`);
      if (blk.items && blk.items.length) {
        out.push('<ul>' + blk.items.map(it => it.a
          ? `<li><strong>${escapeHtml(it.q)}</strong> ${escapeHtml(it.a)}</li>`
          : `<li>${escapeHtml(it.q)}</li>`).join('') + '</ul>');
      }
      if (blk.link && blk.link.label) out.push(`<p><a href="${escapeHtml(blk.link.href)}">${escapeHtml(blk.link.label)}</a></p>`);
    }
    for (const f of g.faq) {
      out.push(`<h2>${escapeHtml(f.q)}</h2><p>${escapeHtml(f.a)}</p><p><a href="${escapeHtml(f.href)}">${escapeHtml(b.more)}</a></p>`);
    }
    parts.push('<section class="tool-faq">' + out.join('') + '</section>');
  }

  if (route.links && route.links.length) {
    parts.push(`<h2>${escapeHtml(b.links)}</h2>`);
    parts.push('<ul>' + route.links.map(l => {
      const note = l.note ? ` <span>${escapeHtml(l.note)}</span>` : '';
      return `<li><a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>${note}</li>`;
    }).join('') + '</ul>');
  }

  for (const sec of route.sections || []) {
    parts.push(`<h2>${escapeHtml(sec.h2)}</h2>`);
    parts.push('<ul>' + sec.links.map(l =>
      `<li><a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a></li>`).join('') + '</ul>');
  }

  if (route.mentions && route.mentions.length) {
    parts.push(`<h2>${escapeHtml(b.also)}</h2>`);
    parts.push(`<p>${escapeHtml(route.mentions.join(', '))}.</p>`);
  }

  parts.push('</div>');
  const html = parts.join('\n      ');
  assertClean(html, route.path);
  return html;
}

function extractAssets(template) {
  const tags = [];
  const re = /<(script|link)\b[^>]*?(?:\/)?>(?:<\/script>)?/gi;
  for (const m of template.match(re) || []) {
    if (/\/assets\//.test(m)) tags.push(m.trim());
  }
  if (!tags.length) {
    throw new Error('No /assets/ script or stylesheet found in dist/index.html. Run vite build first.');
  }
  return tags.map(t => '    ' + t).join('\n');
}

// Markdown copies of the pages written to be read and quoted: answers, guides, their hubs and
// the about page. An AI agent fetching /answers/<slug>.md gets the same words as the HTML page,
// without navigation or scripts, plus the canonical URL and the date the facts were checked.
// Each HTML page points at its copy with <link rel="alternate" type="text/markdown">.
export const MARKDOWN_KINDS = new Set(['answer', 'guide', 'answers-hub', 'guides-hub', 'about', 'data']);
const mdPath = p => (p === '/' ? '/index' : p) + '.md';
export { mdPath };

function toMarkdown(route) {
  const url = `https://www.247spain.es${route.path}`;
  const fm = ['---', `title: ${JSON.stringify(route.title)}`, `canonical_url: ${url}`, `language: ${route.locale}`];
  if (route.lastChecked) fm.push(`last_checked: ${route.lastChecked}`);
  if (route.description) fm.push(`description: ${JSON.stringify(route.description)}`);
  fm.push('---', '');
  const out = [...fm, `# ${route.h1}`, ''];
  for (const p of route.intro || []) out.push(p, '');
  for (const l of route.sourceLinks || []) out.push(`- [${l.text}](${l.url})`);
  if ((route.sourceLinks || []).length) out.push('');
  if (route.table && Array.isArray(route.table.rows)) {
    const tb = route.table;
    const cell = c => String(c).replace(/\|/g, '\\|');
    if (tb.caption) out.push(`**${tb.caption}**`, '');
    out.push(`| ${tb.head.map(cell).join(' | ')} |`, `|${tb.head.map(() => ' --- ').join('|')}|`);
    for (const r of tb.rows) out.push(`| ${r.map(cell).join(' | ')} |`);
    out.push('');
    if (tb.foot) out.push(tb.foot, '');
  }
  for (const sec of route.body || []) {
    out.push(`## ${sec.h2}`, '');
    for (const p of sec.paras || []) out.push(p, '');
  }
  if ((route.sources || []).length) {
    out.push(`## ${route.sourcesLabel || 'Sources'}`, '');
    for (const src of route.sources) out.push(src.url ? `- [${src.text}](${src.url})` : `- ${src.text || src}`);
    out.push('');
  }
  for (const sec of route.sections || []) {
    out.push(`## ${sec.h2}`, '');
    for (const l of sec.links) out.push(`- [${l.label}](https://www.247spain.es${l.href})`);
    out.push('');
  }
  if ((route.links || []).length) {
    out.push('## Related', '');
    for (const l of route.links) out.push(`- [${l.label}](https://www.247spain.es${l.href})`);
    out.push('');
  }
  return out.join('\n');
}

function writePage(path, html) {
  const target = path === '/' ? join(DIST, 'index.html') : join(DIST, path, 'index.html');
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, html);
}

function render(template, { assets, headHtml, bodyHtml, lang }) {
  return template
    .replace(/<html[^>]*>/i, `<html lang="${lang}">`)
    .replace(/<head>[\s\S]*?<\/head>/i, `<head>\n${headHtml}\n  </head>`)
    .replace(/<div id="root">[\s\S]*?<\/div>/i, `<div id="root">\n      ${bodyHtml}\n    </div>`);
}

async function main() {
  if (!existsSync(join(DIST, 'index.html'))) {
    throw new Error('dist/index.html is missing. seo/prerender.mjs runs after vite build.');
  }
  const template = readFileSync(join(DIST, 'index.html'), 'utf8');
  const assets = extractAssets(template);

  const tools = await loadTools();
  const groupBySlug = Object.fromEntries(tools.map(t => [t.slug, t.group]));
  const routes = buildRoutes({ tools });

  let written = 0, markdown = 0;
  for (const route of routes) {
    const headHtml = buildHead(route, { assets, group: groupBySlug[route.toolSlug] || '' });
    const bodyHtml = staticBlock(route);
    const html = render(template, { assets, headHtml, bodyHtml, lang: HREFLANG[route.locale] });
    assertClean(html.replace(/<script[\s\S]*?<\/script>/gi, ''), route.path);
    writePage(route.path, html);
    if (MARKDOWN_KINDS.has(route.kind)) {
      writeFileSync(join(DIST, mdPath(route.path)), toMarkdown(route));
      markdown++;
    }
    written++;
  }

  // The two internal routes are not in the route set, so they are in no sitemap and are
  // nobody's alternate. They still get a file, carrying a robots noindex, because a URL
  // that exists and says nothing is exactly the one a crawler guesses at.
  for (const path of NOINDEX_PATHS) {
    const route = {
      path, locale: 'en', kind: 'tool', noindex: true,
      title: `Internal | ${SITE_NAME}`,
      description: 'Internal page. Not for publication.',
      h1: 'Internal', intro: [], breadcrumbs: [], alternates: { en: `https://www.247spain.es${path}` },
    };
    const headHtml = buildHead(route, { assets });
    const html = render(template, { assets, headHtml, bodyHtml: '<div class="seo-static"></div>', lang: 'en' });
    writePage(path, html);
    written++;
  }

  const byKind = {};
  for (const r of routes) byKind[r.kind] = (byKind[r.kind] || 0) + 1;
  console.log(`prerender: ${written} files written to dist, plus ${markdown} markdown copies`);
  for (const [k, n] of Object.entries(byKind).sort()) console.log(`  ${k.padEnd(14)} ${n}`);
  console.log(`  ${'noindex'.padEnd(14)} ${NOINDEX_PATHS.length}`);
}

main().catch(err => { console.error('prerender failed:', err.message); process.exit(1); });
