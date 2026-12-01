
import {cells,RAIL_TURN,HIGH_SPEED_TURN,PORT_TURN,CONTAINER_TURN,settlementStyle} from '/rules.mjs';
import {waterBits} from '/terrain-mask.mjs';

const width=1200,height=800,cellW=width/9,cellH=height/7;
const roofs=['#ad613c','#d09358','#92614e','#bb7751'];
const water=atob(waterBits);
const maskColumns=200,maskRows=134;
const spriteURL='/settlements.png';
let spriteAtlas;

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
 }else if(spriteAtlas?.complete){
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
 const [cx,cy]=siteSlots[index][0];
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
function drawPort(ctx,site,turn){
 if(!site)return;
 const modern=turn>=CONTAINER_TURN;
 ctx.save();ctx.translate(site.x,site.y);ctx.rotate(site.angle);
 const quay=modern?'#adaba0':'#a67a48';
 polygon(ctx,'#152724a9',[[-4,-6],[25,-6],[32,-11],[32,11],[24,11],[24,6],[-4,6]]);
 polygon(ctx,quay,[[-4,-4],[24,-4],[24,-9],[30,-9],[30,8],[24,8],[24,4],[-4,4]]);
 stroke(ctx,modern?'#eee0bd':'#d4ad6f',1,[[-4,-3],[24,-3],[24,-8],[30,-8]]);
 for(let x=1;x<25;x+=4)stroke(ctx,'#55482b8a',.8,[[x,-3],[x,3]]);
 polygon(ctx,'#cce8d37a',[[39,-11],[35,13],[33,4],[34,-7]]);
 polygon(ctx,modern?'#743934':'#472c24',[[35,-8],[41,-6],[42,6],[39,11],[35,8]]);
 if(modern){
  polygon(ctx,'#cf9855',[[36,-5],[40,-5],[40,6],[36,6]]);
  stroke(ctx,'#679195',1.1,[[36,0],[40,0]]);
 }else{
  polygon(ctx,'#fbecd1',[[37,-8],[45,3],[37,2]]);
 }
 ctx.restore();
}
const routes=[
 [[129,329],[177,326],[221,316],[260,320],[302,338],[349,345],[392,357],[435,350],[476,358],[521,371],[554,369],[586,354],[620,338],[655,334],[693,323],[729,335],[763,352],[797,348],[826,335],[863,321],[900,323],[935,340],[978,342],[1020,329],[1064,326]],
 [[524,370],[516,408],[527,442],[546,466],[565,496],[569,529],[550,562],[527,577],[502,599],[478,619],[469,653],[480,679],[507,707],[534,721],[566,727],[599,726]]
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
const transport=routes.flatMap(pathSegments);
function railway(ctx,turn){
 if(turn<3)return;
 const rail=turn>=RAIL_TURN, express=turn>=HIGH_SPEED_TURN;
 for(const {points,wet} of transport){
  if(wet){
   stroke(ctx,'#221e18d9',8,points);
   stroke(ctx,rail?'#c0b196':'#b38657',5,points);
   ctx.save();ctx.setLineDash([1.6,2.7]);stroke(ctx,'#4b3526',4.1,points);ctx.restore();
   continue;
  }
  stroke(ctx,'#2c2218b8',rail?5.5:4.2,points);
  stroke(ctx,express?'#c3bbae':rail?'#ad8b65':'#bc955c',rail?3.4:2.3,points);
  if(rail){
   ctx.save();ctx.setLineDash([1,5]);stroke(ctx,'#45392b',3.3,points);ctx.restore();
   stroke(ctx,express?'#eee5d0a0':'#a5a79a95',.7,points);
  }
 }
}
function drawMap(canvas,pop,turn,mode){
 const ctx=canvas.getContext('2d');
 if(mode==='population'){
  ctx.fillStyle='#14292c58';ctx.fillRect(0,0,width,height);
 }
 railway(ctx,turn);
 for(const [index,n] of pop.entries()){
  if(!n)continue;
  const sites=siteSlots[index];
  if(!sites.length)continue;
  const [x,y]=sites[0];
  if(mode==='population')glow(ctx,x,y,n);
  if(turn>=PORT_TURN)drawPort(ctx,portSites[index],turn);
  const style=settlementStyle(index,turn,n);
  const wanted=style.sprite===0?40:style.sprite===4?66:56;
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
 for(const canvas of canvases){
  canvas.getContext('2d').clearRect(0,0,width,height);
  drawMap(canvas,JSON.parse(canvas.dataset.map),Number(canvas.dataset.turn),canvas.dataset.mode);
 }
}

