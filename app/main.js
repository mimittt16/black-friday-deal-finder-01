// A deal finder: every deal and a page for each, on hash routes. The deals are in data.js, so the site needs no
// network to show them; each deal links out to its store.
//
//   #/            the list, with search and filters (category, store, minimum discount, sort)
//   #/deal/<id>   one deal
//
// window.__shotReady is false while a page renders and true once it is on screen, so a screenshot script knows when
// to capture.

import { deals } from './data.js';
import { deal, list, missing, rows } from './views.js';

const app = document.getElementById('app');

function readFilters() {
  const form = app.querySelector('.filters');
  if (!form) return { q: '', category: '', store: '', minOff: '', sort: 'discount' };
  const data = new FormData(form);
  return {
    q: data.get('q') ?? '',
    category: data.get('category') ?? '',
    store: data.get('store') ?? '',
    minOff: data.get('minOff') ?? '',
    sort: data.get('sort') ?? 'discount',
  };
}

function updateCount() {
  const count = app.querySelector('.count');
  const shown = app.querySelectorAll('.deals .card').length;
  if (count) count.textContent = `Showing ${shown} of ${deals.length} deals.`;
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : 'Not found'} | Black Friday Deal Finder`;
    app.innerHTML = found ? deal(found) : missing();
  } else {
    document.title = 'Black Friday Deal Finder';
    app.innerHTML = list(deals, readFilters());
    const form = app.querySelector('.filters');
    const shown = app.querySelector('.deals');
    const refresh = () => {
      const f = readFilters();
      shown.innerHTML = rows(deals, f);
      updateCount();
    };
    form.addEventListener('input', refresh);
    form.addEventListener('change', refresh);
    updateCount();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
