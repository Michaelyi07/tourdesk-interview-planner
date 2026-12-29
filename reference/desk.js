'use strict';
const t=tour(source), root=document.getElementById('desk'), dlg=document.getElementById('dialog');
const jobs=source.jobs.jobs, cities=Object.keys(source.zones.zones);
// Identity is a display mode. Bookings and audit events persist by ID only.
const key='tourdesk.8704.winter.v1';
const paths={
 grid:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h2m4 0h2',
 list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
 log:'M3 12a9 9 0 1 1 3 7M3 5v7h7M12 7v6l4 2',
 people:'M14 20v-2a6 5 0 0 0-12 0v2M8 3a4 4 0 1 0 .01 8A4 4 0 0 0 8 3M16 4q6 3 0 7m1 3q5 1 5 6',
 pin:'M12 22Q-3 7 12 2q15 5 0 20M12 7a3 3 0 1 0 .01 6A3 3 0 0 0 12 7',
 clock:'M12 3a9 9 0 1 0 .01 18A9 9 0 0 0 12 3M12 7v5l3 2',
 globe:'M12 3a9 9 0 1 0 .01 18A9 9 0 0 0 12 3M3 12h18M12 3q-8 9 0 18 8-9 0-18',
 check:'M4 12l5 5L20 6',bolt:'M14 2 4 14h7l-1 8 10-13h-7Z',
 bag:'M3 7h18v13H3zM9 7V4h6v3M3 12q9 4 18 0m-9 0v3',
 arrow:'M5 12h14m-6-6 6 6-6 6',down:'m6 9 6 6 6-6',info:'M12 3a9 9 0 1 0 .01 18A9 9 0 0 0 12 3M12 11v5m0-9v.3',
};
const icon=k=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
const initials=()=>({s:t.fresh(),j:'J1',w:'A01',zone:'上海',role:'专员',tab:0,slot:1});
let v=initials(),note='',failure=false,broken=false,volatile=false;
const readonly=()=>v.role!=='专员', current=()=>t.find(v.s,v.j,v.w);
const name=p=>readonly()?p.id:p.name;
const names=['面试排程','预约记录','操作日志'];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function valid(x){
 if(!x||!['专员','面试官'].includes(x.role)||![0,1,2].includes(x.tab)||!cities.includes(x.zone)||
 !t.job(x.j)?.pool.includes(x.w)||!Number.isInteger(x.slot)||x.slot<0||x.slot>12)return false;
 const s=x.s,b=t.fresh();b.book=[];
 if(!Array.isArray(s.book)||!Array.isArray(s.avoid)||!Array.isArray(s.log)||!Number.isInteger(s.rev))return false;
 for(const k of s.avoid)if(t.apply(b,'专员',k.slice(0,2),k.slice(2),'回避'))return false;
 for(const a of s.book){
  if(!['已确认','已占位'].includes(a.state)||t.find(b,a.job,a.who)||
   t.apply(b,'专员',a.job,a.who,a.state==='已确认'?'确认':'占位',a.slot))return false;
 }
 return s.log.every(a=>t.job(a.j)?.pool.includes(a.w)&&Number.isSafeInteger(a.time)&&Math.abs(a.time)<=8640000000000000&&
 ['回避','解除','调档','占位','确认','取消'].includes(a.action)&&[a.before,a.after].every(i=>Number.isInteger(i)&&i>=0&&i<=12)&&typeof a.ok==='boolean');
}
function load(){
 let raw;
 try{raw=localStorage.getItem(key)}catch{volatile=true;return}
 if(raw!==null)try{
  const x=JSON.parse(raw);
  if(!valid(x))throw Error();
  v=x;
 }catch{broken=true;v=initials();v.role='面试官'}
}
function save(){
 if(broken||volatile)return;
 try{localStorage.setItem(key,JSON.stringify(v))}catch{volatile=true}
}
function say(msg,bad=false){note=msg;failure=bad}
function select(w){
 v.w=w;v.slot=current()?.slot||t.suggest(v.s,v.j,w);
}
function write(action){
 if(readonly()||broken)return;
 const before=current()?.slot||0;
 const error=t.apply(v.s,v.role,v.j,v.w,action,v.slot);
 const after=current()?.slot||0;
 v.s.rev++;
 v.s.log.unshift({time:Date.now(),action,j:v.j,w:v.w,before,after,ok:!error});
 if(!error){
  if(action==='回避')select(t.rank(v.s,v.j).find(x=>!x.why&&!t.find(v.s,v.j,x.p.id))?.p.id||v.w);
  if(action==='解除'||action==='取消')select(v.w);
 }
 say(error||({回避:'已加入本岗回避',解除:'已解除本岗回避',取消:'已取消，原档已释放',确认:'预约已确认',占位:'占位成功，可继续确认',调档:'调档成功，原档已释放'})[action],!!error);
}
function portrait(p){
 const i=Number(p.id.slice(-1))-1;
 const [bg,shirt,hair]=[['#ffe6cd','#eb9269','#53354a'],['#d7e7fc','#5571bf','#29354b'],['#d5efe5','#378678','#533b31'],['#ede3ff','#8971c7','#302f40'],['#fee0e9','#cb6087','#452936'],['#fae6c4','#ac7055','#45445b'],['#daf0ef','#50888d','#342737']][i];
 return `<svg class="face" viewBox="0 0 52 52" aria-hidden="true"><rect width="52" height="52" fill="${bg}"/>
 <g fill="${hair}">${i%2===0?'<path d="M11 37C15 24 6 8 24 7C44 5 36 25 43 37Q32 44 11 37"/><circle cx="35" cy="10" r="6"/>':'<path d="M14 25Q7 11 18 10Q22 2 32 8Q46 7 37 26"/>'}</g>
 <path d="M5 54Q7 37 26 36Q45 37 47 54" fill="${shirt}"/><path d="M19 37l7 10 7-10" fill="white"/>
 <g fill="#ffc6a0"><rect x="22" y="29" width="8" height="12" rx="4"/><circle cx="15" cy="24" r="3"/><circle cx="37" cy="24" r="3"/><rect x="15" y="10" width="22" height="25" rx="11"/></g>
 <path fill="${hair}" d="${i%2===0?'M14 24Q11 6 26 7Q40 6 38 24L31 13Q24 19 14 20':'M13 23Q10 7 23 9L33 8Q41 9 38 23L34 15 21 18 23 15 16 18Z'}"/>
 <path stroke="#492f33" stroke-width="1.7" stroke-linecap="round" d="M21 23v1m10-1v1"/><path fill="none" stroke="#97494a" stroke-linecap="round" d="M24 29q2 2 4 0"/>
 ${i%3===1?'<path fill="none" stroke="#353556" d="M17 21h7v4q-3 4-7 0zm10 0h7v4q-4 4-7 0zm-3 2h3"/>':''}</svg>`;
}
function picker(id,label,ico,options,selected){
 return `<label class="picker">${icon(ico)}<select id="${id}" aria-label="${label}">${options.map(([k,n])=>`<option value="${k}" ${selected===k?'selected':''}>${n}</option>`).join('')}</select>${icon('down')}</label>`;
}
function header(){
 return `<header><div class="wrap top"><div class="brand"><svg viewBox="0 0 40 40" width="36" height="36"><rect width="40" height="40" rx="12" fill="#6447e8"/><path d="M8 13h24L17 31l2-12H8z" fill="#fff"/><path d="M19 19l13-6-12 10Z" fill="#c2bbff"/></svg>巡招 <small>TourDesk</small></div>
 <nav>${names.map((n,i)=>`<button data-tab="${i}" aria-pressed="${i===v.tab}">${icon(['grid','list','log'][i])}${n}</button>`).join('')}</nav>
 ${picker('role','切换角色','people',[['专员','招聘专员'],['面试官','面试官 · 只读']],v.role)}</div></header>
 <section class="wrap hero"><div class="eyebrow"><i></i> 2027 冬季巡展 <span>/</span> 第 01 期</div><h1>巡展面试排程</h1>
 <div class="route">${icon('pin')}上海 ${icon('arrow')} 东京 ${icon('arrow')} 新加坡 <b></b> 1 月 12 日 – 14 日</div></section>`;
}
const format=(slot,city=v.zone)=>slot?t.local(slot,city):'—';
function list(){
 const a=t.job(v.j),items=t.rank(v.s,v.j),free=items.filter(x=>!x.why&&!t.find(v.s,v.j,x.p.id)).length;
 return `<section class="panel candidates"><div class="line"><h2>候选人匹配</h2><button data-act="rules" class="text">${icon('info')}匹配规则</button></div>
 ${picker('job','选择岗位','bag',jobs.map(x=>[x.id,x.name+' · '+x.id]),v.j)}
 <div class="line hint"><strong>${free} 人待约</strong>按匹配分排序</div>
 <div class="cards">${items.map(({p,score,why})=>{
 const pick=p.id===v.w,book=t.find(v.s,v.j,p.id);
 const stats=a.weights.map((w,i)=>w?source.jobs.skills[i]+' '+p.skills[i]:'').filter(Boolean).join(' · ');
 return `<article class="card ${pick?'active':''} ${why?'blocked':''}" data-id="${p.id}">
 <button class="candidate" data-who="${p.id}" aria-pressed="${pick}">${portrait(p)}
 <span class="desc"><b>${name(p)}</b> <small>${readonly()?'':p.alias+' · '}${p.city}</small><span>${stats}</span></span>
 ${why?`<small class="reason">${why}</small>`:`<span class="score">${score}<small> 分</small></span>`}</button>
 ${pick||book?`<div class="mini"><span>${book?book.state+' '+format(book.slot)+(pick&&v.slot&&v.slot!==book.slot?' → '+format(v.slot):''):why|| (v.slot?'已选 '+format(v.slot):'尚未选档')}</span>
 ${pick?`<div><button class="text" data-act="detail">详情</button>${readonly()||book||why&&why!=='本岗回避'?'':`<button class="text danger" data-act="${why?'解除':'回避'}">${why?'解除回避':'加入回避'}</button>`}</div>`:''}</div>`:''}
 </article>`}).join('')}</div></section>`;
}
function calendar(){
 const a=t.job(v.j),p=t.person(v.w),why=t.problem(v.s,v.j,v.w),b=current(),i=v.slot;
 const existing=b&&i===b.slot;
 const action=b&&!existing?'调档':'确认';
 const label=action==='调档'?'确认调档':existing&&b.state==='已确认'?'再次确认':'确认预约';
 const zone=cities.map(c=>[c,c+' UTC'+(source.zones.zones[c]>=0?'+':'')+source.zones.zones[c]/60]);
 return `<section class="panel calendar"><div class="line"><h2>面试日历</h2>${picker('zone','显示时区','globe',zone,v.zone)}</div>
 <div class="line sub"><span>${icon('people')}${a.panel.map(k=>source.matrix.panel[k]).join('、')}</span><span>${icon('clock')}每场 ${source.zones.minutes} 分钟</span>
 <div class="legend"><i></i>可约<i></i>冲突<i></i>已排</div></div>
 <form id="schedule"><div class="days">${source.zones.stations.map((st,d)=>`<div class="day">
 <h3>${st.city}<small>${st.day.slice(5).replace('-','/')} 周${['二','三','四'][d]}</small></h3>
 ${st.utc.map((_,n)=>{
 const k=d*4+n+1,l=format(k),cross=l.slice(0,5)!==st.day.slice(5),sel=i===k,reason=t.conflict(v.s,v.j,v.w,k);
 const state=reason.startsWith('已')?'reserved':reason?'busy':'free';
 return `<button type="button" class="slot ${state} ${sel?'chosen':''}" data-slot="${k}" aria-pressed="${sel}" aria-label="${st.city} ${l} ${reason||'可约'}">
 <b>${cross?`<em>${l.slice(0,5)}</em>`:''}${l.slice(-5)}</b><span>${reason||(sel?'已选中':'可约')}</span>${sel?icon('check'):''}</button>`;
 }).join('')}</div>`).join('')}</div>
 <div class="summary"><div><b>${name(p)} · ${a.name}</b><div id="time">${why||(!i?'请选择时段':p.city+'当地 '+format(i,p.city)+' – '+new Date(t.slots[i-1].ms+(source.zones.zones[p.city]+source.zones.minutes)*60000).toISOString().slice(11,16))}</div></div>
 ${!readonly()&&!why?'<button class="auto" data-act="auto" type="button">'+icon('bolt')+'自动推荐</button>':''}</div>
 ${readonly()?'<p class="notice">面试官只读 · 候选人身份已隐藏</p>':why?'<p class="notice">暂不可约，请切换候选人或处理回避。</p>':
 `<div class="actions">${b?`<button class="danger" type="button" data-act="取消">取消预约</button>`:''}
 <button type="button" data-act="clear">清空选择</button><span></span>
 ${!b?'<button type="button" data-act="占位">先占位</button>':''}
 <button class="primary" type="submit">${icon('check')}${label}</button></div>`}
 </form></section>`;
}
function records(){
 const log=v.tab===2,items=log?v.s.log:v.s.book;
 return `<section class="panel records"><div class="line"><h2>${names[v.tab]} · ${items.length}</h2><span>${v.zone}时间</span></div>
 ${!items.length?'<p>暂无记录</p>':''}${items.map(a=>{
 const j=log?a.j:a.job,w=log?a.w:a.who;
 return `<div class="record"><b>${name(t.person(w))} · ${t.job(j).name}</b><span>${log?new Date(a.time).toISOString().slice(5,19).replace('T',' ')+' UTC':t.slots[a.slot-1].city+'站'}</span>
 <strong>${log?format(a.before)+' → '+format(a.after):format(a.slot)}</strong><span>${log?a.action+(a.ok?'成功':'被拒'):a.state}</span>
 <button data-goto="${j}:${w}">定位 ${icon('arrow')}</button></div>`;
 }).join('')}</section>`;
}
function open(which){
 const a=t.job(v.j),p=t.person(v.w);
 const rules=which==='rules';
 dlg.innerHTML=`<div class="line"><h2>${rules?a.name+' · 匹配规则':name(p)+' · 人才卡'}</h2><button data-act="close" aria-label="关闭">×</button></div>
 ${rules?`<p>须持有${a.cert}证，且每项达到下限。先查固定与本岗回避，再按加权均分降序，同分保留投递顺序。</p>
 <p>本组面试官 · ${a.panel.map(id=>source.matrix.panel[id]).join('、')}</p>`:
 `<p>${readonly()?'身份已隐藏':p.id+' · '+p.contact}</p><p>${p.city} · ${p.cert.join(' / ')}证</p>`}
 ${source.jobs.skills.map((n,i)=>`<p class="line"><b>${n}</b>${rules?'下限 '+a.min[i]+' · 权重 '+a.weights[i]:p.skills[i]+' / 100'}</p>`).join('')}
 <p>${rules?'已排包含占位与确认。选冲突格可核对原因，提交时保留原档。':t.problem(v.s,v.j,v.w)||'满足当前岗位筛选条件'}</p>`;
 dlg.showModal();
}
function render(focus){
 if(dlg.open)dlg.close();
 dlg.replaceChildren();
 root.innerHTML=header()+`<main class="wrap">
 ${broken?'<div class="warn">本地数据损坏，已暂停办理。<button data-act="reset">恢复初始样本</button></div>':''}
 ${volatile?'<div class="warn">存储不可用，仅本次页面有效。</div>':''}
 <div class="${v.tab?'':'board'}">${v.tab?records():list()+calendar()}</div>
 <div role="status" class="toast ${failure?'bad':''}">${esc(note)}</div>
 <footer>合成数据 · 本地演示 <span>${!readonly()&&!broken?'<button class="text" data-act="reset">恢复初始样本</button>':''}</span></footer></main>`;
 if(focus)root.querySelector(focus)?.focus({preventScroll:true});
}
function commit(focus){save();render(focus)}
dlg.addEventListener('close',()=>{if(!dlg.open)dlg.replaceChildren()});
document.addEventListener('change',e=>{
 const {id,value}=e.target;
 say('');
 if(id==='role'&&!broken)v.role=value;
 if(id==='job'){v.j=value;select(t.rank(v.s,v.j)[0].p.id)}
 if(id==='zone')v.zone=value;
 commit('#'+id);
});
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn||btn.type==='submit'&&btn.form)return;
 const {act,tab,who,slot,goto}=btn.dataset;
 if(act==='close'){dlg.close();dlg.replaceChildren();return}
 if(act==='detail'||act==='rules'){open(act);return}
 say('');
 let focus=Array.from(btn.attributes).find(a=>a.name.startsWith('data-'));
 focus=focus?'['+focus.name+'="'+focus.value+'"]':null;
 if(act==='reset'){
  if((!readonly()||broken)&&confirm('恢复合成样本？当前演示中的预约、回避和日志将重置。')){
   broken=false;v=initials();say('已恢复初始样本');
  }else return;
 }
 if(tab!==undefined)v.tab=Number(tab);
 if(goto){const [j,w]=goto.split(':');v.j=j;select(w);v.tab=0;focus='[data-who="'+w+'"]'}
 if(who)select(who);
 if(slot){v.slot=Number(slot);const why=t.conflict(v.s,v.j,v.w,v.slot);if(why)say(why,true)}
 if(act==='auto'){
  v.slot=t.suggest(v.s,v.j,v.w);
  say(v.slot?'已推荐最早可用档 '+format(v.slot):'暂无可用时段',!v.slot);
 }
 if(act==='clear'){v.slot=0;say('已清空选择，原预约不变')}
 if(['占位','取消','回避','解除'].includes(act))write(act);
 commit(focus);
 if(goto)root.querySelector(focus)?.scrollIntoView({block:'center'});
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id!=='schedule'||readonly())return;
 const b=current();
 write(b&&v.slot!==b.slot?'调档':'确认');
 commit('[type=submit]');
});
window.addEventListener('storage',e=>{
 if(e.key===key&&!broken){load();say('排程数据已更新，请核对后再操作');render()}
});
load();render();
