
import {cells,RAIL_TURN,HIGH_SPEED_TURN,HARBOR_TURN,CONTAINER_TURN,COASTAL_RISK_TURN,SEA_LEVEL_TURN,roadDevelopment,settlementStyle,isLowCoast,MINE_TURN,DAM_TURN,AIRPORT_TURN,MINE_TILES,DAM_TILE,AIRPORT_TILE,MINE_SITES,DAM_SITE,AIRPORT_SITE,AIRPORT_ROAD} from '/rules.mjs';
import {waterBits} from '/terrain-mask.mjs';

const width=1200,height=800,cellW=width/9,cellH=height/7;
const roofs=['#ad613c','#d09358','#92614e','#bb7751'];
const water=atob(waterBits);
const maskColumns=200,maskRows=134;
const spriteURL='/settlements.png';
let spriteAtlas;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let trafficLayers=[],trafficFrame=0;

function wetAt(x,y){
 if(x<0||y<0||x>=width||y>=height)return true;
 const i=Math.floor(y/height*maskRows)*maskColumns+Math.floor(x/width*maskColumns);
 return Boolean(water.charCodeAt(i>>3)&(1<<(i&7)));
}
function dryFootprint(x,y,r){
 for(let dy=-r;dy<=r;dy+=5){
  for(let dx=-r;dx<=r;dx+=5)if(wetAt(x+dx,y+dy))return false;
 }
 return true;
}

function trace(ctx,points){
 ctx.beginPath();ctx.moveTo(...points[0]);
 for(const p of points.slice(1))ctx.lineTo(...p);
}
function polygon(ctx,color,points){
 trace(ctx,points);ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function stroke(ctx,color,size,points){
 trace(ctx,points);ctx.strokeStyle=color;ctx.lineWidth=size;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
}
function ellipse(ctx,color,x,y,rx,ry){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function building(ctx,x,y,size,roof){
 ctx.save();ctx.translate(x,y);ctx.scale(size,size);
 ellipse(ctx,'#161d17a0',3,3,13,6);
 polygon(ctx,'#e6ca91',[[-8,3],[-8,-4],[0,-9],[8,-4],[8,3],[0,8]]);
 polygon(ctx,'#998057',[[0,8],[8,3],[8,-4],[0,1]]);
 polygon(ctx,roof,[[-10,-3],[0,-12],[10,-3],[0,4]]);
 polygon(ctx,'#784a36',[[0,-12],[10,-3],[0,4],[0,-4]]);
 stroke(ctx,'#eed0a360',.9,[[-8,-3],[0,-10],[8,-3]]);
 ctx.fillStyle='#46392b';ctx.fillRect(-3,2,2,3);
 ctx.restore();
}
function townSprite(ctx,[x,y],sprite,wanted){
 let size=wanted;
 while(size>26&&!dryFootprint(x,y,Math.ceil(size*.47)))size-=5;
 if(spriteAtlas?.naturalWidth){
  const sw=160,sh=140,h=size*sh/sw;
  ctx.drawImage(spriteAtlas,(sprite%4)*sw,Math.floor(sprite/4)*sh,sw,sh,x-size/2,y-h/2,size,h);
 }else{
  building(ctx,x,y,1,roofs[sprite%roofs.length]);
 }
}
function glow(ctx,x,y,n){
 const color=n>59?'#ff6338':n>29?'#fca344':'#ffe17b';
 const gradient=ctx.createRadialGradient(x,y,1,x,y,47);
 gradient.addColorStop(0,color+'e8');gradient.addColorStop(.56,color+'a8');gradient.addColorStop(1,color+'00');
 ellipse(ctx,gradient,x,y,47,41);
}
const anchors={4:[.30,.72],22:[.71,.69],26:[.19,.83],44:[.33,.53],57:[.65,.38],58:[.32,.31]};
function cellCenter({x,y},index){
 const [dx,dy]=anchors[index]??[.5,.5];
 return [(x+dx)*cellW,(y+dy)*cellH];
}
const siteSlots=cells.map((cell,index)=>{
 if(cell.kind==='O')return [];
 const [cx,cy]=cellCenter(cell,index);
 const candidates=[];
 for(let y=cell.y*cellH+14;y<(cell.y+1)*cellH-14;y+=7){
  for(let x=cell.x*cellW+14;x<(cell.x+1)*cellW-14;x+=7){
   if(dryFootprint(x,y,13)){
    const bonus=dryFootprint(x,y,29)?1100:dryFootprint(x,y,23)?560:0;
    candidates.push([x,y,(x-cx)**2+(y-cy)**2-bonus]);
   }
  }
 }
 candidates.sort((a,b)=>a[2]-b[2]);
 const chosen=[];
 for(const [x,y] of candidates){
  if(chosen.every(([dx,dy])=>(dx-x)**2+(dy-y)**2>35**2))chosen.push([x,y]);
  if(chosen.length===8)break;
 }
 return chosen;
});
// Facility anchor positions are in the same 1200×800 world coordinates as roads.
const mineSites=MINE_SITES,damSite=DAM_SITE,airportSite=AIRPORT_SITE,airportRoad=AIRPORT_ROAD;
function facilityPositions(index,turn){
 const points=[];
 if(turn>=MINE_TURN&&MINE_TILES.includes(index))points.push(mineSites[index]);
 if(turn>=DAM_TURN&&index===DAM_TILE)points.push(damSite);
 if(turn>=AIRPORT_TURN&&index===AIRPORT_TILE)points.push(airportSite);
 return points;
}
function townSlots(index,turn){
 const sites=siteSlots[index];
 const reserved=facilityPositions(index,turn);
 if(!reserved.length)return sites;
 const safe=sites.filter(([x,y])=>reserved.every(([fx,fy])=>Math.hypot(x-fx,y-fy)>42));
 return safe.length?safe:sites;
}
const reservedDocks=[];
const portSites=cells.map((cell,index)=>{
 if(cell.kind!=='C')return null;
 const [cx,cy]=siteSlots[index][0]??cellCenter(cell,index);
 let best=null,distance=Infinity;
 for(let y=cy-140;y<=cy+140;y+=5){
  for(let x=cx-140;x<=cx+140;x+=5){
   if(!dryFootprint(x,y,5))continue;
   if(reservedDocks.some(p=>Math.hypot(x-p.x,y-p.y)<23))continue;
   const d=Math.hypot(x-cx,y-cy);
   if(d>=distance)continue;
   for(let dir=0;dir<16;dir++){
    const angle=Math.PI*dir/8,fx=Math.cos(angle),fy=Math.sin(angle);
    const at=(a,b)=>[x+fx*a-fy*b,y+fy*a+fx*b];
    const channel=[[13,0],[23,-9],[23,9],[30,0],[39,-8],[39,8],[44,0]].map(([a,b])=>at(a,b));
    if(channel.some(([sx,sy])=>sx<0||sy<0||sx>=width||sy>=height||!wetAt(sx,sy)))continue;
    best={x,y,angle};distance=d;break;
   }
  }
 }
 if(best)reservedDocks.push(best);
 return best;
});
export const hasHarbor=index=>Boolean(portSites[index]);
function drawPort(ctx,site,turn,index){
 const modern=turn>=CONTAINER_TURN;
 const flooded=turn>=SEA_LEVEL_TURN&&isLowCoast(index);
 const fx=Math.cos(site.angle),fy=Math.sin(site.angle);
 const world=(a,b)=>[site.x+fx*a-fy*b,site.y+fy*a+fx*b];
 let edge=0;
 while(edge<18&&!wetAt(...world(edge,0)))edge+=2;
 const [x,y]=world(edge,0);
 ctx.save();ctx.translate(x,y);ctx.rotate(site.angle);
 const half=modern?16:11;
 const deck=flooded?'#637f79':modern?'#aaa899':'#a68557';
 polygon(ctx,'#0e3031a8',[[-6,-half-2],[6,-half+1],[9,half+3],[-7,half+1]]);
 polygon(ctx,deck,[[-6,-half],[4,-half+1],[6,half],[-7,half]]);
 stroke(ctx,flooded?'#9bb3a8':'#cfbd94',1.3,[[4,-half+1],[6,half]]);
 for(let b=-half+4;b<half;b+=4)stroke(ctx,'#564a3b84',.7,[[-5,b],[4,b]]);
 for(const offset of modern?[-10,9]:[-6,6]){
  if(!wetAt(...world(edge+8,offset)))continue;
  stroke(ctx,'#183c3a',5.6,[[4,offset],[13,offset]]);
  stroke(ctx,deck,3.7,[[4,offset],[13,offset]]);
  ellipse(ctx,'#373a33',12,offset,.9,.9);
 }
 if(modern){
  for(const [a,b,color] of [[-4,1,'#a44b36'],[-4,6,'#487b79'],[-3,-7,'#b89055']]){
   stroke(ctx,'#263332',3.6,[[a,b],[a,b+3]]);
   stroke(ctx,color,2.6,[[a,b],[a,b+3]]);
  }
  stroke(ctx,'#302824',2.6,[[-2,-7],[0,-12],[8,-14]]);
  stroke(ctx,'#cf9c54',1.25,[[-2,-7],[0,-12],[8,-14],[8,-8]]);
 }
 ctx.restore();
 for(const [a,b,size,roof] of [[edge-16,-7,.67,'#ad6444'],[edge-22,8,.56,modern?'#7f8c82':'#8b6444']]){
  const [bx,by]=world(a,b);
  if(dryFootprint(bx,by,6))building(ctx,bx,by,size,roof);
 }
 if(turn>=COASTAL_RISK_TURN&&isLowCoast(index)){
  const [bx,by]=world(edge+3,half+4);
  ellipse(ctx,'#682f23',bx,by,3.5,2.8);
  ellipse(ctx,flooded?'#e58d6b':'#e1b96c',bx,by-1.5,2.1,2.1);
 }
}
const roadRoutes=[
 [[129,329],[220,319],[283,326],[353,346],[437,352],[499,366],[549,368],[601,351],[656,332],[710,330],[778,351],[844,327],[903,324],[968,341],[1064,326]],
 [[524,370],[514,415],[537,454],[561,490],[563,532],[535,573],[492,591],[461,605],[432,622],[426,636],[435,645],[475,652],[488,682],[526,715],[566,727],[599,726]]
];
const railRoutes=[
 [[139,367],[199,355],[257,356],[322,376],[381,390],[437,381],[487,389],[532,412],[565,409],[596,392],[634,377],[688,364],[729,377],[766,396],[812,389],[860,369],[909,364],[960,380],[1008,379],[1058,364]],
 [[688,364],[690,409],[696,456],[689,506],[674,544],[650,576],[616,608],[582,646],[572,676],[590,697],[625,710]]
];
const dockApproach=index=>{
 const {x,y,angle}=portSites[index];
 return [x+Math.cos(angle)*49,y+Math.sin(angle)*49];
};
const shippingRoutes=[
 [dockApproach(28),[52,481],[63,551],[106,614],[155,654],[205,691],dockApproach(47)],
 [dockApproach(47),[317,751],[396,778],[472,784],[525,785],dockApproach(58)],
 [dockApproach(58),[676,770],[768,744],[855,719],[927,688],dockApproach(52)],
 [dockApproach(52),[1066,701],[1149,664],[1183,606],[1186,539],[1186,467],[1179,396],[1158,337],dockApproach(26)]
];
function smooth(points){
 const sampled=[];
 for(let i=0;i<points.length-1;i++){
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
  const steps=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/3);
  for(let j=0;j<steps;j++){
   const s=j/steps;
   sampled.push([0,1].map(k=>.5*(2*b[k]+(-a[k]+c[k])*s+(2*a[k]-5*b[k]+4*c[k]-d[k])*s*s+(-a[k]+3*b[k]-3*c[k]+d[k])*s*s*s)));
  }
 }
 return [...sampled,points.at(-1)];
}
function bridgeSpans(points){
 const spans=[];
 for(let i=1;i<points.length-1;i++){
  if(!wetAt(...points[i]))continue;
  const previous=spans.at(-1);
  if(previous&&i-previous[1]<=3)previous[1]=i;
  else spans.push([i,i]);
 }
 return spans.map(([first,last])=>points.slice(Math.max(0,first-2),last+3));
}
const roads=roadRoutes.map(smooth),railways=railRoutes.map(smooth);
const roadBridges=roads.flatMap(bridgeSpans),railBridges=railways.flatMap(bridgeSpans);
const airportAccess=smooth(airportRoad),airportBridges=bridgeSpans(airportAccess);
const stations=[28,31,32,33,58].map(index=>{
 const cell=cells[index];
 const [townX,townY]=siteSlots[index][0]??cellCenter(cell,index);
 let best=null;
 let score=Infinity;
 for(const route of railways){
  for(let i=1;i<route.length-1;i++){
   const [x,y]=route[i];
   if(x<cell.x*cellW+14||x>(cell.x+1)*cellW-14||y<cell.y*cellH+10||y>(cell.y+1)*cellH-10||!dryFootprint(x,y,8))continue;
   const distance=Math.abs(Math.hypot(townX-x,townY-y)-28);
   if(distance>=score)continue;
   const a=route[i-1],b=route[i+1];
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const side=Math.sign((townY-y)*Math.cos(angle)-(townX-x)*Math.sin(angle))||1;
   best={index,x,y,angle,side};
   score=distance;
  }
 }
 return best;
}).filter(Boolean);
export const hasRailStation=index=>stations.some(station=>station.index===index);
function dashed(ctx,color,size,points,pattern){
 ctx.save();ctx.setLineDash(pattern);stroke(ctx,color,size,points);ctx.restore();
}
function drawRoads(ctx,stage,airportOpen=false){
 const styles={
  dirt:['#7861459c',5.3,'#a38958',3.6],
  brick:['#827258ae',6.7,'#a77259',4.7],
  asphalt:['#ad9e79',7.4,'#4e5149',5.7],
  highway:['#b4ab94',10.4,'#414846',8.8]
 };
 const [shoulder,outer,bed,inner]=styles[stage];
 const deck=stage==='dirt'?'#927957':stage==='brick'?'#b9a281':'#a5aaa0';
 const activeBridges=airportOpen?[...roadBridges,...airportBridges]:roadBridges;
 const activeRoads=airportOpen?[...roads,airportAccess]:roads;
 for(const points of activeBridges){
  stroke(ctx,'#1b3635ab',outer+4,points);
  stroke(ctx,deck,outer+2,points);
 }
 for(const points of activeRoads){
  stroke(ctx,shoulder,outer,points);
  stroke(ctx,bed,inner,points);
  if(stage==='dirt'){
   for(const side of [-1,1])stroke(ctx,'#66543c91',.62,offsetPath(points,side*.85));
  }
  if(stage==='brick')dashed(ctx,'#725343ab',4.2,points,[.7,2.8]);
  if(stage==='asphalt')dashed(ctx,'#e9d7aa',.8,points,[4,5]);
  if(stage==='highway'){
   stroke(ctx,'#dcbd82',.8,points);
   for(const side of [-1,1])dashed(ctx,'#e8e2ca',.7,offsetPath(points,side*2.5),[4,5]);
  }
 }
 for(const points of activeBridges){
  for(const side of [-1,1])stroke(ctx,deck,1.05,offsetPath(points,side*(outer/2+.7)));
 }
}
function offsetPath(points,offset){
 return points.map(([x,y],i)=>{
  const a=points[Math.max(0,i-1)], b=points[Math.min(points.length-1,i+1)];
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
  return [x+(a[1]-b[1])*offset/length,y+(b[0]-a[0])*offset/length];
 });
}
function drawRail(ctx,express){
 for(const points of railBridges){
  stroke(ctx,'#1b3635ab',11,points);
  stroke(ctx,'#9a9d85',9.1,points);
 }
 for(const points of railways){
  stroke(ctx,express?'#707469':'#57412e',express?7.8:6.5,points);
  dashed(ctx,express?'#bbb5a2':'#b99c74',express?7:5.9,points,[1,4.2]);
  for(const side of [-1,1]){
   const track=offsetPath(points,side*(express?2.2:1.65));
   stroke(ctx,'#2b312e',1.6,track);
   stroke(ctx,express?'#f0e9d4':'#d0c8a5',.82,track);
  }
 }
}
function drawStation(ctx,{x,y,angle,side},modern){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(1,side);
 polygon(ctx,'#24312ce0',[[-15,3],[15,3],[16,11],[-15,11]]);
 polygon(ctx,modern?'#adaea2':'#c4a77c',[[-14,4],[14,4],[14,9],[-14,9]]);
 stroke(ctx,modern?'#f3d78e':'#ebd6a8',.8,[[-13,4.5],[13,4.5]]);
 ctx.restore();
 const roof=modern?'#527881':'#a45840';
 building(ctx,x-Math.sin(angle)*side*13,y+Math.cos(angle)*side*13,.62,roof);
}
function motionPath(points){
 const lengths=[0];
 for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
 return {points,lengths,length:lengths.at(-1)};
}
const carPaths=roads.map(motionPath),trainPaths=railways.map(motionPath),airportCarPath=motionPath(airportAccess);
const seaPaths=shippingRoutes.map(route=>motionPath(smooth(route)));
function pathPosition(path,distance){
 const {points,lengths}=path;
 let low=1,high=lengths.length-1;
 while(low<high){
  const middle=(low+high)>>1;
  if(lengths[middle]<distance)low=middle+1;
  else high=middle;
 }
 const [x,y]=points[low-1], [nextX,nextY]=points[low];
 const amount=(distance-lengths[low-1])/(lengths[low]-lengths[low-1]);
 return [x+(nextX-x)*amount,y+(nextY-y)*amount,Math.atan2(nextY-y,nextX-x)];
}
function drawBoat(ctx,modern,variant){
 const bow=modern?18:14;
 const stern=modern?-18:-12;
 const beam=modern?7:5.8;
 const topside=modern?'#364e50':'#483326';
 const paint=modern?'#963e36':'#9c623a';
 const wake=ctx.createLinearGradient(stern-23,0,stern+1,0);
 wake.addColorStop(0,'#bdece000');wake.addColorStop(1,'#c4ede2a9');
 for(const side of [-1,1]){
  stroke(ctx,wake,1.1,[[stern-22,side*(beam+2)],[stern-8,side*(beam-1)],[stern+1,side*(beam-2)]]);
 }
 ellipse(ctx,'#092b31ad',0,2,(bow-stern)/2+1.2,beam+1.3);
 ctx.beginPath();
 ctx.moveTo(stern,-beam+1);
 ctx.lineTo(bow-9,-beam);
 ctx.quadraticCurveTo(bow-3,-beam,bow,0);
 ctx.quadraticCurveTo(bow-3,beam,bow-9,beam);
 ctx.lineTo(stern,beam-1);
 ctx.quadraticCurveTo(stern-2,0,stern,-beam+1);
 ctx.closePath();
 ctx.fillStyle=topside;ctx.fill();
 polygon(ctx,paint,[[stern+.6,1],[bow-8,2],[bow-1,0],[bow-5,4],[bow-10,beam-1],[stern+1,beam-1]]);
 polygon(ctx,modern?'#778783':'#b48b58',[[stern+1.5,-beam+2],[bow-9,-beam+1.7],[bow-3,0],[bow-10,beam-2],[stern+1.5,beam-2]]);
 stroke(ctx,'#ebdcb690',.7,[[stern+1,-beam+1],[bow-9,-beam+1],[bow-3,-1.1]]);
 if(modern){
  ctx.fillStyle='#e0ddd0';ctx.fillRect(-15,-4.6,5.3,8.5);
  ctx.fillStyle='#2a484e';ctx.fillRect(-11.1,-3.5,1.1,6);
  const containers=['#bc6543','#b4a65f','#46747e','#ac5542','#d1ba7a','#697a5b'];
  for(let row=0;row<2;row++){
   for(let col=0;col<3;col++){
    const x=-7+col*5.6,y=-4.6+row*4.9;
    ctx.fillStyle='#2b3937';ctx.fillRect(x-.4,y-.3,5.1,4.4);
    ctx.fillStyle=containers[(variant+col+3*row)%containers.length];ctx.fillRect(x,y,4.3,3.5);
    stroke(ctx,'#ebdfb574',.55,[[x+.4,y+.35],[x+3.9,y+.35]]);
   }
  }
  ellipse(ctx,'#c7bc98',11.5,0,1.5,.9);
  return;
 }
 stroke(ctx,'#63462e',.65,[[stern+3,0],[bow-4,0]]);
 stroke(ctx,'#554230',1.2,[[-1,2],[-1,-9]]);
 polygon(ctx,'#4d392f',[[0,-8],[6,-5],[3,3],[-3,2]]);
 ctx.beginPath();
 ctx.moveTo(-1,-9);
 ctx.quadraticCurveTo(-8,-5,-3,3);
 ctx.quadraticCurveTo(0,4,4,1);
 ctx.quadraticCurveTo(0,-3,-1,-9);
 ctx.fillStyle='#ead8ad';ctx.fill();
 stroke(ctx,'#faf0d3',.7,[[-1,-8],[-2,-4],[-1,1]]);
 polygon(ctx,'#b35b43',[[-1,-9],[-1,-12],[4,-10]]);
}
function drawVehicle(ctx,type,variant,modern){
 if(type==='car'){
  const colors=['#f8d877','#e98360','#89d8c9'];
  ellipse(ctx,'#12201ad0',-1,1,9.5,5.4);
  polygon(ctx,colors[variant%colors.length],[[-9,-4],[6,-4],[9,-2],[9,2],[6,4],[-9,4]]);
  polygon(ctx,'#29434b',[[-3,-3],[4,-3],[5,0],[4,3],[-3,3]]);
  stroke(ctx,'#fff2be',1.15,[[7,-2.2],[7,2.2]]);
  return;
 }
 if(type==='train'){
  for(const x of [-14,0,14]){
   ellipse(ctx,'#172026dd',x,1,8.2,5.2);
   const nose=x===14?8:6;
   polygon(ctx,modern?'#f3eee2':x===14?'#313735':'#9b513d',[[x-7,-4],[x+5,-4],[x+nose,-2],[x+nose,2],[x+5,4],[x-7,4]]);
   stroke(ctx,modern?'#b34d40':'#e2b982',1.2,[[x-5,0],[x+4,0]]);
  }
  if(!modern)ellipse(ctx,'#f2e9c983',1,-5,5.7,3.6);
  return;
 }
 drawBoat(ctx,modern,variant);
}
function vehiclesFor(turn){
 const vehicles=[];
 const road=roadDevelopment(turn);
 if(road?.turn>=13){
  carPaths.forEach((path,index)=>{
   vehicles.push({path,type:'car',variant:index,offset:.2+index*.31,speed:road.id==='highway'?82:57});
   if(path.length>190)vehicles.push({path,type:'car',variant:index+1,offset:1.11+index*.25,speed:road.id==='highway'?74:51});
   if(path.length>650)vehicles.push({path,type:'car',variant:index+2,offset:.66,speed:road.id==='highway'?78:49});
  });
 }
 if(turn>=AIRPORT_TURN)vehicles.push({path:airportCarPath,type:'car',variant:2,offset:.35,speed:43});
 if(turn>=RAIL_TURN)trainPaths.forEach((path,index)=>vehicles.push({
  path,type:'train',variant:index,offset:.23+index*.47,speed:turn>=HIGH_SPEED_TURN?92:52,modern:turn>=HIGH_SPEED_TURN
 }));
 if(turn>=HARBOR_TURN)seaPaths.forEach((path,index)=>vehicles.push({
  path,type:'boat',variant:index,offset:.24+index*.42,speed:turn>=CONTAINER_TURN?46:34,modern:turn>=CONTAINER_TURN
 }));
 return vehicles;
}
function paintTraffic(time){
 trafficFrame=0;
 trafficLayers=trafficLayers.filter(({canvas})=>canvas.isConnected);
 for(const {canvas,vehicles} of trafficLayers){
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,width,height);
  for(const {path,type,variant,offset,speed,modern} of vehicles){
   const travel=reducedMotion.matches?offset:(offset+time*.001*speed/path.length)%2;
   const reverse=travel>1;
   const distance=(reverse?2-travel:travel)*path.length;
   const [x,y,angle]=pathPosition(path,distance);
   ctx.save();
   ctx.translate(x,y);
   ctx.rotate(angle+(reverse?Math.PI:0));
   if(type==='car')ctx.translate(0,1.9);
   drawVehicle(ctx,type,variant,modern);
   ctx.restore();
  }
 }
 if(trafficLayers.length&&!reducedMotion.matches)trafficFrame=requestAnimationFrame(paintTraffic);
}
reducedMotion.addEventListener('change',()=>{
 if(trafficFrame)cancelAnimationFrame(trafficFrame);
 paintTraffic(performance.now());
});
// Infrastructure uses the same miniature, muted natural palette and light direction as the atlas.
// Fine details are drawn at the native map resolution, rather than enlarged icon silhouettes.
function shade(ctx,x1,y1,x2,y2,stops){
 const g=ctx.createLinearGradient(x1,y1,x2,y2);for(const [at,color] of stops)g.addColorStop(at,color);return g;
}
function softShadow(ctx,x,y,rx,ry){
 ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);
 const g=ctx.createRadialGradient(0,0,rx*.18,0,0,rx);
 g.addColorStop(0,'#151b17a0');g.addColorStop(.6,'#171c1866');g.addColorStop(1,'#19201900');
 ellipse(ctx,g,0,0,rx,rx);ctx.restore();
}
function grit(ctx,seed,x,y,rx,ry,count,colors){
 let n=seed;
 const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
 for(let i=0;i<count;i++){
  const a=random()*Math.PI*2,r=Math.sqrt(random()),xx=x+Math.cos(a)*r*rx,yy=y+Math.sin(a)*r*ry;
  ellipse(ctx,colors[Math.floor(random()*colors.length)],xx,yy,.25+random()*1.15,.22+random()*.7);
 }
}
function smallShed(ctx,x,y,scale,roof){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 softShadow(ctx,3,5,14,8);
 polygon(ctx,'#77705c',[[-10,-3],[0,1],[11,-4],[11,6],[0,12],[-10,6]]);
 polygon(ctx,'#a8a08a',[[-10,-3],[0,1],[0,12],[-10,6]]);
 polygon(ctx,'#54554c',[[0,1],[11,-4],[11,6],[0,12]]);
 polygon(ctx,shade(ctx,-13,-11,12,2,[[0,roof],[1,'#514e43']]),[[-12,-5],[-3,-13],[13,-5],[3,4]]);
 stroke(ctx,'#c4b99c9e',.85,[[-12,-5],[-3,-13],[13,-5]]);
 stroke(ctx,'#323a32',1.3,[[-5,3],[-5,7]]);
 ctx.restore();
}
function drawMine(ctx,[x,y],index){
 ctx.save();ctx.translate(x,y);
 // A small excavated bench blends into the actual hillside; no opaque backing plate.
 softShadow(ctx,4,9,28,15);
 // Irregular scree and cut ground follow the slope rather than forming a round decal.
 const cut=[[-24,5],[-20,-6],[-14,-10],[-7,-13],[4,-12],[11,-6],[19,-7],[27,2],[22,11],[17,18],[8,22],[-2,15],[-14,12]];
 ctx.save();trace(ctx,cut);ctx.closePath();ctx.clip();
 const earth=ctx.createRadialGradient(-5,0,2,0,4,29);
 earth.addColorStop(0,'#a79a79b0');earth.addColorStop(.55,'#80725390');earth.addColorStop(1,'#716b4900');
 ellipse(ctx,earth,0,4,30,23);
 grit(ctx,index*29,0,3,26,19,155,['#b8a37c90','#5d574780','#817458a0','#d0bb8b70']);
 ctx.restore();
 for(const [xx,yy,size] of [[-20,7,3],[-14,11,2],[-6,13,2.4],[15,20,3],[21,15,2.5],[23,5,2]]){
  polygon(ctx,'#666858',[[xx-size,yy],[xx,yy-size],[xx+size,yy-.5],[xx+size*.3,yy+size*.55]]);
  stroke(ctx,'#a49a7a9c',.6,[[xx-size,yy],[xx,yy-size],[xx+size,yy-.5]]);
 }
 // Cut rock face with strata, retaining timbers, and a recessed arched portal.
 const rock=shade(ctx,-19,-18,12,13,[[0,'#b4aa90'],[.32,'#8d8876'],[.7,'#676456'],[1,'#4b5145']]);
 polygon(ctx,rock,[[-20,3],[-19,-7],[-12,-15],[-4,-18],[5,-15],[11,-9],[13,5],[3,9],[-13,8]]);
 for(const [dx,dy] of [[-14,-8],[-8,-13],[0,-14],[6,-8],[-13,0],[9,1]]){
  polygon(ctx,'#494c3d9c',[[dx-3,dy+2],[dx,dy-3],[dx+5,dy],[dx+2,dy+4]]);
  stroke(ctx,'#d3c4a18c',.65,[[dx-3,dy+2],[dx,dy-3],[dx+5,dy]]);
 }
 ctx.beginPath();ctx.moveTo(-9,6);ctx.lineTo(-9,-3);ctx.quadraticCurveTo(-9,-10,-2,-10);ctx.quadraticCurveTo(6,-10,6,-3);ctx.lineTo(6,6);ctx.closePath();
 ctx.fillStyle=shade(ctx,-8,-10,5,6,[[0,'#302a21'],[.7,'#141d1c'],[1,'#554737']]);ctx.fill();
 stroke(ctx,'#59432b',3.5,[[-10,6],[-10,-5],[-5,-11],[2,-11],[7,-5],[7,6]]);
 stroke(ctx,'#b6a078',1.15,[[-11,6],[-11,-5],[-5,-11],[2,-11]]);
 // Rails, sleepers, and a low-sided ore wagon with individually shaded metal.
 const track=[[-2,4],[1,10],[10,17],[14,22]];
 stroke(ctx,'#73634b',6,track);
 for(let k=0;k<6;k++){const xx=-2+k*2.9,yy=5+k*3.1;stroke(ctx,'#a28a63',1.3,[[xx-3,yy+2],[xx+3,yy-2]])}
 for(const side of [-1,1]){const line=offsetPath(track,side*2);stroke(ctx,'#303730',1.4,line);stroke(ctx,'#c6bca1',.55,line)}
 ctx.save();ctx.translate(8,15);ctx.rotate(.82);
 softShadow(ctx,1,1,7,4);polygon(ctx,'#494b45',[[-5,-3],[5,-3],[4,3],[-4,3]]);
 polygon(ctx,'#77776a',[[-5,-3],[5,-3],[3,1],[-3,1]]);
 grit(ctx,41,0,-1,4,2,14,['#b8ad91','#6b695e','#d7c4a3']);
 for(const xx of [-3,3])ellipse(ctx,'#262d29',xx,3,1.3,1.2);
 ctx.restore();
 // A real industrial-roof fragment from the existing settlement atlas, scaled as a mine workshop.
 if(spriteAtlas?.naturalWidth){
  softShadow(ctx,16,-4,13,8);
  ctx.drawImage(spriteAtlas,541,39,88,93,7,-19,22,23.25);
 }else smallShed(ctx,16,-4,.75,'#a78065');
 // Timber headframe, pulley, and braces, in the same thin-line scale as station platforms.
 stroke(ctx,'#2e332b',2.5,[[13,0],[15,-13],[21,-13],[24,2]]);
 stroke(ctx,'#b19b70',.85,[[13,0],[15,-13],[21,-13],[24,2]]);
 stroke(ctx,'#66543c',1.1,[[14,-2],[21,-12],[22,-2],[15,-12]]);
 ellipse(ctx,'#30342d',18,-14,3.3,2.8);ellipse(ctx,'#b2a489',18,-14,1.65,1.4);
 ctx.restore();
}
function damGeometry([x,y]){
 // Measure both banks along the river normal rather than drawing a fixed-width bar.
 const angle=.51,dx=Math.cos(angle),dy=Math.sin(angle);
 const bank=sign=>{for(let n=1;n<=32;n++)if(!wetAt(x+dx*n*sign,y+dy*n*sign))return n+2;return 20};
 return {x,y,angle,left:Math.min(28,bank(-1)),right:Math.min(28,bank(1))};
}
function drawDam(ctx,site){
 const {x,y,angle,left,right}=damGeometry(site);
 // Foam follows the actual downstream river mask; do not tint the surrounding land.
 for(let d=3;d<24;d+=2){
  const cx=x-Math.sin(angle)*d,cy=y+Math.cos(angle)*d;
  for(let k=-9;k<=9;k+=3){const px=cx+Math.cos(angle)*k,py=cy+Math.sin(angle)*k;
   if(wetAt(px,py))ellipse(ctx,'#d5e5d7'+(d<10?'b0':d<17?'70':'38'),px,py,1.5,.65);
  }
 }
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 const l=-left,r=right;
 softShadow(ctx,1,3,(left+right)/2+3,8);
 // Slightly bowed gravity dam, shaded downstream wall and a narrow crest.
 const crest=(u)=>-3-2.7*(1-Math.pow((u-(r+l)/2)/((r-l)/2),2));
 const upper=Array.from({length:15},(_,i)=>{const u=l+(r-l)*i/14;return [u,crest(u)]});
 const lower=upper.map(([u,v])=>[u*.95,v+9]);
 polygon(ctx,shade(ctx,0,-5,1,9,[[0,'#b5b8a5'],[.4,'#9a9f8d'],[1,'#535e57']]),[...upper,...lower.slice().reverse()]);
 // Stained concrete blocks, narrow spillway gates, and reflected highlights.
 const gateCount=Math.max(2,Math.round((r-l)/8));
 for(let j=1;j<=gateCount;j++){
  const u=l+(r-l)*j/(gateCount+1),v=crest(u);
  stroke(ctx,'#67736a',.7,[[u-3,v+2],[u-3,v+8]]);
  polygon(ctx,shade(ctx,u,v,u,v+8,[[0,'#4a5d57'],[1,'#70897b']]),[[u-1.8,v+3],[u+1.8,v+3],[u+1.4,v+8],[u-1.4,v+8]]);
  stroke(ctx,'#c8cebb9e',.65,[[u-1.8,v+3],[u+1.8,v+3]]);
 }
 const top=upper.map(([u,v])=>[u,v-2.9]);
 polygon(ctx,shade(ctx,0,-7,0,0,[[0,'#e1decb'],[1,'#aeb4a3']]),[...top,...upper.slice().reverse()]);
 stroke(ctx,'#eeedda',.8,top);stroke(ctx,'#626e64',.65,upper);
 // Abutments and a discreet service building.
 for(const u of [l,r])polygon(ctx,'#8d9280',[[u-2,-7],[u+2,-7],[u+3,7],[u-3,7]]);
 ctx.restore();
}
function drawPlane(ctx,x,y,angle,scale=1){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
 softShadow(ctx,1.5,2,12,5);
 polygon(ctx,'#e2e2d4',[[-2,-10],[0,-12],[2,-10],[2,-3],[12,4],[12,6],[2,2],[1.5,9],[5,12],[5,13],[0,11],[-5,13],[-5,12],[-1.5,9],[-2,2],[-12,6],[-12,4],[-2,-3]]);
 polygon(ctx,'#a8b7b3',[[0,-11],[2,-8],[2,-3],[12,4],[12,6],[2,2],[1.5,9],[5,12],[5,13],[0,11]]);
 stroke(ctx,'#faf7e8',.85,[[0,-10],[0,8]]);
 stroke(ctx,'#577b82',1.2,[[-1,-7],[1,-7]]);
 ctx.restore();
}
function drawAirport(ctx,[x,y]){
 ctx.save();ctx.translate(x,y);
 // Narrow asphalt airstrip, not a giant rectangular icon; preserve the surrounding terrain.
 softShadow(ctx,2,4,43,16);
 const verge=ctx.createRadialGradient(0,1,7,0,1,43);verge.addColorStop(0,'#b0ab7d90');verge.addColorStop(1,'#8e986100');
 ellipse(ctx,verge,0,1,43,15);
 grit(ctx,101,0,1,40,10,115,['#c8bc9280','#8c8b6b90','#656c5470']);
 // Runway is a real narrow paved surface, with an apron and taxiway separate from the road.
 ctx.save();ctx.rotate(-.075);
 polygon(ctx,'#777d6b',[[-39,-11],[39,-11],[39,3],[-39,3]]);
 polygon(ctx,shade(ctx,0,-10,0,3,[[0,'#636c65'],[.5,'#505953'],[1,'#414c49']]),[[-37,-9.5],[37,-9.5],[37,1.5],[-37,1.5]]);
 stroke(ctx,'#c7c5a5',.65,[[-36,-9],[36,-9]]);stroke(ctx,'#c7c5a5',.65,[[-36,1],[36,1]]);
 dashed(ctx,'#ece7ce',.8,[[-29,-4],[29,-4]],[4,3.5]);
 for(const side of [-1,1]){
  for(let j=0;j<4;j++)stroke(ctx,'#e6e1c7',.8,[[side*34,-7.4+j*2.25],[side*30.3,-7.4+j*2.25]]);
  for(let i=0;i<7;i++)ellipse(ctx,'#f3d9a0b0',-35+i*11.6,side<0?-11:3,.65,.65);
 }
 // Curved taxiway leading to a modest concrete apron.
 stroke(ctx,'#6e776c',6,[[25,1],[25,7],[21,10],[11,10]]);
 stroke(ctx,'#b9b48e',.65,[[25,1],[25,7],[21,10],[11,10]]);
 polygon(ctx,shade(ctx,0,6,0,18,[[0,'#a0a99c'],[1,'#747f75']]),[[-16,6],[22,6],[25,16],[-15,16]]);
 for(const xx of [-9,3,15])stroke(ctx,'#d4d0ac',.6,[[xx,8],[xx,15]]);
 drawPlane(ctx,15,11,Math.PI/2,.56);
 ctx.restore();
 // Compact terminal beside apron, shaded roof, windows, service entrance to the existing road.
 softShadow(ctx,-6,20,22,9);
 polygon(ctx,'#6c796f',[[-24,17],[10,17],[10,23],[-24,23]]);
 polygon(ctx,'#849389',[[-24,17],[-20,12],[14,12],[10,17]]);
 polygon(ctx,shade(ctx,-20,12,8,20,[[0,'#dadbcd'],[1,'#8e9c92']]),[[-24,16],[-20,10],[14,10],[10,16]]);
 stroke(ctx,'#e4e3d2',.8,[[-24,16],[-20,10],[14,10]]);
 for(let a=-21;a<8;a+=4)stroke(ctx,'#45626a',2.2,[[a,18.5],[a+2,18.5]]);
 stroke(ctx,'#d1c8aa',.85,[[-23,22],[8,22]]);
 // Control tower, roof and glazed cab.
 softShadow(ctx,-29,12,6,4);
 polygon(ctx,'#a1aa9b',[[-31,5],[-27,5],[-27,15],[-31,15]]);
 polygon(ctx,'#4e6769',[[-33,2],[-25,2],[-26,7],[-32,7]]);
 polygon(ctx,'#d2d4c1',[[-34,2],[-30,-1],[-25,0],[-24,2]]);
 ctx.restore();
}
function drawMap(canvas,pop,turn,mode){
 const ctx=canvas.getContext('2d');
 if(mode==='population'){
  ctx.fillStyle='#14292c58';ctx.fillRect(0,0,width,height);
 }
 const road=roadDevelopment(turn);
 if(road)drawRoads(ctx,road.id,turn>=AIRPORT_TURN);
 if(turn>=RAIL_TURN)drawRail(ctx,turn>=HIGH_SPEED_TURN);
 if(turn>=HARBOR_TURN)portSites.forEach((site,index)=>{if(site)drawPort(ctx,site,turn,index)});
 if(turn>=MINE_TURN)for(const i of MINE_TILES)drawMine(ctx,mineSites[i],i);
 if(turn>=DAM_TURN)drawDam(ctx,damSite);
 if(turn>=AIRPORT_TURN)drawAirport(ctx,airportSite);
 for(const [index,n] of pop.entries()){
  if(!n)continue;
  const sites=townSlots(index,turn);
  if(!sites.length)continue;
  const [x,y]=sites[0];
  if(mode==='population')glow(ctx,x,y,n);
  const style=settlementStyle(index,turn,n);
  const wanted=(style.sprite===0?37:style.sprite===4?56:46)+(n>=150?13:n>=65?7:0);
  if(n>=95&&sites[1])townSprite(ctx,sites[1],style.sprite,Math.round(wanted*.72));
  if(n>=235&&sites[2])townSprite(ctx,sites[2],style.sprite,Math.round(wanted*.63));
  townSprite(ctx,sites[0],style.sprite,wanted);
 }
 if(turn>=RAIL_TURN)for(const station of stations)drawStation(ctx,station,turn>=HIGH_SPEED_TURN);
}
export function settlementPoint(index,turn=-1){
 const center=townSlots(index,turn)?.[0];
 if(!center)return null;
 const {x,y}=cells[index];
 return [Math.round(100*(center[0]/cellW-x)),Math.round(100*(center[1]/cellH-y))];
}
export function paintMaps(root){
 const canvases=root.querySelectorAll('canvas[data-map]');
 if(canvases.length&&!spriteAtlas){
  spriteAtlas=new Image();
  const repaint=()=>paintMaps(root);
  spriteAtlas.addEventListener('load',repaint,{once:true});
  spriteAtlas.addEventListener('error',repaint,{once:true});
  spriteAtlas.src=spriteURL;
 }
 trafficLayers=trafficLayers.filter(({canvas})=>canvas.isConnected&&!root.contains(canvas));
 for(const canvas of canvases){
  const turn=Number(canvas.dataset.turn);
  canvas.getContext('2d').clearRect(0,0,width,height);
  drawMap(canvas,JSON.parse(canvas.dataset.map),turn,canvas.dataset.mode);
  const traffic=canvas.nextElementSibling;
  const vehicles=vehiclesFor(turn);
  if(vehicles.length)trafficLayers.push({canvas:traffic,vehicles});
 }
 if(!trafficFrame)paintTraffic(performance.now());
}

