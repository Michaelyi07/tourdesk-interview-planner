import {readFileSync} from 'node:fs';
export const data=Object.fromEntries(['jobs','talent','matrix','zones','transitions'].map(key=>
 [key,JSON.parse(readFileSync(new URL('../inputs/'+key+'.json',import.meta.url),'utf8'))]));
