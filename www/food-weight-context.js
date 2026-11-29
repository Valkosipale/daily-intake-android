(function(root){
  const number=value=>{const n=Number(String(value??'').replace(',','.'));return Number.isFinite(n)&&n>0?n:null;};
  function labelPieceWeight(text,netGrams=null){
    const count=String(text||'').match(/(\d+(?:[.,]\d+)?)\s*(?:pieces?|pcs?|kpl|pal(?:a|aa))\b/i);
    const grams=String(text||'').match(/(\d+(?:[.,]\d+)?)\s*g\b/i);
    const n=count&&number(count[1]),weight=grams?number(grams[1]):netGrams;
    return n&&weight?weight/n:null;
  }
  function fromProduct(product,barcode){
    const quantity=String(product.quantity||'').slice(0,500),serving=String(product.serving_size||'').slice(0,500);
    const netGrams=product.product_quantity_unit==='g'?number(product.product_quantity):null;
    return {source:'Open Food Facts (crowd-sourced; verify label)',barcode:String(barcode),brand:String(product.brands||'').slice(0,300),productName:String(product.product_name||'').slice(0,500),packageQuantity:quantity,netWeightG:netGrams,servingLabel:serving,servingQuantity:number(product.serving_quantity),servingUnit:String(product.serving_quantity_unit||''),labelDerivedPieceWeightG:labelPieceWeight(serving)||labelPieceWeight(quantity,netGrams)};
  }
  root.FoodWeightContext={fromProduct,labelPieceWeight};if(typeof module==='object')module.exports=root.FoodWeightContext;
})(typeof window==='object'?window:globalThis);
