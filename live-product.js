import {createGalleryGrid, galleryData} from './previews.js';

const grid = document.querySelector('#gallery');
const status = document.querySelector('[role=status]');
const count = document.querySelector('#count');
const refresh = document.querySelector('#refresh');
const previews = createGalleryGrid();
const checkedTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
});
let loaded = false;

async function load() {
  refresh.disabled = true;
  status.textContent = loaded ? 'Checking live ads…' : 'Loading live ads…';
  try {
    const {cards, partial, updatedAt} = await galleryData('triq', {collection: 'grand-restore'});
    const current = new Map(Array.from(grid.children, node => [node.dataset.ids, node]));
    const keep = new Set();
    for (const card of cards) {
      const key = card.ids.join(',');
      let node = current.get(key);
      if (!node || node.querySelector('h3').textContent !== card.name) {
        node = previews.card(card, 'triq');
        node.dataset.ids = key;
        grid.append(node);
      }
      keep.add(node);
    }
    for (const node of current.values()) {
      if (!keep.has(node)) previews.remove(node);
    }
    count.textContent = String(cards.length);
    const messages = [];
    if (partial) messages.push('Meta returned a partial list. Some live ads may be missing.');
    if (!partial && !cards.length) messages.push('No Grand Restore ads are active right now.');
    const when = updatedAt && new Date(updatedAt);
    if (when && Number.isFinite(when.getTime())) messages.push('Checked ' + checkedTime.format(when) + ' IST');
    status.textContent = messages.join(' · ');
    loaded = true;
  } catch {
    status.textContent = loaded
      ? 'Refresh failed. Showing the last loaded ads.'
      : 'Could not load live ads. Select Refresh to try again.';
  } finally {
    refresh.disabled = false;
  }
}

refresh.addEventListener('click', load);
load();
