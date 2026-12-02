const SCAN_NUTRIENTS = [
  {key:'calories',g:'calPer100',item:'calPerItem',label:'Cal'},
  {key:'protein',g:'proteinPer100',item:'proteinPerItem',label:'Prot'},
  {key:'carbs',g:'carbsPer100',item:'carbsPerItem',label:'Carb'},
  {key:'fat',g:'fatPer100',item:'fatPerItem',label:'Fat'},
  {key:'fiber',g:'fiberPer100',item:'fiberPerItem',label:'Fiber'},
  {key:'salt',g:'saltPer100',item:'saltPerItem',label:'Salt'}
];
// The scan editor keeps its two nutrition slots; liquid marks the base slot as per100ml.
function scanVolume(item){return scanNumber(item.servingVolumeMl||item.itemVolumeMl||item.productContext?.alcohol?.servingVolumeMl||(item.productContext?.selectedPortion?.unit==='ml'?item.productContext.selectedPortion.amount:0));}
function scanLiquid(item){return item.liquid===true||scanVolume(item)>0||item.servingUnit==='ml';}
function scanConversionSize(item){return scanLiquid(item)?scanVolume(item):scanWeight(item);}
function prepareScanLiquid(item){
  if(!scanLiquid(item))return item;
  item.liquid=true;
  const volume=scanVolume(item);if(volume)item.servingVolumeMl=volume;
  if(!item.liquidBasisReady){
    // Existing alcohol/per-serving label entries contain a reliable serving total.
    if(volume && item.calPerItem!=='' && item.calPerItem!=null){
      convertScanNutrition(item,'item','g',volume);
      if(scanUnit(item)==='g')item.grams=String(scanNumber(item.quantity||1)*volume);
    }
    item.liquidBasisReady=true;
  }
  return item;
}
function setScanVolume(item,value){
  const previous=scanVolume(item);
  if(previous>0&&scanNumber(value)>0&&item.productContext?.weightIsEstimate&&scanWeight(item)>0)item.itemWeightG=String(scanWeight(item)*scanNumber(value)/previous);
  item.servingVolumeMl=value;
  if(scanNumber(value)>0){
    convertScanNutrition(item,'g','item',scanNumber(value));
  }
}
function scanUnit(item){ return item.unit === 'item' ? 'item' : 'g'; }
function scanNumber(value){
  if(value === '' || value == null) return 0;
  const n = Number(String(value).trim().replace(',','.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}
// Keep calculation precision while showing at most two decimal places.
function formatScanValue(value){
  if(value === '' || value == null) return '';
  const number = Number(String(value).trim().replace(',','.'));
  return Number.isFinite(number) ? String(Number(number.toFixed(2))) : String(value);
}
function scanQuantity(item){ return scanNumber(scanUnit(item) === 'item' ? item.quantity : item.grams); }
function scanNutrition(item){
  const unit = scanUnit(item);
  return Object.fromEntries(SCAN_NUTRIENTS.map(field=>[field.key,scanNumber(item[field[unit]])]));
}
function scanWeight(item){ return scanNumber(item.itemWeightG); }
function convertScanNutrition(item,from,to,weight){
  const scale = from === 'g' ? weight/100 : 100/weight;
  for(const field of SCAN_NUTRIENTS){
    item[field[to]] = item[field[from]] === '' || item[field[from]] == null ? '' : scanNumber(item[field[from]])*scale;
  }
}
function setScanUnit(item,unit){
  if(unit === scanUnit(item)) return;
  if(unit === 'item'){
    if(!scanLiquid(item) && !scanConversionSize(item) && scanNumber(item.grams)>0) item.itemWeightG = String(scanNumber(item.grams));
    const weight = scanConversionSize(item);
    if(weight){
      if(!item.perItemOrigin || item.perItemOrigin === 'converted'){
        convertScanNutrition(item,'g','item',weight);
        item.perItemOrigin = 'converted';
      }
      if(scanNumber(item.grams)>0) item.quantity = String(scanNumber(item.grams)/weight);
    } else if(!item.perItemOrigin){
      for(const field of SCAN_NUTRIENTS) item[field.item] = '';
    }
    if(item.quantity == null || item.quantity === '') item.quantity = '1';
  } else if(scanConversionSize(item)){
    item.grams = String(scanNumber(item.quantity)*scanConversionSize(item));
    if(item.calPer100 === '' || item.calPer100 == null) convertScanNutrition(item,'item','g',scanConversionSize(item));
  }
  item.unit = unit;
}
function setScanItemWeight(item,value){
  item.itemWeightG = value;
  if(scanLiquid(item))return;
  const weight = scanWeight(item);
  if(weight){
    if(!item.perItemOrigin || item.perItemOrigin === 'converted'){
      convertScanNutrition(item,'g','item',weight);
      item.perItemOrigin = 'converted';
    } else convertScanNutrition(item,'item','g',weight);
  } else if(item.perItemOrigin === 'converted'){
    for(const field of SCAN_NUTRIENTS) item[field.item] = '';
    item.perItemOrigin = null;
  }
}
function setScanNutrient(item,field,value){
  const unit = scanUnit(item);
  item[field[unit]] = value;
  if(unit === 'item') item.perItemOrigin = 'entered';
  if(scanConversionSize(item)){
    const other = unit === 'g' ? 'item' : 'g';
    const number = Number(String(value).trim().replace(',','.'));
    item[field[other]] = value === '' || !Number.isFinite(number) || number < 0 ? '' : number*(unit === 'g' ? scanConversionSize(item)/100 : 100/scanConversionSize(item));
    if(unit === 'g') item.perItemOrigin = 'converted';
  }
}
function applyScanNutrition(item,result){
  const unit = scanUnit(item);
  for(const field of SCAN_NUTRIENTS) item[field[unit]] = result[field[unit]];
  item.perItemOrigin = unit === 'item' ? 'ai' : (scanWeight(item) ? 'converted' : null);
  const other = unit === 'g' ? 'item' : 'g';
  if(scanConversionSize(item)) convertScanNutrition(item,unit,other,scanConversionSize(item));
  else for(const field of SCAN_NUTRIENTS) item[field[other]] = '';
}
function scanTotals(items){
  const totals = {calories:0,protein:0,carbs:0,fat:0,fiber:0,salt:0,grams:0,ml:0,items:0,servings:0,hasPerItem:false};
  for(const item of items){
    const unit = scanUnit(item);
    const amount = scanQuantity(item);
    const scale = unit === 'item' ? amount : amount/100;
    const nutrition = scanNutrition(item);
    for(const field of SCAN_NUTRIENTS) totals[field.key] += nutrition[field.key]*scale;
    if(unit === 'item'){ if(scanLiquid(item))totals.servings+=amount;else totals.items += amount; totals.hasPerItem = true; }
    else if(scanLiquid(item)) totals.ml += amount;
    else totals.grams += amount;
  }
  return totals;
}
function scanValidationMessage(items){
  for(const item of items){
    if(item.source==='manual' && !String(item.name||'').trim()) return 'Enter a food name for every manual item';
    if(scanQuantity(item)<=0) return 'Enter grams or item quantity for every food';
    const unit = scanUnit(item);
    if(scanLiquid(item)&&unit==='item'&&!(scanVolume(item)>0))return 'Enter a positive serving volume in ml';
    if(unit === 'item' && item.itemWeightG !== '' && item.itemWeightG != null){
      const weight = Number(String(item.itemWeightG).trim().replace(',','.'));
      if(!Number.isFinite(weight) || weight <= 0) return 'Enter a positive item weight, or leave it blank';
    }
    if(item[SCAN_NUTRIENTS[0][unit]] === '' || item[SCAN_NUTRIENTS[0][unit]] == null) return 'Enter calories per '+(unit === 'item' ? 'item' : '100g')+' or ask AI';
    for(const field of SCAN_NUTRIENTS){
      const raw = item[field[unit]];
      if(raw === '' || raw == null) continue;
      const n = Number(String(raw).trim().replace(',','.'));
      if(!Number.isFinite(n) || n<0) return 'Nutrition values must be zero or greater';
    }
  }
  return '';
}
if(typeof module !== 'undefined' && module.exports){
  module.exports = {scanVolume,scanLiquid,prepareScanLiquid,setScanVolume,scanConversionSize,formatScanValue,SCAN_NUTRIENTS,scanUnit,scanNumber,scanQuantity,scanNutrition,scanWeight,setScanUnit,setScanItemWeight,setScanNutrient,applyScanNutrition,scanTotals,scanValidationMessage};
}
