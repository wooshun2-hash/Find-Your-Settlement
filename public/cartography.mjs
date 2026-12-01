
import {cells,RAIL_TURN,HIGH_SPEED_TURN,HARBOR_TURN,CONTAINER_TURN,roadDevelopment,settlementStyle} from '/rules.mjs';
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
function drawPort(ctx,site,turn){
 const modern=turn>=CONTAINER_TURN;
 ctx.save();ctx.translate(site.x,site.y);ctx.rotate(site.angle);
 const end=modern?36:28;
 const edge=modern?15:10;
 polygon(ctx,'#112927ca',[[-8,-7],[end-10,-7],[end-5,-edge-2],[end+2,-edge-2],[end+2,edge+3],[end-10,edge+3],[end-12,7],[-8,7]]);
 polygon(ctx,modern?'#aaa79a':'#aa784d',[[-8,-5],[end-11,-5],[end-7,-edge],[end,-edge],[end,edge],[end-10,edge],[end-12,5],[-8,5]]);
 stroke(ctx,modern?'#f1de9f':'#e9c796',1.4,[[-7,-4],[end-10,-4],[end-7,-edge+1],[end-1,-edge+1],[end-1,edge-1]]);
 for(let x=0;x<end-10;x+=4)stroke(ctx,'#534735b5',.85,[[x,-4],[x,4]]);
 for(const y of [-edge+3,edge-3])ellipse(ctx,'#2c2924',end-2,y,1.7,1.7);
 if(modern){
  for(const [x,y,color] of [[end-11,2,'#ad4a31'],[end-7,4,'#487b79'],[end-7,-8,'#bf8146']]){
   stroke(ctx,'#263332',4,[[x,y],[x,y+5]]);
   stroke(ctx,color,3,[[x,y],[x,y+5]]);
  }
  const base=end-8;
  stroke(ctx,'#302824',3.5,[[base,-5],[base+3,-14],[end+6,-17],[end+12,-12]]);
  stroke(ctx,'#e8a847',1.7,[[base,-5],[base+3,-14],[end+6,-17],[end+12,-12]]);
  stroke(ctx,'#eadbab',.8,[[end+10,-14],[end+10,-7]]);
 }else{
  polygon(ctx,'#53392b',[[-7,4],[3,4],[4,12],[-7,11]]);
  polygon(ctx,'#c49a62',[[-8,5],[-3,2],[5,5],[3,9],[-7,9]]);
  stroke(ctx,'#ecdcb1',1.2,[[end-7,-6],[end-7,-12]]);
  polygon(ctx,'#c57048',[[end-7,-12],[end-1,-10],[end-7,-8]]);
 }
 ctx.restore();
}
const roadRoutes=[
 [[129,329],[177,326],[221,316],[260,320],[302,338],[349,345],[392,357],[435,350],[476,358],[521,371],[554,369],[586,354],[620,338],[655,334],[693,323],[729,335],[763,352],[797,348],[826,335],[863,321],[900,323],[935,340],[978,342],[1020,329],[1064,326]],
 [[524,370],[516,408],[527,442],[546,466],[565,496],[569,529],[550,562],[527,577],[502,599],[478,619],[469,653],[480,679],[507,707],[534,721],[566,727],[599,726]]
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
function pathSegments(route){
 const segments=[];
 for(const point of smooth(route)){
  const wet=wetAt(...point);
  const before=segments.at(-1);
  if(before?.wet===wet)before.points.push(point);
  else segments.push({wet,points:before?[before.points.at(-1),point]:[point]});
 }
 return segments.filter(({wet,points},i)=>!wet||(i>0&&i<segments.length-1&&points.length<=12));
}
const roadSections=roadRoutes.flatMap(pathSegments);
const railSections=railRoutes.flatMap(pathSegments);
function dashed(ctx,color,size,points,pattern){
 ctx.save();ctx.setLineDash(pattern);stroke(ctx,color,size,points);ctx.restore();
}
function drawRoads(ctx,stage){
 const styles={
  dirt:['#5e3e25',6.4,'#c49b60',3.6],
  brick:['#452e26',7.5,'#c87957',5.1],
  asphalt:['#c2ad82',8.2,'#4b4f4a',5.9],
  highway:['#d7c29f',11.8,'#414747',9.6]
 };
 for(const {points,wet} of roadSections){
  if(wet)stroke(ctx,'#25221dbf',styles[stage][1]+4,points);
  stroke(ctx,...styles[stage].slice(0,2),points);
  stroke(ctx,...styles[stage].slice(2),points);
  if(stage==='brick')dashed(ctx,'#794b39',4.5,points,[1,3]);
  if(stage==='asphalt')dashed(ctx,'#f1d791',.95,points,[4,5]);
  if(stage==='highway'){
   stroke(ctx,'#e7c981',1,points);
   dashed(ctx,'#fff1c4',.7,offsetPath(points,2.8),[4,5]);
   dashed(ctx,'#fff1c4',.7,offsetPath(points,-2.8),[4,5]);
  }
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
 for(const {points,wet} of railSections){
  if(wet)stroke(ctx,'#242924dd',11,points);
  stroke(ctx,express?'#707469':'#57412e',express?7.8:6.5,points);
  dashed(ctx,express?'#bbb5a2':'#b99c74',express?7:5.9,points,[1,4.2]);
  for(const side of [-1,1]){
   const track=offsetPath(points,side*(express?2.2:1.65));
   stroke(ctx,'#2b312e',1.6,track);
   stroke(ctx,express?'#f0e9d4':'#d0c8a5',.82,track);
  }
 }
 for(const [x,y] of [[257,356],[565,409],[688,364],[909,364],[590,697]]){
  ellipse(ctx,'#223036',x,y,5.5,5.5);
  ellipse(ctx,express?'#d7f4e6':'#edd3a2',x,y,3.4,3.4);
 }
}
function motionPath(points){
 const lengths=[0];
 for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
 return {points,lengths,length:lengths.at(-1)};
}
function streetTraffic(routes){
 return routes.map(route=>pathSegments(route).reduce((paths,section)=>{
  const end=paths.at(-1)?.at(-1);
  const start=section.points[0];
  if(end===start)paths.at(-1).push(...section.points.slice(1));
  else paths.push([...section.points]);
  return paths;
 },[])).flat().map(motionPath).filter(path=>path.length>75);
}
const carPaths=streetTraffic(roadRoutes),trainPaths=streetTraffic(railRoutes);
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
 stroke(ctx,'#c1f4ef90',1.4,[[-24,-6],[-13,-3],[-10,-2]]);
 stroke(ctx,'#c1f4ef90',1.4,[[-24,6],[-13,3],[-10,2]]);
 polygon(ctx,'#163333dd',[[-12,-5],[6,-6],[14,0],[6,6],[-12,5]]);
 polygon(ctx,modern?'#587f77':'#985936',[[-10,-4],[6,-4],[12,0],[6,4],[-10,4]]);
 if(modern){
  for(const [x,color] of [[-7,'#f0c16f'],[-3,'#a84c39'],[1,'#df9b56'],[5,'#fff2cb']]){
   stroke(ctx,color,2.7,[[x,-2],[x,2]]);
  }
 }else polygon(ctx,'#f7e5b5',[[-5,-6],[7,0],[-3,4]]);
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
function drawMap(canvas,pop,turn,mode){
 const ctx=canvas.getContext('2d');
 if(mode==='population'){
  ctx.fillStyle='#14292c58';ctx.fillRect(0,0,width,height);
 }
 const road=roadDevelopment(turn);
 if(road)drawRoads(ctx,road.id);
 if(turn>=RAIL_TURN)drawRail(ctx,turn>=HIGH_SPEED_TURN);
 if(turn>=HARBOR_TURN)for(const site of portSites)if(site)drawPort(ctx,site,turn);
 for(const [index,n] of pop.entries()){
  if(!n)continue;
  const sites=siteSlots[index];
  if(!sites.length)continue;
  const [x,y]=sites[0];
  if(mode==='population')glow(ctx,x,y,n);
  const style=settlementStyle(index,turn,n);
  const wanted=(style.sprite===0?37:style.sprite===4?56:46)+(n>=150?13:n>=65?7:0);
  if(n>=95&&sites[1])townSprite(ctx,sites[1],style.sprite,Math.round(wanted*.72));
  if(n>=235&&sites[2])townSprite(ctx,sites[2],style.sprite,Math.round(wanted*.63));
  townSprite(ctx,sites[0],style.sprite,wanted);
 }
}
export function settlementPoint(index){
 const center=siteSlots[index]?.[0];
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

