const brands = new Set(['triq','mahamentor','mahasiddhi']);
const products = [[/offer|discount|buy\s*\d+\s*get|\bbogo\b/i,'Offers'],[/dia\s*grand/i,'DiaGrand'],[/dia\s*restore/i,'DiaRestore'],[/grand\s*restore/i,'Grand Restore'],[/grand\s*walk/i,'Grand Walk'],[/gluta\s*delight/i,'Gluta Delight'],[/haveela/i,'Haveela'],[/youtube\s*course/i,'YouTube & Instagram Creator Course'],[/kashi\s*deepa/i,'Kashi Deepa'],[/temple\s*tour/i,'Temple Tour']];
function classify(ad) {
  const fields=[ad.campaignName,ad.adsetName,ad.name].map(v=>v||'');
  if(fields.some(v=>products[0][0].test(v)))return 'Offers';
  return productName(fields);
}
function productName(fields) {
  for(const value of fields){const match=products.slice(1).find(([rule])=>rule.test(value));if(match)return match[1];}
  return 'Unclassified';
}
export default async function handler(req,res){
  const {brand,id,collection}=req.query;
  const liveGrandRestore=collection==='grand-restore' && brand==='triq' && id===undefined;
  if(req.method!=='GET'||!brands.has(brand)||(id!==undefined&&!/^\d{1,30}$/.test(id))||(collection!==undefined&&!liveGrandRestore))return res.status(400).json({error:'Invalid request'});
  try{
    const url=new URL('/api/admin/'+(id?'ad-preview':'creative-inventory'),'https://mahamentor-admin.vercel.app');
    url.searchParams.set('brand',brand);if(id)url.searchParams.set('id',id);
    const r=await fetch(url,{signal:AbortSignal.timeout(55000)});if(!r.ok)throw Error();
    const d=await r.json();
    if(id){if(!d.url)throw Error();return res.json({url:d.url});}
    const groups=new Map();
    for(const ad of d.inventory.ads){
      if(liveGrandRestore && (ad.effectiveStatus!=='ACTIVE' || productName([ad.campaignName,ad.adsetName,ad.name])!=='Grand Restore'))continue;
      const key=ad.creativeKey||'ad:'+ad.id;
      const rows=groups.get(key)||[];rows.push(ad);groups.set(key,rows);
    }
    const cards=[...groups.values()].map(rows=>{
      rows.sort((a,b)=>Number(b.effectiveStatus==='ACTIVE')-Number(a.effectiveStatus==='ACTIVE')||a.id.localeCompare(b.id));
      if(liveGrandRestore)return {name:rows[0].name,ids:rows.map(x=>x.id),product:'Grand Restore'};
      const labels=rows.map(classify);return {name:rows[0].name,ids:rows.map(x=>x.id),product:labels.includes('Offers')?'Offers':labels.find(x=>x!=='Unclassified')||'Unclassified'};
    });
    if(liveGrandRestore){
      res.setHeader('Cache-Control','no-store');
      return res.json({cards,partial:d.inventory.partial!==false,updatedAt:d.inventory.updatedAt||null});
    }
    res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=3600');return res.json({cards,partial:Boolean(d.inventory.partial)});
  }catch{return res.status(502).json({error:'Temporarily unavailable'});}
}
