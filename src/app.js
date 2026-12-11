import {appointments,getAppointment,meetLinkValid,scheduleConsultation} from './appointments.js';
import {preparePage,bindRecording,stopCapture} from './recording.js';
import './style.css';
import {clients,tasks,fees,documents,preferences,saveData} from './data.js';
import {icon,btn,title,field,select,dialog,toast,esc,download,money} from './ui.js';
import {clientsPage,profilePage,clientAction} from './clients.js';
import {paymentAction,sessionFee,paymentStatus} from './payments.js';
import {enrollmentPage,enrollmentAction,bindEnrollment} from './enrollment.js';
import {dashboard,reports,calendar,sessions,session,documentsPage,followups,settings} from './pages.js';
const nav=[['dashboard','Dashboard'],['clients','Clients'],['calendar','Calendar'],['sessions','Sessions'],['documents','Documents'],['followups','Follow-ups'],['reports','Reports']];
function readRoute(){const value=location.hash.slice(1)||'dashboard';if(value==='ai'){history.replaceState(null,'','#clients');return 'clients'}return value}
let route=readRoute(),state={};
function go(r){if(route===r){state={};render()}else location.hash=r}
window.addEventListener('hashchange',()=>{stopCapture();route=readRoute();state={};render();window.scrollTo(0,0)});
function render(){
 const section=route.split('/')[0];
 const active=['client','intake'].includes(section)?'clients':['session','prepare'].includes(section)?'sessions':section;
 const page=section==='prepare'?preparePage(route.split('/')[1]):section==='client'?profilePage(state,route.split('/')[1],route.split('/')[3]):({dashboard,clients:clientsPage,reports,calendar,intake:enrollmentPage,sessions,session,documents:documentsPage,followups,settings}[section]||dashboard)(state);
 document.querySelector('#app').innerHTML=`
  <button class="skip-link" type="button">Skip to content</button>
  <aside class="sidebar">
   <a class="brand" href="#dashboard" aria-label="Mindset Transformation home"><span class="brand-symbol" aria-hidden="true">S<span>·</span></span></a>
   <nav aria-label="Main navigation">${nav.map(([r,t])=>`<a href="#${r}" aria-label="${t}" class="${active===r?'active':''}" ${active===r?'aria-current="page"':''}>${icon(r,23)}<span class="nav-tooltip">${t}</span>${r==='followups'&&tasks.length?`<b>${tasks.length}</b>`:''}</a>`).join('')}</nav>
   <div class="sidebar-bottom"><button class="rail-help" data-action="help" aria-label="Workspace information">${icon('lock',22)}<span class="nav-tooltip">Workspace information</span></button><a class="settings-link ${active==='settings'?'active':''}" href="#settings" aria-label="Settings">${icon('settings',23)}<span class="nav-tooltip">Settings</span></a></div>
  </aside>
  <div class="main">
   <header class="topbar">
    <a class="wordmark" href="#dashboard"><strong>MINDSET TRANSFORMATION</strong><span>By Shanti Anand</span></a>
    <form class="global-search" id="workspace-search" role="search">${icon('search',19)}<input type="search" aria-label="Search your clients" name="query" placeholder="Search your clients" autocomplete="off"><button type="submit" aria-label="Search">${icon('arrow',17)}</button></form>
    <div class="top-actions"><a class="icon-btn" href="#calendar" aria-label="Open calendar">${icon('calendar',20)}</a><button class="icon-btn notification" data-action="notifications" aria-label="Notifications">${icon('bell',20)}${tasks.length?'<i></i>':''}</button><a href="#settings" class="user-menu" aria-label="Profile and settings"><span class="avatar sage">ME</span><span><strong>My workspace</strong><small>Independent consultant</small></span>${icon('down',16)}</a></div>
   </header>
   <main id="content" tabindex="-1">${page}<footer class="app-footer"><span>Consult CRM</span><span>${icon('lock',12)} Saved in this browser</span></footer></main>
  </div>`;
 bind();
 bindEnrollment(state,render);
 document.querySelector('.skip-link').onclick=()=>document.querySelector('#content').focus();
 document.querySelector('#workspace-search').onsubmit=e=>{
  e.preventDefault();
  const search=new FormData(e.target).get('query').trim();
  stopCapture();
  history.pushState(null,'','#clients');
  route='clients';state={search};render();
  document.querySelector('#client-search')?.focus();
 };
}
function bind(){bindRecording(render);document.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>{state.period=b.dataset.period;render();document.querySelector(`[data-period="${state.period}"]`).focus()});document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>go(b.dataset.route));document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action));document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{state.tab=b.dataset.tab;render()});document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{state.filter=b.dataset.filter;render()});document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{state.day=+b.dataset.day;render()});document.querySelectorAll('[data-task]').forEach(b=>b.onchange=()=>{state.completed=state.completed||[];const id=+b.dataset.task;state.completed=b.checked?[...state.completed,id]:state.completed.filter(i=>i!==id);render()});
for(const [id,key] of [['client-search','search'],['document-search','search']]){const e=document.getElementById(id);if(e)e.oninput=()=>{const pos=e.selectionStart;state[key]=e.value;render();const n=document.getElementById(id);n.focus();n.setSelectionRange(pos,pos)}}
const paymentFilter=document.getElementById('payment-filter');if(paymentFilter)paymentFilter.onchange=()=>{state.paymentFilter=paymentFilter.value;render()};const period=document.getElementById('report-period');if(period)period.onchange=()=>{document.querySelector('.report-range .subtle-pill').innerHTML=icon('calendar',16)+' '+esc(period.value);toast('Selected period preview. Figures remain illustrative.')};
const intakeForm=document.getElementById('intake-search');if(intakeForm)intakeForm.onsubmit=e=>{e.preventDefault();state.matched=true;render()};const create=document.getElementById('intake-create');if(create)create.onsubmit=e=>{e.preventDefault();toast('Client profile preview created. Sample directory remains independent.')};const ts=document.getElementById('transcript-search');if(ts)ts.oninput=()=>{document.querySelectorAll('.transcript-line').forEach(l=>l.hidden=!l.textContent.toLowerCase().includes(ts.value.toLowerCase()))};}
function action(a){if(paymentAction(a,render)||enrollmentAction(a,state,render)||clientAction(a,state,render,route.split('/')[1]))return;
if(a.startsWith('finish-session:')){
 const appointment=getAppointment(a.slice('finish-session:'.length));
 if(!appointment)return;
 stopCapture();appointment.completedAt=new Date().toISOString();const ok=saveData();render();reviewSessionPayment(appointment.id);if(!ok)toast('Could not save session completion to browser storage. Keep this page open.');return;
}
if(a.startsWith('review-session-payment:')){reviewSessionPayment(a.slice('review-session-payment:'.length));return}
if(a.startsWith('profile:'))return go('client/'+a.split(':')[1]);if(a==='clients-home')return go('clients');if(a==='sessions-home')return go('sessions');if(a==='go-reports')return go('reports');if(a==='go-session')return go('session');
if(a==='schedule'){scheduleConsultation(render,route.split('/')[1]);return}
if(a==='new-task'){if(!clients.length){toast('Add a client before creating a follow-up.');return}dialog('Add follow-up task',`${field('Task','task','text','','required')}${select('Client','client',clients.map(c=>c.name))}<div class="form-grid">${field('Due date','due','date','2026-12-15','required')}${select('Priority','priority',['Normal','High'])}</div>`,d=>{tasks.push([d.get('task'),d.get('client'),d.get('due'),d.get('priority')]);saveData();render();toast('Task saved.');},'Add task');return}
if(a==='import-response'){state.imported=true;render();toast('Sample response imported for review.');return}
if(a==='approve-summary'){state.approved=true;render();toast('Sample session notes approved.');return}
if(a.startsWith('copy-')){let value=a==='copy-transcript'?document.querySelector('.transcript')?.innerText:a==='copy-summary'?document.querySelector('#summary-text')?.innerText:'';navigator.clipboard.writeText(value||'Sample consultation record').then(()=>toast('Copied to clipboard.')).catch(()=>toast('Copy unavailable in this browser. Select the text to copy it.'));return}
if(a==='upload'||a==='import-file'||a==='restore'){dialog(a==='restore'?'Restore workspace preview':a==='import-file'?'Import client data':'Upload document',`${field(a==='restore'?'Select a sample backup':'Choose a file','file','file','','required')}<p class="muted">The preview reads the file name only. Its contents are not uploaded or processed.</p>`,d=>{const file=d.get('file');if(route==='documents'){state.docs=[...(state.docs||[]),[file.name,'','Resource','','FILE']];render()}toast(a==='restore'?'Restore flow reviewed. Sample workspace retained.':'File selected for this screen’s preview.')},a==='restore'?'Preview restore':'Add to preview');return}
if(a==='capture'){if(!appointments.length){toast('Schedule a session first.');return}go('prepare/'+appointments[0].id);return}
if(a.startsWith('join:')){go('prepare/'+appointments[+a.split(':')[1]].id);return}
if(a.startsWith('appointment-id:')){const ap=getAppointment(a.split(':')[1]);if(!ap){toast('Appointment not found.');return}const c=clients.find(c=>c.id===ap.clientId);dialog('Appointment details',`<div class="notice"><div><strong>${esc(c.name)}</strong><p>${ap.date} · ${ap.time} · ${ap.duration}</p><p>${esc(ap.title)}</p></div></div><h3>Review notes</h3><p>${esc(ap.notes)}</p><h3>Agreed actions</h3><p>${esc(ap.actions)}</p><label class="field">Google Meet link<input readonly value="${esc(ap.meetUrl)}" placeholder="No live link saved for this sample appointment"></label><p class="muted">Join Meet opens this client’s session preparation page. Confirm consent there before opening the meeting.</p>`,()=>go('prepare/'+ap.id),'Join Meet');return}
if(a==='google-connect'){state.connected=!state.connected;render();toast(state.connected?'Google connection simulated.':'Sample connection removed.');return}
if(a==='delete-record'){dialog('Review record deletion',`<p>In the full product, deleting a client removes their local records. Copies in Google services and prior exports require separate removal.</p>${field('Type DELETE to confirm the sample action','confirmation','text','','required pattern="DELETE"')}`,()=>toast('Deletion confirmation reviewed. Fictional records are retained.'),'Confirm preview');return}
if(a==='retention'){dialog('Recording retention',select('Keep recordings for','retention',['30 days','7 days','Until manually deleted']),()=>toast('Sample retention preference updated.'));return}
if(a==='report-export'||a==='data-export'||a==='backup'){download('consult-records.json',JSON.stringify({clients,appointments,fees,tasks,documents,preferences},null,2),'application/json');toast('Records exported.');return}
if(a==='save-preferences'||a==='consent-record'){toast('Preference updated for this preview screen.');return}
if(a==='save-note'){toast('Sample notes reviewed.');return}
if(a==='month-prev'||a==='month-next'){toast('Calendar preview covers December 2026. Select a date to explore.');return}
if(a==='notifications'){dialog('Your attention list',`<p>${tasks.length} follow-ups recorded.</p>`,()=>{},'Done');return}
if(a==='help'){dialog('Your workspace','<p>Add your first client from Clients. Records save in this browser on this computer. Browser storage is not an encrypted clinical records system; use test data while evaluating the app. Audio downloads remain separate from the client records.</p>',()=>{},'Got it');return}
}
function reviewSessionPayment(id){
 const appointment=getAppointment(id);if(!appointment)return;
 const row=sessionFee(appointment),client=clients.find(item=>item.id===appointment.clientId);
 dialog('Review session payment',`<p><strong>${esc(client?.name)}</strong><br>${esc(appointment.date)} · ${esc(appointment.time)} · ${esc(appointment.title)}</p><div class="payment-review"><p>Payment status <strong>${esc(paymentStatus(row))}</strong></p><p>Session fee <strong>${row?money(row.fee):'Not set'}</strong></p><p>Outstanding <strong>${row?money(Math.round((row.fee-row.paid)*100)/100):'Fee not set'}</strong></p></div><p class="muted">Review this session in the client’s Payments tab.</p>`,()=>go(`client/${appointment.clientId}/payments/${appointment.id}`),'Review client payments');
}
window.addEventListener('session-recording-stopped',event=>reviewSessionPayment(event.detail.appointmentId));
render();
