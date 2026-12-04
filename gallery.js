import {createGalleryGrid, galleryData} from './previews.js';

const brands = {triq: 'TriQ', mahamentor: 'Mahamentor', mahasiddhi: 'Maha Siddhi'};
const nav = document.querySelector('.brands');
const filters = document.querySelector('.filters');
const status = document.querySelector('[role=status]');
const gallery = document.querySelector('#gallery');
const liveLink = document.querySelector('#live-grand-restore');
const previews = createGalleryGrid();
let sequence = 0;

function button(label, action) {
  const node = document.createElement('button');
  node.textContent = label;
  node.onclick = action;
  return node;
}

async function load(brand) {
  const current = ++sequence;
  history.replaceState(null, '', '?brand=' + brand);
  previews.clear();
  gallery.replaceChildren();
  filters.replaceChildren();
  liveLink.hidden = brand !== 'triq';
  status.textContent = 'Loading ads…';
  for (const tab of nav.children) tab.setAttribute('aria-pressed', tab.dataset.brand === brand);
  try {
    const {cards, partial} = await galleryData(brand);
    if (current !== sequence) return;
    const groups = new Map();
    for (const card of cards) {
      if (!groups.has(card.product)) groups.set(card.product, []);
      groups.get(card.product).push(card);
    }
    const names = Array.from(groups.keys()).sort((a, b) => a.localeCompare(b));
    status.textContent = cards.length + ' unique creatives' + (partial ? ' · Partial Meta inventory' : '');
    function render(selected) {
      previews.clear();
      gallery.replaceChildren();
      for (const filter of filters.children) filter.setAttribute('aria-pressed', filter.textContent === selected);
      for (const product of names) {
        if (selected !== 'All products' && product !== selected) continue;
        const list = groups.get(product);
        const heading = document.createElement('h2');
        const count = document.createElement('small');
        count.textContent = list.length;
        heading.append(product + ' ', count);
        const grid = document.createElement('div');
        grid.className = 'grid';
        for (const card of list) grid.append(previews.card(card, brand));
        gallery.append(heading, grid);
      }
    }
    for (const name of ['All products', ...names]) filters.append(button(name, () => render(name)));
    render('All products');
  } catch {
    if (current === sequence) status.replaceChildren('Could not load ads. ', button('Retry', () => load(brand)));
  }
}

for (const [id, name] of Object.entries(brands)) {
  const tab = button(name, () => load(id));
  const logo = document.createElement('img');
  logo.src = '/logos/' + id + (id === 'mahasiddhi' ? '.webp' : '.png');
  logo.alt = '';
  tab.prepend(logo);
  tab.dataset.brand = id;
  nav.append(tab);
}
const requested = new URLSearchParams(location.search).get('brand');
load(Object.hasOwn(brands, requested) ? requested : 'triq');

try {
  if (localStorage.getItem('assignment-language') === 'te') {
    document.querySelector('.assignment-link').href = '/assignment/te/';
  }
} catch { /* The default assignment link works without storage. */ }
