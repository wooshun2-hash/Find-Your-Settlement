
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const port=48173;
const server=spawn(process.execPath,['local.mjs'],{env:{...process.env,ATLAS_PORT:String(port)},stdio:['ignore','pipe','inherit']});
try{
 await new Promise((resolve,reject)=>{
  server.stdout.once('data',resolve);
  server.once('error',reject);
  server.once('exit',code=>reject(new Error('server exit '+code)));
 });
 const origin='http://127.0.0.1:'+port;
 async function call(path,body,key){
  const r=await fetch(origin+path,{method:body?'POST':'GET',headers:key?{Authorization:'Bearer '+key}:{},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(4000)});
  assert(r.ok,await r.clone().text());
  return r;
 }
 assert.match(await (await call('/')).text(),/정착지를 찾아라/);
 for(const path of ['/style.css','/app.mjs','/rules.mjs','/room-qr.mjs','/playfield.jpg','/settlements.png','/isles.jpg','/regions.jpg','/events.webp','/hamlets.webp','/townships.webp','/isles.mjs'])await call(path);
 const host=await (await call('/api/create',{turnSeconds:60})).json();
 const path='/api/'+host.state.code;
 const student=await (await call(path+'/join',{name:'별빛 탐험대'})).json();
 await call(path+'/advance',{turn:-1},host.key);
 const started=await (await call(path+'/open',{turn:0},host.key)).json();
 assert(started.state.deadline>Date.now());
 const a=Array(63).fill(0);a[22]=100;
 const placementNote={tile:22,factor:'water',prediction:'grow',explanation:'물 가까이에서 농사를 지을 수 있어요.'};
 const next=await (await call(path+'/submit',{turn:0,allocation:a,placementNote},student.key)).json();
 assert.equal(next.state.turn,1);
 assert.equal(next.state.lastAdvance.reason,'all');
 assert.equal(next.state.needsConfirm,true);
 assert.equal(next.state.me.lastPlacementNote,null);
 assert.equal(next.state.deadline,null);
 const forbidden=await fetch(origin+path+'/confirm',{method:'POST',headers:{Authorization:'Bearer '+student.key},body:JSON.stringify({turn:1,eventTurn:0})});
 assert.equal(forbidden.status,403);
 const resumed=await (await call(path+'/confirm',{turn:1,eventTurn:0},host.key)).json();
 assert.equal(resumed.state.needsConfirm,false);
 assert(resumed.state.deadline>Date.now());
 const reply=await call(path,null,student.key);
 assert(Number(reply.headers.get('X-Atlas-Time'))>0);
 const state=await reply.json();
 assert.equal(state.turn,1);assert.equal(state.needsConfirm,false);assert(state.players[0].score>100);
 console.log('Passed: HTTP, SQLite, session access, image asset, server clock, round automatic advance');
}finally{server.kill()}

