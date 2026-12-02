(function(root){
  function positive(value){if(value===null||value===undefined||value==='')return null;const n=Number(String(value).replace(',','.'));return Number.isFinite(n)&&n>0?n:null;}
  function size(row){
    const explicit=row.displaySize||row.portion;
    if(explicit){const amount=positive(explicit.amount),unit=explicit.unit;if(amount!==null&&['g','kg','ml','l'].includes(unit))return {amount:amount*(unit==='kg'||unit==='l'?1000:1),unit:unit==='kg'?'g':unit==='l'?'ml':unit};}
    for(const value of [row.weightG,row.item?.itemWeightG,row.itemWeightG,row.row?.grams]){const n=positive(value);if(n!==null)return {amount:n,unit:'g'};}
    return null;
  }
  function sort(rows,tieBreak=()=>0){
    const rank=s=>!s?2:s.unit==='g'?0:1;
    return rows.slice().sort((a,b)=>{const x=size(a),y=size(b);return rank(x)-rank(y)||(x?.amount??0)-(y?.amount??0)||tieBreak(a,b);});
  }
  const api={size,sort};root.SearchOrder=api;if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);
