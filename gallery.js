const brands={triq:'TriQ',mahamentor:'Mahamentor',mahasiddhi:'Maha Siddhi'};
const nav=document.querySelector('nav'),filters=document.querySelector('.filters'),status=document.querySelector('[role=status]'),gallery=document.querySelector('#gallery');
const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
let brand,sequence=0,observer;
function button(label,action){const b=el('button',label);b.onclick=action;return b}
async function data(brand,id){const p=new URLSearchParams({brand});if(id)p.set('id',id);const r=await fetch('/api/gallery?'+p);if(!r.ok)throw Error();return r.json()}
async function preview(box,card,owner){
  for(const id of card.ids){if(!box.isConnected)return;try{const {url}=await data(owner,id);if(!box.isConnected)return;const f=el('iframe');f.title=card.name;f.allowFullscreen=true;f.referrerPolicy='no-referrer';f.src=url;box.replaceChildren(f);return}catch{}}
  box.replaceChildren(button('Retry preview',()=>{box.textContent='Loading preview…';preview(box,card,owner)}));
}
async function load(key){
  brand=key;const current=++sequence;history.replaceState(null,'','?brand='+key);observer?.disconnect();gallery.replaceChildren();filters.replaceChildren();status.textContent='Loading ads…';
  for(const b of nav.children)b.setAttribute('aria-pressed',b.dataset.brand===key);
  try{const {cards,partial}=await data(key);if(current!==sequence)return;
    const groups=Map.groupBy?Map.groupBy(cards,c=>c.product):cards.reduce((m,c)=>m.set(c.product,[...(m.get(c.product)||[]),c]),new Map());
    status.textContent=cards.length+' unique creatives'+(partial?' · Partial Meta inventory':'');
    function render(selected){observer?.disconnect();gallery.replaceChildren();for(const b of filters.children)b.setAttribute('aria-pressed',b.textContent===selected);
      observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);e.target.loadPreview()}},{rootMargin:'120px'});
      for(const [product,list] of [...groups].sort(([a],[b])=>a.localeCompare(b))){if(selected!=='All products'&&product!==selected)continue;const h=el('h2',product+' ');h.append(el('small',String(list.length)));gallery.append(h);const grid=el('div');grid.className='grid';gallery.append(grid);
        for(const c of list){const card=el('article'),box=el('div','Loading preview…');box.className='frame';card.append(el('h3',c.name),box);grid.append(card);box.loadPreview=()=>preview(box,c,key);observer.observe(box)}
      }
    }
    for(const name of ['All products',...Array.from(groups.keys()).sort()])filters.append(button(name,()=>render(name)));render('All products')
  }catch{if(current===sequence)status.replaceChildren('Could not load ads. ',button('Retry',()=>load(key)))}
}
for(const [id,name] of Object.entries(brands)){const b=button(name,()=>load(id));const img=el('img');img.src='/logos/'+id+(id==='mahasiddhi'?'.webp':'.png');img.alt='';b.prepend(img);b.dataset.brand=id;nav.append(b)}
const requested=new URLSearchParams(location.search).get('brand');load(Object.hasOwn(brands,requested)?requested:'triq');

try {
  if (localStorage.getItem('assignment-language') === 'te') {
    document.querySelector('.gallery-heading a').href = '/assignment/te/';
  }
} catch { /* The default assignment link works without storage. */ }
