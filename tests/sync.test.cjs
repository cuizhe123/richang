const test=require('node:test'),assert=require('node:assert/strict');
const merge=require('../src/merge.js');
const a={id:'a',text:'A'},b={id:'b',text:'B'},updated={...a,done:true};
test('first merge and replay preserve independent additions',()=>{
 assert.deepEqual(merge([], [a],[b]).rows,[a,b]);assert.deepEqual(merge([], [a,b],[b]).rows,[a,b]);
});
test('deletion and completion propagate in both directions',()=>{
 assert.deepEqual(merge([a,b],[b],[a,{...b,done:true}]).rows,[{...b,done:true}]);
 assert.deepEqual(merge([a,b],[updated,b],[a]).rows,[updated]);
});
test('edit/delete and divergent edits require selection',()=>{
 for(const other of [[],[{...a,text:'changed'}]])assert.equal(merge([a],[updated],other).conflicts.length,1);
});
test('deleted goal with new child is a single conflict',()=>{
 const g={...a,type:'goal'},child={...b,parent:'a'};
 const m=merge([g],[],[g,child]);assert.deepEqual(m.rows,[]);assert.deepEqual(m.conflicts[0].b,[g,child]);
});
test('retry after desktop commit and lost reply is idempotent',()=>{
 const base=[a,b],phone=[updated,b],desktop=[a];const first=merge(base,desktop,phone);
 assert.deepEqual(merge(base,first.rows,phone),first);
});
