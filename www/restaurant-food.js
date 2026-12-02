(function(root){
  const ORIGIN='https://www.mcdonalds.com';
  function source(description){
    const link=String(description).match(/https?:\/\/[^\s<>"']+/i);
    if(link){
      const u=new URL(link[0].replace(/[),;.]+$/,''));
      if(!['www.mcdonalds.com','mcdonalds.com'].includes(u.hostname))return null;
      if(u.protocol!=='https:'||u.port||!/^\/fi\/fi-fi\/tuote\/[a-z0-9-]+\.html$/.test(u.pathname))throw new Error('Official import currently supports Finnish McDonald’s product links only.');
      return ORIGIN+u.pathname;
    }
    const text=String(description).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').replace(/\bmc\s+donalds?\b/g,'mcdonalds').replace(/^\s*\d+(?:[.,]\d+)?\s*(?:x\s*)?/,'').replace(/[().,]/g,' ').replace(/\s+/g,' ').trim();
    const aliases=["mcdonalds double cheeseburger","mcdonalds double cheeseburgers","mcdonalds finland double cheeseburger","mcdonalds double cheeseburger finland","mcdonalds tuplajuustohampurilainen","tuplajuustohampurilainen mcdonalds"];
    if(aliases.includes(text))return ORIGIN+'/fi/fi-fi/tuote/tuplajuustohampurilainen.html';
    return null;
  }
  function number(value){
    if(typeof value!=='string'&&typeof value!=='number')return null;
    const text=String(value).replace(/\s/g,'').replace(',','.');
    if(!/^\d+(?:\.\d+)?$/.test(text))return null;
    const n=Number(text);return Number.isFinite(n)?n:null;
  }
  function mapProduct(data,url,quantity=1){
    const product=data?.item,raw=product?.nutrient_facts?.nutrient;
    if(!product||!Array.isArray(raw))throw new Error('Official page returned no usable nutrition data.');
    const fields=[['energy_kcal','cal'],['protein','protein'],['carbohydrate','carbs'],['fat','fat'],['fibre','fiber'],['salt','salt']];
    const item={name:(product.item_marketing_name||product.item_name||'').trim()+" (McDonald's Finland)",unit:'item',quantity:String(quantity),perItemOrigin:'official',source:'official',hint:"Official McDonald's Finland nutrition · per item/serving.",productContext:{source:"Official McDonald's Finland nutrition",url,productId:String(product.item_id)}};
    for(const [key,field] of fields){
      const nutrient=raw.find(n=>n.nutrient_name_id===key),value=number(nutrient?.value);
      if(value===null)throw new Error('Official nutrition is missing '+key+'. No incomplete item was added.');
      item[field+'PerItem']=value;
      const per100=number(nutrient.hundred_g_per_product);
      if(per100!==null)item[field+'Per100']=per100;
    }
    if(!product.item_marketing_name&&!product.item_name)throw new Error('Official product name is missing.');
    const weight=raw.find(n=>n.nutrient_name_id==='primary_serving_size'&&n.uom==='g');
    const grams=number(weight?.value);
    item.itemWeightG=grams>0?String(grams):'';
    if(grams>0)item.productContext.labelDerivedPieceWeightG=grams;
    return item;
  }
  function count(description){const m=String(description).match(/^\s*(\d+(?:[.,]\d+)?)\s*(?:x\s*)?(?=[a-zA-Zh])/);return m&&number(m[1])>0?number(m[1]):1;}
  async function lookup(description,read){
    const url=source(description);if(!url)return null;
    const html=await read(url);
    if(typeof html!=='string'||!html.includes('data-site-country="FI"'))throw new Error('Could not identify the official Finnish product page.');
    const id=html.match(/data-product-id=["'](\d+)["']/)?.[1];
    if(!id)throw new Error('Official product page has no nutrition identifier.');
    const response=await read(ORIGIN+'/dnaapp/itemDetails?country=FI&language=fi&showLiveData=true&item='+id);
    const data=typeof response==='string'?JSON.parse(response):response;
    if(String(data?.item?.item_id)!==id)throw new Error('Official nutrition does not match the requested product.');
    return mapProduct(data,url,count(description));
  }
  const api={source,number,mapProduct,lookup};root.RestaurantFood=api;if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);
