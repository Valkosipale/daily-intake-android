(function(root){
  const fields={calories:'cal',protein:'protein',carbs:'carbs',fat:'fat',fiber:'fiber',salt:'salt'};
  function schema(){const properties={food_name:{type:'STRING'},unit:{type:'STRING'},quantity:{type:'NUMBER'},estimated_weight_g:{type:'NUMBER'},notes:{type:'STRING'},is_liquid:{type:'BOOLEAN'},serving_volume_ml:{type:'NUMBER'}};for(const key of Object.keys(fields))properties[key]={type:'NUMBER'};return {type:'OBJECT',properties,required:Object.keys(properties)};}
  function parse(text){
    const p=JSON.parse(text.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
    if(!p||typeof p.food_name!=='string'||!p.food_name.trim()||!['g','item'].includes(p.unit)||typeof p.quantity!=='number'||!Number.isFinite(p.quantity)||p.quantity<=0||typeof p.estimated_weight_g!=='number'||!Number.isFinite(p.estimated_weight_g)||p.estimated_weight_g<0)throw new Error('AI returned an invalid food amount or nutrition basis.');
    const item={name:p.food_name.trim(),unit:p.unit,source:'text',hint:'AI estimate — not verified restaurant data.'+(typeof p.notes==='string'&&p.notes.trim()?' '+p.notes.trim():''),productContext:{source:'AI estimate, no live website lookup',weightIsEstimate:true}};
    for(const [key,field] of Object.entries(fields)){if(typeof p[key]!=='number'||!Number.isFinite(p[key])||p[key]<0)throw new Error('AI returned incomplete nutrition values.');item[field+(p.unit==='item'?'PerItem':'Per100')]=p[key];}
    if(p.unit==='item'){item.quantity=String(p.quantity);item.itemWeightG=p.estimated_weight_g>0?String(p.estimated_weight_g):'';item.perItemOrigin='ai';}
    else item.grams=p.estimated_weight_g>0?String(p.estimated_weight_g):'';
    if(p.is_liquid===true){
      if(typeof p.serving_volume_ml!=='number'||!Number.isFinite(p.serving_volume_ml)||p.serving_volume_ml<=0)throw new Error('AI did not provide a valid drink volume.');
      item.liquid=true;item.servingVolumeMl=p.serving_volume_ml;
      if(p.unit==='g')item.grams=String(p.serving_volume_ml);
    }
    return item;
  }
  const api={schema,parse};root.TextFood=api;if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);
