const {test}=require('node:test');const assert=require('node:assert/strict');const F=require('../www/food-weight-context.js');
test('piece weight is derived only from explicit grams and piece counts',()=>{
 assert.equal(F.labelPieceWeight('1 piece (22 g)'),22);assert.equal(F.labelPieceWeight('3 pieces (66 g)'),22);assert.equal(F.labelPieceWeight('2 kpl (44,0 g)'),22);assert.equal(F.labelPieceWeight('10 pieces',220),22);
 assert.equal(F.labelPieceWeight('330 ml'),null);assert.equal(F.labelPieceWeight('serving 66 g'),null);assert.equal(F.labelPieceWeight('0 pieces (22g)'),null);
});
test('barcode context keeps brand, label, net weight and serving basis distinct',()=>{
 const c=F.fromProduct({product_name:'Branded sweet',brands:'Maker',quantity:'220 g (10 pieces)',product_quantity:220,product_quantity_unit:'g',serving_size:'3 pieces (66 g)',serving_quantity:66},'123');
 assert.equal(c.labelDerivedPieceWeightG,22);assert.equal(c.servingQuantity,66);assert.equal(c.netWeightG,220);assert.equal(c.barcode,'123');assert.equal(c.brand,'Maker');
 assert.equal(F.fromProduct({serving_quantity:22,serving_size:'1 serving'},'0').labelDerivedPieceWeightG,null);
 assert.equal(F.fromProduct({product_quantity:330,product_quantity_unit:'ml',quantity:'330 ml'},'0').netWeightG,null);
});
