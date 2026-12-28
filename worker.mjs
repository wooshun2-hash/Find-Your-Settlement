import {DurableObject} from 'cloudflare:workers';
import {ROUND_COUNT} from './rules.mjs';
import {reportPlayers,withRoomOpened} from './room-stats.mjs';
import {toolLock} from './tool-lock.mjs';
import {currentRoom,d1Store,handler,member,OFFLINE_MS,roster,view} from './game.mjs';

const protocol='settlement-v1';
const roomPath=/^\/api\/([A-Z2-9]{6})(?:\/([a-z]+))?$/;
const roomModes=new Map();

function enableLive(response){
 response.headers.set('X-Atlas-Live','1');
 return response;
}

// Rooms stop opening 24 hours after they were made; the hourly run then deletes them.
// Room and player totals stay in the account server's statistics (room-stats.mjs).
const deleteExpired=(db,now)=>db.prepare('DELETE FROM rooms WHERE expires<=?').bind(now).run();

// no-transform keeps Cloudflare from adding its visit counter to pages opened from a student link.
function studentPage(response){
 const headers=new Headers(response.headers);
 headers.set('Cache-Control','public, max-age=0, must-revalidate, no-transform');
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}

export default {async scheduled(event,env){
 await deleteExpired(env.DB,event.scheduledTime);
},async fetch(request,env){
 const url=new URL(request.url);
 if(!url.pathname.startsWith('/api/')){
  if(env.ASSETS){
   const response=await env.ASSETS.fetch(request);
   return url.searchParams.has('room')?studentPage(response):response;
  }
  const {assets}=await import('./assets.mjs');
  return handler(d1Store(env.DB),Date.now,assets)(request);
 }
 const db=d1Store(env.DB);
 if(!env.ROOMS)return handler(db)(request);
 if(url.pathname==='/api/create'){
  const lock=request.method==='POST'&&await toolLock(request,env,'social-village',request.headers.get('X-Atlas-Lang')==='en'?'en':'ko');
  if(lock)return Response.json({error:lock.message,lock},{status:403,headers:{'Cache-Control':'no-store'}});
  const response=await handler({...db,create:room=>db.create({...room,realtime:true}),revisions:true})(request);
  if(response.status!==201)return enableLive(response);
  const {state}=await response.clone().json();
  return enableLive(await withRoomOpened(response,request,env,'social-village',state.code));
 }
 const match=url.pathname.match(roomPath);
 if(!match)return handler(db)(request);
 const code=match[1];
 const cached=roomModes.get(code);
 if(cached?.expires>Date.now()){
  return cached.realtime?env.ROOMS.getByName(code).fetch(request):handler(db)(request);
 }

 // Keep each existing room on its original HTTP path until it expires.
 let row=await db.read(code);
 if(row){
  const realtime=JSON.parse(row.body).realtime===true;
  if(roomModes.size>=256)roomModes.clear();
  roomModes.set(code,{expires:row.expires,realtime});
  if(realtime)return env.ROOMS.getByName(code).fetch(request);
 }
 const read=readCode=>{
  // The HTTP handler can reuse this read, then fetch a fresh revision on retries.
  if(row===undefined)return db.read(readCode);
  const first=row;
  row=undefined;
  return first;
 };
 return handler({...db,read})(request);
}};

export class ClassroomRoom extends DurableObject {
 constructor(ctx,env){
  super(ctx,env);
  ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));
  const db=d1Store(env.DB);
  this.connected=key=>ctx.getWebSockets(key).some(socket=>socket.readyState===WebSocket.OPEN&&socket.deserializeAttachment());
  this.queue=Promise.resolve();
  this.store={
   ...db,
   connected:this.connected,
   revisions:true,
   read:async code=>{
    if(this.cached?.until>Date.now())return this.cached.row;
    const row=await db.read(code);
    if(row)this.cache(row);
    return row;
   },
   save:async (room,rev,change)=>{
    const body=JSON.stringify(room);
    if(!await db.save(room,rev,{body})){
     this.cached=null;
     return false;
    }
    const {expires}=change;
    this.cache({body,rev:rev+1,expires});
    if(change.action==='depart'){
     for(const socket of ctx.getWebSockets(change.key)){
      socket.serializeAttachment(null);
      this.close(socket,4000,'Departed');
     }
    }
    // Once a game is on, report the class size whenever it grows. Only the number leaves the room.
    if(room.turn>=0&&room.players.length>(this.reportedPlayers??0)){
     this.reportedPlayers=room.players.length;
     ctx.waitUntil(reportPlayers(env,'social-village',room.code,room.players.length));
    }
    await this.publish(room,rev+1,expires,change.action==='submit'?change.key:null);
    return true;
   }
  };
  this.http=handler(this.store);
 }

 cache(row){
  this.cached={row,until:Math.min(Date.now()+1000,row.expires)};
 }

 // A classroom shares one persisted revision. Process its commands in arrival order.
 enqueue(task){
  const result=this.queue.then(task);
  this.queue=result.catch(()=>{});
  return result;
 }

 fetch(request){
  const [,code,action]=new URL(request.url).pathname.match(roomPath);
  return this.enqueue(async ()=>{
   if(action==='live')return this.upgrade(request,code);
   return enableLive(await this.http(request));
  });
 }

 async upgrade(request,code){
  if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response(null,{status:426});
  const origin=request.headers.get('Origin');
  if(origin&&origin!==new URL(request.url).origin)return new Response(null,{status:403});
  const [offered,key]=request.headers.get('Sec-WebSocket-Protocol')?.split(/,\s*/)??[];
  if(offered!==protocol||!/^[0-9a-f-]{36}$/i.test(key??''))return new Response(null,{status:403});

  let current;
  try{
   current=await currentRoom(this.store,code,Date.now,room=>member(room,key));
  }catch(error){
   if(error.status===403||error.status===404)return new Response(null,{status:error.status});
   throw error;
  }
  const [client,server]=Object.values(new WebSocketPair());
  this.ctx.acceptWebSocket(server,[key]);
  server.serializeAttachment({key,code});
  await this.publish(current.room,current.rev,current.expires);
  return new Response(null,{status:101,webSocket:client,headers:{'Sec-WebSocket-Protocol':protocol}});
 }

 async publish(room,revision,expires,submitter=null){
  const sockets=this.ctx.getWebSockets().filter(socket=>socket.readyState===WebSocket.OPEN&&socket.deserializeAttachment());
  const now=Date.now();
  const needsConfirm=(room.hostSeenTurn??-1)<(room.revealTurn??-1);
  const phase=JSON.stringify([room.turn,room.deadline,needsConfirm]);
  if(sockets.length){
   const players=roster(room,now,this.connected);
   const summary=JSON.stringify({revision,players,confirmed:needsConfirm?0:players.length});
   const fingerprint=JSON.stringify(players);
   const rosterChanged=this.lastRoster!==fingerprint;
   this.lastRoster=fingerprint;
   const members=new Set([room.host,...room.players.map(player=>player.key)]);
   for(const socket of sockets){
    const session=socket.deserializeAttachment();
    if(!members.has(session.key)){
     socket.serializeAttachment(null);
     this.close(socket,4003,'Session expired');
     continue;
    }
    try{
     if(session.phase!==phase||session.key===submitter){
      socket.send(JSON.stringify({...view(room,session.key,now,this.connected,revision,players),serverTime:now}));
      socket.serializeAttachment({...session,phase});
     }else if(rosterChanged)socket.send(summary);
    }catch{
     this.close(socket,1011,'Unable to send state');
    }
   }
  }else{
   this.lastRoster=null;
  }
  let alarm=room.deadline??Infinity;
  if(sockets.length&&!(room.turn>=ROUND_COUNT&&!needsConfirm)){
   alarm=Math.min(alarm,expires);
   for(const player of room.players){
    const offlineAt=player.lastSeen+OFFLINE_MS;
    if(offlineAt>now&&!this.connected(player.key))alarm=Math.min(alarm,offlineAt);
   }
  }
  if(alarm===this.alarmAt)return;
  if(Number.isFinite(alarm))await this.ctx.storage.setAlarm(alarm);
  else if(this.alarmAt!==Infinity)await this.ctx.storage.deleteAlarm();
  this.alarmAt=alarm;
 }

 async update(code){
  try{
   const {room,rev,expires}=await currentRoom(this.store,code,Date.now);
   await this.publish(room,rev,expires);
  }catch(error){
   if(error.status!==404)throw error;
   for(const socket of this.ctx.getWebSockets()){
    socket.serializeAttachment(null);
    this.close(socket,4004,'Room expired');
   }
  }
 }

 alarm(){
  return this.enqueue(async ()=>{
   this.alarmAt=undefined;
   await this.update(this.ctx.id.name);
  });
 }

 close(socket,code,reason){
  try{socket.close(code,reason)}catch{}
 }

 webSocketMessage(socket){
  this.close(socket,1003,'Unsupported message');
 }

 webSocketClose(socket,code){
  const session=socket.deserializeAttachment();
  socket.serializeAttachment(null);
  this.close(socket,code===1006?1011:code,'Connection closed');
  if(session)return this.enqueue(()=>this.update(session.code));
 }

 webSocketError(socket){
  return this.webSocketClose(socket,1011);
 }
}
