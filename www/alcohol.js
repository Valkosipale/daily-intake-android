(function(root){
  const ETHANOL_DENSITY=0.789,KCAL_PER_GRAM=7;
  const fields={calories:'cal',protein:'protein',carbs:'carbs',fat:'fat',fiber:'fiber',salt:'salt'};
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
  const value=s=>Number(String(s).replace(',','.'));
  const spirit=/\b(?:spirits?|vodka|viina|whisk(?:y|ey)|viski|gin|gini|rum|rommi|tequila|brandy|konjakki|cognac|akvavit|aquavit|bourbon)\b/;
  const mixed=/\b(?:beer|olut|wine|viini|cider|siideri|liqueur|likoori|schnapps|snapsi|cocktail|drinkki|lonkero|long drink|baileys|jagermeister|amaretto|campari|aperol|cointreau|fireball|malibu|sloe|pink|vanilla|caramel|coconut|cinnamon|cream|kerma|sweet|sugar|sokeri|flavou?red|spiced|maustettu|cola|coke|tonic|juice|mehu|lemonade|limonadi|mixer|honey|hunaja|syrup|siirappi)\b/;
  const alcoholicKind=/\b(?:beer|olut|wine|viini|cider|siideri|liqueur|likoori|schnapps|snapsi|cocktail|drinkki|lonkero|long drink|baileys|jagermeister|amaretto|campari|aperol|cointreau|fireball|malibu|mojito|margarita|martini|negroni|sangria|pina colada|daiquiri|spritz)\b/;
  function pint(text){
    const s=norm(text),m=s.match(/\b(?:(\d+(?:[.,]\d+)?)\s*(?:[x×]\s*)?)?(?:(?:uk|british|imperial|us|american)\s+)?pints?\b/);
    if(!m)return null;
    const us=/\b(?:us|american)\s+pints?\b|\bpints?\s*\(us\)/.test(s),half=/\bhalf(?:\s+a)?\s+(?:(?:uk|british|imperial|us|american)\s+)?pint\b/.test(s);
    return {volumeMl:us?473.176473:568.26125,quantity:m[1]!==undefined?value(m[1]):half?0.5:null};
  }
  function explicitCount(text){const pt=pint(text);if(pt?.quantity!==null&&pt?.quantity!==undefined)return pt.quantity;const m=norm(text).match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*(?:[x×]|(?:shots?|cans?|bottles?|glasses|annosta|tolkkia|pulloa)\b)/);if(m&&value(m[1])>0)return value(m[1]);const leading=norm(text).replace(/([a-z])(?=\d)/g,'$1 ').replace(/(\d)(?=[a-z])/g,'$1 ').match(/^\s*(\d+(?:[.,]\d+)?)\s+(?!(?:ml|cl|dl|l|g|kg|abv|vol|milliliters?|millilitres?|centiliters?|centilitres?|liters?|litres?)\b)(?=[a-z])/);return leading&&value(leading[1])>0?value(leading[1]):null;}
  function facts(text){
    const s=norm(text).replace(/([a-z])(?=\d)/g,'$1 ').replace(/(\d)(?=[a-z])/g,'$1 ').replace(/(\d)\s*[x×]\s*(?=\d)/g,'$1 x '),volumes=[...s.matchAll(/\b(\d+(?:[.,]\d+)?)\s*(ml|cl|dl|l|millilit(?:er|re)s?|centilit(?:er|re)s?|lit(?:er|re)s?)\b/g)].map(m=>({ml:value(m[1])*({ml:1,cl:10,dl:100,l:1000}[m[2]]||(/^milli/.test(m[2])?1:/^centi/.test(m[2])?10:1000)),index:m.index}));
    const pt=pint(s);if(!volumes.length&&pt)volumes.push({ml:pt.volumeMl,index:0});
    const a=s.match(/\b(\d+(?:[.,]\d+)?)\s*%(?:\s*(?:abv|vol))?/)||s.match(/\babv\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*%?/);
    const food=/\b(?:cake|cheesecake|kakku|bread|leipa|chocolate|suklaa|sauce|kastike|steak|pasta)\b/.test(s)&&!/\b(?:liqueur|likoori|cocktail|drinkki)\b/.test(s);
    const recognized=!food&&(spirit.test(s)||alcoholicKind.test(s)||/\b(?:alcohol|alkoholi|abv)\b/.test(s)||Boolean(a&&volumes.length&&!/\b(?:milk|maito|cream|kerma|oil|oljy|cola|tonic|juice|mehu|water|vesi)\b/.test(s)));
    const abv=a?value(a[1]):/\b(?:alcohol[- ]free|non[- ]alcoholic|alkoholiton)\b/.test(s)?0:null;
    if(recognized&&abv!==null&&(abv<0||abv>100))throw Error('Alcohol strength must be between 0 and 100% ABV.');
    if(recognized&&pt&&(pt.quantity!==null&&pt.quantity<=0||/-\s*\d+(?:[.,]\d+)?\s*(?:(?:uk|us|british|imperial|american)\s+)?pints?\b/.test(s)))throw Error('Pint count must be positive.');
    if(recognized&&(volumes.some(v=>v.ml<=0)||/(?:^|\s)-\s*\d+(?:[.,]\d+)?\s*(?:ml|cl|dl|l|%)/.test(s)))throw Error('Drink volume and ABV cannot be negative, and volume must be positive.');
    const bare=s.replace(/\b\d+(?:[.,]\d+)?\s*(?:ml|cl|dl|l)\b/g,'').replace(/\b\d+(?:[.,]\d+)?\s*%\s*(?:abv|vol)?/g,'').replace(/\b(?:how|many|calories|calorie|kcal|energy|in|of|at|please|calculate|alcohol|alkoholi|abv|vol|kalorit|kaloria|x)\b/g,'').replace(/[^a-z]+/g,'');
    const plain=recognized&&!mixed.test(s)&&!/\b(?:with|and|plus)\b/.test(s)&&(spirit.test(s)||bare==='');
    return {recognized,plain,complex:volumes.length>1||/\b(?:with|and|plus|cola|coke|tonic|juice|mehu|lemonade|mixer|syrup|siirappi)\b/.test(s),volumeMl:volumes.length===1?volumes[0].ml:null,volumeCount:volumes.length,abv,quantity:explicitCount(s)};
  }
  function energy(volumeMl,abv){if(!(volumeMl>0)||!Number.isFinite(volumeMl)||!Number.isFinite(abv)||abv<0||abv>100)throw Error('Enter a positive drink volume and ABV from 0 to 100%.');return volumeMl*abv/100*ETHANOL_DENSITY*KCAL_PER_GRAM;}
  // Approximate alcohol-water mixture densities at20C, by volume-percent ABV.
  // Interpolation accounts for mixing contraction; dissolved sugar/extract is not measured.
  const densities=[[0,0.9982],[5,0.9910],[10,0.9847],[20,0.9736],[30,0.9622],[40,0.9481],[50,0.9301],[60,0.9091],[70,0.8856],[80,0.8593],[90,0.8290],[100,0.78924]];
  function density(abv){if(!Number.isFinite(abv)||abv<0||abv>100)throw Error('Invalid ABV for weight estimation.');for(let i=1;i<densities.length;i++)if(abv<=densities[i][0]){const [a,x]=densities[i-1],[b,y]=densities[i];return x+(y-x)*(abv-a)/(b-a);}return densities[densities.length-1][1];}
  function estimatedWeight(volumeMl,components){const ethanolMl=components.reduce((sum,c)=>sum+c.volume_ml*c.abv_percent/100,0),abv=ethanolMl/volumeMl*100;return {grams:volumeMl*density(Math.min(100,abv)),abv};}
  function item(name,volumeMl,quantity,alcoholCalories,macros,components,notes,calculated){
    const extra=macros.carbs*4+macros.protein*4+macros.fat*9+macros.fiber*2,weight=estimatedWeight(volumeMl,components);
    const weightNote=' Estimated weight '+Number(weight.grams.toFixed(2))+'g from alcohol/water density at20°C; sugar and other ingredients may change it. Replace with a measured weight if known.';
    const result={name,unit:'item',quantity:String(quantity),grams:'',itemWeightG:String(Number(weight.grams.toFixed(2))),source:calculated?'calculated':'text',perItemOrigin:'alcohol',calPerItem:alcoholCalories+extra,alcoholRecalculated:true,hint:(calculated?'Calculated alcohol estimate. ':'AI drink/recipe estimate. ')+notes+' One item = '+Number(volumeMl.toFixed(2))+'ml; alcohol contributes '+alcoholCalories.toFixed(2)+' kcal'+(extra?'; other nutrients add '+extra.toFixed(2)+' kcal.':'.')+' Volume is not gram weight.'+weightNote,productContext:{source:calculated?'Alcohol volume/ABV calculation':'AI alcohol recipe estimate',weightIsEstimate:true,weightMethod:'Alcohol-water density approximation at20C',volumeIsEstimate:!calculated,alcohol:{servingVolumeMl:volumeMl,estimatedWeightG:weight.grams,effectiveABV:weight.abv,components,alcoholCalories,otherCalories:extra,assumptions:notes}}};
    for(const f of ['protein','carbs','fat','fiber','salt'])result[fields[f]+'PerItem']=macros[f];
    return result;
  }
  function local(text){const f=facts(text);if(!f.plain||!(f.volumeMl>0)||f.abv===null)return null;const type=norm(text).match(spirit)?.[0]||'spirit';return item(type.charAt(0).toUpperCase()+type.slice(1)+' '+f.abv+'% ABV — '+Number(f.volumeMl.toFixed(2))+'ml',f.volumeMl,f.quantity||1,energy(f.volumeMl,f.abv),{protein:0,carbs:0,fat:0,fiber:0,salt:0},[{volume_ml:f.volumeMl,abv_percent:f.abv}],'Assumes a plain unsweetened spirit with no mixer or added sugar. Based on '+f.abv+'% ABV, ethanol density 0.789g/ml and 7kcal/g.',true);}
  function metadataSchema(){return {type:'OBJECT',nullable:true,properties:{serving_volume_ml:{type:'NUMBER'},category:{type:'STRING',enum:['spirit','beer','wine','cider','liqueur','cocktail','other']},components:{type:'ARRAY',items:{type:'OBJECT',properties:{volume_ml:{type:'NUMBER'},abv_percent:{type:'NUMBER'}},required:['volume_ml','abv_percent']}},label_energy:{type:'OBJECT',nullable:true,properties:{basis:{type:'STRING',enum:['per100ml','per_serving','per100g']},energy_kcal:{type:'NUMBER'},serving_volume_ml:{type:'NUMBER'},source_text:{type:'STRING'}},required:['basis','energy_kcal','serving_volume_ml','source_text']}},required:['serving_volume_ml','category','components','label_energy']};}

  function normalize(p,description,options={}){
    const a=p.alcohol;if(!a||typeof a!=='object')throw Error('AI did not provide drink volume and ABV. Include a serving size (e.g. 3cl) and strength (e.g. 50% ABV).');
    if(p.unit!=='item')throw Error('AI returned alcohol nutrition in the wrong basis. Drink nutrition must be per serving, not per 100g.');
    const f=facts(description);let volume=num(a.serving_volume_ml),components=a.components;const originalVolume=volume;
    if(!(volume>0)||!Array.isArray(components))throw Error('AI did not provide a valid drink volume/recipe.');
    // Explicit volume/strength for a single unmixed drink overrides model guesses.
    if(f.volumeMl>0&&!f.complex){volume=f.volumeMl;if(f.abv!==null)components=[{volume_ml:volume,abv_percent:f.abv}];else components=components.map(c=>({...c,volume_ml:c.volume_ml*volume/originalVolume}));}
    let alcoholCalories=0,totalComponentMl=0;
    for(const c of components){if(!c||!(num(c.volume_ml)>0)||num(c.abv_percent)===null||c.abv_percent>100)throw Error('AI returned an invalid alcohol component.');alcoholCalories+=energy(c.volume_ml,c.abv_percent);totalComponentMl+=c.volume_ml;}
    if(totalComponentMl>volume+0.01)throw Error('AI ingredient volumes exceed the whole drink volume. Please specify the recipe and serving size.');
    if(!components.length&&f.abv!==0)throw Error('AI omitted the alcohol strength/recipe. Please include ABV.');
    const macros={};for(const key of ['protein','carbs','fat','fiber','salt']){if(num(p[key])===null)throw Error('AI returned incomplete drink nutrients.');macros[key]=p[key]*(volume/originalVolume);}
    if(typeof p.food_name!=='string'||!p.food_name.trim()||!(num(p.quantity)>0))throw Error('AI returned an invalid drink name or count.');
    const result=item(p.food_name.trim(),volume,f.quantity||p.quantity,alcoholCalories,macros,components,'Unverified recipe/label estimate. '+(p.notes||'')+' Check the actual label and portion; sugar, mixers and recipe assumptions can change the total.',false);
    const label=options.allowLabel&&a.label_energy;
    if(label){
      if(num(label.energy_kcal)===null||typeof label.source_text!=='string'||!label.source_text.trim())throw Error('Attached label energy could not be read reliably.');
      const factor=label.basis==='per100ml'?volume/100:label.basis==='per_serving'&&num(label.serving_volume_ml)>0?volume/label.serving_volume_ml:label.basis==='per100g'?Number(result.itemWeightG)/100:null;
      if(factor===null)throw Error('Attached label energy has no usable nutrition basis.');
      const total=label.energy_kcal*factor;
      if(total+Math.max(3,alcoholCalories*0.1)<alcoholCalories)throw Error('Label calories conflict with the alcohol strength. Check kcal versus kJ, ABV and portion size.');
      result.calPerItem=total;result.source='label-photo';result.productContext.source='AI transcription of attached nutrition label';result.productContext.alcohol.labelEnergy=label;
      result.hint='Read from attached nutrition label — check transcription. One item = '+Number(volume.toFixed(2))+'ml. Label energy already includes alcohol; it was not added again. '+(label.basis==='per100g'?'Per100g label scaled using an approximate drink weight. ':'')+'Estimated weight '+result.itemWeightG+'g from alcohol/water density; sugar and other ingredients may change it.';
    }
    return result;
  }
  const guidance='An unspecified pint, UK pint, British pint or imperial pint means568.26125ml (the UK imperial pint), never a US pint by default. Honour explicit metric serving volumes first; explicit US/American pints are473.176473ml. One pint is one item;2pints is quantity2, not twice the volume AND twice the count. For ANY alcoholic drink, set unit="item" and give nutrition for ONE entire serving, not per100g and not the total of several drinks. cl/ml/dl/l are volume, NEVER grams; 1cl=10ml, 1dl=100ml, 1l=1000ml. Set estimated_weight_g=0 unless a real mass is supplied. Include alcohol metadata: whole serving_volume_ml, category, and components containing volume_ml and abv_percent for EACH alcoholic ingredient. For beer/wine/spirits use one component for the whole serving; cocktails use only the alcoholic ingredients with their own strengths, NOT the bottle ABV for the whole cocktail. Include all carbs/sugar, fat and protein from beer, wine, liqueurs and mixers in the PER-ITEM macros; carbs exclude fibre. Alcohol itself is not a carbohydrate. The app computes energy as ethanol ml *0.789*7 plus carbs*4+protein*4+fat*9+fibre*2, so alcohol must NEVER disappear when macros are zero. Respect explicitly supplied volume, count and ABV. If unspecified, use a clearly stated typical serving/strength/recipe assumption in notes, never claim a measurement or verified label. Include this metadata for alcohol-free beer/cider/wine too, with zero ABV. When attached label photos clearly show energy, include label_energy with exact visible kcal, basis per100ml/per_serving/per100g, label serving_volume_ml (0 if not applicable), and a short verbatim source_text. Set label_energy=null when not legible; never invent label values. The app will use label energy directly, never add alcohol to it twice. New readable label photos override earlier unverified ABV/nutrition estimates. For nonalcohol foods set alcohol=null.';
  function correction(question,context){const f=facts(question+' '+(context?.name||''));return f.recognized&&(/\b\d+(?:[.,]\d+)?\s*(?:cl|ml|dl|l)\b|\d\s*%|\babv\b|\bpints?\b|calori|kcal|kalori|recalculat/i.test(question));}
  function questionText(question,context){
    question=question.replace(/^Re-analyze this existing food and recalculate its nutrition using this comment:\s*/i,'');
    const old=context?.productContext?.alcohol,q=facts(question),name=context?.name||'',previous=facts(name);
    const cleanName=name.replace(/\b\d+(?:[.,]\d+)?\s*(?:ml|cl|dl|l)\b/gi,'').replace(/\b\d+(?:[.,]\d+)?\s*%\s*(?:abv|vol)?/gi,'');
    const strength=old?.components?.length===1?old.components[0].abv_percent:previous.abv;
    return question+'\nSelected drink: '+cleanName+(old&&q.volumeCount===0?'\nExisting serving volume: '+old.servingVolumeMl+'ml.':'')+(q.abv===null&&strength!==null&&strength!==undefined?'\nExisting strength: '+strength+'% ABV.':'');
  }
  function labelRequest(question,context){const q=facts(question),old=context?.productContext?.alcohol;return question+(q.volumeCount===0&&old?.servingVolumeMl>0?'\nExisting consumed serving volume: '+old.servingVolumeMl+'ml.':'');}
  function canLocal(text){try{return Boolean(local(text));}catch{return false;}}
  function canCorrect(question,context){try{return canLocal(questionText(question,context));}catch{return false;}}

  function apply(target,result){for(const key of Object.values(fields)){target[key+'Per100']='';target[key+'PerItem']='';}Object.assign(target,result,{liquid:true,servingVolumeMl:result.productContext?.alcohol?.servingVolumeMl,liquidBasisReady:false});}
  const api={pint,facts,energy,density,estimatedWeight,local,metadataSchema,normalize,guidance,correction,questionText,explicitCount,canLocal,canCorrect,labelRequest,apply};root.Alcohol=api;if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);
