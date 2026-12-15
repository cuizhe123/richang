const {test}=require('node:test');
const assert=require('node:assert/strict');
const {backup,markdown}=require('../src/imports.js');
let seq=0;
const parse=(s,items=[])=>markdown(s,2026,'2026-12-16',items,()=>`id${++seq}`);
const goal={id:'a',type:'goal',text:'学琴',date:'',time:'',done:false,logs:[{date:'2025-01-12',text:'第一次练习'}]};
const task={id:'b',type:'task',text:'练习',date:'',time:'',done:true,parent:'a'};
const due={id:'c',type:'due',text:'交作业',date:'2026-12-18',time:'15:00',done:false,due:'2026-12-20'};
test('Markdown 日期、时段、打勾和未安排点子',()=>{
 const p=parse('# 今日\n1. 点子\n3. \n## 10.14 - 10.18\n### 10.17 周六\n1. 13：30-17:00排练\n上一课 √\n## 12月16日\n- [ ] 读书\n## 2027-01-02\n- [x] 预订');
 assert.deepEqual(p.rows.map(x=>[x.date,x.time,x.type,x.text,x.done]),[
 ['','','idea','点子',false],['2026-10-17','13:30-17:00','event','排练',false],['2026-10-17','','task','上一课',true],['2026-12-16','','task','读书',false],['2027-01-02','','task','预订',true]]);
});
test('日历校验与重复导入',()=>{
 const s='## 2.29\n想法\n## 12.20\n- 作业\n- 作业';const p=parse(s);assert.equal(p.invalid,1);assert.equal(p.skipped,1);assert.equal(p.rows[0].date,'');assert.equal(parse(s,p.rows).rows.length,0);
});
test('备份保留进展、计划日期、截止日和关联',()=>{
 const a=[goal,task,due];const raw=JSON.stringify(a);assert.deepEqual(backup(raw,[]).rows,a);assert.deepEqual(backup(raw,[goal]),{rows:[task,due],skipped:1});
});
test('导入前拒绝重复编号、异常字段与孤立的子任务',()=>{
 for(const data of [[task],[goal,goal],[{...goal,id:'"'}],[{...due,due:'2026-02-30'}],[{...goal,logs:[{}]}],[{...due,type:'unknown'}]])assert.throws(()=>backup(JSON.stringify(data),[]));
});
test('Markdown 导出为 JSON 后可恢复',()=>{const {rows}=parse('## 12.14\n1. 开会\n## 12.19\n- 晚上散步');assert.deepEqual(backup(JSON.stringify(rows),[]).rows,rows)});
