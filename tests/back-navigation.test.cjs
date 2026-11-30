const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');
function setup(){
 const visible=[],handlers={},buttons={};let editing=false,exits=0,cancels=0;
 const flags=new Set(),root={classList:{contains:k=>flags.has(k),toggle:(k,on)=>on?flags.add(k):flags.delete(k)}};
 const context={document:{documentElement:root,body:{},querySelectorAll:()=>visible,getElementById:id=>buttons[id]},MutationObserver:class{observe(){}},closeFoodEditForBack:()=>{if(!editing)return false;editing=false;cancels++;return true},window:{Capacitor:{getPlatform:()=> 'android',Plugins:{App:{addListener:(name,fn)=>{handlers[name]=fn;return Promise.resolve()},exitApp:()=>{exits++}}}}},console};
 vm.runInNewContext(fs.readFileSync('www/modal-scroll.js','utf8'),context);
 return {back:()=>handlers.backButton(),edit:()=>{editing=true},isEditing:()=>editing,exits:()=>exits,cancels:()=>cancels,open(id,buttonId){const dialog={id,style:{zIndex:''},classList:{remove:()=>visible.splice(visible.indexOf(dialog),1)}};visible.push(dialog);buttons[buttonId]={click:()=>dialog.classList.remove('show')};},visible};
}
test('Back cancels inline food editing before allowing app exit from the main screen',()=>{const s=setup();s.edit();s.back();assert.equal(s.isEditing(),false);assert.equal(s.cancels(),1);assert.equal(s.exits(),0);s.back();assert.equal(s.exits(),1)});
test('Back unwinds topmost dialogs, then editing, then the main screen',()=>{const s=setup();s.edit();s.open('apiKeyOverlay','apiKeyCloseBtn');s.back();assert.equal(s.visible.length,0);assert.equal(s.isEditing(),true);assert.equal(s.exits(),0);s.back();assert.equal(s.isEditing(),false);assert.equal(s.exits(),0);s.back();assert.equal(s.exits(),1)});
