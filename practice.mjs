import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';

// Keep module scope and aliases intact in the downloadable offline game.
const output=process.argv[2]??'../../outputs/정착지를-찾아라-혼자-연습.html';
const read=path=>readFile(path,'utf8');
const html=await read('public/index.html');
let styles=await read('public/style.css');
const pictures={};
for(const file of ['hamlets.webp','townships.webp','events.webp','regions.jpg','isles.jpg','continent.jpg','playfield.jpg','settlements.png','world-density.png','korea-density.png']){
 const mime=file.endsWith('.jpg')?'jpeg':file.split('.').pop();
 const uri='data:image/'+mime+';base64,'+(await readFile('public/'+file)).toString('base64');
 pictures['/'+file]=uri;
 styles=styles.replaceAll('/'+file,uri);
}
const imports={};
for(const name of ['rules','isles','terrain-mask','cartography','room-qr','i18n','app']){
 const source=await read((['rules','isles'].includes(name)?'':'public/')+name+'.mjs');
 let module=source.replace(/from '(?:\.)?\/([\w-]+)\.mjs'/g,"from 'atlas/$1'");
 for(const [path,uri] of Object.entries(pictures))module=module.replaceAll(path,uri);
 imports['atlas/'+name]='data:text/javascript;base64,'+Buffer.from(module).toString('base64');
}
const embedded=html
 .replace(/<link rel="stylesheet" href="\/style.css">\s*<script type="module" src="\/app.mjs"><\/script>/,
  ()=>'<style>'+styles+'</style><script type="importmap">'+JSON.stringify({imports})+'</script>')
 .replace('<body>','<body data-practice>')
 .replace('</body>',"<script type=\"module\">import 'atlas/app'</script></body>");
await mkdir(dirname(output),{recursive:true});
await writeFile(output,embedded);
