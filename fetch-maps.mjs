
import {writeFile} from 'node:fs/promises';
const sources=[
 ['../sgis-education.pdf','https://sgis.mods.go.kr/upload/edu/sgis_edu_teach.pdf','application/pdf'],
 ['public/world-density.png','https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=GPW_Population_Density_2020&STYLES=&SRS=EPSG:4326&BBOX=-180,-62,180,83&WIDTH=1260&HEIGHT=507&FORMAT=image/png','image/png']
];
await Promise.all(sources.map(async ([file,url,type])=>{
 const r=await fetch(url,{signal:AbortSignal.timeout(35000)});
 if(!r.ok||!r.headers.get('Content-Type')?.startsWith(type))throw new Error('Invalid map response: '+r.status);
 const bytes=Buffer.from(await r.arrayBuffer());await writeFile(file,bytes);console.log(file,bytes.length);
}));

