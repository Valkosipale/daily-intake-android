const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
const html=fs.readFileSync('www/index.html','utf8');
function setup(){const c=vm.createContext({});vm.runInContext(html.slice(html.indexOf('function parseMacroJSON('),html.indexOf('// Builds the prompt parts')),c);vm.runInContext(html.slice(html.indexOf('function parsePhotoItems('),html.indexOf('async function requestPhotoEstimates(')),c);return c;}
const food=(name,indices,calories)=>({food_name:name,photo_indices:indices,calories_per_100g:calories,protein_per_100g:2,carbs_per_100g:20,fat_per_100g:1,fiber_per_100g:1,salt_per_100g:0.5});
test('distinct products retain separate nutrition and relevant photo indices',()=>{
 const items=setup().parsePhotoItems(JSON.stringify({items:[food('Gochujang',[1],200),food('Sweet sauce',[2],100)]}),2);
 assert.equal(items.length,2);assert.equal(items[0].estimate.calPer100,200);assert.equal(items[1].estimate.calPer100,100);assert.equal(items[0].photoIndices[0],1);assert.equal(items[1].photoIndices[0],2);assert.equal(items[0].estimate.typicalWeightG,0);
});
test('multiple views may support one product, and one image may show separate foods',()=>{
 const c=setup();const grouped=c.parsePhotoItems(JSON.stringify({items:[food('Bottle',[1,2,2],100)]}),2);assert.equal(grouped.length,1);assert.equal(grouped[0].photoIndices.length,2);
 assert.equal(c.parsePhotoItems(JSON.stringify({items:[food('A',[1],100),food('B',[1],200)]}),1).length,2);
});
test('invalid food lists, incomplete nutrients and invalid photo mappings are rejected',()=>{
 const c=setup();const incomplete=food('Bad',[2],100);delete incomplete.salt_per_100g;
 for(const response of [null,{items:[]},{items:[food('A',[1],100),incomplete]},{items:[food('A',[0],100)]},{items:[food('A',[3],100)]},{items:[food('A',[],100)]},{items:[food('A',['1'],100)]}])assert.throws(()=>c.parsePhotoItems(JSON.stringify(response),2));
});
test('legacy typical_weight_g cannot override the explicit photo portion field',()=>{
 const f={...food('Sauce',[1],100),typical_weight_g:500};assert.equal(setup().parsePhotoItems(JSON.stringify({items:[f]}),1)[0].estimate.typicalWeightG,0);
});
test('photo analysis accepts more than twenty distinct foods without an app count cap',()=>{
 const foods=Array.from({length:25},(_,i)=>food('Food '+i,[1],100+i));
 assert.equal(setup().parsePhotoItems(JSON.stringify({items:foods}),1).length,25);
});

test('prepared meals prefill estimated total portion while packaged products remain unweighed',()=>{
 const meal={...food('Roasted vegetable meal',[1,2],120),is_prepared_meal:true,estimated_portion_grams:350};
 const items=setup().parsePhotoItems(JSON.stringify({items:[meal,food('Sauce bottle',[2],200)]}),2);
 assert.equal(items.length,2);assert.equal(items[0].estimate.typicalWeightG,350);
 assert.match(items[0].estimate.weightLabel,/AI-estimated/);
 assert.equal(items[0].estimate.calPer100*items[0].estimate.typicalWeightG/100,420);
 assert.equal(items[1].estimate.typicalWeightG,0);
 for(const grams of [0,-1,'350',null]) assert.throws(()=>setup().parsePhotoItems(JSON.stringify({items:[{...meal,estimated_portion_grams:grams}]}),2));
});
test('first photo of an individual piece prefills approximate grams without a follow-up',()=>{
 const single={...food('Large marmalade sweet',[1],330),is_prepared_meal:false,estimated_portion_grams:22};const item=setup().parsePhotoItems(JSON.stringify({items:[single]}),1)[0];
 assert.equal(item.estimate.typicalWeightG,22);assert.match(item.estimate.weightLabel,/AI-estimated/);assert.equal(item.estimate.productContext.weightIsEstimate,true);assert.ok(Math.abs(item.estimate.calPer100*22/100-72.6)<1e-10);
 for(const weight of [-1,'22',null])assert.throws(()=>setup().parsePhotoItems(JSON.stringify({items:[{...single,estimated_portion_grams:weight}]}),1));
 assert.equal(setup().parsePhotoItems(JSON.stringify({items:[{...single,estimated_portion_grams:0}]}),1)[0].estimate.typicalWeightG,0);
});

test('photo item count separates identical pieces from total estimated mass',()=>{
 const input={...food('Two sweets',[1,2],330),item_count:2,is_prepared_meal:false,estimated_portion_grams:44};
 const item=setup().parsePhotoItems(JSON.stringify({items:[input]}),2)[0];assert.equal(item.itemCount,2);assert.equal(item.estimate.typicalWeightG/item.itemCount,22);
 assert.equal(setup().parsePhotoItems(JSON.stringify({items:[food('Plate',[1],100)]}),1)[0].itemCount,1);
 for(const count of [0,-1,1.5,'2',null])assert.throws(()=>setup().parsePhotoItems(JSON.stringify({items:[{...input,item_count:count}]}),2));
});

test('recognition metadata enables packaged lookup but never redirects a prepared plate',()=>{
 const recognized={...food('Haribo Pico-Balla',[1],340),lookup_kind:'packaged',lookup_name:'Haribo Pico-Balla',lookup_evidence:'HARIBO Pico-Balla on bag'};
 const item=setup().parsePhotoItems(JSON.stringify({items:[recognized]}),1)[0];assert.equal(item.lookup.name,'Haribo Pico-Balla');assert.equal(item.lookup.kind,'packaged');
 const plate={...recognized,is_prepared_meal:true,estimated_portion_grams:350};assert.equal(setup().parsePhotoItems(JSON.stringify({items:[plate]}),1)[0].lookup,null);
 assert.equal(setup().parsePhotoItems(JSON.stringify({items:[{...recognized,lookup_evidence:''}]}),1)[0].lookup,null);
 assert.throws(()=>setup().parsePhotoItems(JSON.stringify({items:[{...recognized,lookup_kind:'unknown'}]}),1));
});
test('nutrition-label evidence ignores package grams without disabling visible food estimates',()=>{const c=setup();const label={...food('Cake nutrition',[1],275),portion_evidence:'label_only',estimated_portion_grams:650,is_prepared_meal:true};const result=c.parsePhotoItems(JSON.stringify({items:[label]}),1)[0];assert.equal(result.labelOnly,true);assert.equal(result.estimate.typicalWeightG,0);const slice=c.parsePhotoItems(JSON.stringify({items:[{...label,portion_evidence:'visible_food',estimated_portion_grams:95}]}),1)[0];assert.equal(slice.labelOnly,false);assert.equal(slice.estimate.typicalWeightG,95);});
test('unrecognized portion evidence is rejected',()=>{assert.throws(()=>setup().parsePhotoItems(JSON.stringify({items:[{...food('Cake',[1],275),portion_evidence:'assume_whole_pack'}]}),1),/evidence/);});
