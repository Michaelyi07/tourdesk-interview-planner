'use strict';
function tour(data){
 const {talent, jobs:{jobs,skills}, matrix:m, zones:z, transitions}=data;
 const slots=z.stations.flatMap(st=>st.utc.map(t=>({city:st.city,ms:Date.parse(st.day+'T'+t+':00Z')})));
 const job=id=>jobs.find(x=>x.id===id), person=id=>talent.find(x=>x.id===id);
 const local=(i,city)=>new Date(slots[i-1].ms+z.zones[city]*60000).toISOString().slice(5,16).replace('T',' ');
 const fresh=()=>({book:structuredClone(m.seed),avoid:[],log:[],rev:0});
 const find=(s,j,w)=>s.book.find(a=>a.job===j&&a.who===w);
 function problem(s,j,w){
  const a=job(j),p=person(w);
  if(!a?.pool.includes(w)||!p)return '无此投递';
  if(!p.cert.includes(a.cert))return '缺少'+a.cert+'证';
  const k=a.min.findIndex((v,i)=>p.skills[i]<v);
  if(k>=0)return skills[k]+'低于 '+a.min[k];
  if(a.panel.some(id=>m.avoid[id].includes(w)))return '固定回避';
  return s.avoid.includes(j+w)?'本岗回避':'';
 }
 function rank(s,j){
  const a=job(j),blocked=[],ok=[];
  for(const w of a.pool){
   const why=problem(s,j,w),p=person(w);
   if(why){blocked.push({p,why});continue}
   const score=p.skills.reduce((sum,v,i)=>sum+v*a.weights[i],0)/a.weights.reduce((t,v)=>t+v);
   ok.push({p,score});
  }
  return [...ok.sort((x,y)=>y.score-x.score),...blocked];
 }
 function conflict(s,j,w,i){
  const fail=problem(s,j,w);
  if(fail)return fail;
  if(!Number.isInteger(i)||!slots[i-1])return '请选择有效时段';
  const panel=job(j).panel;
  const taken=s.book.find(a=>a.slot===i&&(a.who===w||job(a.job).panel.some(id=>panel.includes(id))));
  if(taken)return taken.state+' · '+taken.who;
  if(person(w).busy.includes(i))return '候选人忙';
  const id=panel.find(id=>m.busy[id].includes(i));
  return id?'面试官忙 · '+m.panel[id]:'';
 }
 function suggest(s,j,w){
  return slots.findIndex((_,i)=>!conflict(s,j,w,i+1))+1;
 }
 function apply(s,role,j,w,event,i){
  if(role!=='专员')return '仅招聘专员可操作';
  const prev=find(s,j,w),key=j+w,why=problem(s,j,w);
  if(event==='回避'||event==='解除'){
   if(prev)return '请先取消已有预约';
   if(event==='回避'&&!why)s.avoid.push(key);
   else if(event==='解除'&&why==='本岗回避')s.avoid=s.avoid.filter(x=>x!==key);
   else return why||'无需解除';
  }else{
   if(why)return why;
   const next=transitions[prev?.state||'待约']?.[event];
   if(typeof next!=='string')return '重复或无效操作';
   if(event==='确认'&&prev){
    if(prev.slot!==i)return '请先调档';
    prev.state=next;
   }else if(event==='取消')s.book=s.book.filter(x=>x!==prev);
   else{
    const err=conflict(s,j,w,i);
    if(err)return err;
    if(prev)Object.assign(prev,{slot:i,state:next});
    else s.book.push({job:j,who:w,slot:i,state:next});
   }
  }
  return '';
 }
 return {job,person,slots,local,fresh,find,rank,problem,conflict,suggest,apply};
}
if(typeof module!=='undefined')module.exports=tour;
