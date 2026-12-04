export async function galleryData(brand, options = {}) {
  const query = new URLSearchParams({brand, ...options});
  const response = await fetch('/api/gallery?' + query);
  if (!response.ok) throw new Error('Gallery unavailable');
  return response.json();
}

export function createGalleryGrid() {
  const pending = new Map();
  const layouts = new Map();
  const lazy = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      lazy.unobserve(entry.target);
      pending.get(entry.target)?.();
      pending.delete(entry.target);
    }
  }, {rootMargin: '200px'});

  const resize = new ResizeObserver(entries => {
    for (const {target} of entries) layouts.get(target)?.();
  });

  function card(creative, brand) {
    const article = document.createElement('article');
    const heading = document.createElement('h3');
    heading.textContent = creative.name;
    const box = document.createElement('div');
    box.className = 'frame';
    box.textContent = 'Loading preview…';
    const load = async () => {
      for (const id of creative.ids) {
        if (!box.isConnected) return;
        try {
          const {url} = await galleryData(brand, {id});
          if (!box.isConnected) return;
          const frame = document.createElement('iframe');
          frame.title = creative.name;
          frame.allowFullscreen = true;
          frame.referrerPolicy = 'no-referrer';
          frame.src = url;
          // Meta's feed uses a fixed mobile canvas. Leave room for portrait video
          // and expanded ad copy, then scale that canvas to the available width.
          const width = 335;
          const height = 1100;
          frame.width = width;
          frame.height = height;
          const layout = () => {
            const scale = box.clientWidth / width;
            box.style.height = Math.ceil(height * scale) + 'px';
            frame.style.transform = 'scale(' + scale + ')';
          };
          box.replaceChildren(frame);
          layouts.set(box, layout);
          resize.observe(box);
          layout();
          return;
        } catch {
          // A creative can have more than one eligible placement.
        }
      }
      if (!box.isConnected) return;
      const retry = document.createElement('button');
      retry.textContent = 'Retry preview';
      retry.onclick = () => {
        box.textContent = 'Loading preview…';
        load();
      };
      box.replaceChildren(retry);
    };
    article.append(heading, box);
    pending.set(box, load);
    lazy.observe(box);
    return article;
  }

  return {
    card,
    remove(article) {
      const box = article.querySelector('.frame');
      lazy.unobserve(box);
      resize.unobserve(box);
      pending.delete(box);
      layouts.delete(box);
      article.remove();
    },
    clear() {
      lazy.disconnect();
      resize.disconnect();
      pending.clear();
      layouts.clear();
    },
  };
}
