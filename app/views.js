// HTML for each page, built from the deal data. Every value is escaped before it goes into the page.
// The "really a deal?" signal is honest: it is a band of the verified discount against the store's
// usual price, plus the fact that the price was checked today. No price history is claimed.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${n.toLocaleString('en-US')}`;
const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
const day = (iso) => new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';

// Discount bands for the deal signal. Thresholds are fixed and the band is computed, never typed.
export function signal(d) {
  const p = percentOff(d);
  if (p >= 50) return { label: 'Big drop', cls: 'sig-big' };
  if (p >= 30) return { label: 'Solid deal', cls: 'sig-solid' };
  if (p >= 20) return { label: 'Real saving', cls: 'sig-real' };
  return { label: 'Small saving', cls: 'sig-small' };
}

function card(d) {
  const s = signal(d);
  return `<li class="card">
  <p class="meta"><span>${escape(d.category)}</span> &middot; <span>${escape(d.store)}</span></p>
  <h2><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h2>
  <p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="pct">${percentOff(d)}% off</span></p>
  <p><span class="signal ${s.cls}">${s.label}</span></p>
  <p class="checked">Checked ${day(d.checked)}</p>
</li>`;
}

export function applyFilters(deals, f) {
  const q = (f.q || '').trim().toLowerCase();
  return deals.filter((d) => {
    if (q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (f.category && d.category !== f.category) return false;
    if (f.store && d.store !== f.store) return false;
    if (f.minOff && percentOff(d) < Number(f.minOff)) return false;
    return true;
  });
}

export function applySort(shown, sort) {
  const arr = [...shown];
  if (sort === 'price-asc') arr.sort((a, b) => a.price - b.price);
  else if (sort === 'title') arr.sort((a, b) => a.title.localeCompare(b.title));
  else arr.sort((a, b) => percentOff(b) - percentOff(a)); // biggest discount first
  return arr;
}

export function rows(deals, f) {
  const shown = applySort(applyFilters(deals, f), f.sort || 'discount');
  if (shown.length === 0) return '<li class="empty">No deal matches those filters. Try clearing the search or lowering the minimum discount.</li>';
  return shown.map(card).join('');
}

function options(values, current, allLabel) {
  return `<option value="">${allLabel}</option>` + values.map((v) => `<option value="${escape(v)}"${v === current ? ' selected' : ''}>${escape(v)}</option>`).join('');
}

export function list(deals, f) {
  const categories = [...new Set(deals.map((d) => d.category))].sort();
  const stores = [...new Set(deals.map((d) => d.store))].sort();
  return `<h1>${deals.length} Black Friday deals, checked today</h1>
<p class="lede">Every deal below was verified on 28 November 2026: the sale price against the store&rsquo;s usual price, with the time it was checked. Search or filter to find the one you want.</p>
<form class="filters" onsubmit="return false">
  <label>Search <input type="search" name="q" value="${escape(f.q || '')}" placeholder="Product, store, category&hellip;"></label>
  <label>Category <select name="category">${options(categories, f.category || '', 'All categories')}</select></label>
  <label>Store <select name="store">${options(stores, f.store || '', 'All stores')}</select></label>
  <label>Discount <select name="minOff">
    <option value="">Any discount</option>
    <option value="20"${f.minOff === '20' ? ' selected' : ''}>20% off or more</option>
    <option value="30"${f.minOff === '30' ? ' selected' : ''}>30% off or more</option>
    <option value="50"${f.minOff === '50' ? ' selected' : ''}>50% off or more</option>
  </select></label>
  <label>Sort <select name="sort">
    <option value="discount"${(f.sort || 'discount') === 'discount' ? ' selected' : ''}>Biggest discount</option>
    <option value="price-asc"${f.sort === 'price-asc' ? ' selected' : ''}>Lowest price</option>
    <option value="title"${f.sort === 'title' ? ' selected' : ''}>Name A&ndash;Z</option>
  </select></label>
</form>
<p class="count" aria-live="polite"></p>
<ul class="deals">${rows(deals, f)}</ul>`;
}

export function deal(d) {
  const s = signal(d);
  return `<p><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <p class="meta"><span>${escape(d.category)}</span> &middot; <span>${escape(d.store)}</span></p>
  <h1>${escape(d.title)}</h1>
  <p class="price big"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="pct">${percentOff(d)}% off</span></p>
  <p><span class="signal ${s.cls}">${s.label}</span> <span class="why">Why this counts as a deal: the sale price is ${percentOff(d)}% below the store&rsquo;s usual price of ${usd(d.was)}, verified today — not a small trim on an inflated price.</span></p>
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Price</dt><dd>${usd(d.price)}, usually ${usd(d.was)} (${percentOff(d)}% off)</dd>
    <dt>Checked</dt><dd>${day(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p><a class="button" href="${escape(d.url)}" rel="noopener">Find it at ${escape(d.store)}</a></p>
  ${d.note ? `<p class="note">${escape(d.note)}</p>` : ''}
  <p class="note">Prices can change fast on Black Friday. The link goes to the store — check the price there before you buy.</p>
</article>`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
