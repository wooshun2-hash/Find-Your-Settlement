import assert from 'node:assert/strict';
import {cells,details,turnEvents,resolve,empty,infrastructureAt,MINE_TURN,DAM_TURN,AIRPORT_TURN,MINE_TILES,DAM_TILE,DAM_SERVICE_TILES,AIRPORT_TILE,AIRPORT_ROAD_TILES,AIRPORT_SERVICE_TILES,MINE_SITES,DAM_SITE,AIRPORT_SITE,AIRPORT_ROAD} from './rules.mjs';
const tile=([x,y])=>Math.floor(y/(800/7))*9+Math.floor(x/(1200/9));
assert.deepEqual(MINE_TILES,[12,38]);
for(const i of MINE_TILES){
 assert.equal(tile(MINE_SITES[i]),i);
 assert.equal(infrastructureAt(i,MINE_TURN-1).includes('mine'),false);
 assert(infrastructureAt(i,MINE_TURN).includes('mine'));
 // Existing mining employment remains +2 at the primary event.
 assert.equal(details(i,MINE_TURN,1).jobs-details(i,MINE_TURN,0).jobs,2);
}
assert.equal(tile(DAM_SITE),DAM_TILE);
assert.equal(cells[DAM_TILE].kind,'R');
assert.deepEqual([...DAM_SERVICE_TILES].sort((a,b)=>a-b),[31,39,40,41,49]);
for(const i of DAM_SERVICE_TILES){
 assert(!infrastructureAt(i,DAM_TURN-1).includes('damWater'));
 assert(infrastructureAt(i,DAM_TURN).includes('damWater'));
 assert(infrastructureAt(i,23).includes('damWater'));
}
assert.equal(details(39,DAM_TURN,0).water,3);
assert.equal(details(39,DAM_TURN,1).water,5);
assert.equal(details(29,DAM_TURN,1).water,details(29,DAM_TURN,0).water);
assert(details(49,DAM_TURN,2).rate<details(49,DAM_TURN,1).rate,'downstream flood remains');
assert.equal(tile(AIRPORT_SITE),AIRPORT_TILE);
assert.equal(cells[AIRPORT_TILE].kind,'F');
assert.deepEqual(AIRPORT_ROAD_TILES,[32,23]);
assert.deepEqual(AIRPORT_SERVICE_TILES,[32,33]);
const crossed=new Set();
for(let i=1;i<AIRPORT_ROAD.length;i++){
 const [ax,ay]=AIRPORT_ROAD[i-1],[bx,by]=AIRPORT_ROAD[i];
 for(let k=0;k<=100;k++)crossed.add(tile([ax+(bx-ax)*k/100,ay+(by-ay)*k/100]));
}
assert.deepEqual([...crossed].sort((a,b)=>a-b),[23,32,33]);
assert.deepEqual(AIRPORT_ROAD.at(-1),[710,330],'airport branch joins central road at its existing vertex');
assert.equal(tile(AIRPORT_ROAD[0]),AIRPORT_TILE,'terminal driveway starts on airport tile');
assert(Math.hypot(AIRPORT_ROAD[0][0]-AIRPORT_SITE[0],AIRPORT_ROAD[0][1]-AIRPORT_SITE[1])<30,'road reaches terminal apron');
assert(!infrastructureAt(AIRPORT_TILE,AIRPORT_TURN-1).includes('airport'));
assert(infrastructureAt(AIRPORT_TILE,AIRPORT_TURN).includes('airport'));
assert.equal(details(AIRPORT_TILE,AIRPORT_TURN,1).transit-details(AIRPORT_TILE,AIRPORT_TURN,0).transit,2);
assert.equal(details(32,AIRPORT_TURN,2).transit-details(32,AIRPORT_TURN,1).transit,1);
assert.equal(details(32,AIRPORT_TURN+1).transit,details(32,AIRPORT_TURN).transit);
assert.equal(details(30,AIRPORT_TURN).transit,details(30,AIRPORT_TURN-1).transit,'no broad plain bonus');
assert(Math.abs(details(32,AIRPORT_TURN,1).rate-details(32,AIRPORT_TURN,0).rate-.06)<1e-9);
assert(infrastructureAt(23,23).includes('airportRoad'));
for(let t=0;t<24;t++){
 for(let i=0;i<cells.length;i++){
  if(cells[i].kind==='O')continue;
  const d=details(i,t);
  assert(d.water>=0&&d.water<=5&&d.transit>=0&&d.transit<=5&&d.jobs>=0&&d.jobs<=5);
  assert(Number.isFinite(d.rate)&&Number.isFinite(d.capacity));
 }
 assert(turnEvents(t).length>=2);
 const pop=empty(),a=empty();a[33]=40;assert(resolve(pop,a,t).every(Number.isFinite));
}
console.log('Mine job preservation, dam supply and flooding, airport/road tile alignment and persistent local bonuses passed');
