
import assert from 'node:assert/strict';
import {handler} from './dist/server/index.js';
import {empty,grant,ROUND_COUNT,details} from './rules.mjs';

let clock=1_800_000_000_000;
const rows=new Map();
const run=handler({
 read:code=>rows.get(code),
 create:room=>{rows.set(room.code,{rev:0,body:JSON.stringify(room)});return true},
 save:(room,rev)=>{if(rows.get(room.code).rev!==rev)return false;rows.set(room.code,{rev:rev+1,body:JSON.stringify(room)});return true}
},()=>clock);

async function call(path,body,key,status=200){
 const r=await run(new Request('http://game.test/api/'+path,{method:body?'POST':'GET',headers:{...key?{Authorization:'Bearer '+key}:{}},body:body?JSON.stringify(body):undefined}));
 const result=await r.json();assert.equal(r.status,status,JSON.stringify(result));return result;
}
function plan(turn,index=22){
 const allocation=empty();
 allocation[index]=grant(turn);
 return allocation;
}

assert.equal((await run(new Request('http://game.test/'))).status,200);
await call('create',{turnSeconds:30},null,400);
const host=await call('create',{turnSeconds:60},null,201), code=host.state.code;
const [river,desert]=await Promise.all([call(code+'/join',{name:'강 탐험대'}),call(code+'/join',{name:'사막 탐험대'})]);
await call(code,null,null,403);
await call(code+'/advance',{turn:-1},river.key,403);
const {state:start}=await call(code+'/advance',{turn:-1},host.key);
assert.equal(start.deadline,clock+60000);
await call(code+'/submit',{turn:0,allocation:empty()},river.key,400);
const concurrent=await Promise.all([call(code+'/submit',{turn:0,allocation:plan(0)},river.key),call(code+'/submit',{turn:0,allocation:plan(0,42)},desert.key)]);
assert.equal(concurrent.filter(({state})=>state.turn===1).length,1);
const opened=await call(code,null,host.key);
assert.deepEqual(opened.lastAdvance,{turn:0,reason:'all',submitted:2});
assert.equal(opened.players.filter(p=>p.ready).length,0);
await call(code+'/advance',{turn:0},host.key,409);
await call(code+'/submit',{turn:1,allocation:plan(1)},river.key);
const {state:teacher}=await call(code+'/advance',{turn:1},host.key);
assert.deepEqual(teacher.lastAdvance,{turn:1,reason:'teacher',submitted:1});
assert.equal(teacher.turn,2);
await call(code+'/submit',{turn:2,allocation:plan(2)},river.key);
clock=teacher.deadline;
const pastDeadline=await Promise.all([call(code,null,river.key),call(code,null,host.key)]);
for(const state of pastDeadline){
 assert.equal(state.turn,3);
 assert.deepEqual(state.lastAdvance,{turn:2,reason:'timeout',submitted:1});
 assert.equal(state.deadline,clock+60000);
}
await call(code+'/submit',{turn:2,allocation:plan(2,42)},desert.key,409);
for(let turn=3;turn<ROUND_COUNT;turn++){
 const updates=await Promise.all([call(code+'/submit',{turn,allocation:plan(turn)},river.key),call(code+'/submit',{turn,allocation:plan(turn,42)},desert.key)]);
 assert.equal(updates.find(({state})=>state.turn===turn+1).state.lastAdvance.reason,'all');
}
const final=await call(code,null,river.key);
assert.equal(final.me.history.length,24);
assert.equal(final.turn,24);
assert.equal(final.deadline,null);
assert(final.players[0].score>=final.players[1].score);
assert(details(42,13).jobs>details(42,12).jobs);
assert(details(22,2).rate<0);
assert(details(25,18).rate<0);
assert(details(52,22).water>details(52,20).water);

const back=await call('create',{turnSeconds:180},null,201);
await call(back.state.code+'/join',{name:'돌아온 탐험대'});
await call(back.state.code+'/advance',{turn:-1},back.key);
clock+=180000*3;
assert.equal((await call(back.state.code,null,back.key)).turn,3);
console.log('Passed: 24 rounds, concurrent all-ready, manual advance, deadline and stale submit, offline catch-up, authorization, environmental effects');

