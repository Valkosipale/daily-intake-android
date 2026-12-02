(function(root){
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const num=v=>{if(typeof v!=='number'&&typeof v!=='string')return null;const t=String(v).replace(/\s/g,'').replace(',','.');return /^\d+(?:\.\d+)?$/.test(t)&&Number.isFinite(Number(t))?Number(t):null;};
  function query(description){
    const force=/^\s*(?:product|label|tuote):/i.test(description);
    let text=String(description).replace(/^\s*(?:product|label|tuote):\s*/i,'').replace(/^\s*(?:how many calories in|calories in|nutrition for)\s+/i,'').replace(/^\s*(?:\d+(?:[.,]\d+)?\s*(?:x\s*)?|one\s+|a\s+|an\s+)/i,'').trim();
    const weight=text.match(/\b(\d+(?:[.,]\d+)?)\s*g\b/i);text=text.replace(/\b\d+(?:[.,]\d+)?\s*g\b/ig,'').trim();
    if(!force&&/^(?:how|what|why|can|could|please|estimate|recalculate|it is|this is|paljonko|kuinka|onko)\b/i.test(text))return null;
    if(!text||text.length>100||text.split(/\s+/).length>7||/https?:\/\//i.test(text))return null;
    if(!force&&/^(?:rice|chicken|salmon|beef|pork|pasta|potatoes?|milk|water|banana|apple|sandwich|burger|soup|salad|riisi|kana|lohi|peruna|maito|vesi)(?:\s|$)/i.test(text))return null;
    const words=norm(text);if(!words)return null;
    return {text:words,weight:weight?num(weight[1]):null};
  }
  // Only an explicit count on the label establishes the weight of one piece.
  function labelledPieces(p){
    const text=String(p.serving_size||'');
    const count=text.match(/(?:^|[^\d.,])(\d+)\s*(?:pieces?|bars?|mints?|sweets?|chocolates?|pcs?|kpl|palaa|pala|st[uü]ck|st[ .]|bitar)\b/i);
    const grams=text.match(/(\d+(?:[.,]\d+)?)\s*g\b/i);
    const weight=grams?num(grams[1]):p.serving_quantity_unit==='g'?num(p.serving_quantity):null;
    const n=count?Number(count[1]):0;
    return n>0&&n<=1000&&weight>0?{count:n,grams:weight,pieceGrams:weight/n}:null;
  }
  function options(p){
    const result=[],quantity=String(p.quantity||''),servingText=String(p.serving_size||'');
    const add=(kind,amount,unit,label)=>{if(amount>0&&!result.some(o=>o.amount===amount&&o.unit===unit))result.push({kind,amount,unit,label});};
    const multi=quantity.match(/(\d+)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*g\b/i);
    if(multi&&Number(multi[1])>1)add('piece',num(multi[2]),'g','one piece/bar from '+quantity);
    const explicit=labelledPieces(p),sg=servingText.match(/(\d+(?:[.,]\d+)?)\s*g\b/i);
    if(explicit)add('piece',explicit.pieceGrams,'g','one labelled piece');
    const net=p.product_quantity_unit==='g'?num(p.product_quantity):quantity.match(/^(\d+(?:[.,]\d+)?)\s*g\b/i)?.[1];
    const pack=num(net)||(multi?Number(multi[1])*num(multi[2]):null),servingG=sg?num(sg[1]):p.serving_quantity_unit==='g'?num(p.serving_quantity):null;
    if(!servingG||pack>=servingG)add('pack',pack,'g','whole pack'+(quantity?' ('+quantity+')':''));
    if(sg)add('serving',num(sg[1]),'g','label serving'+(explicit?'':' (may include several pieces)'));
    else if(p.serving_quantity_unit==='g')add('serving',num(p.serving_quantity),'g','label serving (check piece count)');
    // Volume is supported only through explicit per-serving nutrient values;
    // never turn millilitres into a fabricated gram weight.
    const vm=servingText.match(/(\d+(?:[.,]\d+)?)\s*ml\b/i);
    if(vm)add('volume',num(p.serving_quantity)||num(vm[1]),'ml','labelled liquid serving');
    const packMl=quantity.match(/^(\d+(?:[.,]\d+)?)\s*(ml|l)\b/i);
    if(packMl)add('volume',num(packMl[1])*(packMl[2].toLowerCase()==='l'?1000:1),'ml','whole bottle/can');
    return result.sort((a,b)=>a.unit.localeCompare(b.unit)||a.amount-b.amount);
  }
  function normalizedProduct(p){return {...p,brands:Array.isArray(p.brands)?p.brands.map(b=>b.replace(/^[a-z]{2}:/,'')).join(', '):p.brands||''};}
  function portionName(portion){
    if(!portion)return 'Enter portion weight';
    const title={pack:'Whole packet',piece:'One piece',serving:'One serving',volume:'One serving'}[portion.kind]||'One serving';
    return title+' · '+portion.amount+portion.unit;
  }
  function details(p){
    const countries=p.countries||p.countries_tags||[];
    return ['Open Food Facts (crowd-sourced)',p.brands,Array.isArray(countries)?countries.map(c=>c.replace(/^en:/,'').replace(/-/g,' ')).join(', '):countries,'Barcode '+p.code].filter(Boolean).join(' · ');
  }
  function candidates(hits){
    return hits.filter(p=>p&&!p.obsolete&&/^\d{8,14}$/.test(String(p.code))&&String(p.product_name||'').trim()).flatMap(raw=>{
      const p=normalizedProduct(raw),portions=options(p);
      return (portions.length?portions:[null]).map(portion=>({chain:'packaged',name:p.product_name+' — '+portionName(portion),details:details(p),aliases:[p.product_name,p.brands,String(p.code)],code:String(p.code),portion,product:p}));
    });
  }
  function products(choices,description){
    const codes=new Set(),groups=new Map(),q=query(description)?.text||'';
    for(const choice of choices){
      if(codes.has(choice.code))continue;codes.add(choice.code);
      const p=choice.product,opts=options(p),size=opts.find(o=>o.kind==='pack')||opts.find(o=>o.kind==='serving')||opts[0];
      const sizeText=size?size.amount+size.unit+(size.kind==='pack'?'':' serving'):'Size not listed';
      const title=String(p.product_name).trim(),key=norm(title)+'|'+sizeText;
      const row={...choice,portion:null,displaySize:size||null,name:title+' · '+sizeText,aliases:[...choice.aliases,p.quantity||''],details:details(p)};
      if(!groups.has(key))groups.set(key,{...row,alternatives:[]});else groups.get(key).alternatives.push(row);
    }
    const variant=row=>norm(String(row.product.product_name).replace(/\b\d+(?:[.,]\d+)?\s*(?:kg|g|ml|l)\b/gi,''));
    const score=row=>{const title=variant(row);return (title===q?0:title.startsWith(q)?1:2)*1000+title.length;};
    const order=root.SearchOrder||(typeof require==='function'?require('./search-order.js'):null);
    return order.sort([...groups.values()],(a,b)=>score(a)-score(b)||variant(a).localeCompare(variant(b))||a.code.localeCompare(b.code));
  }
  function toItem(product,portion){
    const p=normalizedProduct(product),n=p.nutriments||{},fields=[['energy-kcal','cal'],['proteins','protein'],['carbohydrates','carbs'],['fat','fat'],['fiber','fiber'],['salt','salt']],missing=[];
    const item={name:(p.product_name||p.brands||('Product '+p.code))+' ('+portion.amount+portion.unit+' '+portion.kind+')',source:'barcode',unit:'item',quantity:'1',barcode:String(p.code),perItemOrigin:'label',itemWeightG:portion.unit==='g'?String(portion.amount):'',hint:'Open Food Facts label data (crowd-sourced). One item = '+portion.label+', '+portion.amount+portion.unit+'. Check your package.',productContext:{source:'Open Food Facts (crowd-sourced)',barcode:String(p.code),brand:p.brands,productName:p.product_name,packageQuantity:p.quantity||'',servingLabel:p.serving_size||'',selectedPortion:portion}};
    for(const [key,field] of fields){
      let per100=num(n[key+'_100g']),perServing=num(n[key+'_serving']);
      if(key==='energy-kcal'){if(per100===null&&num(n['energy-kj_100g']??n.energy_100g)!==null)per100=num(n['energy-kj_100g']??n.energy_100g)/4.184;if(perServing===null&&num(n['energy-kj_serving']??n.energy_serving)!==null)perServing=num(n['energy-kj_serving']??n.energy_serving)/4.184;}
      if(key==='salt'){if(per100===null&&num(n.sodium_100g)!==null)per100=num(n.sodium_100g)*2.5;if(perServing===null&&num(n.sodium_serving)!==null)perServing=num(n.sodium_serving)*2.5;}
      const sq=num(p.serving_quantity),servingUnit=p.serving_quantity_unit||(/\d\s*ml\b/i.test(p.serving_size||'')?'ml':'g');
      const value=perServing!==null&&sq>0&&servingUnit===portion.unit?perServing*portion.amount/sq:(portion.unit==='g'||portion.unit==='ml')&&per100!==null?per100*portion.amount/100:null;
      if(value===null){item[field+'PerItem']='';missing.push(key);}else item[field+'PerItem']=value;
      item[field+'Per100']=(portion.unit==='g'||portion.unit==='ml')&&per100!==null?per100:'';
    }
    if(item.calPerItem==='')throw Error('This label has no usable calories for the selected portion. Try another record, your barcode, or an AI estimate.');
    if(portion.unit==='g'){
      item.unit='g';item.grams=String(portion.amount);
      for(const [,field] of fields) if(item[field+'Per100']==='' && item[field+'PerItem']!=='') item[field+'Per100']=item[field+'PerItem']*100/portion.amount;
    }
    if(portion.unit==='ml'){item.liquid=true;item.servingVolumeMl=portion.amount;}
    const pieces=labelledPieces(p);
    if(pieces && portion.unit==='g' && portion.kind==='serving' && Math.abs(portion.amount-pieces.grams)<0.01){
      item.itemWeightG=String(pieces.pieceGrams);
      item.quantity=String(pieces.count);
      for(const [,field] of fields) if(item[field+'PerItem']!=='') item[field+'PerItem']/=pieces.count;
      item.productContext.labelPieceCount=pieces.count;
      item.productContext.labelPieceWeightG=pieces.pieceGrams;
      item.hint+=' This serving contains '+pieces.count+' pieces. Per item means one piece ('+pieces.pieceGrams+'g).';
    }
    item.productContext.missingNutrients=missing;
    if(missing.length)item.hint+=' Not listed: '+missing.join(', ')+'. Blank values are unknown, not confirmed zero.';
    return item;
  }
  async function search(description,read){
    const q=query(description);if(!q)return [];
    const term=q.text.replace(/[^a-z0-9 ]/g,' ')+(q.weight?' product_quantity:'+q.weight:'');
    const fields='&page_size=60&sort_by=-popularity_key';
    const urls=['https://search.openfoodfacts.org/search?q='+encodeURIComponent(term+' countries:"en:finland"')+fields,'https://search.openfoodfacts.org/search?q='+encodeURIComponent(term)+fields];
    const replies=await Promise.allSettled(urls.map(url=>read(url)));const seen=new Set(),hits=[];
    for(const response of replies)if(response.status==='fulfilled'){const data=typeof response.value==='string'?JSON.parse(response.value):response.value;for(const p of data.hits||[])if(!seen.has(p.code)){seen.add(p.code);hits.push(p);}}
    if(replies.every(r=>r.status==='rejected'))throw Error('Product-label search is unavailable. Try scanning the barcode or choose an AI estimate.');
    const words=q.text.split(' ');
    return candidates(hits.filter(p=>words.every(w=>norm((p.product_name||'')+' '+(p.brands||[])).includes(w))));
  }
  const api={query,labelledPieces,options,candidates,products,portionName,toItem,search};root.PackagedFood=api;if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);
