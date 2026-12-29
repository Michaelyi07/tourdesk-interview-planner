import {readFileSync,writeFileSync} from 'node:fs';
import {data} from './load.mjs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const files={
 '/':read('index.html'), '/style.css':read('style.css'), '/sky.svg':read('sky.svg'),
 '/engine.js':read('engine.js'), '/desk.js':read('desk.js'), '/data.js':'const source='+JSON.stringify(data)+';'
};
export {files};
export function bundle(){
 const css=files['/style.css'].replace('sky.svg','data:image/svg+xml;base64,'+Buffer.from(files['/sky.svg']).toString('base64'));
 return files['/'].replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replace(/<script src="(.+?)"><\/script>/g,(_,name)=>'<script>'+files['/'+name].replaceAll('</script','<\\/script')+'</script>');
}
if(process.argv[2]==='--preview')writeFileSync(process.argv[3],bundle(),{flag:'wx'});
