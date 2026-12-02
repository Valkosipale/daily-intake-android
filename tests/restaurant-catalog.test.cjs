const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const C=require('../www/restaurant-catalog.js');require('../www/restaurant-food.js');const ref=require('../www/subway-reference.json');
const bkHTML=fs.readFileSync('tests/fixtures/bk-whopper-nutrition.html','utf8');const subwayPage='<a href="'+ref.sourceUrl+'"><b>Ravintoainetaulukko</b></a>';
test('Burger King official table imports Finnish per-serving energy and macros',()=>{const p=C.bkProduct(bkHTML,'https://burgerking.fi/tuote/whopper/');assert.equal(p.calPerItem,617);assert.equal(p.itemWeightG,'285');assert.equal(p.proteinPerItem,28.4);assert.equal(p.saltPerItem,2.8);assert.equal(p.unit,'item');assert.equal(p.quantity,'1');assert.throws(()=>C.bkProduct(bkHTML.replace(/bk-nutr-val-salt/g,'missing'),'url'),/missing salt/)});
test('catalogue matching preserves exact variants and asks for ambiguous sizes',()=>{
 const xml='<loc>https://www.mcdonalds.com/fi/fi-fi/tuote/big-mac.html</loc><loc>https://www.mcdonalds.com/fi/fi-fi/tuote/tuplajuustohampurilainen.html</loc><loc>https://www.mcdonalds.com/fi/fi-fi/tuote/ranskalaiset-pieni.html</loc><loc>https://www.mcdonalds.com/fi/fi-fi/tuote/ranskalaiset-iso.html</loc>';
 const items=C.mcdMenu(xml);assert.equal(C.rank(items,'McDonalds Big Mac')[0].name,'big mac');assert.equal(C.rank(items,'2 McDonalds Double Cheeseburger')[0].name,'tuplajuustohampurilainen');assert.equal(C.rank(items,'McDonalds fries').length,2);
 const bk=C.bkMenu("<div data-products='"+JSON.stringify([{title:'WHOPPER®',url:'https://burgerking.fi/tuote/whopper/'},{title:'Double WHOPPER®',url:'https://burgerking.fi/tuote/double-whopper/'}])+"'>");assert.equal(C.rank(bk,'Burger King Whopper').length,1);assert.equal(C.rank(bk,'Burger King Whopper')[0].name,'WHOPPER®');
});
test('Subway references explicitly distinguish sub, salad and wrap; data changes fail closed',()=>{
 C.subwayCurrent(subwayPage,ref);assert.throws(()=>C.subwayCurrent(subwayPage.replace('e2b67d11','00000000'),ref),/changed/);
 const candidates=C.rank(C.subwayItems(ref),'Subway Chicken Teriyaki');assert.equal(candidates.length,3);const sub=candidates.find(c=>c.row.kind==='15 cm sub'),item=C.subwayProduct(sub,ref);assert.equal(item.calPerItem,270);assert.equal(item.itemWeightG,'226');assert.match(item.name,/15 cm/);assert.match(item.hint,/sauces/i);
 for(const row of ref.items)for(const key of ['grams','cal','protein','carbs','fat','fiber','salt'])assert.ok(Number.isFinite(row[key])&&row[key]>=0);
});
test('official lookup is free of AI calls and keeps explicit counts',async()=>{
 const menu="<div data-products='"+JSON.stringify([{title:'WHOPPER®',url:'https://burgerking.fi/tuote/whopper/'}])+"'>";
 const client=C.create(async url=>url.endsWith('tuotteet/')?menu:bkHTML,async()=>ref);
 const item=await client.lookup('2 Burger King Whopper',()=>{throw Error('Exact standard product should not ask again')});assert.equal(item.quantity,'2');assert.equal(item.calPerItem,617);
});
test('Subway always asks to confirm reference recipe, only once even after no exact match',async()=>{
 const client=C.create(async()=>subwayPage,async()=>ref);let choices=0;
 const item=await client.lookup('Subway unknown name',async list=>{choices++;return list.find(i=>i.row.english==='Chicken Teriyaki Sub')});assert.equal(choices,1);assert.equal(item.calPerItem,270);
 const cancelled=await client.lookup('Subway Kana Teriyaki',async()=>null);assert.equal(cancelled,null);
 const fallback=await client.lookup('Subway 30cm chicken teriyaki',async list=>{assert.equal(list.length,0);return {estimate:true}});assert.equal(fallback.useAI,true);
});
test('official hosts and Finnish routes are required; modified recipes cannot silently become standard',async()=>{
 assert.equal(C.chainFor('https://burgerking.fi.evil.example/tuote/whopper/'),null);assert.equal(C.chainFor('Burger King Whopper'),'bk');assert.equal(C.chainFor('Subway tuna'),'subway');assert.throws(()=>C.chainFor('https://www.mcdonalds.com/us/en-us/product/big-mac.html'),/Finnish/);
 const client=C.create(async()=>{throw Error('No network needed')},async()=>ref);const selected=await client.lookup('Burger King Whopper without mayo',async list=>{assert.equal(list.length,0);return {estimate:true}});assert.equal(selected.useAI,true);
});
