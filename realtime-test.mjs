import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import {cells,grant} from './rules.mjs';

// Run against a local Wrangler instance initialized with drizzle/0000_rooms.sql.
const origin=process.argv[2]??'http://127.0.0.1:48174';
const connected=[];
async function call(path,body,key,status=200){
 const response=await fetch(origin+'/api/'+path,{
  method:body?'POST':'GET',
  headers:key?{Authorization:'Bearer '+key}:{},
  body:body?JSON.stringify(body):undefined,
  signal:AbortSignal.timeout(12000)
 });
 const data=await response.json();
 assert.equal(response.status,status,JSON.stringify(data));
 assert.equal(response.headers.get('X-Atlas-Live'),'1');
 return data;
}
function connect(code,key){
 const url=new URL('/api/'+code+'/live',origin);
 url.protocol=url.protocol==='https:'?'wss:':'ws:';
 const socket=new WebSocket(url,['settlement-v1',key]);
 const updates=[];
 let closed=false;
 socket.addEventListener('message',event=>{
  updates.push({at:performance.now(),data:event.data==='pong'?'pong':JSON.parse(event.data)});
 });
 socket.addEventListener('close',()=>{closed=true});
 connected.push(socket);
 return {
  socket,updates,
  async wait(test,timeout=10000){
   const end=Date.now()+timeout;
   while(Date.now()<end){
    const match=updates.find(update=>test(update.data));
    if(match)return match;
    if(closed)throw new Error('WebSocket closed before expected update');
    await sleep(20);
   }
   throw new Error('No matching WebSocket update');
  }
 };
}

try{
 for(const path of ['/','/en','/app.mjs','/rules.mjs','/playfield.jpg']){
  const asset=await fetch(origin+path);
  assert.equal(asset.status,200,path);
  assert.equal(asset.headers.get('X-Atlas-Live'),null);
  await asset.arrayBuffer();
 }

 const host=await call('create',{turnSeconds:60},null,201);
 const code=host.state.code;
 const teacher=connect(code,host.key);
 await teacher.wait(state=>state.code===code);

 const students=[];
 for(let index=0;index<40;index++){
  students.push(await call(code+'/join',{name:'Team '+(index+1)}));
 }
 const clients=students.map(({key})=>connect(code,key));
 await Promise.all(clients.map((client,index)=>client.wait(state=>state.code===code&&state.me?.id===index+1)));

 await call(code+'/advance',{turn:-1},host.key);
 await Promise.all(clients.map(client=>client.wait(state=>state.turn===0&&state.deadline>Date.now())));
 const allocation=Array(cells.length).fill(0);
 allocation[22]=grant(0);
 const sentAt=performance.now();
 await Promise.all(students.map(({key})=>call(code+'/submit',{turn:0,allocation},key)));
 const transitions=await Promise.all([teacher,...clients].map(client=>client.wait(state=>state.turn===1&&state.needsConfirm)));
 const lastMs=Math.ceil(Math.max(...transitions.map(({at})=>at))-sentAt);
 assert.equal(transitions[0].data.me,undefined);
 for(const [index,{data}] of transitions.slice(1).entries()){
  assert.equal(data.me.id,index+1);
  assert.equal(data.me.history.length,1);
  assert.equal(data.lastAdvance.reason,'all');
  assert.equal(data.deadline,null);
 }
 const summary=await teacher.wait(state=>!state.code&&state.players?.some(player=>player.ready));
 assert.equal(summary.data.me,undefined);

 await call(code+'/confirm',{turn:1,eventTurn:0},students[0].key,403);
 const resumed=await call(code+'/confirm',{turn:1,eventTurn:0},host.key);
 await Promise.all(clients.map(client=>client.wait(state=>state.turn===1&&state.deadline===resumed.state.deadline)));
 for(const {socket} of clients)socket.send('ping');
 await Promise.all(clients.map(client=>client.wait(state=>state==='pong')));

 const old=students[0];
 const stillOnline=await call(code+'/disconnected');
 assert.equal(stillOnline.disconnected.length,0);
 await call(code+'/depart',{},old.key);
 const offline=await teacher.wait(state=>!state.code&&state.players?.[0]?.online===false);
 assert.equal(offline.data.players[0].id,1);
 const lost=await call(code+'/disconnected');
 assert.equal(lost.disconnected[0].id,1);
 const rejoined=await call(code+'/rejoin',{playerId:1});
 assert.notEqual(rejoined.key,old.key);
 const returning=connect(code,rejoined.key);
 await returning.wait(state=>state.me?.history.length===1&&state.players[0].online===true);
 await call(code,undefined,old.key,403);

 console.log('Passed: static assets, authenticated room updates, 40 simultaneous submissions, confirmation and rejoin; final update in '+lastMs+' ms locally.');
 // No HTTP client reads the room during the active deadline.
 const timedOut=await teacher.wait(state=>state.turn===2,70000);
 assert.equal(timedOut.data.lastAdvance.reason,'timeout');
 assert.equal(timedOut.data.deadline,null);
 assert.equal((await call(code,undefined,host.key)).turn,2);
 console.log('Passed: the room advanced at its deadline with WebSockets alone.');
}finally{
 for(const socket of connected)socket.close();
}
