// Inputs have already passed the same schema check as JSON backups.
function reconcile(base,computer,phone){
 const [before,left,right]=[base,computer,phone].map(rows=>new Map(rows.map(x=>[x.id,x])));
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const ids=new Set([...left.keys(),...right.keys()]);
 const rows=[],conflicts=[];
 // A goal deleted on one side may have new or edited children on the other.
 for(const goal of base.filter(x=>x.type==='goal')){
   if(left.has(goal.id)===right.has(goal.id))continue;
   const family=list=>list.filter(x=>x.id===goal.id||x.parent===goal.id);
   const a=family(computer),b=family(phone);
   if(equal(family(base),a.length?a:b))continue;
   for(const x of [...a,...b])ids.delete(x.id);
   conflicts.push({id:goal.id,a,b});
 }
 for(const id of ids){
   const old=before.get(id),a=left.get(id),b=right.get(id);
   const row=equal(a,b)?a:equal(a,old)?b:equal(b,old)?a:null;
   if(row===null)conflicts.push({id,a,b});else if(row)rows.push(row);
 }
 return {rows,conflicts};
}
if(typeof module!=='undefined')module.exports=reconcile;
