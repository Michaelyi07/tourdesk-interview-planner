import http from 'node:http';
import {files} from './reference/build.mjs';
const types={js:'text/javascript',css:'text/css',svg:'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const path=req.url.split('?')[0],ok=Object.hasOwn(files,path)&&['GET','HEAD'].includes(req.method);
 res.writeHead(ok?200:404,{'Content-Type':(types[path.split('.').pop()]||'text/html')+'; charset=utf-8',
 'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'none'"});
 res.end(ok?files[path]:'404');
});
server.requestTimeout=10000;
server.listen(Number(process.argv[2]??8704),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
process.stdin.on('data',b=>{if(String(b).trim()==='stop'){server.close(()=>process.exit(0));server.closeAllConnections()}});
process.on('SIGINT',()=>{server.close();process.stdin.pause()});
