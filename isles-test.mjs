import assert from 'node:assert/strict';
import {empty,grant,ROUND_COUNT,allocationOkay} from './rules.mjs';
import {isles} from './isles.mjs';
import {handler} from './dist/server/game.mjs';

function plan(i,n){
 const a=empty();a[i]=n;return a;
}
assert(allocationOkay(plan(22,100),0));
assert(!isles.allocationOkay(plan(22,100),0));
assert(!allocationOkay(plan(53,100),0));
assert(isles.allocationOkay(plan(53,100),0));
assert.equal(isles.details(20,2).rate<0,true);
assert(isles.details(20,3).rate>0);
assert(!isles.infrastructureAt(30,16).includes('bridge'));
assert(isles.infrastructureAt(30,17).includes('bridge'));
// An eastern drought cannot send people west before the bridge. A later storm can.
const pop=plan(32,100);pop[29]=10;
for(const t of [5,18]){
 const alone=isles.resolve(plan(29,10),empty(),t);
 const together=isles.resolve(pop,empty(),t);
 assert(together[32]<100);
 assert.equal(together[29]>alone[29],t===18);
}
const flooded=isles.resolve(plan(60,100),empty(),23);
assert(flooded[60]<100&&flooded[51]>0);
for(const [i,n] of flooded.entries())if(n&&i!==60)assert.equal(isles.cells[i].kind,'H');

const rows=new Map();
const run=handler({
 read:code=>rows.get(code),
 create:room=>{rows.set(room.code,{rev:0,body:JSON.stringify(room)});return true},
 save:(room,rev)=>{rows.set(room.code,{rev:rev+1,body:JSON.stringify(room)});return true}
});
async function call(path,body,key,status=200){
 const response=await run(new Request('http://test/api/'+path,{
  method:body?'POST':'GET',headers:key?{Authorization:'Bearer '+key}:{},body:body&&JSON.stringify(body)
 }));
 assert.equal(response.status,status,path);
 return response.json();
}
const host=await call('create',{mapId:'isles'},null,201);
const code=host.state.code;
let student=await call(code+'/join',{name:'항해자'});
assert.equal(student.state.mapId,'isles');
const other=await call('create',{},null,201);
assert.equal(other.state.mapId,'arka');
await call(code+'/advance',{turn:-1},host.key);
await call(code+'/open',{turn:0},host.key);
await call(code+'/submit',{mapId:'arka',turn:0,allocation:plan(22,100)},student.key,400);
let current=empty();
for(let turn=0;turn<ROUND_COUNT;turn++){
 if(turn)await call(code+'/confirm',{turn,eventTurn:turn-1},host.key);
 const allocation=plan(turn%2?29:53,grant(turn));
 const {state}=await call(code+'/submit',{turn,allocation},student.key);
 const events=isles.turnEvents(turn);
 assert(events.length>=2&&events.length<=3);
 assert.notEqual(isles.cells[isles.eventSites[turn]].kind,'O');
 const result=isles.eventPopulationChanges(current,allocation,turn);
 assert.equal(result.changes.length,events.length);
 current=isles.resolve(current,allocation,turn);
 assert.deepEqual(result.result,current);
 assert.deepEqual(state.me.pop,current);
 assert.equal(state.turn,turn+1);
 if(turn===9){
  await call(code+'/depart',{},student.key);
  student=await call(code+'/rejoin',{playerId:1});
  assert.equal(student.state.mapId,'isles');
  assert.deepEqual(student.state.me.pop,current);
 }
}
const final=await call(code,null,student.key);
assert.equal(final.me.history.length,24);
assert.deepEqual(final.me.history.at(-1),current);
console.log('Passed: island geography, migration, flood refuges, room map isolation, rejoin and all 24 turns');
