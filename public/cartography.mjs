import {isles} from '/isles.mjs';

import {cells,RAIL_TURN,HIGH_SPEED_TURN,HARBOR_TURN,CONTAINER_TURN,COASTAL_RISK_TURN,SEA_LEVEL_TURN,roadDevelopment,settlementStyle,isLowCoast,MINE_TURN,DAM_TURN,AIRPORT_TURN,MINE_TILES,DAM_TILE,AIRPORT_TILE,MINE_SITES,DAM_SITE,AIRPORT_SITE,AIRPORT_ROAD} from '/rules.mjs';
import {waterBits,islandWaterBits} from '/terrain-mask.mjs';

const width=1200,height=800,cellW=width/9,cellH=height/7;
const roofs=['#ad613c','#d09358','#92614e','#bb7751'];
const water=atob(waterBits);
const maskColumns=200,maskRows=134;
const spriteURL='/settlements.png';
let spriteAtlas;
const eventAtlas=new Image();
eventAtlas.src='/events.webp';
const islandWater=atob(islandWaterBits);
function islandWet(x,y){
 if(x<0||x>=width||y<0||y>=height)return true;
 const i=Math.floor(y/4)*300+Math.floor(x/4);
 return Boolean(islandWater.charCodeAt(i>>3)&(1<<(i&7)));
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let trafficLayers=[],trafficFrame=0;

function wetAt(x,y){
 if(x<0||y<0||x>=width||y>=height)return true;
 const i=Math.floor(y/height*maskRows)*maskColumns+Math.floor(x/width*maskColumns);
 return Boolean(water.charCodeAt(i>>3)&(1<<(i&7)));
}
function dryFootprint(x,y,r,wet=wetAt){
 for(let dy=-r;dy<=r;dy+=5){
  for(let dx=-r;dx<=r;dx+=5)if(wet(x+dx,y+dy))return false;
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
// The painted ground at a village can differ from the economic terrain
// of its tile (notably the eastern forest and the southern dune ports).
const hamlets=new Image(),townships=new Image();
hamlets.src='/hamlets.webp';
townships.src='/townships.webp';
const localGround=[
 {14:'forest',15:'forest',19:'hill',20:'hill',21:'hill',23:'forest',24:'forest',25:'hill',28:'forest',29:'forest',37:'forest',38:'forest',39:'river',44:'sand',47:'hill',50:'hill',52:'sand'},
 {2:'forest',9:'hill',11:'forest',12:'plain',14:'hill',15:'forest',19:'hill',21:'river',24:'forest',25:'forest',28:'plain',37:'forest',42:'forest',44:'sand',46:'forest',47:'plain',50:'hill',51:'forest',53:'sand',60:'forest',61:'sand'}
];
const groundNames={M:'alpine',H:'hill',R:'river',C:'shore',F:'plain',D:'sand'};
// Slots 0–15 are hamlets, 16–31 are townships and foreground scenery.
function villageArt(ground,sprite,turn,variant){
 if(ground==='alpine'){
  if(turn<2)return 0;
  if(turn<10)return turn>=6||variant?2:1;
  return turn>=16&&variant?27:3;
 }
 if(sprite===5)return variant&&turn>=16?23:22;
 if(ground==='sand')return turn>=16?23:turn<2||turn<10&&variant?8:9;
 if(sprite===6)return variant&&ground!=='shore'?20:21;
 if(sprite===7)return turn>=8?20:11;
 if(sprite===4){
  if(ground==='forest'||ground==='hill')return variant?7:25;
  return ground==='river'||variant?26:24;
 }
 if(sprite===3)return 18;
 if(ground==='forest')return turn<2?4:turn>=10?7:turn>=6||variant?6:5;
 if(ground==='shore')return turn<3||turn<7&&variant?10:11;
 if(ground==='river')return turn<2?12:turn<7?13:17;
 if(ground==='hill')return turn<2?4:turn<5&&!variant?5:15;
 return turn<2?28:turn>=12?19:turn>=7?16:14;
}
// Prefilter once per illustration. Direct 310px -> 35px samples lose roofs
// and produce bright speckles on dark trees in some canvas implementations.
const artCache=new Map();
function localTile(id){
 if(artCache.has(id))return artCache.get(id);
 const sheet=id<16?hamlets:townships;
 if(!sheet.naturalWidth)return;
 const unit=sheet.naturalWidth/4,slot=id%16;
 let source=sheet,sx=(slot%4)*unit+2,sy=Math.floor(slot/4)*unit+2,sw=unit-4;
 for(const side of [156,78]){
  const tile=document.createElement('canvas');
  tile.width=tile.height=side;
  const g=tile.getContext('2d');
  g.imageSmoothingQuality='high';
  g.drawImage(source,sx,sy,sw,sw,0,0,side,side);
  source=tile;sx=sy=0;sw=side;
 }
 const g=source.getContext('2d');
 const fade=g.createRadialGradient(39,39,22,39,39,42);
 fade.addColorStop(0,'#fff');fade.addColorStop(.65,'#ffffffdd');fade.addColorStop(1,'#ffffff00');
 g.globalCompositeOperation='destination-in';
 g.fillStyle=fade;g.fillRect(0,0,78,78);
 artCache.set(id,source);
 return source;
}
function drawLocalArt(ctx,id,x,y,size,flip=false){
 const tile=localTile(id);
 if(!tile)return;
 ctx.save();
 ctx.translate(x,y);
 if(flip)ctx.scale(-1,1);
 ctx.drawImage(tile,-size/2,-size/2,size,size);
 ctx.restore();
}
export function siteArt(index,island,sprite,turn,lot=0){
 const cell=(island?isles.cells:cells)[index];
 const ground=localGround[+island][index]??groundNames[cell.kind];
 const seed=index*17+lot*7+(island?5:0);
 const variant=(seed+Math.floor(index/9))%3===0;
 // Outlying lots grow homes around the refinery or docks, never a second hub.
 const localSprite=lot&&sprite===5?9:lot&&sprite===6?7:sprite;
 const art=villageArt(ground,localSprite,turn,variant);
 return {art,seed,ground};
}
function townSprite(ctx,[x,y],sprite,wanted,turn,index,island=false,lot=0){
 const {art,seed,ground}=siteArt(index,island,sprite,turn,lot);
 const mountain=ground==='alpine',woodland=ground==='forest';
 let size=Math.round(wanted*(mountain ? .93 : woodland ? 1 : .96));
 while(size>26&&!dryFootprint(x,y,Math.ceil(size*.47),island?islandWet:wetAt))size-=5;
 const flood=waterLayers.get(Number(island)*24+turn);
 const inundated=flood&&flood.alpha[Math.floor(y)*width+Math.floor(x)]>100;
 if(inundated){
  ctx.save();
  ctx.beginPath();ctx.rect(x-size,y-size,size*2,size*1.12);ctx.clip();
 }else softShadow(ctx,x+size*.06,y+size*.25,size*.5,size*.17);
 if((art<16?hamlets:townships).naturalWidth){
  const facing=seed%2?1:-1;
  drawLocalArt(ctx,art,x,y,size,facing<0);
  // Break the silhouette with foreground cover on the downhill side.
  const cover=mountain?31:woodland?(seed%2?30:29):ground==='plain'||ground==='hill'?29:null;
  if(cover!==null&&!inundated){
   drawLocalArt(ctx,cover,x+facing*size*.34,y+size*.22,size*(woodland ? .43 : .32),seed%3===1);
  }
 }else if(spriteAtlas?.naturalWidth){
  const sw=160,sh=140,h=size*sh/sw;
  ctx.drawImage(spriteAtlas,(sprite%4)*sw,Math.floor(sprite/4)*sh,sw,sh,x-size/2,y-h/2,size,h);
 }else{
  building(ctx,x,y,1,roofs[sprite%roofs.length]);
 }
 if(inundated){
  ctx.restore();
  const line=y+size*.12;
  stroke(ctx,'#598f87',2.6,[[x-size*.46,line],[x+size*.46,line]]);
  for(let j=0;j<5;j++){
   const px=x+size*(j-2)*.17;
   stroke(ctx,'#efffe89e',1,[[px-4,line+j%2*2],[px+4,line+j%2*2]]);
  }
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
 const sites=stationSafeSlots[index];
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
function drawPort(ctx,site,turn,index,wet=wetAt,low=isLowCoast){
 const modern=turn>=CONTAINER_TURN;
 const flooded=turn>=SEA_LEVEL_TURN&&low(index);
 const fx=Math.cos(site.angle),fy=Math.sin(site.angle);
 const world=(a,b)=>[site.x+fx*a-fy*b,site.y+fy*a+fx*b];
 let edge=0;
 while(edge<18&&!wet(...world(edge,0)))edge+=2;
 const [x,y]=world(edge,0);
 ctx.save();ctx.translate(x,y);ctx.rotate(site.angle);
 const half=modern?16:11;
 const deck=flooded?'#637f79':modern?'#aaa899':'#a68557';
 polygon(ctx,'#0e3031a8',[[-6,-half-2],[6,-half+1],[9,half+3],[-7,half+1]]);
 polygon(ctx,deck,[[-6,-half],[4,-half+1],[6,half],[-7,half]]);
 stroke(ctx,flooded?'#9bb3a8':'#cfbd94',1.3,[[4,-half+1],[6,half]]);
 for(let b=-half+4;b<half;b+=4)stroke(ctx,'#564a3b84',.7,[[-5,b],[4,b]]);
 for(const offset of modern?[-10,9]:[-6,6]){
  if(!wet(...world(edge+8,offset)))continue;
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
  if(dryFootprint(bx,by,6,wet))building(ctx,bx,by,size,roof);
 }
 if(turn>=COASTAL_RISK_TURN&&low(index)){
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
function bridgeSpans(points,wet=wetAt){
 const spans=[];
 for(let i=1;i<points.length-1;i++){
  if(!wet(...points[i]))continue;
  const previous=spans.at(-1);
  if(previous&&i-previous[1]<=3)previous[1]=i;
  else spans.push([i,i]);
 }
 return spans.map(([first,last])=>points.slice(Math.max(0,first-2),last+3));
}
const roads=roadRoutes.map(smooth),railways=railRoutes.map(smooth);
const roadBridges=roads.flatMap(path=>bridgeSpans(path)),railBridges=railways.flatMap(path=>bridgeSpans(path));
const airportAccess=smooth(airportRoad),airportBridges=bridgeSpans(airportAccess);
// Reserve the rotated platform and the station house, including a small
// gap around the largest settlement sprite, before picking a rail sample.
function stationClear({x,y,angle,side},[tx,ty],size){
 const c=Math.cos(angle),s=Math.sin(angle);
 const dx=tx-x+7*side*s,dy=ty-y-7*side*c;
 return Math.abs(dx)>size/2+16*Math.abs(c)+15*Math.abs(s)+3||
        Math.abs(dy)>size*.4375+16*Math.abs(s)+15*Math.abs(c)+3;
}
function stationSite(index,tracks,wet,town,size,target=town,preferred=-1){
 let best=null,score=Infinity;
 for(const route of tracks)for(let j=1;j<route.length-1;j++){
  const [x,y]=route[j];
  if(Math.floor(x/cellW)+9*Math.floor(y/cellH)!==index||!dryFootprint(x,y,8,wet))continue;
  const a=route[j-1],b=route[j+1],angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  for(const side of [preferred,-preferred]){
   const site={index,x,y,angle,side};
   if(!stationClear(site,town,size)||!dryFootprint(x-Math.sin(angle)*side*13,y+Math.cos(angle)*side*13,6,wet))continue;
   const d=Math.hypot(target[0]-x,target[1]-y)+(side===preferred?0:24);
   if(d<score){best=site;score=d}
  }
 }
 return best;
}
// A narrow coastal tile may need a different town lot to fit both buildings.
const stations=[];
for(const i of [28,31,32,33,58]){
 for(const lot of siteSlots[i]){
  const site=stationSite(i,railways,wetAt,lot,69,i===33?[930,371]:lot);
  if(site){stations.push(site);break}
 }
}
const transportLines=[...roads,...railways,airportAccess].flat();
// Narrow lots between the highway, runway, river bends and eastern coast.
const insetLots={26:[1076,287],32:[731,440],33:[914,436],40:[594,486]};
const stationSafeSlots=siteSlots.map((lots,index)=>{
 const clear=(point,size)=>stations.every(site=>stationClear(site,point,size));
 const away=([x,y],r)=>transportLines.every(([a,b])=>(a-x)**2+(b-y)**2>r*r);
 const primary=insetLots[index]??lots.find(point=>clear(point,69)&&away(point,31))??lots.find(point=>clear(point,69));
 if(!primary)return lots;
 return [primary,...lots.filter(point=>clear(point,50)&&away(point,23)&&
  Math.hypot(primary[0]-point[0],primary[1]-point[1])>49)];
});
export const hasRailStation=index=>stations.some(station=>station.index===index);
function dashed(ctx,color,size,points,pattern){
 ctx.save();ctx.setLineDash(pattern);stroke(ctx,color,size,points);ctx.restore();
}
function drawRoads(ctx,stage,airportOpen=false,network=null){
 const styles={
  dirt:['#7861459c',5.3,'#a38958',3.6],
  brick:['#827258ae',6.7,'#a77259',4.7],
  asphalt:['#ad9e79',7.4,'#4e5149',5.7],
  highway:['#b4ab94',10.4,'#414846',8.8]
 };
 const [shoulder,outer,bed,inner]=styles[stage];
 const deck=stage==='dirt'?'#927957':stage==='brick'?'#b9a281':'#a5aaa0';
 const activeBridges=network?network.flatMap(path=>path===straitRoad?islandApproachBridges:bridgeSpans(path,islandWet)):airportOpen?[...roadBridges,...airportBridges]:roadBridges;
 const activeRoads=network??(airportOpen?[...roads,airportAccess]:roads);
 for(const points of activeBridges){
  stroke(ctx,'#1b3635ab',outer+4,points);
  stroke(ctx,deck,outer+2,points);
 }
 // Paint shoulders underneath the whole network, including branch end caps.
 for(const points of activeRoads)stroke(ctx,shoulder,outer,points);
 for(const points of activeRoads)stroke(ctx,bed,inner,points);
 for(const points of activeRoads){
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
function drawRail(ctx,express,tracks=railways,spans=railBridges){
 for(const points of spans){
  stroke(ctx,'#1b3635ab',11,points);
  stroke(ctx,'#9a9d85',9.1,points);
 }
 for(const points of tracks){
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
// Keep the turning court and rail stop anchored to the actual vehicle paths.
function terminus(road,rail,end,bends){
 const entry=road.at(end),stop=rail.at(end);
 return {entry,stop,trail:smooth([entry,...bends]),walk:smooth([entry,bends[0],stop])};
}
const mainlandEnds=[
 terminus(roads[0],railways[0],0,[[117,338],[116,355],[101,370]]),
 terminus(roads[0],railways[0],-1,[[1077,328],[1092,318],[1108,314]]),
 terminus(roads[1],railways[1],-1,[[610,720],[616,704],[639,694]])
];
function drawTrail(ctx,path,width){
 for(let i=1;i<path.length;i++){
  const scale=1-i/path.length,segment=[path[i-1],path[i]];
  ctx.save();
  ctx.globalAlpha*=Math.min(1,scale*4);
  stroke(ctx,'#755135b3',.9+width*scale,segment);
  stroke(ctx,'#d7b477',.45+width*.62*scale,segment);
  ctx.restore();
 }
}
function drawTermini(ctx,structures,turn,ends){
 const paved=turn>=13;
 for(const {entry:[x,y],stop:[u,v],trail,walk} of ends){
  if(turn<RAIL_TURN){drawTrail(ctx,trail,5);continue}
  // A narrow service lane leads from the turnaround to the goods shed.
  stroke(ctx,'#756747',5.5,walk);
  stroke(ctx,paved?'#989480':'#bf966a',4,walk);
  softShadow(ctx,u+2,v+4,15,8);
  ellipse(ctx,paved?'#938e79':'#a78c62',u,v,13,7);
  grit(ctx,Math.round(u),u,v,12,6,32,['#605947','#c0b79d']);
  smallShed(structures,u,v-3,.85,turn>=HIGH_SPEED_TURN?'#609195':'#af593a');
  smallShed(structures,u+9,v+1,.46,'#986243');
  if(!paved){
   ellipse(ctx,'#ad8158',x,y,7,6);
   grit(ctx,17,x,y,7,5,24,['#785940','#ceaa77']);
   continue;
  }
  ellipse(ctx,'#c6b996',x,y,11,10);
  ellipse(ctx,'#484d47',x,y,10,9);
  ellipse(ctx,'#d3c8a1',x,y,4.4,3.8);
  ellipse(ctx,'#657434',x,y,3.6,3);
  for(const [dx,dy] of [[-1,0],[1.5,1],[1,-1.5]]){
   ellipse(ctx,'#344a27',x+dx,y+dy,1.8,1.6);
   ellipse(ctx,'#94a84c',x+dx-.45,y+dy-.6,1.25,1);
  }
 }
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
 for(const {canvas,vehicles,wind} of trafficLayers){
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,width,height);
  if(wind)windFarm(ctx,reducedMotion.matches?0:time);
  for(const {path,type,variant,offset,speed,modern} of vehicles){
   // Leave room for the vehicle nose and the terminal building at both ends.
   const margin=Math.min(path.length*.4,type==='train'?35:type==='car'?15:0);
   const span=path.length-2*margin;
   const travel=(offset+(reducedMotion.matches?0:time*.001*speed/span))%2;
   const reverse=travel>1;
   const distance=margin+(reverse?2-travel:travel)*span;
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
function damGeometry([x,y],wet,angle){
 // Measure both banks along the river normal rather than drawing a fixed-width bar.
 const dx=Math.cos(angle),dy=Math.sin(angle);
 const bank=sign=>{for(let n=1;n<=32;n++)if(!wet(x+dx*n*sign,y+dy*n*sign))return n+2;return 20};
 return {x,y,angle,left:Math.min(28,bank(-1)),right:Math.min(28,bank(1))};
}
function drawDam(ctx,site,wet=wetAt,rotation=.51){
 const {x,y,angle,left,right}=damGeometry(site,wet,rotation);
 // Foam follows the actual downstream river mask; do not tint the surrounding land.
 for(let d=3;d<24;d+=2){
  const cx=x-Math.sin(angle)*d,cy=y+Math.cos(angle)*d;
  for(let k=-9;k<=9;k+=3){const px=cx+Math.cos(angle)*k,py=cy+Math.sin(angle)*k;
   if(wet(px,py))ellipse(ctx,'#d5e5d7'+(d<10?'b0':d<17?'70':'38'),px,py,1.5,.65);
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
function drawMap(canvas,pop,turn,mode,structures){
 let ctx=canvas.getContext('2d');
 if(mode==='population'){
  ctx.fillStyle='#14292c58';ctx.fillRect(0,0,width,height);
 }
 drawFloodWater(ctx,turn,false);
 const road=roadDevelopment(turn);
 if(road)drawRoads(ctx,road.id,turn>=AIRPORT_TURN);
 if(turn>=RAIL_TURN)drawRail(ctx,turn>=HIGH_SPEED_TURN);
 if(road)drawTermini(ctx,structures,turn,mainlandEnds);
 ctx=structures;
 drawLandscapeEvents(ctx,turn,false,pop);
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
  if(n>=95&&sites[1])townSprite(ctx,sites[1],style.sprite,Math.round(wanted*.72),turn,index,false,1);
  if(n>=235&&sites[2])townSprite(ctx,sites[2],style.sprite,Math.round(wanted*.63),turn,index,false,2);
  townSprite(ctx,sites[0],style.sprite,wanted,turn,index);
 }
 if(turn>=RAIL_TURN)for(const station of stations)drawStation(ctx,station,turn>=HIGH_SPEED_TURN);
}
export function settlementPoint(index,turn=-1,island=false){
 const center=island?islandPoint(index):townSlots(index,turn)?.[0];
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
  for(const image of [eventAtlas,hamlets,townships])if(!image.complete)image.addEventListener('load',repaint,{once:true});
  spriteAtlas.src=spriteURL;
 }
 for(const preview of root.querySelectorAll('canvas[data-town]')){
  const {town,isles,sprite,turn}=preview.dataset;
  const {art,seed}=siteArt(+town,isles==='true',+sprite,+turn);
  const ctx=preview.getContext('2d');
  ctx.clearRect(0,0,88,88);
  drawLocalArt(ctx,art,44,44,84,seed%2===0);
 }
 trafficLayers=trafficLayers.filter(({canvas})=>canvas.isConnected&&!root.contains(canvas));
 for(const canvas of canvases){
  const turn=Number(canvas.dataset.turn);
  canvas.getContext('2d').clearRect(0,0,width,height);
  const island=canvas.dataset.isles==="true";
  const draw=island?drawIsles:drawMap;
  const context=canvas.getContext('2d');
  context.save();
  context.imageSmoothingQuality='high';
  // Keep structures above both the static road bed and the moving traffic.
  const traffic=canvas.nextElementSibling;
  const structures=traffic.nextElementSibling.getContext('2d');
  structures.clearRect(0,0,width,height);
  structures.imageSmoothingQuality='high';
  draw(canvas,JSON.parse(canvas.dataset.map),turn,canvas.dataset.mode,structures);
  context.restore();
  const vehicles=island?islandVehicles(turn):vehiclesFor(turn);
  if(vehicles.length)trafficLayers.push({canvas:traffic,vehicles,wind:island&&turn>=20});
 }
 if(!trafficFrame)paintTraffic(performance.now());
}


// Surveyed in the same 1200 × 800 space as the background. Avoid river bends,
// cliff edges and the space used by mines, the dam and the runway.
const islandAnchors={
 1:[158,75],2:[345,51],10:[150,198],11:[368,187],16:[1030,191],24:[910,289],25:[1015,305],27:[106,362],28:[198,366],35:[1110,359],20:[352,276],21:[476,317],
 29:[303,381],30:[469,382],32:[732,377],33:[895,405],34:[992,378],39:[458,505],
 46:[217,633],47:[291,642],51:[895,650],53:[1112,640],60:[872,742],61:[983,738]
};
const islandPoint=i=>islandAnchors[i]??[(i%9+.5)*cellW,(Math.floor(i/9)+.49)*cellH];
const islandDocks={
 21:{x:526,y:316,angle:0},30:{x:514,y:385,angle:0},
 32:{x:655,y:382,angle:Math.PI},41:{x:662,y:485,angle:Math.PI},
 53:{x:1159,y:636,angle:.45}
};
// Road, train and vehicle layers use the very same curves.
// Both loading yards sit at the foot of the ridge, inside their mine tiles.
const westMine=[233,216],eastMine=[982,220];
const islandTracks=[
 [[westMine[0]+15,westMine[1]+12],[273,232],[307,230],[344,233],[382,272],[387,340],[375,373],[353,415],[355,465],[364,516],[354,564],[337,616]],
 [[91,383],[143,392],[213,409],[284,420],[353,415],[414,406],[502,410]],
 [[eastMine[0]-15,eastMine[1]+11],[943,237],[910,235],[878,223],[848,212],[815,234],[793,273],[809,331],[821,377],[809,412],[816,464],[852,530],[857,578],[842,630]],
 [[682,405],[744,398],[809,412],[871,433],[952,430],[1011,410],[1091,397],[1140,404]]
].map(smooth);
const islandRoads=islandTracks.map((line,index)=>offsetPath(line,index===0?-14:14));
// Before industrialization the paths end in a narrow trail along the contour.
const mineAccess=[
 {road:0,split:15,pad:[256,222],trail:[[264,219],[244,231],[211,238],[187,230],[179,217],[155,204]]},
 {road:2,split:18,pad:[960,224],trail:[[938,232],[955,245],[980,250],[1011,238],[1025,215],[1030,201]]}
];
const valleyRoads=islandRoads.slice();
for(const {road,split} of mineAccess)valleyRoads[road]=islandRoads[road].slice(split);
function drawFoothills(ctx,turn,pop){
 for(const {road,split,pad,trail} of mineAccess){
  if(turn<MINE_TURN){
   const path=smooth([valleyRoads[road][0],...trail]);
   drawTrail(ctx,path,4);
   if(!pop[road===0?10:16]){
    const [x,y]=path.at(-1);
    drawLocalArt(ctx,31,x,y,17);
   }
  }else{
   const spur=islandRoads[road].slice(0,split+1);
   stroke(ctx,'#9c927a',6,spur);
   stroke(ctx,turn>=13?'#535451':'#ac7a59',4,spur);
   const [a,b]=pad;
   softShadow(ctx,a,b+3,15,9);
   ellipse(ctx,'#867660',a,b,12,7);
   grit(ctx,road+72,a,b,12,7,50,['#ab9977','#574f43','#baa883']);
  }
 }
}
const islandEnds=[
 terminus(islandRoads[1],islandTracks[1],0,[[74,393],[61,382],[43,380]]),
 terminus(islandRoads[3],islandTracks[3],-1,[[1152,414],[1161,400],[1160,379]]),
 terminus(islandRoads[0],islandTracks[0],-1,[[343,627],[323,651],[315,682]]),
 terminus(islandRoads[2],islandTracks[2],-1,[[836,637],[846,661],[836,684]])
];
// Before the bridge opens each coastal road bends directly into its own quay.
const westQuay=smooth([islandRoads[1].at(-1),[514,422],[524,412],[528,399],[528,388]]);
const eastQuay=smooth([[647,386],[650,397],[658,410],[670,418],islandRoads[3][0]]);
const southQuay=smooth([[802,468],[768,463],[711,476],[649,486]]);
const ferryWest=[...islandRoads[1],...westQuay.slice(1)];
const ferryEast=[...eastQuay.slice(0,-1),...islandRoads[3]];
const ferryRoads=[valleyRoads[0],ferryWest,valleyRoads[2],ferryEast,southQuay];
function drawLandings(ctx,turn){
 if(turn<HARBOR_TURN){
  drawTrail(ctx,westQuay,4);
  drawTrail(ctx,[...eastQuay].reverse(),4);
  return;
 }
 // Small craft lie alongside the pier, away from the main shipping lane.
 for(const [x,y,angle] of [[551,392,.21],[625,375,-.18]]){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  const motor=turn>=13;
  ctx.scale(motor?1:.76,motor?1:.76);
  ellipse(ctx,'#092733a8',1,2,6,14);
  polygon(ctx,'#eedab1',[[-5,10],[-5,-6],[0,-14],[5,-6],[5,10],[0,12]]);
  polygon(ctx,motor?'#426472':'#804b2e',[[-4,9],[-4,-6],[0,-11],[4,-6],[4,9]]);
  if(motor){
   stroke(ctx,'#f7f2d7',6,[[0,-4],[0,5]]);
   stroke(ctx,'#bd5636',4,[[0,-2],[0,3]]);
  }else for(const dy of [-4,1,6])stroke(ctx,'#ce9f64',1.2,[[-4,dy],[4,dy]]);
  ctx.restore();
 }
}
const islandRailBridges=islandTracks.flatMap(line=>bridgeSpans(line,islandWet));
// Both spurs share a sampled point on the carriageway, including after offsetting.
const eastJunction=islandRoads[3].reduce((a,b)=>Math.abs(b[0]-1048)<Math.abs(a[0]-1048)?b:a);
const airportLink=smooth([[891,375],[925,371],[961,349],[1005,343],[1037,358],[1046,385],eastJunction]);
const oilLink=smooth([eastJunction,[1042,450],[980,475],[948,514],[960,553],[1017,590],[1095,614],[1166,639]]);
function drawEastJunction(ctx,turn){
 const [x,y]=eastJunction;
 const highway=roadDevelopment(turn).id==='highway';
 const r=highway?6.6:4.6;
 // Keep the crossing clear of overlapping stripes, with stop lines on the side roads.
 ellipse(ctx,highway?'#414846':'#4e5149',x,y,r,r);
 if(highway){
  const main=islandRoads[3],i=main.indexOf(eastJunction);
  dashed(ctx,'#dcbd82',.8,main.slice(i-2,i+3),[2,3]);
 }
 for(const side of turn>=AIRPORT_TURN?[-1,1]:[1]){
  const stop=y+side*(r+2);
  stroke(ctx,'#eee1be',1,[[x-3*side,stop],[x,stop]]);
 }
}
const crossing=smooth([islandRoads[1].at(-1),[546,425],[621,425],[659,422],islandRoads[3][0]]);
// Use the same continuous centerlines for paint and motion. Omit duplicate
// endpoints so interpolation never encounters a zero-length segment.
const joinShores=(routes,span)=>[...routes[1],...span.slice(1,-1),...routes[3]];
const straitRoad=joinShores(islandRoads,crossing);
const islandApproachBridges=[islandRoads[1],islandRoads[3]].flatMap(path=>bridgeSpans(path,islandWet));
const railDeck=offsetPath(crossing,-14);
const straitRail=joinShores(islandTracks,railDeck);
const connectedTracks=[islandTracks[0],straitRail,islandTracks[2]];
const connectedRoads=[valleyRoads[0],straitRoad,valleyRoads[2]];
// Place the platforms inland from the quays, clear of the dock sheds and
// the parallel carriageway. Targets snap to the actual railway centerline.
const stationTargets={
 20:[388,319,1],29:[354,450,1],30:[414,406,-1],
 32:[784,405,-1],33:[842,425,-1],24:[814,235,-1]
};
const islandStations=isles.stations.map(i=>{
 const [x,y,side]=stationTargets[i];
 return stationSite(i,islandTracks,islandWet,islandPoint(i),58,[x,y],side);
}).filter(Boolean);
function islandVehicles(turn){
 const list=[];
 const add=(points,type,speed,modern=false)=>list.push({path:motionPath(points),type,speed,modern,variant:list.length%3,offset:points===straitRail?.47:.21+list.length*.13});
 if(turn>=HARBOR_TURN&&turn!==18){
  const north=[[593,49],[578,174],[597,278],[583,354]];
  const south=[[605,474],[585,550],[551,617],[500,715],[520,771]];
  for(const path of turn<isles.bridgeTurn?[[...north,...south]]:[north,south])add(smooth(path),'boat',36,turn>=CONTAINER_TURN);
 }
 if(turn>=RAIL_TURN)for(const route of turn>=HIGH_SPEED_TURN?connectedTracks:islandTracks)add(route,'train',turn>=HIGH_SPEED_TURN?85:44,turn>=HIGH_SPEED_TURN);
 if(turn>=13){
  for(const route of [islandRoads[0],islandRoads[2],oilLink])add(route,'car',60);
  if(turn>=isles.bridgeTurn){
   add(straitRoad,'car',65);
   add(straitRoad,'car',76);
  }else for(const route of [ferryWest,ferryEast])add(route,'car',60);
 }
 if(turn>=AIRPORT_TURN)add(airportLink,'car',52);

 return list;
}
function drawCrossing(ctx,express){
 const deck=crossing.slice(4,-4);
 stroke(ctx,'#001e32aa',15,deck.map(([x,y])=>[x+3,y+7]));
 for(const line of express?[deck,railDeck.slice(4,-4)]:[deck]){
  stroke(ctx,'#522a20',express?15:11,line);
  stroke(ctx,express?'#dc9763':'#bc8863',express?13:9,line);
 }
}
function drawSuspension(ctx,express,front){
 const line=offsetPath(!front&&express?railDeck:crossing,(front?1:-1)*(express?6.6:4.9));
 const start=517,left=559,right=620,end=668,height=express?51:39;
 const cable=[];
 for(const [x,y] of line){
  if(x<start||x>end)continue;
  const t=(x-left)/(right-left);
  const lift=height*(x<left?(x-start)/(left-start):x>right?(end-x)/(end-right):.23+.77*(2*t-1)**2);
  if(cable.length%3===0)stroke(ctx,'#ffe1a8b0',.85,[[x,y-lift],[x,y]]);
  cable.push([x,y-lift]);
 }
 for(const tower of [left,right]){
  const [x,y]=line.reduce((a,b)=>Math.abs(a[0]-tower)<Math.abs(b[0]-tower)?a:b);
  stroke(ctx,'#431b14',5.6,[[x,y+2],[x,y-height]]);
  stroke(ctx,'#c84b28',4,[[x,y+2],[x,y-height]]);
  stroke(ctx,'#ffc48e',1,[[x-1,y],[x-1,y-height]]);
  if(express)ellipse(ctx,'#ffebac',x,y-height,1.7,1.6);
 }
 stroke(ctx,'#792e1b',2.5,cable);stroke(ctx,'#f7b476',1.1,cable);
}
// Footings follow the shallow western and eastern shelves, independently
// of the map grid. Include a still version in the saved expedition report.
function windFarm(ctx,time){
 for(const [x,y,scale] of [[14,419,.68],[20,456,.85],[1188,386,.65],[1186,440,.75],[1185,518,.8]]){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ellipse(ctx,'#a5e4e7aa',0,0,6,2);
  ellipse(ctx,'#35515a',0,-1,3,1.8);
  polygon(ctx,'#e8ddc4',[[-2,-1],[-1,-32],[1,-32],[2,-1]]);
  stroke(ctx,'#6d7780',1,[[1,-31],[2,-2]]);
  stroke(ctx,'#e29a35',3,[[0,-2],[0,-6]]);
  ctx.translate(0,-32);ctx.rotate(time*.0012+x);
  for(let i=0;i<3;i++){
   polygon(ctx,'#f9f8eb',[[0,0],[-1.4,-5],[0,-16],[1,-5]]);
   ctx.rotate(2*Math.PI/3);
  }
  ellipse(ctx,'#bb542d',0,0,1.6,1.6);
  ctx.restore();
 }
}
function drawIsles(canvas,pop,turn,mode,structures){
 let ctx=canvas.getContext('2d');
 if(mode==='population'){ctx.fillStyle='#14292c66';ctx.fillRect(0,0,width,height)}
 drawFloodWater(ctx,turn,true);
 const stage=roadDevelopment(turn);
 const open=turn>=isles.bridgeTurn,express=turn>=HIGH_SPEED_TURN;
 if(open){
  drawCrossing(ctx,express);
  drawSuspension(ctx,express,false);
 }
 const coastalRoads=open?[...connectedRoads,westQuay,eastQuay,southQuay]:turn>=HARBOR_TURN?ferryRoads:valleyRoads;
 if(stage&&!open)drawLandings(ctx,turn);
 if(stage)drawRoads(ctx,stage.id,false,[...coastalRoads,...(turn>=13?[oilLink]:[]),...(turn>=AIRPORT_TURN?[airportLink]:[])]);
 if(turn>=13)drawEastJunction(ctx,turn);
 if(stage)drawFoothills(ctx,turn,pop);
 if(turn>=RAIL_TURN)drawRail(ctx,express,express?connectedTracks:islandTracks,islandRailBridges);
 if(stage)drawTermini(ctx,structures,turn,islandEnds);
 if(open)drawSuspension(structures,express,true);
 if(turn>=RAIL_TURN&&!express){
  for(const [x,y] of [islandTracks[1].at(-1),islandTracks[3][0]])smallShed(structures,x,y-3,.72,'#916343');
 }
 ctx=structures;
 drawLandscapeEvents(ctx,turn,true,pop);
 if(turn>=HARBOR_TURN)for(const i of isles.ports)drawPort(ctx,islandDocks[i],turn,i,islandWet,isles.isLowCoast);
 if(turn>=MINE_TURN){
  drawMine(ctx,westMine,10);drawMine(ctx,eastMine,16);
 }
 if(turn>=DAM_TURN)drawDam(ctx,[309,261],islandWet,-.09);
 if(turn>=AIRPORT_TURN)drawAirport(ctx,[897,353]);
 for(const [i,n] of pop.entries()){
  if(!n)continue;
  const center=islandPoint(i);
  if(mode==='population')glow(ctx,...center,n);
  const style=isles.settlementStyle(i,turn,n);
  townSprite(ctx,center,style.sprite,n>100?58:n<15?43:48,turn,i,true);
 }
 if(turn>=20&&canvas.closest('[data-report]'))windFarm(ctx,0);
 if(turn>=RAIL_TURN)for(const station of islandStations)drawStation(ctx,station,turn>=HIGH_SPEED_TURN);
}

// Center lines are traced from the two paintings. Flooding uses a distance
// field around these bends, so the river widens continuously across tile edges.
const rivers=[
 [[620,223],[636,237],[679,272],[674,292],[619,317],[577,339],[569,362],[596,401],[619,453],[631,488],[616,520],[582,558],[540,592],[482,619],[453,638],[445,667],[447,703],[419,743]],
 [[325,106],[356,142],[345,169],[305,215],[308,258],[311,296],[333,316],[375,315],[421,282],[492,279],[548,299]]
].map(smooth);
const waterLayers=new Map();
// Continuous, seeded variation keeps shorelines stable across re-renders.
function grain(x,y){
 const a=Math.floor(x),b=Math.floor(y);
 const sample=(i,j)=>{
  let h=Math.imul(i,374761393)+Math.imul(j,668265263);
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296;
 };
 const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
 return mix(mix(sample(a,b),sample(a+1,b),x-a),mix(sample(a,b+1),sample(a+1,b+1),x-a),y-b);
}
function openWater(wet,x,y){
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){
  if(wet(x+dx*5,y+dy*5)&&wet(x+dx*11,y+dy*11)&&wet(x+dx*25,y+dy*25))return true;
 }
 return false;
}
function floodLayer(island,turn){
 const key=Number(island)*24+turn;
 if(waterLayers.has(key))return waterLayers.get(key).layer;
 const layer=document.createElement('canvas');
 layer.width=width;layer.height=height;
 const g=layer.getContext('2d');
 const pixels=g.createImageData(width,height);
 const banks=new Float32Array(width*height);
 const wet=island?islandWet:wetAt;
 const mark=(cx,cy,r)=>{
  for(let y=Math.max(0,Math.floor(cy-r));y<=Math.min(height-1,cy+r);y++){
   for(let x=Math.max(0,Math.floor(cx-r));x<=Math.min(width-1,cx+r);x++){
    const k=y*width+x;
    banks[k]=Math.max(banks[k],1-((x-cx)**2+(y-cy)**2)/(r*r));
   }
  }
 };
 if(turn===2||turn===14){
  for(const [x,y] of rivers[+island]){
   if(turn===14&&(y<565||y>665))continue;
   const span=turn===14?45:island?Math.min(52,(y-80)*.42,Math.max(12,(480-x)*.6)):Math.min(55,(y-180)*.45,(770-y)*.5);
   mark(x,y,span+4*Math.sin(y*.076));
  }
 }else{
  const land=island?isles.cells:cells;
  const low=island?isles.isLowCoast:isLowCoast;
  for(let y=3;y<height-3;y+=3)for(let x=3;x<width-3;x+=3){
   if(wet(x,y)||!(wet(x-4,y)||wet(x+4,y)||wet(x,y-4)||wet(x,y+4)))continue;
   const i=Math.floor(y/cellH)*9+Math.floor(x/cellW);
   if(land[i].kind!=='C'||(turn===18&&island&&land[i].x<5))continue;
   if(turn!==18&&!low(i))continue;
   if(!openWater(wet,x,y))continue;
   mark(x,y,turn===21?22:low(i)?55:26);
  }
 }
 for(let k=0;k<banks.length;k++){
  if(!banks[k])continue;
  const x=k%width,y=Math.floor(k/width);
  const coast=turn!==2&&turn!==14;
  if(coast&&wet(x,y))continue;
  const wide=grain(x/23,y/19),rough=grain(x/6,y/5),fine=grain(x/2,y/2);
  const depth=banks[k]+.48*(wide-.5)+.26*(rough-.5)+.16*(fine-.5);
  if(depth<.1)continue;
  const ripples=grain(x/9,y/1.6+rough*2);
  const foam=depth<.29&&fine>.47||ripples>.87;
  const light=(foam?83:0)+49*(ripples-.5)+22*(fine-.5);
  const p=k*4;
  pixels.data[p]=39+light+34*(1-depth);
  pixels.data[p+1]=133+light;
  pixels.data[p+2]=148+light;
  pixels.data[p+3]=Math.min(1,(depth-.1)*4)*(foam?170:108+depth*76);
 }
 g.putImageData(pixels,0,0);
 const alpha=new Uint8Array(banks.length);
 for(let i=0;i<alpha.length;i++)alpha[i]=pixels.data[4*i+3];
 waterLayers.set(key,{layer,alpha});
 if(waterLayers.size>3)waterLayers.delete(waterLayers.keys().next().value);
 return layer;
}

// Only small, grounded objects are used on the board. Each row specifies
// first and last resolved turns, atlas slot, terrain anchor and world width.
const arkaProperties=[
 [0,11,8,329,280,39],[0,11,8,475,443,37],[1,13,9,595,435,32],
 [2,2,5,366,516,34],[3,10,11,668,334,32],[5,5,10,510,283,26],
 [6,9,11,522,621,30],[7,11,27,297,456,36],[9,9,5,353,298,38],
 [10,23,12,759,323,46],[11,23,30,640,395,32],[12,16,14,440,418,34],
 [13,23,15,914,527,44],[13,23,15,836,588,38],[15,23,17,1069,258,37],
 [17,23,35,743,485,37],[18,18,5,503,449,31],[20,23,20,973,514,47],
 [20,23,23,306,507,36],[22,23,22,650,706,40],[23,23,35,544,481,32]
];
const islandProperties=[
 [0,11,8,161,317,38],[0,11,8,336,483,42],[1,13,9,316,217,29],
 [1,11,24,379,366,34],[2,2,5,212,485,35],[3,10,11,380,403,28],
 [5,5,10,846,510,25],[6,14,26,215,680,38],[6,14,26,871,705,38],
 [7,19,27,867,580,38],[8,14,29,676,487,34],[10,23,12,490,452,45],
 [11,23,30,838,310,33],[12,16,14,265,372,30],[13,23,15,1044,514,42],
 [13,23,15,966,634,42],[14,23,12,280,280,30],[15,23,17,1153,605,35],
 [16,23,35,947,391,36],[19,23,31,814,541,34],[20,23,12,861,271,37],[22,23,22,1136,576,41],
 [22,23,35,801,588,36]
];
function miniature(ctx,id,x,y,size){
 if(!eventAtlas.naturalWidth)return;
 const unit=eventAtlas.naturalWidth/4;
 ctx.save();
 ctx.imageSmoothingQuality='high';
 softShadow(ctx,x+size*.08,y+size*.28,size*.58,size*.22);
 ctx.drawImage(eventAtlas,id%4*unit+1,Math.floor(id/4)*unit+1,unit-2,unit-2,x-size/2,y-size/2,size,size);
 ctx.restore();
}
const riverFloodAt=(turn,island)=>turn===2||(!island&&turn===14);
function drawFloodWater(ctx,turn,island){
 const coastal=turn===18||turn===23||(!island&&turn===21);
 if(riverFloodAt(turn,island)||coastal)ctx.drawImage(floodLayer(island,turn),0,0);
}
function drawLandscapeEvents(ctx,turn,island,pop){
 if(turn<0)return;
 const riverFlood=riverFloodAt(turn,island);
 if(riverFlood){
  const roofs=turn===14?[[508,605],[477,632]]:island?[[330,196],[283,239],[353,296]]:[[653,272],[584,334],[603,447],[615,478],[523,590],[477,633]];
  for(const [x,y] of roofs){
   building(ctx,x,y,.78,'#945031');
   stroke(ctx,'#7ac3bf',3,[[x-10,y+2],[x+8,y+2]]);
   stroke(ctx,'#fffbd1',1,[[x-8,y+1],[x+4,y+1]]);
  }
 }
 if(turn===5||turn===21){
  const dry=island?[[1024,546],[970,604]]:[[908,476],[876,561],[996,529]];
  for(const [x,y] of dry)miniature(ctx,1,x,y,43);
 }
 if(turn===9){
  // Follow the exposed gullies between the permanent settlement sites.
  const [x,y]=island?[217,42]:[523,87];
  const flows=island?[
   [[211,58],[206,68],[210,74],[197,86],[191,103]],
   [[223,58],[239,69],[236,78],[245,89],[243,100]]
  ]:[
   [[516,104],[511,112],[514,122],[500,139],[502,153]],
   [[532,102],[537,115],[548,124],[542,139],[549,149]]
  ];
  const smoke=ctx.createRadialGradient(x,y,2,x,y,63);
  smoke.addColorStop(0,'#ff6920e0');smoke.addColorStop(.54,'#51363396');smoke.addColorStop(1,'#21191700');
  ellipse(ctx,smoke,x,y,63,52);
  for(const flow of flows){
   const lava=smooth([[x,y],...flow]);
   stroke(ctx,'#672914b8',4,lava);stroke(ctx,'#ff7327',1.7,lava.slice(0,-2));stroke(ctx,'#ffe18a',.7,lava.slice(0,-6));
  }
  miniature(ctx,2,x,y-3,80);
 }
 if(!island&&turn===15){
  for(const [x,y] of [[1057,675],[1090,658],[1022,688]])miniature(ctx,6,x,y,40);
 }
 for(const [start,end,id,x,y,size] of island?islandProperties:arkaProperties){
  if(turn<start||turn>end)continue;
  const i=Math.floor(x/cellW)+Math.floor(y/cellH)*9;
  const town=island?islandPoint(i):townSlots(i,turn)?.[0];
  if(pop[i]&&town&&Math.hypot(town[0]-x,town[1]-y)<size*.5+20)continue;
  if(riverFlood&&id===9)continue;
  miniature(ctx,id,x,y,size);
 }
}
