import {spawn} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';

import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';


const [dest,chrome,profile,mode='run']=process.argv.slice(2);
assert(dest&&chrome&&profile,'node checks/browser.mjs OUT CHROME NEW_PROFILE [run|preview|wrong]');
mkdirSync(dest);mkdirSync(profile);
const print=(...args)=>console.log(...args);
const dump=(file,data)=>writeFileSync(join(dest,file),data,{flag:'wx'});
const input=k=>JSON.parse(readFileSync('inputs/'+k+'.json'));
const people=input('talent'),jobs=input('jobs'),zones=input('zones'),matrix=input('matrix');
const errors=[],external=[],pages=new Set(),pending=new Map();
let browser,server,session,serial=0,failed=false,resultCount=0,closed;
const limit=setTimeout(()=>{print('TIMEOUT');browser?.kill();server?.kill();process.exit(2)},90000);
const call=(method,params={},sid=session)=>new Promise((res,rej)=>{
 const id=++serial;
 pending.set(id,{res,rej});
 browser.stdio[3].write(JSON.stringify({id,sessionId:sid??undefined,method,params})+'\0');
});
function receive(m){
 if(m.id){
  const pair=pending.get(m.id);pending.delete(m.id);
  if(m.error)pair.rej(Error(m.error.message));else pair.res(m.result);
 }else{
  const p=m.params;
  if(m.method==='Runtime.exceptionThrown'||m.method==='Log.entryAdded'&&p.entry.level==='error'||m.method==='Runtime.consoleAPICalled'&&p.type==='error')errors.push(p);
  if(m.method==='Fetch.requestPaused'){
   const url=p.request.url;
   const allowed=url.startsWith(origin+'/')||url.startsWith('data:')||url===preview;
   if(!allowed)external.push(url);
   else pages.add(url.replace(origin,'').replace(preview,'preview.html').slice(0,50));
   call(allowed?'Fetch.continueRequest':'Fetch.failRequest',{requestId:p.requestId,...allowed?{}:{errorReason:'BlockedByClient'}});
  }
 }
}
async function js(expression){
 const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
 if(r.exceptionDetails)throw Error(expression+': '+r.exceptionDetails.exception.description);
 return r.result.value;
}
const q=s=>'document.querySelector('+JSON.stringify(s)+')';
const click=s=>js(q(s)+'.click()'),txt=s=>js(q(s)+'.innerText'),value=s=>js(q(s)+'.value');
const pick=(s,v)=>js(`(()=>{let e=${q(s)};e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
const status=()=>js(q('.toast')+'.textContent');
const check=(label,got,want)=>{assert.deepEqual(got,want,label);print('PASS',label,JSON.stringify(got));resultCount++};
async function screen(name){
 await delay(220);
 const {data}=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:await js('innerWidth'),height:await js('document.documentElement.scrollHeight'),scale:1}});
 dump(name+'.png',Buffer.from(data,'base64'));
}
const size=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
async function waitFor(s){
 for(let i=0;i<100;i++){try{if(await js(`document.readyState==='complete'&&!!${q(s)}`))return}catch{}await delay(70)}
 throw Error('timeout: '+s+' '+JSON.stringify(errors));
}
async function reload(selector='#job'){
 await call('Page.reload',{ignoreCache:true});await delay(280);await waitFor(selector);
}
async function key(k,code){
 for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:k,code:k,text:k==='Enter'&&type==='keyDown'?'\r':'',windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});
}
async function keyboard(){
 for(let i=0;i<45;i++){
  if(await js("document.activeElement.matches('button[type=submit]')"))break;
  await key('Tab',9);
 }
 assert(await js("document.activeElement.matches('button[type=submit]')"),'Tab reaches confirm');
 await key('Enter',13);
}
const layout=()=>js(`[document.documentElement.scrollWidth<=innerWidth,[...document.querySelectorAll('.card,.slot,.actions,.panel,.top,.record')].every(e=>e.scrollWidth<=e.clientWidth+1),Math.round(${q('.calendar')}.getBoundingClientRect().top-${q('.candidates')}.getBoundingClientRect().top)>60]`);
async function privateView(label){
 const markup=await js("document.body.innerHTML.split('<script')[0]+document.querySelector('dialog').innerHTML");
 const ax=await call('Accessibility.getFullAXTree');
 const all=markup+JSON.stringify(ax);
 check(label,people.flatMap(p=>[p.name,p.contact]).filter(str=>all.includes(str)),[]);
}
const at=i=>'[data-slot="'+i+'"]',who=i=>'[data-who="A0'+i+'"]',tab=i=>'[data-tab="'+i+'"]',act=k=>'[data-act="'+k+'"]';
const slot=i=>click(at(i)),role=r=>pick('#role',r),job=j=>pick('#job',j),sub=()=>click('[type=submit]');
const preview=pathToFileURL(resolve('preview.html')).href;
let origin;
try{
 print('TourDesk /',new Date().toISOString(),process.version,process.platform,mode);
 server=spawn(process.execPath,['serve.mjs','0'],{windowsHide:true,stdio:['pipe','pipe','inherit']});
 origin=String((await once(server.stdout,'data'))[0]).trim().replace(/\/$/,'');
 assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin));print('loopback',origin);
 browser=spawn(chrome,['--headless=new','--disable-gpu','--disable-background-networking','--disable-extensions','--no-first-run','--no-default-browser-check','--disable-sync','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--renderer-process-limit=2','--user-data-dir='+resolve(profile),'--remote-debugging-pipe','about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe','pipe','pipe']});
 closed=once(browser,'exit');browser.stderr.resume();
 let buffer='';
 browser.stdio[4].setEncoding('utf8');
 browser.stdio[4].on('data',part=>{
  buffer+=part;let i;while((i=buffer.indexOf('\0'))>=0){const msg=buffer.slice(0,i);buffer=buffer.slice(i+1);receive(JSON.parse(msg))}
 });
 print((await call('Browser.getVersion')).product);
 const {targetInfos}=await call('Target.getTargets');
 session=(await call('Target.attachToTarget',{targetId:targetInfos.find(x=>x.type==='page').targetId,flatten:true})).sessionId;
 for(const name of ['Page','Runtime','Log','Accessibility','Fetch'])await call(name+'.enable');
 await size(1440,930);
 await call('Page.navigate',{url:mode==='preview'?preview:origin+'/'});
 await waitFor('#job');
 await screen('01-desk');
 check('desktop layout',await layout(),[true,true,false]);
 const scores=()=>js(`Array.from(document.querySelectorAll('.card:has(.score)'),a=>[a.dataset.id,Number.parseFloat(a.querySelector('.score').innerText)])`);
 const expected=jobs.jobs[0].pool.map(id=>people.find(p=>p.id===id)).filter(p=>p.cert.includes('展务')&&Math.min(...p.skills.slice(0,2))>=60).map(p=>[p.id,(3*p.skills[0]+2*p.skills[1])/5]);
 if(mode==='wrong'){print('negative control: actual',JSON.stringify(await scores()),'intentional expected A01=79');expected[0][1]+=1;}
 check('Q1 6:4 weighted',await scores(),expected);
 check('eligibility',await js("Array.from(document.querySelectorAll('.reason'),x=>x.innerText)"),['缺少展务证','执行低于 60']);
 check('desktop check visible',await js("document.querySelector('.chosen svg').getBoundingClientRect().width>0"),true);
 check('initial calendar',await js("Array.from(document.querySelectorAll('.slot'),e=>e.classList[1])"),['free','busy','busy','free','free','reserved','busy','free','busy','busy','free','free']);
 // Independent oracle. Enumerate each qualified applicant against the raw timetable.
 let cells=0,zoneCells=0,ranked=0;
 for(const a of jobs.jobs){
  await job(a.id);
  const order=a.pool.map(id=>people.find(p=>p.id===id))
    .filter(p=>p.cert.indexOf(a.cert)!==-1&&p.skills.every((v,i)=>v>=a.min[i])&&
      !a.panel.flatMap(id=>matrix.avoid[id]).includes(p.id))
    .map(p=>[p.id,a.weights.reduce((total,w,i)=>total+w*p.skills[i],0)/10]).sort((x,y)=>y[1]-x[1]);
  check(a.id+' scores',await scores(),order);
  ranked+=order.length;
  for(const [person] of order){
   const p=people.find(x=>x.id===person);
   await click('[data-who="'+person+'"]');
   const rows=await js("Array.from(document.querySelectorAll('.slot'),b=>b.querySelector('span').innerText)");
   const result=[];
   for(let i=1;i<=12;i++){
    const occupant=matrix.seed.find(b=>b.slot===i&&(b.who===person||jobs.jobs.find(x=>x.id===b.job).panel.some(x=>a.panel.includes(x))));
    const block=a.panel.find(k=>matrix.busy[k].includes(i));
    result.push(occupant?occupant.state+' · '+occupant.who:p.busy.includes(i)?'候选人忙':block?'面试官忙 · '+matrix.panel[block]:'可约');
   }
   assert.deepEqual(rows.map(x=>x==='已选中'?'可约':x),result,a.id+person);
   await click(act('auto'));
   assert.equal(await js("Number(document.querySelector('.chosen')?.dataset.slot||0)"),result.indexOf('可约')+1);
   cells+=rows.length;
  }
 }
 check('qualified / auto recommendations',ranked,9);check('independent calendar states',cells,108);
 await job('J1');
 for(const [city,id] of Object.entries({'上海':'Asia/Shanghai','东京':'Asia/Tokyo','新加坡':'Asia/Singapore','洛杉矶':'America/Los_Angeles'})){
  await pick('#zone',city);
  const ui=await js("Array.from(document.querySelectorAll('.slot b'),b=>b.textContent)");
  const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:id,month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const actual=zones.stations.flatMap(st=>st.utc.map(hour=>{
   const part=Object.fromEntries(formatter.formatToParts(new Date(st.day+'T'+hour+'Z')).map(x=>[x.type,x.value]));
   const date=part.month+'-'+part.day;
   return (st.day.endsWith(date)?'':date)+part.hour+':'+part.minute;
  }));
  assert.deepEqual(ui,actual,city);zoneCells+=actual.length;
 }
 check('IANA time cells',zoneCells,48);
 await pick('#zone','上海');
 await slot(2);await sub();check('manual interviewer conflict',await status(),'面试官忙 · 方澄');
 await slot(1);
 await click(act('rules'));check('rule panel',(await txt('dialog')).includes('权重 6'),true);await click(act('close'));
 await click(act('detail'));check('contact',(await txt('dialog')).includes(people[0].contact),true);await key('Escape',27);
 await click(act('回避'));check('only B',await scores(),[['A02',74]]);
 check('card conflict change',await txt(at(3)+' span'),'可约');
 await click(act('占位'));check('hold',await status(),'占位成功，可继续确认');
 await pick('#zone','洛杉矶');
 check('western rollover',(await txt(at(1))).replace(/\s/g,'').startsWith('01-1117:00'),true);
 check('card follows zone',(await txt('.active .mini')).includes('01-11 17:00'),true);
 await role('面试官');check('no edits',await js("document.querySelectorAll('.actions,.auto,.danger').length"),0);
 await click(act('detail'));await privateView('dialog masking');await click(act('close'));
 await reload();check('role persisted',await value('#role'),'面试官');await privateView('desk masking');
 await screen('02-observer');
 await click(tab(1));await privateView('records masking');check('hold retained',await js("document.querySelectorAll('.record').length"),2);
 await click(tab(2));await privateView('log masking');
 await click(tab(0));await role('专员');
 await keyboard();check('Enter after refresh',await status(),'预约已确认');
 await keyboard();check('duplicate rejected',await status(),'重复或无效操作');
 await slot(6);await sub();check('refuse overlap',await status(),'已确认 · A07');
 check('original persists',(await txt('.active .mini')).includes('已确认 01-11 17:00'),true);
 check('target on card',(await txt('.active .mini')).includes('→ 01-12 18:00'),true);
 await click(act('clear'));await keyboard();check('empty rejected',await status(),'请选择有效时段');
 await click(act('auto'));check('earliest free',await js("document.querySelector('.chosen').dataset.slot"),'3');
 await keyboard();check('move after error',await status(),'调档成功，原档已释放');
 check('old free',await txt(at(1)+' span'),'可约');
 await pick('#zone','东京');check('Tokyo slot 3',await txt(at(3)+' b'),'15:00');
 await job('J2');check('tie and matrix',await scores(),[['A02',76],['A06',76],['A07',73.8],['A04',68.2]]);
 check('permanent avoidance',await txt('.blocked .reason'),'固定回避');
 await click(who(6));await slot(3);await sub();check('P2 overlap',await status(),'已确认 · A02');
 await job('J3');await click(who(5));await slot(3);await sub();check('candidate busy',await status(),'候选人忙');
 await click(who(1));await slot(3);await sub();check('same candidate blackout',await status(),'候选人忙');
 await click(who(6));await slot(3);await sub();check('disjoint parallel',await status(),'预约已确认');
 await click(tab(1));check('three valid records',await js("document.querySelectorAll('.record').length"),3);
 await screen('03-records');
 await click('[data-goto="J1:A02"]');check('locate booking',await js("document.querySelector('.chosen').dataset.slot"),'3');
 await click(act('取消'));check('cancel',await status(),'已取消，原档已释放');
 await click(who(1));await click(act('解除'));check('reinstate',await scores(),expected);
 await slot(4);await reload();
 await key('Tab',9);check('real Tab focus',await js("!!document.activeElement.matches('button,select')"),true);
 await keyboard();check('keyboard direct',await status(),'预约已确认');
 await job('J3');await click(who(1));await slot(4);await sub();check('same candidate across panels',await status(),'已确认 · A01');
 await click(tab(2));check('failure and success log',await js("['调档被拒','调档成功','取消成功','解除成功'].every(k=>document.querySelector('.records').innerText.includes(k))"),true);
 await screen('04-history');
 await click(tab(0));await job('J1');await size(390,844);
 check('mobile stack',await layout(),[true,true,true]);
 await slot(5);await sub();check('mobile move',await status(),'调档成功，原档已释放');
 check('mobile selection text',await txt('.chosen span'),'已确认 · A01');
 await delay(4050);await screen('05-phone');
 await size(1440,930);
 // Corrupt just one timestamp while preserving valid JSON and a saved log view.
 await click(tab(2));
 await js("(()=>{const k='tourdesk.8704.winter.v1',x=JSON.parse(localStorage.getItem(k));x.s.log[0].time=1e20;localStorage.setItem(k,JSON.stringify(x))})()");
 await reload('.warn');
 check('timestamp out of bounds paused',await js("!!document.querySelector('.warn')&&!document.querySelector('.actions')"),true);
 await js('window.confirm=()=>true');await click(act('reset'));await reload();
 check('timestamp recovery',await scores(),expected);
 await js("localStorage.setItem('tourdesk.8704.winter.v1','{')");
 await reload('.warn');check('invalid storage paused',await js("!!document.querySelector('.warn')&&!document.querySelector('.actions')"),true);
 
 await js('window.confirm=()=>true');await click(act('reset'));await reload();
 check('recovery',await scores(),expected);
 check('external requests',external,[]);check('errors',errors,[]);
 print('requested',Array.from(pages));print('checks',resultCount);
}catch(e){failed=true;print('FAIL',e.stack.replaceAll(pathToFileURL(process.cwd()).href,'<package>'),errors)}
finally{
 if(browser?.pid&&browser.exitCode===null){await call('Browser.close',{},null).catch(()=>{});const [rc,signal]=await closed; print('chrome exit',rc,signal);if(rc!==0)failed=true}
 if(server?.pid&&server.exitCode===null){server.stdin.end('stop\n');const [code]=await once(server,'exit');print('server exit',code);if(code!==0)failed=true}
 clearTimeout(limit);print('runner exit',Number(failed));process.exitCode=Number(failed)
}
