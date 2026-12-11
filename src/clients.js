import {clients,fees,tasks,documents,saveData,consultationTypes,referralSources} from './data.js';
import {appointments} from './appointments.js';
import {icon,btn,badge,person,title,panel,metrics,field,select,money,esc,dialog,toast,download} from './ui.js';
import {sessionPaymentCard,paymentStatus} from './payments.js';
import {openFormResponsePicker} from './enrollment.js';
const empty=t=>`<div class="empty">${t}</div>`;
export function clientsPage(state){
 const filter=state.filter||'All clients';
 const list=clients.filter(c=>(filter==='All clients'||filter===c.status||(filter==='Follow-up'&&c.status!=='Archived'&&c.consultationType==='Follow-up'))&&`${c.name} ${c.id} ${c.concerns} ${c.reference||''}`.toLowerCase().includes((state.search||'').toLowerCase())).sort((a,b)=>Number(a.status==='Archived')-Number(b.status==='Archived'));
 const emptyMessage=clients.length?'No clients match your search or filter.':'No clients yet. Click Add client to begin.';
 return title('','Clients','Your client relationships, in one place.',`<a class="btn secondary" href="#intake">${icon('intake',16)} Client enrollment</a>`+btn('Add client','new-client','primary','plus'))+
  metrics([['Total clients',clients.length,'In this workspace'],['Active clients',clients.filter(c=>c.status==='Active').length,'Current clients'],['Follow-up',clients.filter(c=>c.status!=='Archived'&&(c.consultationType==='Follow-up'||c.status==='Follow-up')).length,'Follow-up consultations'],['Archived',clients.filter(c=>c.status==='Archived').length,'Previous clients']])+
  panel('Client directory',`
   <div class="search-row">
    <label class="directory-search">${icon('search',17)}<input id="client-search" aria-label="Search clients" placeholder="Search name, ID or concern" value="${esc(state.search||'')}"></label>
    <div class="directory-filters" aria-label="Client status">${['All clients','Active','Follow-up','Archived'].map(f=>`<button data-filter="${f}" aria-pressed="${f===filter}">${f}</button>`).join('')}</div>
   </div>
   <div class="table-wrap client-directory"><table><thead><tr><th>Client</th><th>Consultation</th><th>Client reference</th><th>Status</th><th></th></tr></thead><tbody>${list.map((c,index)=>`${filter==='All clients'&&c.status==='Archived'&&(index===0||list[index-1].status!=='Archived')?'<tr class="archive-divider"><th colspan="5">Archived clients</th></tr>':''}<tr><td>${person(c)}</td><td>${esc(c.consultationType||'Not recorded')}</td><td>${esc(c.reference||'Not specified')}</td><td>${badge(c.status)}</td><td><button class="btn plain" data-route="client/${c.id}" aria-label="Open ${esc(c.name)}">Open ${icon('arrow',15)}</button></td></tr>`).join('')||`<tr><td colspan="5" class="empty">${emptyMessage}</td></tr>`}</tbody></table></div>
   <div class="table-footer">${list.length} of ${clients.length} clients</div>`);
}
export function profilePage(state,id,paymentAppointmentId){const c=clients.find(c=>c.id===id);if(!c)return title('CLIENT RECORD','Client not found','Choose a client from your directory.',btn('All clients','clients-home'));const tab=state.tab||(paymentAppointmentId?'Payments':'Overview'),rows=fees.filter(f=>f.clientId===id),ap=appointments.filter(a=>a.clientId===id);let body='';
if(tab==='Overview')body=panel('Client details',`<dl class="details">${[['Email',c.email],['Phone',c.phone],['Occupation',c.job],['Consultation type',c.consultationType||'Not recorded'],['Client reference',c.reference||'Not specified'],['Enrollment channel',c.enrolledVia||'Manual entry'],['Status',c.status],['Reported concerns',c.concerns]].map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)||'Not provided'}</dd></div>`).join('')}</dl>`);
if(tab==='Intake')body=panel('Intake information',c.formAnswers?.length?`<dl class="details form-answers">${c.formAnswers.map(item=>`<div><dt>${esc(item.question)}</dt><dd>${esc(item.answer)}</dd></div>`).join('')}</dl>`:`<div class="pad"><h3>What brings you here?</h3><p>${esc(c.concerns)||'No intake answers recorded.'}</p></div>`);
if(tab==='Notes')body=panel('Consultant notes',`<div class="pad"><label class="field">Private notes<textarea id="private-notes" rows="8">${esc(c.note||'')}</textarea></label>${btn('Save notes','save-note','primary')}</div>`);
if(tab==='Payments'){
 const selected=ap.find(a=>a.id===paymentAppointmentId);
 body=metrics([['Total fees',money(rows.reduce((s,r)=>s+r.fee,0)),'Recorded fees'],['Received',money(rows.reduce((s,r)=>s+r.paid,0)),'Recorded payments'],['Outstanding',money(rows.reduce((s,r)=>s+r.fee-r.paid,0)),'Balance']])+(selected?sessionPaymentCard(selected):'')+panel('Payment history',rows.length?`<div class="table-wrap"><table><thead><tr><th>Session</th><th>Fee</th><th>Paid</th><th>Balance</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(r=>{const appointment=ap.find(a=>a.id===r.appointmentId);return `<tr class="${r.appointmentId===paymentAppointmentId?'selected-payment':''}"><td>${esc(r.session)}${appointment?`<small>${esc(appointment.date)} · ${esc(appointment.time)}</small>`:''}</td><td>${money(r.fee)}</td><td>${money(r.paid)}</td><td>${money(Math.round((r.fee-r.paid)*100)/100)}</td><td>${badge(paymentStatus(r))}</td><td>${r.paid<r.fee?btn('Record payment',`pay-id:${r.id}`,'plain'):''}${appointment?btn('Review',`session-payment:${appointment.id}`,'plain'):''}</td></tr>`}).join('')}</tbody></table></div>`:empty('No fee or payment records yet.'),btn('Add fee','add-fee','primary','plus'));
}
if(tab==='Sessions')body=panel('Appointments',ap.length?`<div class="list">${ap.map(a=>`<button class="list-row" data-route="prepare/${a.id}"><span class="grow"><strong>${esc(a.title)}</strong><small>${a.date} · ${a.time} · ${a.completedAt?'Completed':'Scheduled'}</small></span>Open →</button>`).join('')}</div>`:empty('No sessions scheduled yet.'),c.status==='Archived'?'':btn('Schedule session','schedule','primary','plus'));
if(tab==='Documents')body=panel('Documents',empty('No documents uploaded for this client.'));
if(tab==='Follow-ups')body=panel('Agreed actions',tasks.filter(t=>t[1]===c.name).map(t=>`<div class="list-row">${esc(t[0])} · ${esc(t[2])}</div>`).join('')||empty('No follow-ups yet.'),btn('Add task','new-task','secondary','plus'));
if(tab==='Consent')body=panel('Session consent',`<div class="pad"><p>No recording consent is assumed. Confirm the participant’s permission on the session preparation page for each meeting.</p></div>`);
return `<button class="text-link back" data-route="clients">← All clients</button><div class="profile-header">${person(c)}<div class="actions">${badge(c.status)}${btn('Edit profile','edit-client','secondary')}${btn(c.status==='Archived'?'Restore client':'Archive client',c.status==='Archived'?'restore-client':'archive-client','secondary')}${c.status!=='Archived'?btn('Schedule session','schedule','primary'):''}</div></div><div class="tabs">${['Overview','Intake','Sessions','Notes','Documents','Follow-ups','Consent','Payments'].map(t=>`<button data-tab="${t}" class="${t===tab?'selected':''}">${t}</button>`).join('')}</div>${body}`}
function openClientForm(client,render,draft=client||{}){
 const selectedType=draft.consultationType||'';
 const typeOptions=consultationTypes.includes(selectedType)||!selectedType?consultationTypes:[...consultationTypes,selectedType];
 const sources=draft.reference&&!referralSources.includes(draft.reference)?[...referralSources,draft.reference]:referralSources;
 const imported=draft.formAnswers?.length?`<div class="note">Form details matched for ${esc(draft.name)}. Review the fields before saving.</div><details class="question-mapping"><summary>Review form answers</summary><dl class="details form-answers">${draft.formAnswers.map(item=>`<div><dt>${esc(item.question)}</dt><dd>${esc(item.answer)}</dd></div>`).join('')}</dl></details>`:'';
 dialog(client?'Edit client profile':'Add a client',`${!client?'<div class="client-import-toolbar"><button id="import-client-from-form" type="button" class="btn secondary">'+icon('intake',16)+' Import from form</button><p class="muted">Find an existing form response by the client’s name.</p></div>':''}${imported}
  <div class="form-grid">${field('Full name','name','text',draft.name||'','required')}${field('Email','email','email',draft.email||'')}${field('Phone','phone','tel',draft.phone||'')}${field('Occupation','occupation','text',draft.job||'')}${select('Consultation type','consultationType',[{value:'',label:'Not provided'},...typeOptions.map(value=>({value,label:value}))],selectedType)}${select('Client reference','reference',[{value:'',label:'Not provided'},...sources.map(value=>({value,label:value}))],draft.reference||'')}</div><label class="field">Reported concerns<textarea name="concerns" rows="3">${esc(draft.concerns||'')}</textarea></label>`,data=>{
  const name=data.get('name').trim();
  const values={name,email:data.get('email'),phone:data.get('phone'),job:data.get('occupation'),consultationType:data.get('consultationType'),reference:data.get('reference'),concerns:data.get('concerns'),initials:name.split(/\s+/).map(part=>part[0]).slice(0,2).join('').toUpperCase()};
  if(client)Object.assign(client,values);
  else clients.push({...values,id:'CL-'+crypto.randomUUID(),status:'Active',color:'sage',enrolledVia:draft.enrolledVia||'Manual entry',...(draft.formResponse?{formResponse:draft.formResponse,formAnswers:draft.formAnswers}: {})});
  const ok=saveData();render();toast(ok?'Client saved in this browser.':'Storage is full or unavailable. Client is kept for this visit only.');
 },'Save client',data=>{
  if(!data.get('name').trim()){toast('Enter a client name.');return false}
  if(!client&&draft.formResponse&&clients.some(item=>item.formResponse===draft.formResponse)){toast('This form response has already been added to Clients.');return false}
  return true;
 });
 const modal=document.querySelector('#dialog');
 modal.oncancel=null;
 const importButton=modal.querySelector('#import-client-from-form');
 if(importButton)importButton.onclick=()=>{
  const values=Object.fromEntries(new FormData(modal.querySelector('form')));
  const current={...draft,...values,job:values.occupation};
  modal.close();
  openFormResponsePicker(response=>{
   const baseline={...current};
   for(const [key,value] of Object.entries(draft.importedValues||{})){
    if(baseline[key]===value)baseline[key]='';
   }
   const importedValues=Object.fromEntries(['name','email','phone','job','consultationType','reference','concerns'].filter(key=>response[key]).map(key=>[key,response[key]]));
   const available=Object.fromEntries(Object.entries(response).filter(([,value])=>value!==''));
   openClientForm(client,render,{...baseline,...available,importedValues});
  },()=>openClientForm(client,render,current));
 };
}
export function clientAction(action,state,render,id){const c=clients.find(c=>c.id===id);if(action==='new-client'||action==='edit-client'){
 if(action==='edit-client'&&!c)return true;
 openClientForm(action==='edit-client'?c:null,render);return true;
}
if((action==='archive-client'||action==='restore-client')&&c){
 if(action==='archive-client'){c.archivedStatus=c.status;c.status='Archived'}else{c.status=c.archivedStatus||'Active';delete c.archivedStatus}
 const ok=saveData();render();toast(ok?(c.status==='Archived'?'Client archived. Their records remain available.':'Client restored.'):'Could not save to browser storage. Keep this page open.');return true;
}
if(action==='save-note'&&c){c.note=document.querySelector('#private-notes').value;toast(saveData()?'Notes saved.':'Could not save notes to browser storage.');return true}
if(action==='add-fee'&&c){dialog('Add fee',`${field('Session or description','session','text','','required')}${field('Fee (₹)','fee','number','','required min="0.01" step="0.01"')}`,d=>{fees.push({id:crypto.randomUUID(),clientId:id,session:d.get('session'),fee:+d.get('fee'),paid:0,method:''});saveData();render()},'Add fee');return true}
if(action.startsWith('export-')){download('client-records.json',JSON.stringify(action==='export-clients'?clients:fees,null,2),'application/json');return true}return false}
