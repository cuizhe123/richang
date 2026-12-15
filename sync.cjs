const crypto=require('node:crypto'),net=require('node:net'),os=require('node:os');
const privateIP=/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
const addresses=()=>Object.entries(os.networkInterfaces()).flatMap(([name,list])=>list
 .filter(x=>x.family==='IPv4'&&privateIP.test(x.address)).map(x=>({name,ip:x.address})))
 .sort((a,b)=>Number(/virtual|vmware|vethernet|tap/i.test(a.name))-Number(/virtual|vmware|vethernet|tap/i.test(b.name)));
function listen(host,notify,testing=false,secret=null){
 if(!addresses().some(x=>x.ip===host)&&!(testing&&host==='127.0.0.1'))throw Error('请选择本机局域网地址');
 const code=secret||crypto.randomBytes(32).toString('hex'),key=crypto.createHash('sha256').update(code).digest();
 let peer,challenge,timer,ended=false;
 const sockets=new Set();
 let beacon;
 if(secret&&!testing){
   beacon=require('node:dgram').createSocket('udp4');
   beacon.on('error',()=>{});
   beacon.on('message',(packet,from)=>{
     if(!privateIP.test(from.address)||packet.length!==48||ended)return;
     const salt=packet.subarray(0,16);
     const tag=label=>crypto.createHmac('sha256',key).update(label).update(salt).digest();
     if(crypto.timingSafeEqual(packet.subarray(16),tag('find')))beacon.send(Buffer.concat([Buffer.from(host+' '),tag('here'+host)]),from.port,from.address);
   });
   beacon.bind(42762);
 }
 function stop(){if(ended)return;ended=true;if(beacon)try{beacon.close()}catch{}clearTimeout(timer);server.close();for(const s of sockets)s.destroy()}
 function fail(){if(!ended){stop();notify(null)}}
 function reply(json){
   if(!peer||peer.destroyed||ended)throw Error('连接已断开');
   const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv);c.setAAD(Buffer.concat([Buffer.from([2]),challenge]));
   const body=Buffer.concat([iv,c.update(json,'utf8'),c.final(),c.getAuthTag()]);
   const head=Buffer.alloc(4);head.writeUInt32BE(body.length);
   const socket=peer;peer=null;sockets.delete(socket);socket.end(Buffer.concat([head,body]));if(!secret)stop();
 }
 const server=net.createServer(s=>{
   if(peer||ended||(!testing&&!privateIP.test(s.remoteAddress)))return s.destroy();
   const nonce=crypto.randomBytes(24);s.write(nonce);
   sockets.add(s);s.on('error',()=>s.destroy());s.on('close',()=>{sockets.delete(s);if(peer===s){peer=null;notify(null)}});
   s.setTimeout(10000,()=>s.destroy());let parts=[],len=0,size;
   s.on('data',chunk=>{
     if(peer||ended)return s.destroy();
     parts.push(chunk);len+=chunk.length;if(len<4)return;
     if(size===undefined)size=Buffer.concat(parts).readUInt32BE();
     if(size<28||size>8388608||len>size+4)return s.destroy();if(len<size+4)return;
     try{
       const data=Buffer.concat(parts),d=crypto.createDecipheriv('aes-256-gcm',key,data.subarray(4,16));
       d.setAAD(Buffer.concat([Buffer.from([1]),nonce]));d.setAuthTag(data.subarray(-16));
       const json=Buffer.concat([d.update(data.subarray(16,-16)),d.final()]).toString('utf8');
       challenge=nonce;peer=s;s.setTimeout(178000);parts=[];notify(json);
     }catch{s.destroy()}
   });
 });
 server.maxConnections=4;
 const ready=new Promise((resolve,reject)=>{
   server.on('error',err=>{reject(err);fail()});
   server.listen(42761,host,()=>{if(ended){server.close();return}if(!secret)timer=setTimeout(fail,180000);resolve(code)});
 });
 return {ready,stop,reply};
}
module.exports={listen,addresses};
