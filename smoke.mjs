
import assert from 'node:assert/strict';
import {handler} from './dist/server/game.mjs';
import {assets} from './dist/server/assets.mjs';
import {empty,grant,ROUND_COUNT,details,settlementStyle,years,turnEvents,HARBOR_TURN,SEA_LEVEL_TURN,cells,isLowCoast,resolve,sum,eventPopulationChanges} from './rules.mjs';

let clock=1_800_000_000_000;
const rows=new Map();
const run=handler({
 read:code=>rows.get(code),
 create:room=>{rows.set(room.code,{rev:0,body:JSON.stringify(room)});return true},
 save:(room,rev)=>{if(rows.get(room.code).rev!==rev)return false;rows.set(room.code,{rev:rev+1,body:JSON.stringify(room)});return true}
},()=>clock,assets);

async function call(path,body,key,status=200){
 const r=await run(new Request('http://game.test/api/'+path,{method:body?'POST':'GET',headers:{...key?{Authorization:'Bearer '+key}:{}},body:body?JSON.stringify(body):undefined}));
 const result=await r.json();assert.equal(r.status,status,JSON.stringify(result));return result;
}
function plan(turn,index=22){
 const allocation=empty();
 allocation[index]=grant(turn);
 return allocation;
}
function submission(turn,tile=22){
 return {turn,allocation:plan(turn,tile)};
}
async function confirm(turn,key){return (await call(code+'/confirm',{turn,eventTurn:turn-1},key)).state}

assert.equal((await run(new Request('http://game.test/'))).status,200);
await call('create',{turnSeconds:30},null,400);
const host=await call('create',{turnSeconds:60},null,201), code=host.state.code;
const [river,desert]=await Promise.all([call(code+'/join',{name:'강 탐험대'}),call(code+'/join',{name:'사막 탐험대'})]);
await call(code,null,null,403);
await call(code+'/advance',{turn:-1},river.key,403);
const {state:briefed}=await call(code+'/advance',{turn:-1},host.key);
// Turn 1 waits for the teacher's briefing before the timer starts.
assert.equal(briefed.turn,0);
assert.equal(briefed.deadline,null);
assert.equal(briefed.briefing,true);
assert.equal(briefed.waitingForConfirm,true);
assert.equal(briefed.needsConfirm,false);
assert.deepEqual(briefed.classPop,empty());
await call(code+'/submit',submission(0),river.key,409);
await call(code+'/open',{turn:0},river.key,403);
const {state:start}=await call(code+'/open',{turn:0},host.key);
assert.equal(start.deadline,clock+60000);
assert.equal(start.briefing,false);
assert.equal(start.lastAdvance,null);
await call(code+'/submit',{turn:0,allocation:empty()},river.key,400);
const concurrent=await Promise.all([call(code+'/submit',submission(0),river.key),call(code+'/submit',submission(0,42),desert.key)]);
assert.equal(concurrent.filter(({state})=>state.turn===1).length,1);
const opened=await call(code,null,host.key);
const riverPop=(await call(code,null,river.key)).me.pop, desertPop=(await call(code,null,desert.key)).me.pop;
assert.deepEqual(opened.classPop,riverPop.map((n,i)=>Math.round((n+desertPop[i])/2)));
assert.equal((await call(code,null,river.key)).classPop,undefined);
assert.deepEqual(opened.lastAdvance,{turn:0,reason:'all',submitted:2});
assert.equal((await call(code,null,river.key)).me.lastPlacement[22],100);
assert.equal((await call(code,null,river.key)).me.lastPlacementNote,null);
assert.equal((await call(code,null,host.key)).players.some(player=>player.lastPlacementNote),false);
assert.equal(opened.players.filter(p=>p.ready).length,0);
assert.equal(opened.deadline,null);
assert.equal(opened.needsConfirm,true);
assert.equal(opened.waitingForConfirm,true);
await call(code+'/advance',{turn:0},host.key,409);
await call(code+'/submit',{turn:1,allocation:plan(1)},river.key,409);
await call(code+'/open',{turn:1},host.key,409);
await call(code+'/confirm',{turn:1,eventTurn:0},river.key,403);
await call(code+'/open',{turn:1},river.key,403);
assert.equal((await call(code,null,desert.key)).needsConfirm,true);
const firstResume=await confirm(1,host.key);
assert.equal((await call(code,null,river.key)).needsConfirm,false);
assert.equal((await call(code,null,desert.key)).needsConfirm,false);
clock+=1000;
assert.equal((await confirm(1,host.key)).deadline,clock+59000);
clock-=1000;
assert.equal(firstResume.deadline,clock+60000);
assert.equal(firstResume.waitingForConfirm,false);
const oldRow=rows.get(code);
const oldRoom=JSON.parse(oldRow.body);
oldRoom.players.find(player=>player.key===desert.key).draft=empty();
rows.set(code,{...oldRow,body:JSON.stringify(oldRoom)});
assert.equal((await call(code,null,desert.key)).me.draft,null);
assert.equal((await call(code,null,host.key)).players.some(player=>player.ready),false);
await call(code+'/submit',{turn:1,allocation:empty()},river.key,400);
await call(code+'/submit',{turn:1,allocation:plan(1)},river.key);
const {state:teacher}=await call(code+'/advance',{turn:1},host.key);
assert.deepEqual(teacher.lastAdvance,{turn:1,reason:'teacher',submitted:1});
assert.equal(teacher.turn,2);
assert.equal(sum((await call(code,null,river.key)).me.lastPlacement),40);
await call(code+'/submit',{turn:2,allocation:plan(2)},river.key,409);
const override=await confirm(2,host.key);
assert.equal(override.deadline,clock+60000);
await call(code+'/open',{turn:2},host.key,409);
assert.equal((await call(code,null,river.key)).needsConfirm,false);
await call(code+'/submit',{turn:2,allocation:plan(2)},river.key);
clock=override.deadline;
const pastDeadline=await Promise.all([call(code,null,river.key),call(code,null,host.key)]);
for(const state of pastDeadline){
 assert.equal(state.turn,3);
 assert.deepEqual(state.lastAdvance,{turn:2,reason:'timeout',submitted:1});
 assert.equal(state.deadline,null);
 assert.equal(state.needsConfirm,true);
}
await call(code+'/submit',{turn:2,allocation:plan(2,42)},desert.key,409);
for(let turn=3;turn<ROUND_COUNT;turn++){
 await confirm(turn,host.key);
 assert.equal((await call(code,null,river.key)).needsConfirm,false);
 const updates=await Promise.all([call(code+'/submit',submission(turn),river.key),call(code+'/submit',submission(turn,42),desert.key)]);
 assert.equal(updates.find(({state})=>state.turn===turn+1).state.lastAdvance.reason,'all');
}
const final=await call(code,null,river.key);
assert.equal(final.me.history.length,24);
assert.equal(sum(final.me.lastPlacement),40);
assert.equal(final.me.lastPlacementNote,null);
assert.deepEqual(Array.from({length:ROUND_COUNT},(_,turn)=>grant(turn)),[100,...Array(ROUND_COUNT-1).fill(40)]);
assert.equal(final.turn,24);
assert.equal(final.deadline,null);
assert.equal(final.needsConfirm,true);
await call(code+'/confirm',{turn:24,eventTurn:23},river.key,403);
assert.equal((await confirm(24,host.key)).needsConfirm,false);
assert.equal((await call(code,null,river.key)).needsConfirm,false);
assert.equal((await call(code,null,desert.key)).needsConfirm,false);
assert(final.players[0].score>=final.players[1].score);
assert(details(42,13).jobs>details(42,12).jobs);
assert(details(22,2).rate<0);
assert(details(25,18).rate<0);
assert(details(52,22).water>details(52,20).water);
assert.equal(settlementStyle(25,7,100).sprite,8);
assert.equal(settlementStyle(25,8,100).sprite,7);
assert.equal(settlementStyle(25,15,100).sprite,6);
assert.equal(settlementStyle(42,13,100).sprite,5);
assert.equal(settlementStyle(44,13,100).title,'석유 항구');
assert.equal(settlementStyle(22,18,200).title,'현대 도시');
assert.deepEqual([2,7,12,16,23].map(turn=>settlementStyle(30,turn,90).sprite),[1,8,9,10,10]);
assert.equal(settlementStyle(30,23,150).sprite,4);
assert.equal(settlementStyle(29,23,45).sprite,11);
const westPort=cells.findIndex(({x,y})=>x===1&&y===3);
assert.equal(details(westPort,0).land,'산지·해안');
assert.equal(details(westPort,0).resource,'광물·수산물');
assert(details(westPort,HARBOR_TURN).transit>details(westPort,HARBOR_TURN-1).transit);
assert(details(westPort,9).rate<details(westPort,8).rate);
assert(details(westPort,10).jobs>details(westPort,8).jobs);
assert.equal(years.length,ROUND_COUNT);
assert.equal(years.at(-1),2026);
assert(years.every((year,i)=>i===0||year>years[i-1]));
assert(years.every((_,turn)=>[2,3].includes(turnEvents(turn).length)));
const farmBefore=empty();
farmBefore[30]=95;
const farmPlacement=plan(1,30);
const {baseline,result,changes}=eventPopulationChanges(farmBefore,farmPlacement,1);
assert.deepEqual(changes.map(change=>[change.total,change.byTile[30]]),[[7,7],[1,1]]);
assert.equal(sum(baseline)+sum(changes.map(change=>change.total)),sum(result));
assert.deepEqual(result,resolve(farmBefore,farmPlacement,1));
for(const [i,cell] of cells.entries()){
 if(!isLowCoast(i))continue;
 assert.equal(cell.kind,'C');
 assert(details(i,HARBOR_TURN).rate>details(i,HARBOR_TURN-1).rate);
 assert(details(i,SEA_LEVEL_TURN).rate<0);
 const coastalOnly=empty();
 coastalOnly[i]=100;
 const migrated=resolve(coastalOnly,empty(),SEA_LEVEL_TURN);
 assert(migrated[i]<coastalOnly[i]&&sum(migrated)===sum(coastalOnly));
 assert(migrated.some((pop,index)=>pop>0&&cells[index].kind!=='C'&&cells[index].kind!=='O'));
}

const back=await call('create',{turnSeconds:180},null,201);
const p1=await call(back.state.code+'/join',{name:'돌아온 탐험대'});
const p2=await call(back.state.code+'/join',{name:'계속 접속중'});
await call(back.state.code+'/advance',{turn:-1},back.key);
await call(back.state.code+'/open',{turn:0},back.key);
// Initially both players are online -> disconnected list is empty
const disc0=await call(back.state.code+'/disconnected',null,null);
assert.equal(disc0.started,true);
assert.equal(disc0.disconnected.length,0);
// Online player cannot be hijacked via rejoin
await call(back.state.code+'/rejoin',{playerId:p1.state.me.id},null,409);
// p1 departs (closes tab) -> immediately appears in disconnected list
await call(back.state.code+'/depart',{},p1.key);
const disc1=await call(back.state.code+'/disconnected',null,null);
assert.deepEqual(disc1.disconnected.map(p=>p.name),['돌아온 탐험대']);
// p1 rejoins by clicking their name -> gets a fresh key and old key is invalidated
const rejoined=await call(back.state.code+'/rejoin',{playerId:p1.state.me.id},null);
assert.notEqual(rejoined.key,p1.key);
assert.equal(rejoined.state.me.id,p1.state.me.id);
await call(back.state.code,null,p1.key,403);
// After advancing clock past timeout, offline detection also catches silent drops
clock+=180000*3;
const disc2=await call(back.state.code+'/disconnected',null,null);
assert.equal(disc2.disconnected.length,2);
const pause=await call(back.state.code,null,back.key);
assert.equal(pause.turn,1);assert.equal(pause.deadline,null);assert.equal(pause.waitingForConfirm,true);
await call(back.state.code+'/confirm',{turn:1,eventTurn:0},rejoined.key,403);
const resumed=await call(back.state.code+'/confirm',{turn:1,eventTurn:0},back.key);
assert.equal(resumed.state.waitingForConfirm,false);
assert.equal(resumed.state.deadline,clock+180000);
assert.equal((await call(back.state.code,null,rejoined.key)).needsConfirm,false);
console.log('Passed: 24 rounds, teacher-only confirmation, simultaneous release, duplicate confirmation, final event, offline team release, disconnect/rejoin flow, and town styles');

