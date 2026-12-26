
import {mkdir,writeFile,readFile,copyFile} from 'node:fs/promises';

await mkdir('dist/server',{recursive:true});
await mkdir('dist/public',{recursive:true});
const files={
 '/index.html':['text/html; charset=utf-8','public/index.html'],
 '/en.html':['text/html; charset=utf-8','public/en.html'],
 '/style.css':['text/css; charset=utf-8','public/style.css'],
 '/app.mjs':['text/javascript; charset=utf-8','public/app.mjs'],
 '/room-qr.mjs':['text/javascript; charset=utf-8','public/room-qr.mjs'],
 '/i18n.mjs':['text/javascript; charset=utf-8','public/i18n.mjs'],
 '/cartography.mjs':['text/javascript; charset=utf-8','public/cartography.mjs'],
 '/terrain-mask.mjs':['text/javascript; charset=utf-8','public/terrain-mask.mjs'],
 '/isles.mjs':['text/javascript; charset=utf-8','isles.mjs'],
 '/rules.mjs':['text/javascript; charset=utf-8','rules.mjs']
};
const assets={};
for(const [url,[type,file]] of Object.entries(files)){
 assets[url]=[type,await readFile(file,'utf8')];
 await copyFile(file,'dist/public'+url);
}
const pictures={'favicon.png':'image/png','hamlets.webp':'image/webp','townships.webp':'image/webp','events.webp':'image/webp','regions.jpg':'image/jpeg','isles.jpg':'image/jpeg','continent.jpg':'image/jpeg','playfield.jpg':'image/jpeg','settlements.png':'image/png','world-density.png':'image/png','korea-density.png':'image/png'};
let program='export const assets='+JSON.stringify(assets)+';\n';
for(const [file,type] of Object.entries(pictures)){
 const data=(await readFile('public/'+file)).toString('base64');
 await copyFile('public/'+file,'dist/public/'+file);
 program+='assets['+JSON.stringify('/'+file)+']=['+JSON.stringify(type)+',Uint8Array.from(atob('+JSON.stringify(data)+'),char=>char.charCodeAt(0))];\n';
}
await writeFile('dist/server/assets.mjs',program);
await copyFile('isles.mjs','dist/server/isles.mjs');
await copyFile('rules.mjs','dist/server/rules.mjs');
await copyFile('server.mjs','dist/server/game.mjs');
await copyFile('room-stats.mjs','dist/server/room-stats.mjs');
await copyFile('tool-lock.mjs','dist/server/tool-lock.mjs');
await copyFile('worker.mjs','dist/server/index.js');

