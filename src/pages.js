import {clients,fees,tasks,documents} from './data.js';
import {appointments} from './appointments.js';
import {icon,btn,badge,person,title,panel,metrics,field,select,money,esc} from './ui.js';
const empty=t=>`<div class="empty">${t}</div>`;
export function dashboard(state={}){
 const period=state.period||'Week';
 const today=new Date();
 const dateKey=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
 const start=new Date(today.getFullYear(),today.getMonth(),today.getDate());
 start.setDate(start.getDate()-(start.getDay()+6)%7);
 let buckets;
 if(period==='Year'){
  buckets=Array.from({length:12},(_,month)=>{
   const prefix=`${today.getFullYear()}-${String(month+1).padStart(2,'0')}`;
   return {
    label:new Date(today.getFullYear(),month,1).toLocaleDateString('en-GB',{month:'short'}),
    count:appointments.filter(a=>a.date.startsWith(prefix)).length
   };
  });
 }else if(period==='Month'){
  const lastDay=new Date(today.getFullYear(),today.getMonth()+1,0).getDate();
  const prefix=dateKey(today).slice(0,7);
  buckets=Array.from({length:Math.ceil(lastDay/7)},(_,week)=>({
   label:`${week*7+1}–${Math.min(week*7+7,lastDay)}`,
   count:appointments.filter(a=>a.date.startsWith(prefix)&&Math.floor((Number(a.date.slice(8))-1)/7)===week).length
  }));
 }else{
  buckets=Array.from({length:7},(_,day)=>{
   const date=new Date(start);
   date.setDate(date.getDate()+day);
   return {
    label:date.toLocaleDateString('en-GB',{weekday:'short'}),
    count:appointments.filter(a=>a.date===dateKey(date)).length
   };
  });
 }
 const maximum=Math.ceil(Math.max(4,...buckets.map(b=>b.count))/2)*2;
 const total=buckets.reduce((sum,b)=>sum+b.count,0);
 const balance=fees.reduce((sum,r)=>sum+r.fee-r.paid,0);
 const upcoming=appointments.filter(a=>!a.completedAt&&a.date>=dateKey(today)&&clients.find(client=>client.id===a.clientId)?.status!=='Archived').sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,4);
 const stats=[['Received',money(fees.reduce((sum,r)=>sum+r.paid,0)),'Recorded payments','reports'],['Total clients',clients.length,'In your workspace','clients'],['Appointments',appointments.length,'Scheduled sessions','calendar'],['Follow-ups',tasks.length,'Recorded tasks','followups']];
 return title('','Dashboard','A clear view of your practice.',btn('Add client','new-client','primary','plus'))+`
  <div class="dashboard-overview">
   <div class="summary-grid">${stats.map(([label,value,detail,ic])=>`<div class="summary-card"><div class="summary-top"><span>${detail}</span>${icon(ic,20)}</div><strong>${value}</strong><h2>${label}</h2></div>`).join('')}</div>
   <section class="panel activity-panel"><div class="panel-head"><h2>Session activity</h2><div class="period-control" aria-label="Activity period">${['Week','Month','Year'].map(p=>`<button data-period="${p}" aria-pressed="${period===p}">${p}</button>`).join('')}</div></div>
    <div class="activity-summary"><strong>${total}</strong><span>appointments this ${period.toLowerCase()}</span></div>
    <div class="activity-chart" role="img" aria-label="${esc(period)} session activity. ${buckets.map(b=>`${b.label}: ${b.count}`).join(', ')}">
     <div class="chart-axis">${[maximum,maximum/2,0].map(n=>`<span>${n}</span>`).join('')}</div>
     <div class="plot">${buckets.map(b=>`<div class="plot-column"><div class="bar-track"><div class="activity-bar" style="height:${b.count/maximum*100}%" title="${esc(b.label)}: ${b.count} appointments">${Array.from({length:Math.min(b.count,8)},()=>'<i></i>').join('')}</div></div><span>${b.label}</span></div>`).join('')}</div>
    </div>${!total?'<p class="chart-empty">Scheduled sessions will appear here.</p>':''}
   </section>
  </div>
  <div class="dashboard-lower">
   ${panel('Upcoming appointments',`<div class="table-wrap"><table><thead><tr><th>Client</th><th>Date & time</th><th>Session</th><th></th></tr></thead><tbody>${upcoming.map(a=>`<tr><td>${person(clients.find(c=>c.id===a.clientId)||{name:'Client',id:a.clientId,initials:'CL',color:'sage'})}</td><td>${new Date(a.date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})}<small>${esc(a.time)}</small></td><td>${esc(a.title)}<small>${esc(a.duration)}</small></td><td>${btn('Details',`appointment-id:${a.id}`,'plain','arrow')}</td></tr>`).join('')||`<tr><td colspan="4"><div class="empty"><span class="empty-icon">${icon('calendar',27)}</span><h3>Your calendar starts here</h3><p>No appointments yet. Add a client, then schedule a session.</p>${btn(clients.length?'Schedule session':'Add client',clients.length?'schedule':'new-client','secondary','plus')}</div></td></tr>`}</tbody></table></div>`,`<a class="text-link" href="#calendar">View calendar ${icon('arrow',16)}</a>`)}
   <section class="next-steps"><div class="next-steps-head"><h2>Your next steps</h2>${icon('followups',23)}</div><div><strong>${tasks.length}</strong><p>follow-ups to keep in view</p></div><a href="#followups" class="next-step-link">Review follow-ups ${icon('arrow',19)}</a><div class="balance-row"><span>Outstanding fees</span><strong>${money(balance)}</strong></div><a href="#reports" class="next-step-link">View payment report ${icon('arrow',19)}</a></section>
  </div>`;
}
export function reports(){return title('PRACTICE OVERVIEW','Reports','Activity from your own records.',btn('Export report','report-export','secondary','download'))+metrics([['Clients',clients.length,'Total'],['Appointments',appointments.length,'Scheduled'],['Fees',money(fees.reduce((s,r)=>s+r.fee,0)),'Recorded'],['Pending',money(fees.reduce((s,r)=>s+r.fee-r.paid,0)),'Outstanding']])+panel('Payments across clients',fees.length?`<table><thead><tr><th>Client</th><th>Description</th><th>Fee</th><th>Paid</th><th>Pending</th></tr></thead><tbody>${fees.map(r=>`<tr><td>${esc(clients.find(c=>c.id===r.clientId)?.name||'Client')}</td><td>${esc(r.session)}</td><td>${money(r.fee)}</td><td>${money(r.paid)}</td><td>${money(r.fee-r.paid)}</td></tr>`).join('')}</tbody></table>`:empty('No fees or payments yet. Add them inside a client’s Payments tab.'))}
export function intake(){return title('NEW CLIENT','Client intake','Enter your client’s details to get started.',btn('Add client','new-client','primary','plus'))+panel('Intake',empty('No intake responses. Manual client entry is available. Google Forms import is not connected.'))}
export function sessions(){
 return title('','Sessions','Prepare consultations and review session payments.',btn('Schedule session','schedule','primary','plus'))+panel('Appointments',appointments.length?appointments.map(a=>`<div class="list-row session-row"><span class="grow"><strong>${esc(clients.find(c=>c.id===a.clientId)?.name||'Client')} · ${esc(a.title)}</strong><small>${esc(a.date)} · ${esc(a.time)} · ${esc(a.consultationType||a.title)}</small></span>${badge(a.completedAt?'Completed':'Scheduled')}<div class="actions"><button class="btn secondary" data-route="prepare/${a.id}">Open session</button><button class="btn plain" data-route="client/${a.clientId}/payments/${a.id}">Review payment</button></div></div>`).join(''):empty('No sessions yet. Add a client and schedule their first appointment.'));
}
export function session(){return title('SESSION RECORD','Sessions','Choose an appointment from the Sessions page.',btn('All sessions','sessions-home','primary'))+panel('Session record',empty('No session selected.'))}
export function documentsPage(){return title('YOUR DOCUMENTS','Documents','Your workspace starts with no uploaded documents.')+panel('Document library',empty('No documents yet.'))}
export function followups(){return title('NEXT STEPS','Follow-ups','Actions for your clients.',btn('Add task','new-task','primary','plus'))+panel('Tasks',tasks.length?tasks.map(t=>`<div class="list-row"><span class="grow"><strong>${esc(t[0])}</strong><small>${esc(t[1])} · ${esc(t[2])}</small></span>${badge(t[3])}</div>`).join(''):empty('No follow-ups yet.'))}
export function calendar(state){const day=state.day||11,date=`2026-12-${String(day).padStart(2,'0')}`,list=appointments.filter(a=>a.date===date).sort((a,b)=>a.time.localeCompare(b.time));return title('MAKE ROOM FOR CONVERSATION','Calendar','Choose a date, review the appointment, then prepare your session.',btn('New appointment','schedule','primary','plus'))+`<div class="calendar-layout">${panel('December 2026',`<div class="calendar-weekdays">${['M','T','W','T','F','S','S'].map(d=>`<span>${d}</span>`).join('')}</div><div class="calendar-days">${Array.from({length:35},(_,i)=>i===0||i>31?'<span class="other-day"></span>':`<button data-day="${i}" class="${i===day?'chosen':''} ${appointments.some(a=>a.date===`2026-12-${String(i).padStart(2,'0')}`)?'has-event':''}">${i}</button>`).join('')}</div><div class="calendar-key"><i></i> Consultation scheduled</div>`)}<div>${panel(`${new Date(2026,11,day).toLocaleDateString('en-GB',{weekday:'long'})}, ${day} December`,list.length?`<div class="day-agenda">${list.map(a=>`<div class="agenda-item"><div class="agenda-time">${a.time}<small>${a.duration}</small></div><div>${person(clients.find(c=>c.id===a.clientId))}<p>${esc(a.title)} · Google Meet</p></div>${btn('Details',`appointment-id:${a.id}`,'plain','chevron')}</div>`).join('')}</div>`:`<div class="empty"><h3>No appointments on this date.</h3>${btn('Schedule consultation','schedule','primary','plus')}</div>`,'<span class="subtle-pill">Asia/Kolkata</span>')}<div class="note">Appointments are saved in this browser.</div></div></div>`}
export function settings(state){const tab=state.tab||'Privacy & security';const tabs=['Privacy & security','Google connections','Recording','AI preferences','Backup & restore'];return title('YOUR WORKSPACE, YOUR WAY','Settings','Thoughtful controls for a private practice.','')+`<div class="tabs">${tabs.map(t=>`<button data-tab="${t}" class="${t===tab?'selected':''}">${t}</button>`).join('')}</div>`+(tab==='Privacy & security'?`<div class="two-col">${panel('Workspace protection',`<div class="pad">${[['Require app unlock','Protect access when opening your workspace.',true],['Auto-lock when inactive','Lock after 5 minutes of inactivity.',true],['Require session consent','Confirm permission before each capture.',true],['Optional usage analytics','Choose whether to share usage information.',false]].map(([a,b,c])=>settingRow(a,b,c)).join('')}<div class="note">These switches demonstrate preferences. Preview data is fictional.</div></div>`)}${panel('Manage your data',`<div class="list">${[['Export client record','Download a sample approved record.','data-export'],['Retention preferences','Choose how long recordings are kept.','retention'],['Delete client records','Review a sample deletion confirmation.','delete-record']].map(([a,b,c])=>`<div class="list-row"><span class="grow"><strong>${a}</strong><small>${b}</small></span>${btn('Manage',c,'plain','chevron')}</div>`).join('')}</div>`)}</div>`:tab==='Google connections'?panel('Google services',`<div class="pad"><div class="notice">${icon('calendar')}<div><strong>Google account connection</strong><p>Preview how Forms, Calendar, and Meet work together.</p></div>${btn(state.connected?'Disconnect preview':'Connect preview','google-connect','primary')}</div>${settingRow('Google Forms','Import authorized client intake responses.',true)}${settingRow('Google Calendar','Create and manage consultations.',true)}${settingRow('Google Meet','Generate a meeting link when booking.',true)}<p class="muted">This demonstration does not connect to a Google account.</p></div>`):tab==='Recording'?panel('Capture preferences',`<div class="pad narrow">${select('Default recording mode','mode',['Audio only','Screen + audio','Transcript only','Manual notes'])}${settingRow('Require session consent','Ask for permission before each recording.',true)}${settingRow('Keep audio after transcription','Retain the source audio for later review.',false)}${select('Audio retention','retention',['Delete after 30 days','Delete after 7 days','Keep until manually deleted'])}${btn('Save preferences','save-preferences','primary')}</div>`):tab==='AI preferences'?panel('AI assistance',`<div class="pad narrow">${select('Processing mode','ai-mode',['Local AI (preview)'])}${settingRow('Review before approval','Keep generated notes as drafts until reviewed.',true)}${select('Summary style','style',['Structured consultation notes','Brief overview','Detailed narrative'])}${btn('Save preferences','save-preferences','primary')}<div class="note">No AI model runs in this preview. Responses are prewritten examples.</div></div>`):panel('Backup & restore',`<div class="pad"><div class="notice">${icon('lock')}<div><strong>A copy, when you need it.</strong><p>Explore the backup and restore flow with demonstration files.</p></div></div><div class="backup-actions">${btn('Create sample backup','backup','primary','download')}${btn('Restore workspace','restore','secondary')}</div><p class="muted">Production encryption and recovery will be part of a future functional build.</p></div>`))}
function settingRow(a,b,c){return `<label class="setting-row"><span><strong>${a}</strong><small>${b}</small></span><input type="checkbox" class="switch" ${c?'checked':''}></label>`}
