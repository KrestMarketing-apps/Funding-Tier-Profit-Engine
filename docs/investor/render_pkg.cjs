// Render the investor package to PDF and report overflowing pages.
// Usage: node render_pkg.cjs [name ...]   (names: proposal termsheet bizplan playbook)
const { chromium } = require('playwright');
const DOCS = {
  proposal: ['investment-proposal.html', 'Funding-Tier-Investment-Proposal.pdf'],
  termsheet: ['term-sheet.html', 'Funding-Tier-Term-Sheet-Exhibit-A.pdf'],
  bizplan: ['business-plan.html', 'Funding-Tier-Business-Plan.pdf'],
  playbook: ['playbook.html', 'Funding-Tier-Operating-Playbook.pdf'],
  goals: ['goals.html', 'Funding-Tier-Goals-One-Pager.pdf'],
};
const DIR = '/home/claude/ftdocs/';
(async () => {
  const b = await chromium.launch();
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(DOCS);
  for (const n of names) {
    const [src, out] = DOCS[n];
    const p = await b.newPage();
    await p.goto('file://' + DIR + src, { waitUntil: 'networkidle' });
    await p.waitForTimeout(600);

    // ---- Auto-continuation: split overflowing pages into "continued" pages, then renumber ----
    await p.evaluate(() => {
      const pages0 = [...document.querySelectorAll('.page')];
      const limitOf = (pg) => { const f = pg.querySelector('.foot'); return f ? f.getBoundingClientRect().top - 8 : pg.getBoundingClientRect().bottom; };
      const bottomOf = (el) => el.getBoundingClientRect().bottom;
      const SPLIT = new Set(['UL', 'OL', 'TABLE']);
      const rows = (el) => el.tagName === 'TABLE' ? [...el.tBodies[0].rows] : [...el.children];
      const container = (el) => el.tagName === 'TABLE' ? el.tBodies[0] : el;
      function newPageAfter(pg) {
        const np = pg.cloneNode(true);
        np.querySelector('.pad').innerHTML = '';
        const lede = np.querySelector('.band p'); if (lede) lede.remove();
        const wh = np.querySelector('.band .where'); if (wh) wh.remove();
        np.setAttribute('data-cont', '1');
        const h1 = np.querySelector('.band h1'); if (h1 && !/cont\./.test(h1.textContent)) h1.textContent += ' (cont.)';
        pg.after(np); return np;
      }
      for (const pg0 of pages0) {
        if (!pg0.querySelector('.pad')) continue;
        let pg = pg0, guard = 0;
        while (guard++ < 40) {
          const pad = pg.querySelector('.pad'); const lim = limitOf(pg);
          const kids = [...pad.children];
          let idx = kids.findIndex((k) => bottomOf(k) > lim);
          if (idx < 0) break;
          const first = kids[idx];
          // try splitting a list/table that straddles the limit
          if (SPLIT.has(first.tagName) && rows(first).length > 2) {
            const rs = rows(first); const keep = rs.filter((r) => bottomOf(r) <= lim);
            if (keep.length >= 1 && keep.length < rs.length) {
              const np = newPageAfter(pg);
              const clone = first.cloneNode(true);
              const cs = rows(clone); cs.slice(0, keep.length).forEach((r) => r.remove());
              rs.slice(keep.length).forEach((r) => r.remove());
              np.querySelector('.pad').appendChild(clone);
              kids.slice(idx + 1).forEach((k) => np.querySelector('.pad').appendChild(k));
              pg = np; continue;
            }
          }
          if (first.tagName === 'DIV' && /\bcols\b/.test(first.className)) {
            // stack the columns: unwrap the grid and each column wrapper so the pieces can be split
            const frag = document.createDocumentFragment();
            [...first.children].forEach((col) => {
              if (col.tagName === 'DIV' && !/\b(card|q|callout|wf|nd)\b/.test(col.className)) [...col.children].forEach((c) => frag.appendChild(c)); else frag.appendChild(col);
            });
            first.replaceWith(frag); continue;
          }
          if (idx > 0 && kids[idx - 1].classList.contains('st')) idx -= 1;
          if (idx === 0) break; // a single block taller than the page: reported below
          const np = newPageAfter(pg);
          kids.slice(idx).forEach((k) => np.querySelector('.pad').appendChild(k));
          pg = np;
        }
      }
      // renumber eyebrow labels, footers and "page N" references
      const all = [...document.querySelectorAll('.page')];
      const total = all.length;
      const map = {};
      let seq = 0;
      all.forEach((pg, i) => {
        const ey = pg.querySelector('.band .eyebrow');
        if (!ey) return;
        const m = ey.lastChild && ey.lastChild.textContent.match(/·\s*(\d+)\s*$/);
        
      });
      all.forEach((pg, i) => {
        const ey = pg.querySelector('.band .eyebrow');
        if (ey && ey.lastChild) {
          const m = ey.lastChild.textContent.match(/·\s*(\d+)\s*$/);
          if (m) {
            if (!pg.getAttribute('data-cont') && !(m[1] in map)) map[m[1]] = i + 1;
            ey.lastChild.textContent = ey.lastChild.textContent.replace(/·\s*\d+\s*$/, '· ' + (i + 1));
          }
        }
        const h = pg.querySelector('.band h1');
        if (h && pg.getAttribute('data-cont') && !/cont\./.test(h.textContent)) h.textContent += ' (cont.)';
      });
      all.forEach((pg, i) => {
        const f = pg.querySelector('.foot span:last-child'); if (f) f.textContent = `Page ${i + 1} of ${total}`;
        pg.querySelectorAll('.pad *').forEach((el) => {
          if (el.children.length) return;
          const t = el.textContent;
          if (/\bpage \d+\b/.test(t)) el.textContent = t.replace(/\bpage (\d+)\b/g, (a, d) => (map[d] ? 'page ' + map[d] : a));
        });
      });
    });
    const report = await p.evaluate(() => {
      const pages = [...document.querySelectorAll('.page')];
      return pages.map((pg, i) => {
        const pad = pg.querySelector('.pad') || pg.querySelector('.cover');
        if (!pad) return null;
        const foot = pg.querySelector('.foot');
        const limit = foot ? foot.getBoundingClientRect().top - 6 : pg.getBoundingClientRect().bottom;
        let maxBottom = 0, maxRight = 0;
        const pr = pg.getBoundingClientRect();
        pad.querySelectorAll('*').forEach((el) => { const r = el.getBoundingClientRect(); if (r.height > 0) { maxBottom = Math.max(maxBottom, r.bottom); maxRight = Math.max(maxRight, r.right); } });
        const over = maxBottom - limit; const overX = maxRight - (pr.right - 40);
        const msgs = [];
        if (over > 0) msgs.push(`page ${i + 1}: over bottom by ${over.toFixed(0)}px`);
        if (overX > 0) msgs.push(`page ${i + 1}: over right by ${overX.toFixed(0)}px`);
        return msgs.length ? msgs.join(', ') : null;
      }).filter(Boolean);
    });
    console.log(n, report.length ? report.join('; ') : 'no overflow');
    await p.pdf({ path: DIR + out, preferCSSPageSize: true, printBackground: true, landscape: true });
    await p.close();
  }
  await b.close();
})();
