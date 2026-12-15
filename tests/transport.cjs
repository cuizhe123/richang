const {execFileSync,execFile}=require('node:child_process');
const assert=require('node:assert/strict');
const {listen}=require('../sync.cjs');
const path=require('node:path');
const dir=require('node:fs').mkdtempSync(path.join(require('node:os').tmpdir(),'richang-check-'));
execFileSync('javac',['-encoding','UTF-8','-d',dir,'android/Exchange.java','tests/Loopback.java']);
(async()=>{
 let count=0;
 const s=listen('127.0.0.1',raw=>{assert.equal(JSON.parse(raw).text,'手机测试');count++;s.reply('电脑回传成功')},true);
 try{
  const code=await s.ready;
  const run=key=>require('node:util').promisify(execFile)('java',['-Dstdout.encoding=UTF-8','-cp',dir,'com.annian.richang.Loopback',key],{timeout:8000});
  await assert.rejects(run('0'.repeat(64)));assert.equal(count,0);
  assert.equal((await run(code)).stdout,'电脑回传成功');assert.equal(count,1);console.log('Java <-> Node encrypted roundtrip OK, wrong code rejected');
 }finally{s.stop()}
})().catch(e=>{console.error(e);process.exitCode=1});
