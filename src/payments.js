import {clients,fees,bookings,saveData} from './data.js';
import {field,select,dialog,toast,panel,btn,money,esc,badge} from './ui.js';

export const sessionFee=appointment=>fees.find(row=>row.appointmentId===appointment.id);
const round=value=>Math.round((Number(value)+Number.EPSILON)*100)/100;
export function paymentStatus(row){
 if(!row)return 'Fee not set';
 if(row.fee===0)return 'No charge';
 if(row.paid>=row.fee)return 'Paid';
 return row.paid>0?'Part-paid':'Outstanding';
}
export function paymentFields(row){
 return `<div class="form-grid">
  ${field('Session fee (₹)','sessionFee','number',row?.fee??'','min="0" step="0.01"')}
  ${select('Payment status','paymentStatus',['Unpaid','Paid','Part-paid'],row?.paid>0?(row.paid>=row.fee?'Paid':'Part-paid'):'Unpaid')}
  ${field('Amount already paid (₹)','amountPaid','number',row?.paid||0,'min="0" step="0.01"')}
  ${select('Payment method','paymentMethod',['UPI','Bank transfer','Cash','Card'],row?.method||'UPI')}
 </div><p class="muted">Paid records the full session fee. For Part-paid, enter the amount received. A zero fee means no charge. You can leave the fee blank and set it later.</p>`;
}
export function validateSessionPayment(data){
 const feeText=data.get('sessionFee');
 const fee=Number(feeText),paid=Number(data.get('amountPaid'));
 if(feeText===''&&data.get('paymentStatus')==='Unpaid'&&paid===0)return true;
 if(feeText===''||!Number.isFinite(fee)||fee<0||!Number.isFinite(paid)||paid<0){
  toast('Enter a valid session fee and amount received.');return false;
 }
 if(data.get('paymentStatus')==='Part-paid'&&(paid<=0||paid>=fee)){
  toast('A part-payment must be greater than zero and below the session fee.');return false;
 }
 return true;
}
export function saveSessionPayment(appointment,data){
 if(data.get('sessionFee')==='')return;
 let row=sessionFee(appointment);
 const existingId=data.get('existingFee');
 if(!row&&existingId)row=fees.find(item=>item.id===existingId&&item.clientId===appointment.clientId&&!item.appointmentId);
 if(!row){row={id:crypto.randomUUID(),clientId:appointment.clientId};fees.push(row)}
 const fee=round(data.get('sessionFee'));
 const status=data.get('paymentStatus');
 Object.assign(row,{
  appointmentId:appointment.id,session:appointment.title,fee,
  paid:status==='Paid'?fee:status==='Part-paid'?round(data.get('amountPaid')):0,
  method:status==='Unpaid'?'':data.get('paymentMethod')
 });
}
export function sessionPaymentCard(appointment){
 const row=sessionFee(appointment);
 return panel('Session payment',`<div class="pad"><div class="payment-summary">
  <div><small>Session fee</small><strong>${row?money(row.fee):'Not set'}</strong></div>
  <div><small>Received</small><strong>${money(row?.paid||0)}</strong></div>
  <div><small>Outstanding</small><strong>${row?money(round(row.fee-row.paid)):'—'}</strong></div>
  ${badge(paymentStatus(row))}</div><p class="muted">${esc(appointment.date)} · ${esc(appointment.time)} · ${esc(appointment.title)}</p>
  <div class="actions payment-actions">${btn('Edit session payment',`session-payment:${appointment.id}`,'secondary')}${row&&row.paid<row.fee?btn('Record payment',`pay-id:${row.id}`,'primary'):''}</div></div>`);
}
export function paymentAction(action,render){
 if(action.startsWith('session-payment:')){
  const appointment=bookings.find(item=>item.id===action.slice('session-payment:'.length));
  if(!appointment)return true;
  const row=sessionFee(appointment);
  const unlinked=fees.filter(item=>item.clientId===appointment.clientId&&!item.appointmentId);
  const linkField=!row&&unlinked.length?select('Use an existing fee record','existingFee',[{value:'',label:'Create a new session fee'},...unlinked.map(item=>({value:item.id,label:`${item.session} · ${money(item.fee)}`}))]):'';
  dialog('Session payment',`<p>${esc(clients.find(c=>c.id===appointment.clientId)?.name)} · ${esc(appointment.date)} · ${esc(appointment.title)}</p>${linkField}<div id="session-payment-fields">${paymentFields(row)}</div>`,data=>{
   saveSessionPayment(appointment,data);const ok=saveData();render();toast(ok?'Session payment saved.':'Could not save to browser storage. Keep this page open.');
  },'Save session payment',data=>{
   if(row&&data.get('sessionFee')===''){toast('Enter the session fee to update this record.');return false}
   const existingId=data.get('existingFee');
   if(existingId&&!fees.some(item=>item.id===existingId&&item.clientId===appointment.clientId&&!item.appointmentId)){
    toast('This fee is already linked. Close this dialog and review the session again.');return false;
   }
   return validateSessionPayment(data);
  });
  const existing=document.querySelector('[name=existingFee]');
  if(existing)existing.onchange=()=>{
   document.querySelector('#session-payment-fields').innerHTML=paymentFields(fees.find(item=>item.id===existing.value));
  };
  return true;
 }
 if(action.startsWith('pay-id:')||action.startsWith('pay:')){
  const row=action.startsWith('pay-id:')?fees.find(item=>item.id===action.slice(7)):fees[Number(action.slice(4))];
  if(!row)return true;
  dialog('Record payment',`${field('Amount received (₹)','amount','number',round(row.fee-row.paid),`required min="0.01" step="0.01" max="${round(row.fee-row.paid)}"`)}${select('Payment method','method',['UPI','Bank transfer','Cash','Card'])}`,data=>{
   row.paid=round(row.paid+Number(data.get('amount')));row.method=data.get('method');
   const ok=saveData();render();toast(ok?'Payment saved.':'Could not save to browser storage. Keep this page open.');
  },'Record payment',data=>{
   const amount=round(data.get('amount'));
   if(!Number.isFinite(amount)||amount<=0||amount>round(row.fee-row.paid)){toast('Enter an amount within the outstanding balance.');return false}
   return true;
  });
  return true;
 }
 return false;
}
