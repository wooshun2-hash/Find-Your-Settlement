
import http from 'node:http';
import {networkInterfaces} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {handler} from './dist/server/game.mjs';
import {assets} from './dist/server/assets.mjs';
const database=new DatabaseSync(new URL('./rooms.sqlite',import.meta.url));
database.exec('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, body TEXT NOT NULL, rev INTEGER NOT NULL, expires INTEGER NOT NULL)');
const read=database.prepare('SELECT body,rev FROM rooms WHERE code=? AND expires>?');
const create=database.prepare('INSERT OR IGNORE INTO rooms VALUES(?,?,0,?)');
const save=database.prepare('UPDATE rooms SET body=?,rev=rev+1 WHERE code=? AND rev=?');
const run=handler({
 read:code=>read.get(code,Date.now()),
 create:room=>create.run(room.code,JSON.stringify(room),Date.now()+86400000).changes===1,
 save:(room,rev)=>save.run(JSON.stringify(room),room.code,rev).changes===1
},Date.now,assets);
const port=Number(process.env.ATLAS_PORT??4173);
http.createServer(async (req,res)=>{
 try{
  const origin='http://'+(req.headers.host||'localhost:'+port);
  const chunks=[];
  let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>16384){res.writeHead(413).end();return}chunks.push(chunk)}
  const response=await run(new Request(new URL(req.url,origin),{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined}));
  res.writeHead(response.status,Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
 }catch{res.writeHead(500).end('Server error')}
}).listen(port,'0.0.0.0',()=>{
 console.log('http://localhost:'+port);
 for(const list of Object.values(networkInterfaces()))for(const addr of list??[])if(addr.family==='IPv4'&&!addr.internal)console.log('http://'+addr.address+':'+port);
});

