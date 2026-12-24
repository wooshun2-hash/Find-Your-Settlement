
import {ROUND_COUNT,DEFAULT_TURN_SECONDS,TURN_SECONDS,sum,empty,resolve,allocationOkay,alignPopulation} from './rules.mjs';
import {isles} from './isles.mjs';
const arka={resolve,allocationOkay,alignPopulation};
const rulesFor=room=>room.mapId==='isles'?isles:arka;
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const HEARTBEAT_WRITE_MS=8000;
export const OFFLINE_MS=15000;
const token=()=>crypto.randomUUID();
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Atlas-Time':String(Date.now())}});
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const enErrors={
 '이 방에 먼저 입장해 주세요.':'Please join this room first.',
 '방 코드나 접속 상태를 확인해 주세요.':'Please check the room code or your connection.',
 '요청이 몰렸어요. 한 번 더 눌러 주세요.':'Too many requests at once. Please try again.',
 '턴 시간은 1분, 2분, 3분 중에 골라 주세요.':'Please choose a turn time of 1, 2, or 3 minutes.',
 '방을 만들 수 없어요. 잠시 뒤 다시 시도해 주세요.':'Could not create a room. Please try again shortly.',
 '지원하지 않는 요청이에요.':'Unsupported request.',
 '입력 내용을 확인해 주세요.':'Please check your input.',
 '이미 시작한 방이에요. 연결이 끊긴 탐험대 목록에서 본인 나라를 눌러 다시 입장해 주세요.':'This room has already started. Select your nation from the disconnected list to rejoin.',
 '나라 이름을 1~14자로 입력해 주세요.':'Please enter a nation name (1–14 characters).',
 '이 방은 40명까지 입장할 수 있어요.':'This room can hold up to 40 teams.',
 '이미 사용 중인 나라 이름이에요.':'That nation name is already taken.',
 '해당 탐험대를 찾을 수 없어요.':'That team could not be found.',
 '이미 접속 중인 탐험대예요. 잠시 뒤 다시 확인해 주세요.':'That team is currently online. Please check again in a moment.',
 '이미 턴이 바뀌었어요. 화면을 확인해 주세요.':'The turn has already advanced. Please check your screen.',
 '새로운 사건이 열렸어요.':'A new event has already opened.',
 '교사만 다음 턴을 열 수 있어요.':'Only the teacher can open the next turn.',
 '교사만 사건을 확인하고 계속할 수 있어요.':'Only the teacher can confirm the event and continue.',
 '사건을 확인한 뒤 다음 턴을 열 수 있어요.':'Please confirm the event before opening the next turn.',
 '학생만 배치할 수 있어요.':'Only students can place settlers.',
 '사건 확인이 끝난 뒤에 배치할 수 있어요.':'Please wait until event confirmation is finished.',
 '이주민을 모두 배치해 주세요.':'Please place all settlers before submitting.',
 '교사만 턴을 진행할 수 있어요.':'Only the teacher can advance the turn.',
 '사건을 확인한 뒤 진행할 수 있어요.':'Please confirm the event before advancing.',
 '진행할 수 없는 상태예요.':'Cannot advance in the current state.',
 '서버 연결을 확인해 주세요.':'Please check the server connection.'
};
const isOffline=(player,at,connected)=>(at-(player.lastSeen??0))>=OFFLINE_MS&&!connected?.(player.key);
export function member(room,key){
 const me=room.players.find(p=>p.key===key);
 if(room.host!==key&&!me)fail('이 방에 먼저 입장해 주세요.',403);
 return me;
}
export function roster(room,at,connected){
 return room.players.map(p=>({id:p.id,name:p.name,score:sum(p.pop),ready:p.draft!==null,online:!isOffline(p,at,connected)})).sort((a,b)=>b.score-a.score);
}
// Teacher view: the class's average settlers on each tile.
export function classAverage(room){
 if(!room.players.length)return empty();
 const total=empty();
 for(const player of room.players)player.pop.forEach((n,i)=>{total[i]+=n});
 return total.map(n=>Math.round(n/room.players.length));
}
export function view(room,key,at,connected,revision,players=roster(room,at,connected)){
 const me=member(room,key);
 const revealed=room.revealTurn??-1;
 const seen=room.hostSeenTurn;
 const host=room.host===key;
 return {mapId:room.mapId??"arka",code:room.code,turn:room.turn,host,deadline:room.deadline,turnSeconds:room.turnSeconds,lastAdvance:room.lastAdvance,needsConfirm:(seen??-1)<revealed,
  briefing:briefing(room),
  ...(host?{classPop:classAverage(room)}:{}),
  waitingForConfirm:waitingForConfirm(room),confirmed:(seen??-1)>=revealed?room.players.length:0,revision,
  me:me&&{id:me.id,pop:me.pop,draft:me.draft,history:me.history,lastPlacement:me.lastPlacement,
   placementNote:me.placementNote,lastPlacementNote:me.lastPlacementNote},
  players};
}
function newPlayer(n,name,at){return {id:n,key:token(),name,pop:empty(),draft:null,history:[],lastSeen:at}}
function bad(){fail('방 코드나 접속 상태를 확인해 주세요.',404)}
function readRoom(row){
 const room=JSON.parse(row.body);
 const {alignPopulation,allocationOkay}=rulesFor(room);
 // Preserve already-running turns in older rooms.
 if(room.revealTurn!==undefined&&room.deadline!==null&&(room.hostSeenTurn??-1)<room.revealTurn)room.hostSeenTurn=room.revealTurn;
 for(const player of room.players){
  player.pop=alignPopulation(player.pop);
  player.draft=alignPopulation(player.draft);
  if(active(room)&&player.draft&&!allocationOkay(player.draft,room.turn)){
   player.draft=null;
   player.placementNote=null;
  }
  player.lastPlacement=alignPopulation(player.lastPlacement);
  player.history=player.history.map(alignPopulation);
 }
 return room;
}
function active(room){return room.turn>=0&&room.turn<ROUND_COUNT}
// Turn 1 waits for the teacher's briefing; later turns wait for event confirmation.
function briefing(room){return room.turn===0&&room.revealTurn===undefined&&room.deadline===null}
function waitingForConfirm(room){return active(room)&&room.deadline===null&&(room.revealTurn!==undefined||room.turn===0)}
function startTimer(room,at){room.deadline=at+room.turnSeconds*1000}
function finishTurn(room,reason,at){
 if(room.turn<0){
  room.turn=0;
  room.deadline=null;
  return;
 }
 const submitted=room.players.filter(p=>p.draft!==null).length;
 for(const player of room.players){
  player.lastPlacement=player.draft??empty();
  player.lastPlacementNote=player.draft?player.placementNote??null:null;
  player.pop=rulesFor(room).resolve(player.pop,player.lastPlacement,room.turn);
  player.history.push(player.pop);
  player.draft=null;
  player.placementNote=null;
 }
 room.lastAdvance={turn:room.turn,reason,submitted};
 room.revealTurn=room.turn;
 room.turn++;
 room.deadline=null;
}
export async function currentRoom(store,code,now,authorize=()=>{}){
 for(let attempt=0;attempt<16;attempt++){
  const row=await store.read(code);
  if(!row)bad();
  const room=readRoom(row);
  authorize(room);
  let changed=false;
  if(!TURN_SECONDS.includes(room.turnSeconds)){
   room.turnSeconds=DEFAULT_TURN_SECONDS;
   if(room.turn===9&&room.players.every(p=>p.history.length>=9))room.turn=ROUND_COUNT;
   room.deadline=active(room)?now()+room.turnSeconds*1000:null;
   changed=true;
  }
  const at=now();
  if(active(room)&&room.deadline!==null&&room.deadline<=at){
   finishTurn(room,'timeout',room.deadline);
   changed=true;
  }
  if(!changed)return {room,rev:row.rev,expires:row.expires};
  if(await store.save(room,row.rev,{expires:row.expires}))return {room,rev:row.rev+1,expires:row.expires};
 }
 fail('요청이 몰렸어요. 한 번 더 눌러 주세요.',503);
}
export function handler(store,now=Date.now,assets={}){
 const revision=rev=>store.revisions?rev:undefined;
 return async request=>{
  const url=new URL(request.url);
  const key=request.headers.get('Authorization')?.replace(/^Bearer /,'');
  const en=(request.headers.get('X-Atlas-Lang')||url.searchParams.get('lang')||'').toLowerCase()==='en';
  if(!url.pathname.startsWith('/api/')){
   const path=url.pathname==='/'?'/index.html':(url.pathname==='/en'||url.pathname==='/en/')?'/en.html':url.pathname;
   const asset=assets[path];
   return asset?new Response(asset[1],{headers:{'Content-Type':asset[0],'X-Content-Type-Options':'nosniff'}}):new Response('Not found',{status:404});
  }
  try{
   if(request.method==='POST'&&url.pathname==='/api/create'){
    const body=await request.json().catch(()=>null);
    const turnSeconds=body?.turnSeconds??DEFAULT_TURN_SECONDS;
    if(!TURN_SECONDS.includes(turnSeconds))fail('턴 시간은 1분, 2분, 3분 중에 골라 주세요.');
    for(let attempt=0;attempt<5;attempt++){
     const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>alphabet[n%32]).join('');
     const room={code,mapId:body?.mapId==='isles'?'isles':'arka',host:token(),turn:-1,turnSeconds,deadline:null,lastAdvance:null,players:[]};
     if(await store.create(room))return json({key:room.host,state:view(room,room.host,now(),store.connected,revision(0))},201);
    }
    fail('방을 만들 수 없어요. 잠시 뒤 다시 시도해 주세요.',503);
   }
   const match=url.pathname.match(/^\/api\/([A-Z2-9]{6})(?:\/(join|rejoin|depart|disconnected|submit|advance|confirm|open))?$/);
   if(!match)bad();
   const [,code,action]=match;
   if(action==='disconnected'&&request.method==='GET'){
    const {room}=await currentRoom(store,code,now,()=>{});
    const at=now();
    const disconnected=room.players
     .filter(p=>isOffline(p,at,store.connected))
     .map(p=>({id:p.id,name:p.name,score:sum(p.pop)}));
    return json({code:room.code,turn:room.turn,started:room.turn>=0,finished:room.turn>=ROUND_COUNT,disconnected});
   }
   if(!action&&request.method==='GET'){
    const {room,rev,expires}=await currentRoom(store,code,now,room=>member(room,key));
    const at=now();
    const me=room.players.find(p=>p.key===key);
    if(me&&!store.connected?.(key)&&(at-(me.lastSeen??0))>=HEARTBEAT_WRITE_MS){
     me.lastSeen=at;
     try{
      if(await store.save(room,rev,{expires}))return json(view(room,key,at,store.connected,revision(rev+1)));
     }catch{}
    }
    return json(view(room,key,at,store.connected,revision(rev)));
   }
   if(!action||request.method!=='POST')fail('지원하지 않는 요청이에요.',405);
   const body=await request.json().catch(()=>null);
   if(!body)fail('입력 내용을 확인해 주세요.');
   for(let attempt=0;attempt<16;attempt++){
    const {room,rev,expires}=await currentRoom(store,code,now,room=>{
     if(action!=='join'&&action!=='rejoin')member(room,key);
    });
    const at=now();
    let session=key;
    if(action==='join'){
     if(room.turn!==-1)fail('이미 시작한 방이에요. 연결이 끊긴 탐험대 목록에서 본인 나라를 눌러 다시 입장해 주세요.',409);
     const name=typeof body.name==='string'?body.name.trim():'';
     if(!name||name.length>14||/[<>\x00-\x1f]/.test(name))fail('나라 이름을 1~14자로 입력해 주세요.');
     if(room.players.length>=40)fail('이 방은 40명까지 입장할 수 있어요.');
     if(room.players.some(p=>p.name===name))fail('이미 사용 중인 나라 이름이에요.');
     const player=newPlayer(room.players.length+1,name,at);
     room.players.push(player);
     session=player.key;
    }else if(action==='rejoin'){
     const playerId=Number(body.playerId);
     const player=room.players.find(p=>p.id===playerId);
     if(!player)fail('해당 탐험대를 찾을 수 없어요.',404);
     if(!isOffline(player,at,store.connected))fail('이미 접속 중인 탐험대예요. 잠시 뒤 다시 확인해 주세요.',409);
     player.key=token();
     player.lastSeen=at;
     session=player.key;
    }else if(action==='depart'){
     const player=room.players.find(p=>p.key===key);
     if(player){
      player.lastSeen=0;
      if(await store.save(room,rev,{action,key,expires}))return json({ok:true});
      continue;
     }
     return json({ok:true});
    }else{
     const host=room.host===key;
     const needsConfirm=(room.hostSeenTurn??-1)<(room.revealTurn??-1);
     const mePlayer=room.players.find(p=>p.key===key);
     if(mePlayer)mePlayer.lastSeen=at;
     if(room.turn!==body.turn)fail('이미 턴이 바뀌었어요. 화면을 확인해 주세요.',409);
     if(active(room)&&room.deadline!==null&&room.deadline<=at)continue;
     if(action==='confirm'){
      if(!host)fail('교사만 사건을 확인하고 계속할 수 있어요.',403);
      if(!Number.isInteger(body.eventTurn)||body.eventTurn!==room.revealTurn)fail('새로운 사건이 열렸어요.',409);
      if(needsConfirm){
       room.hostSeenTurn=body.eventTurn;
       for(const player of room.players)player.seenTurn=body.eventTurn;
       if(waitingForConfirm(room))startTimer(room,at);
      }
     }else if(action==='open'){
      if(!host)fail('교사만 다음 턴을 열 수 있어요.',403);
      if(needsConfirm||!waitingForConfirm(room))fail('사건을 확인한 뒤 다음 턴을 열 수 있어요.',409);
      startTimer(room,at);
     }else if(action==='submit'){
      if(!mePlayer)fail('학생만 배치할 수 있어요.',403);
      if(needsConfirm||waitingForConfirm(room))fail('사건 확인이 끝난 뒤에 배치할 수 있어요.',409);
      if(!active(room)||!rulesFor(room).allocationOkay(body.allocation,room.turn))fail('이주민을 모두 배치해 주세요.');
      mePlayer.draft=body.allocation;
      mePlayer.placementNote=null;
      if(room.players.every(p=>p.draft!==null))finishTurn(room,'all',at);
     }else{
      if(!host)fail('교사만 턴을 진행할 수 있어요.',403);
      if(needsConfirm||waitingForConfirm(room))fail('사건을 확인한 뒤 진행할 수 있어요.',409);
      if(!room.players.length||room.turn>=ROUND_COUNT)fail('진행할 수 없는 상태예요.');
      finishTurn(room,'teacher',at);
     }
    }
    if(await store.save(room,rev,{action,key,expires}))return json({key:session,state:view(room,session,at,store.connected,revision(rev+1))});
   }
   fail('요청이 몰렸어요. 한 번 더 눌러 주세요.',503);
  }catch(error){
   if(!error.status)console.error(error);
   const raw=error.status?error.message:'서버 연결을 확인해 주세요.';
   return json({error:en?(enErrors[raw]||raw):raw},error.status??500);
  }
 };
}
export function d1Store(db){
 return {
  read:code=>db.prepare('SELECT body,rev,expires FROM rooms WHERE code=? AND expires>?').bind(code,Date.now()).first(),
  create:async room=>(await db.prepare('INSERT INTO rooms(code,body,rev,expires) VALUES(?,?,0,?) ON CONFLICT DO NOTHING').bind(room.code,JSON.stringify(room),Date.now()+86400000).run()).meta.changes===1,
  save:async(room,rev,{body=JSON.stringify(room)}={})=>(await db.prepare('UPDATE rooms SET body=?,rev=rev+1 WHERE code=? AND rev=?').bind(body,room.code,rev).run()).meta.changes===1
 };
}
