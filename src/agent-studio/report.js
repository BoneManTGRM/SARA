// Render only from the authenticated projection. Keep the filter state in
// this subtree so disconnecting removes the query and its results together.
function report(v) {
  const holder = $('report');
  holder.replaceChildren();
  const intro = add(holder, 'div', 'st-intro');
  const title = add(intro, 'div');
  add(title, 'h1', null, 'Change review');
  add(title, 'p', 'st-r-revisions', 'SARA  /  ' + v.base.slice(0, 7) + ' → ' + v.head.slice(0, 7));
  const back = add(intro, 'button', 'st-primary');
  icon(add(back, 'i'), 'back');
  add(back, 'span', null, 'Back to studio');
  back.onclick = () => { location.hash = 'studio'; };

  const grid = add(holder, 'div', 'st-r-grid');
  const list = add(grid, 'section', 'st-r-card');
  const header = add(list, 'div', 'st-r-heading');
  icon(add(header, 'i'), 'file');
  add(header, 'h2', null, 'Changed files');
  const results = add(header, 'span');
  results.id = 'st-results';
  results.setAttribute('role', 'status');
  const tools = add(list, 'div', 'st-r-tools');
  const search = add(tools, 'input');
  search.id = 'st-search';
  search.type = 'search';
  search.placeholder = 'Find a file, test or review area';
  search.setAttribute('aria-label', 'Search files, tests and review areas');
  search.autocomplete = 'off';
  search.autocapitalize = 'off';
  search.spellcheck = false;
  const filters = add(tools, 'div', 'st-r-filters');
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Files to show');
  const all = add(filters, 'button', null, 'All');
  const manual = add(filters, 'button', null, 'Manual review');
  manual.id = 'st-manual-only';
  add(manual, 'span', null, v.manualReview.length);
  const reset = add(tools, 'button', null, 'Reset');
  reset.id = 'st-reset';

  const states = { A: 'Added', M: 'Modified', D: 'Deleted', T: 'Type changed' };
  const counts = add(list, 'div', 'st-r-counts');

  // Preserve the verified order and native details controls during filtering.
  const rows = v.files.map(f => {
    const details = add(list, 'details');
    const summary = add(details, 'summary');
    const status = add(summary, 'span', 'st-r-status st-r-' + f.status, f.status);
    status.title = states[f.status];
    status.setAttribute('aria-label', states[f.status]);
    const file = add(summary, 'span', 'st-r-file');
    add(file, 'code', null, f.path);
    const subtitle = add(file, 'span', null, f.area);
    add(summary, 'small', f.tests.length ? 'st-r-tests' : 'st-r-manual',
      f.tests.length ? count(f.tests.length, 'test') : 'Manual review');
    icon(add(summary, 'i'), 'next');
    const body = add(details, 'div', 'st-r-body');
    if (f.tests.length) {
      add(body, 'strong', null, f.tests.length === 1 ? 'Suggested test' : 'Suggested tests');
      for (const test of f.tests) {
        const entry = add(body, 'div');
        icon(add(entry, 'i'), 'tests');
        add(entry, 'code', null, test);
      }
    } else {
      add(body, 'p', null, 'No test matched this file. Review the change manually.');
    }
    const text = (f.path + '\n' + f.area).toLowerCase();
    return { details, subtitle, text, f };
  });

  const empty = add(list, 'div', 'st-r-empty');
  add(empty, 'strong', null, v.files.length ? 'No matching files' : 'No files changed');
  if (v.files.length) {
    add(empty, 'p', null, 'Try another search or reset the filters.');
    const clear = add(empty, 'button', null, 'Show all files');
    clear.onclick = () => reset.click();
  }
  let manualOnly = false;
  function filter() {
    const q = search.value.trim().toLowerCase();
    const files = [];
    for (const { details, subtitle, text, f } of rows) {
      const match = text.includes(q);
      const test = !match && f.tests.find(t => t.toLowerCase().includes(q));
      details.hidden = (manualOnly && f.tests.length > 0) || !(match || test);
      // Surface a matching test even while the file is collapsed.
      const label = test ? f.area + ' · ' + test : f.area;
      if (subtitle.textContent !== label) subtitle.textContent = label;
      if (!details.hidden) files.push(f);
    }
    counts.replaceChildren();
    for (const [status, label] of Object.entries(states)) {
      const n = files.filter(f => f.status === status).length;
      if (n) add(counts, 'span', 'st-r-' + status, n + ' ' + label.toLowerCase());
    }
    add(counts, 'span', null, count(totalTests({ files }), 'suggested test'));
    results.textContent = files.length + ' of ' + count(rows.length, 'file');
    all.setAttribute('aria-pressed', String(!manualOnly));
    manual.setAttribute('aria-pressed', String(manualOnly));
    reset.disabled = !manualOnly && !search.value;
    empty.hidden = files.length > 0;
  }
  search.oninput = filter;
  all.onclick = () => { manualOnly = false; filter(); };
  manual.onclick = () => { manualOnly = !manualOnly; filter(); };
  reset.onclick = () => {
    search.value = '';
    manualOnly = false;
    filter();
    search.focus({ preventScroll: true });
  };
  filter();

  const side = add(grid, 'aside', 'st-r-side');
  const checks = add(side, 'section', 'st-r-card');
  const heading = add(checks, 'div', 'st-r-heading');
  icon(add(heading, 'i'), 'shield');
  add(heading, 'h2', null, 'Report checks');
  for (const c of v.checks) {
    const entry = add(checks, 'div', 'st-r-gate');
    icon(add(entry, 'i'), 'check');
    add(entry, 'span', null, gateNames[c.id]);
    add(entry, 'b', null, c.status);
  }
  add(checks, 'p', null, 'These checks verify the report. Suggested tests still need a separate run.');
  const record = add(side, 'section', 'st-r-card');
  const label = add(record, 'div', 'st-r-heading');
  icon(add(label, 'i'), 'clock');
  add(label, 'h2', null, 'Run details');
  const data = add(record, 'dl');
  function meta(term, value) {
    add(data, 'dt', null, term);
    add(data, 'dd', null, value);
  }
  if (v.recordedAt) meta('Recorded', v.recordedAt.slice(0, 19).replace('T', ' ') + ' UTC');
  meta('Review time', v.metrics.elapsedMs + ' ms');
  meta('Report SHA-256', v.digest);
}

function openReviewFile(path) {
  if (!view || !authenticated()) return;
  const rows = $('report').querySelectorAll('details');
  const target = rows[view.files.findIndex(f => f.path === path)];
  if (!target) return;
  $('reset').click();
  for (const row of rows) row.open = row === target;
  const reveal = () => {
    if (!target.isConnected || !authenticated() || location.hash !== '#report') return;
    target.querySelector('summary').focus({ preventScroll: true });
    target.scrollIntoView({ block: 'nearest' });
  };
  if (location.hash === '#report') reveal();
  else {
    window.addEventListener('hashchange', reveal, { once: true });
    location.hash = 'report';
  }
}
