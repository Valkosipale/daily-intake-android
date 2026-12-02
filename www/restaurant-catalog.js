(function(root){
  const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&amp;/g,' and ').replace(/[’'®™]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const decode=s=>String(s).replace(/&quot;/g,'"').replace(/&#0?39;|&apos;/g,"'").replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
  const plain=s=>decode(String(s).replace(/<[^>]*>/g,' ').replace(/[\u200b-\u200f\u2060-\u206f\ufeff]/g,'').replace(/\s+/g,' ')).trim();
  function chainFor(text){
    const link=String(text).match(/https?:\/\/[^\s<>"']+/i);
    if(link){
      const u=new URL(link[0].replace(/[),;.]+$/,'')),host=u.hostname.replace(/^www\./,'');
      if(!['mcdonalds.com','burgerking.fi','subway.fi'].includes(host))return root.RestaurantExtra?.chainFor(text)||null;
      if(u.protocol!=='https:'||u.port)throw Error('Use an official HTTPS product link.');
      if(host==='mcdonalds.com'){if(!/^\/fi\/fi-fi\/tuote\/[a-z0-9-]+\.html$/.test(u.pathname))throw Error('Official lookup currently supports Finnish product pages only.');return 'mcd';}
      if(host==='burgerking.fi'){if(!/^\/tuote\/[a-z0-9-]+\/?$/.test(u.pathname))throw Error('Paste a Burger King Finland product link or search its name.');return 'bk';}
      if(!/^\/fi\/product\/[a-zA-Z0-9_-]+\/?$/.test(u.pathname))throw Error('Paste a Subway Finland product link or search its name.');return 'subway';
    }
    const s=normalize(text);
    if(/\bsubway\b|subway\.fi/.test(text.toLowerCase()))return 'subway';
    if(/\bburger\s*king\b|\bbk\b/.test(s)||/burgerking\.fi/.test(text))return 'bk';
    if(/\bmc\s*donalds?\b|\bmcd\b|\bmakkari\b/.test(s)||/mcdonalds\.com/.test(text))return 'mcd';
    return root.RestaurantExtra?.chainFor(text)||null;
  }
  function searchTerm(text){
    return normalize(root.RestaurantExtra?root.RestaurantExtra.stripChain(text):text).replace(/^\d+(?: \d+)?\s*(?:x\s*)?/,'').replace(/\b(?:mc donalds?|mcdonalds?|mcd|burger\s*king|bk|subway|finland|suomi)\b/g,' ').replace(/\b(?:15|30) cm\b/g,' ').replace(/\s+/g,' ').trim();
  }
  function rank(items,text){
    let query=searchTerm(text);
    const aliases={'double cheeseburger':'tuplajuustohampurilainen','cheeseburger':'juustohampurilainen','hamburger':'hampurilainen','chicken teriyaki':'kana teriyaki','fries':'ranskalaiset','french fries':'ranskalaiset','nuggets':'chickenmcnuggets','chicken nuggets':'chickenmcnuggets'};
    if(aliases[query])query=aliases[query];
    if(!query)return items;
    const exact=items.filter(i=>[i.name,...(i.aliases||[])].some(n=>normalize(n)===query));
    // Keep distinct named products separate; substring matches require user choice.
    if(exact.length)return exact;
    const words=query.split(' ');
    return items.filter(i=>words.every(w=>normalize(i.name+' '+(i.aliases||[]).join(' ')).split(' ').some(token=>token.startsWith(w))));
  }
  function mcdMenu(html){
    const urls=[...String(html).matchAll(/<loc>(https:\/\/www\.mcdonalds\.com\/fi\/fi-fi\/tuote\/[a-z0-9-]+\.html)<\/loc>/g)].map(m=>m[1]);
    if(!urls.length)throw Error('Official McDonald’s Finland menu could not be read.');
    return [...new Set(urls)].map(url=>({chain:'mcd',name:url.split('/').pop().replace('.html','').replace(/-/g,' '),url}));
  }
  function bkMenu(html){
    const match=String(html).match(/data-products='([^']+)'/);
    if(!match)throw Error('Official Burger King Finland menu could not be read.');
    const data=JSON.parse(decode(match[1]));
    return data.filter(p=>typeof p.url==='string'&&/^https:\/\/burgerking\.fi\/tuote\/[a-z0-9-]+\/$/.test(p.url)).map(p=>({chain:'bk',name:plain(p.title),url:p.url}));
  }
  function bkProduct(html,url){
    const title=String(html).match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
    if(!title)throw Error('Burger King product name is missing.');
    const value=key=>{
      const marker='bk-nutr-val-'+key+'"',start=html.indexOf(marker);
      if(start<0)throw Error('Official Burger King nutrition is missing '+key+'.');
      const end=html.indexOf('class="table-row',start+marker.length);
      const section=html.slice(start,end<0?start+1800:end);
      const tags=[...section.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)];
      const text=plain(tags[1]?.[1]||'');
      const m=text.match(key==='energy_kcal'?/([\d\s,.]+)\s*kcal/i:/^([\d\s,.]+)\s*g\b/i);
      const n=m?Number(m[1].replace(/\s/g,'').replace(',','.')):NaN;
      if(!Number.isFinite(n)||n<0)throw Error('Official Burger King value is invalid: '+key);return n;
    };
    const item={name:plain(title[1])+' (Burger King Finland)',source:'official',unit:'item',quantity:'1',perItemOrigin:'official',itemWeightG:String(value('weight')),hint:'Official Burger King Finland nutrition · standard product, one serving.',productContext:{source:'Official Burger King Finland nutrition',url}};
    for(const [key,field] of [['energy_kcal','cal'],['protein','protein'],['carbohydrate','carbs'],['fat','fat'],['fiber','fiber'],['salt','salt']])item[field+'PerItem']=value(key);
    return item;
  }
  function subwayItems(reference){return reference.items.map(row=>({chain:'subway',name:row.name+' — '+row.kind+' ('+row.grams+' g reference)',aliases:[row.name,row.english],url:reference.sourceUrl,row}));}
  function subwayCurrent(html,reference){
    const links=[...String(html).matchAll(/<a\b[^>]*href="(https:\/\/cdn\.sanity\.io\/files\/1w9rgnk1\/production\/[a-f0-9]+\.pdf)"[^>]*>([\s\S]*?)<\/a>/g)];
    const nutrition=links.find(m=>plain(m[2]).includes('Ravintoainetaulukko'));
    if(!nutrition||nutrition[1]!==reference.sourceUrl)throw Error('Subway’s official nutrition document has changed or could not be verified. No old reference values were imported.');
  }
  function subwayProduct(candidate,reference){
    const row=candidate.row,item={name:row.name+' — '+row.kind+' (Subway Finland)',source:'official',unit:'item',quantity:'1',itemWeightG:String(row.grams),perItemOrigin:'official',hint:'Official Finnish reference portion ('+reference.edition+'). '+reference.recipeNote,productContext:{source:'Official Subway Finland reference recipe',url:reference.sourceUrl,edition:reference.edition,recipe:reference.recipeNote}};
    for(const field of ['cal','protein','carbs','fat','fiber','salt']){if(!Number.isFinite(row[field])||row[field]<0)throw Error('Subway reference data is incomplete.');item[field+'PerItem']=row[field];}
    return item;
  }
  function create(read,loadReference,loadExtraReference){
    const cache={};
    async function catalog(chain){
      if(!cache[chain])cache[chain]=(async()=>{
        if(chain==='mcd')return mcdMenu(await read('https://www.mcdonalds.com/fi/fi-fi.sitemap.xml'));
        if(chain==='bk')return bkMenu(await read('https://burgerking.fi/tuotteet/'));
        if(root.RestaurantExtra?.info[chain])return root.RestaurantExtra.catalog(chain,read,loadExtraReference);
        const ref=await loadReference();subwayCurrent(await read(ref.sourcePage),ref);return subwayItems(ref);
      })().catch(error=>{delete cache[chain];throw error});return cache[chain];
    }
    async function lookup(description,choose){
      const chain=chainFor(description);if(!chain)return null;
      if(/\b(?:usa|united states|sweden|sverige|germany|deutschland|uk)\b/.test(normalize(description)))throw Error('Official lookup uses Finnish menus only. Specify a Finnish product or use a clearly labelled estimate.');
      if(chain==='subway'&&/\b30\s*cm\b|\bfootlong\b/i.test(description))return (await choose([],chain,'The official Finnish table lists 15 cm reference subs. A custom 30 cm order needs a separate estimate.'))?.estimate?{useAI:true}:null;
      if(/\b(?:without|no sauce|extra cheese|ei kastiketta|ilman|lisa?juusto)\b/.test(normalize(description)))return (await choose([],chain,'Official nutrition covers a standard recipe. This modified order needs a clearly labelled AI estimate.'))?.estimate?{useAI:true}:null;
      const url=description.match(/https?:\/\/[^\s<>"']+/i)?.[0].replace(/[),;.]+$/,'');
      let items=await catalog(chain),matches,preselected=null;
      if(url){const u=new URL(url);if(root.RestaurantExtra?.info[chain])matches=items.filter(i=>new URL(i.url).pathname===u.pathname||i.url===url);else if(chain==='bk')matches=items.filter(i=>i.url==='https://burgerking.fi'+u.pathname.replace(/\/?$/,'/'));else if(chain==='mcd')matches=items.filter(i=>i.url==='https://www.mcdonalds.com'+u.pathname);else {const html=await read('https://www.subway.fi'+u.pathname);const title=html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1];if(!title)throw Error('Subway product name could not be read. Search by filling/name instead.');matches=rank(items,plain(title));}}
      else matches=rank(items,description);
      if(!matches?.length){const selected=await choose(items,chain,'No exact name match. Search or choose the correct standard product below, or use an AI estimate.');if(!selected)return null;if(selected.estimate)return {useAI:true};matches=[selected];preselected=selected;}
      // Subway is always a conscious reference-recipe choice. Sizes/ingredients
      // can change actual nutrition even when a product name matches exactly.
      const candidate=preselected||(matches.length===1&&!['subway','koti','taco'].includes(chain)?matches[0]:await choose(matches,chain));
      if(!candidate)return null;
      if(candidate.estimate)return {useAI:true};
      let item;
      if(root.RestaurantExtra?.info[chain])item=await root.RestaurantExtra.product(candidate,read);
      else if(chain==='bk')item=bkProduct(await read(candidate.url),candidate.url);
      else if(chain==='mcd')item=await root.RestaurantFood.lookup(candidate.url,read);
      else {const ref=await loadReference();subwayCurrent(await read(ref.sourcePage),ref);item=subwayProduct(candidate,ref);}
      const count=description.match(/^\s*(\d+(?:[.,]\d+)?)\s*(?:x\s*)?(?=[a-zA-Zh])/);if(count&&Number(count[1].replace(',','.'))>0)item.quantity=count[1].replace(',','.');
      return item;
    }
    return {lookup};
  }
  const api={create,chainFor,rank,mcdMenu,bkMenu,bkProduct,subwayItems,subwayCurrent,subwayProduct};root.RestaurantCatalog=api;if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);
