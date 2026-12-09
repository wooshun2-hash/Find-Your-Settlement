
import {readFile,writeFile} from 'node:fs/promises';

const [html,css,rules,terrainMask,cartography,qr,app]=await Promise.all(
 ['public/index.html','public/style.css','rules.mjs','public/terrain-mask.mjs','public/cartography.mjs','public/room-qr.mjs','public/app.mjs'].map(path=>readFile(path,'utf8'))
);
let styles=css;
for(const file of ['continent.jpg','playfield.jpg']){
 const picture=(await readFile('public/'+file)).toString('base64');
 styles=styles.replace('/'+file,'data:image/jpeg;base64,'+picture);
}
let logic=[rules,terrainMask,cartography,qr,app].map(source=>source.replace(/^import .*;[\r]?$/gm,'').replace(/^export /gm,'')).join('\n');
for(const file of ['settlements.png','world-density.png','korea-density.png']){
 const map=(await readFile('public/'+file)).toString('base64');
 const data='data:image/png;base64,'+map;
 logic=logic.replace('/'+file,data);
 styles=styles.replace('/'+file,data);
}
const embedded=html
 .replace(/<link rel="stylesheet" href="\/style.css">\s*<script type="module" src="\/app.mjs"><\/script>/,'<style>'+styles+'</style>')
 .replace('<body>','<body data-practice>')
 .replace('</body>','<script type="module">'+logic+'</script></body>');
await writeFile('../../outputs/정착지를-찾아라-혼자-연습.html',embedded);

