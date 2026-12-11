import {bookings,clients,consultationTypes,saveData} from './data.js';
import {dialog,field,select,esc,toast} from './ui.js';
import {paymentFields,validateSessionPayment,saveSessionPayment} from './payments.js';
export const appointments=bookings;
export const getAppointment=id=>appointments.find(a=>a.id===id);
export const meetLinkValid=url=>{try{const u=new URL(url);return u.protocol==='https:'&&u.hostname==='meet.google.com'&&/^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(u.pathname)}catch{return false}};

export function scheduleConsultation(render,clientId){
 if(clients.find(client=>client.id===clientId)?.status==='Archived'){toast('Restore this client before scheduling a new session.');return}
 const available=clients.filter(client=>client.status!=='Archived');
 if(!available.length){toast('Add or restore an active client before scheduling a session.');return}
 const selected=available.find(client=>client.id===clientId)||available[0];
 const defaultType=appointments.some(item=>item.clientId===selected.id)?'Follow-up':consultationTypes.includes(selected.consultationType)?selected.consultationType:'Initial consultation';
 dialog('Schedule consultation',`<div class="form-grid">
  ${select('Client','client',available.map(client=>({value:client.id,label:`${client.name} · ${client.id}`})),selected.id)}
  ${select('Consultation type','consultationType',consultationTypes,defaultType)}
  ${field('Date','date','date','2026-12-15','required')}
  ${field('Time','time','time','10:00','required')}
  ${select('Duration','duration',['45 minutes','60 minutes','30 minutes'])}
  ${field('Event title (optional)','title','text','','placeholder="Use consultation type"')}
 </div>${field('Google Meet link (optional)','meet','url','','placeholder="Paste a link from Google Calendar"')}
 <label class="field">Appointment notes<textarea name="notes" rows="2"></textarea></label>
 <label class="field">Agreed actions<textarea name="actions" rows="2"></textarea></label>
 <h3>Session payment</h3>${paymentFields()}
 <div class="note">Appointment and payment details are saved in this browser.</div>`,data=>{
  const appointment={
   id:'appointment-'+crypto.randomUUID(),clientId:data.get('client'),date:data.get('date'),time:data.get('time'),duration:data.get('duration'),
   consultationType:data.get('consultationType'),title:data.get('title').trim()||data.get('consultationType'),
   notes:data.get('notes')||'No notes added.',actions:data.get('actions')||'No actions added.',
   meetUrl:meetLinkValid(data.get('meet'))?data.get('meet'):''
  };
  appointments.push(appointment);saveSessionPayment(appointment,data);
  const ok=saveData();render();
  dialog('Appointment saved',`<div class="notice"><div><strong>${esc(clients.find(client=>client.id===appointment.clientId).name)}</strong><p>${esc(appointment.date)} at ${esc(appointment.time)} · ${esc(appointment.duration)}</p><p>${esc(appointment.title)}</p></div></div><p class="muted">${ok?'Find this session on its Calendar date.':'Browser storage is unavailable. Keep this page open to retain the appointment for this visit.'}</p>`,()=>{},'Done');
 },'Preview appointment',data=>{
  if(!available.some(client=>client.id===data.get('client')&&client.status!=='Archived')){toast('Choose an active client.');return false}
  return validateSessionPayment(data);
 });
 document.querySelector('[name=client]').onchange=event=>{
  const client=clients.find(item=>item.id===event.target.value);
  document.querySelector('[name=consultationType]').value=appointments.some(item=>item.clientId===client.id)?'Follow-up':consultationTypes.includes(client.consultationType)?client.consultationType:'Initial consultation';
 };
}
