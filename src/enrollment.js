import {clients,preferences,consultationTypes,saveData} from './data.js';
import {title,panel,btn,field,select,dialog,toast,esc} from './ui.js';

const importFields=[
 ['name','Full name',['fullname','name','clientname','yourname','yourfullname','whatisyourname']],
 ['email','Email',['email','emailaddress']],
 ['phone','Phone',['phone','phonenumber','mobilenumber','mobile','contactnumber']],
 ['job','Occupation',['occupation','job']],
 ['concerns','Reported concerns',['reportedconcerns','concerns','whatbringsyouhere']],
 ['consultationType','Consultation type',['consultationtype','sessiontype']],
 ['reference','Client reference',['clientreference','referralsource','howdidyouhearaboutus','source']]
];
let responseSource;
function loadResponses(headers,rows){
 const mapping=Object.fromEntries(importFields.map(([key,,aliases])=>{
  const index=headers.findIndex(header=>aliases.includes(header.toLowerCase().replace(/[^a-z]/g,'')));
  return [key,index<0?'':String(index)];
 }));
 responseSource={csvHeaders:headers,csvRows:rows,mapping};
 return responseSource;
}
const responseKey=(source,row)=>JSON.stringify({headers:source.csvHeaders,row});
const responseAnswers=(source,row)=>source.csvHeaders.map((question,index)=>({question,answer:row[index].trim()})).filter(item=>item.answer);
export function validFormUrl(value){
 try{
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password)return '';
  if(url.hostname==='forms.gle'&&url.pathname.length>1)return url.href;
  if(url.hostname==='docs.google.com'&&/^\/forms\/d\/(e\/)?[\w-]+\/viewform\/?$/.test(url.pathname))return url.href;
 }catch{}
 return '';
}
export function parseCSV(text){
 text=text.replace(/^\uFEFF/,'');
 const rows=[];let row=[],value='',quoted=false;
 for(let index=0;index<text.length;index++){
  const character=text[index];
  if(character==='"'){
   if(quoted&&text[index+1]==='"'){value+='"';index++}
   else if(quoted||value==='')quoted=!quoted;
   else throw new Error('Invalid CSV quoting. Download a fresh responses CSV from Google Forms.');
  }else if(character===','&&!quoted){row.push(value);value=''}
  else if((character==='\n'||character==='\r')&&!quoted){
   if(character==='\r'&&text[index+1]==='\n')index++;
   row.push(value);if(row.some(cell=>cell.trim()))rows.push(row);row=[];value='';
  }else value+=character;
 }
 if(quoted)throw new Error('A quoted CSV field is incomplete. Download a fresh responses CSV.');
 row.push(value);if(row.some(cell=>cell.trim()))rows.push(row);
 if(rows.length<2)throw new Error('The CSV needs a header row and at least one response.');
 rows[0][0]=rows[0][0].replace(/^\uFEFF/,'');
 if(rows.slice(1).some(values=>values.length!==rows[0].length))throw new Error('The CSV rows have different numbers of columns. Check the response export.');
 return rows;
}
function importedClient(state,row){
 const record=Object.fromEntries(importFields.map(([key])=>[key,state.mapping[key]===''?'':(row[Number(state.mapping[key])]||'').trim()]));
 record.consultationType=consultationTypes.find(type=>type.toLowerCase()===record.consultationType.toLowerCase())||record.consultationType;
 return record;
}
export function enrollmentPage(state){
 const url=validFormUrl(preferences.googleFormUrl);
 let formBody=`<div class="pad"><p>Save your published Google Form link to share client enrollment from this workspace.</p>${btn('Set up Google Form','configure-form','primary')}</div>`;
 if(url){
  const embed=new URL(url);embed.searchParams.set('embedded','true');
  formBody=`<div class="pad"><div class="actions"><a class="btn primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open enrollment form</a>${btn('Copy form link','copy-form-link','secondary')}${btn('Change form','configure-form','plain')}</div></div>${new URL(url).hostname==='docs.google.com'?`<iframe class="enrollment-frame" title="Client enrollment Google Form" src="${esc(embed.href)}" loading="lazy" referrerpolicy="no-referrer"></iframe>`:'<p class="pad muted">Open the form using its Google short link. Save the full published link to display it here.</p>'}`;
 }
 let importBody=`<div class="pad"><p>In Google Forms, open Responses, then download the responses CSV. Choose that file here, match the columns, and review the clients before importing.</p><p class="muted">New submissions appear in Google Forms. Import their CSV here to add them to this browser’s client directory.</p><label class="field import-file">Responses CSV<input id="enrollment-csv" type="file" accept=".csv,text/csv"></label></div>`;
 if(state.csvRows){
  const records=state.csvRows.map(row=>importedClient(state,row));
  importBody+=`<div class="pad"><h3>Match response columns</h3><div class="form-grid">${importFields.map(([key,label])=>select(label,`map-${key}`,[{value:'',label:key==='name'?'Choose the name column':'Skip this field'},...state.csvHeaders.map((header,index)=>({value:String(index),label:header}))],state.mapping[key])).join('')}</div><p>${records.filter(record=>record.name).length} named responses ready for review. Rows without a name will be skipped.</p></div>
   <div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Consultation</th><th>Client reference</th></tr></thead><tbody>${records.slice(0,5).map(record=>`<tr><td>${esc(record.name)||'Missing name'}</td><td>${esc(record.email)||'—'}</td><td>${esc(record.consultationType)}</td><td>${esc(record.reference)}</td></tr>`).join('')}</tbody></table></div><div class="pad import-confirm">${btn('Import clients','confirm-enrollment','primary')}</div>`;
 }
 return title('','Client enrollment','Enroll clients through Google Forms or add them directly.',btn('Add client','new-client','secondary','plus'))+panel('Google Form',formBody)+panel('Import form responses',importBody);
}
export function bindEnrollment(state,render){
 const input=document.querySelector('#enrollment-csv');if(!input)return;
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return;
  try{
   const [headers,...rows]=parseCSV(await file.text());
   Object.assign(state,loadResponses(headers,rows));render();
  }catch(error){toast(error.message);input.value=''}
 };
 document.querySelectorAll('[name^="map-"]').forEach(input=>input.onchange=()=>{state.mapping[input.name.slice(4)]=input.value;render()});
}
export function enrollmentAction(action,state,render){
 if(action==='configure-form'){
  dialog('Google Form enrollment',`${field('Published Google Form link','formUrl','url',preferences.googleFormUrl||'','required placeholder="https://docs.google.com/forms/d/e/…/viewform"')}<p class="muted">Paste the published responder link from Google Forms or a forms.gle short link. Clients submit their details in that form.</p>`,data=>{
   preferences.googleFormUrl=validFormUrl(data.get('formUrl').trim());const ok=saveData();render();toast(ok?'Enrollment form saved.':'Could not save the form link to browser storage.');
  },'Save form link',data=>{if(validFormUrl(data.get('formUrl').trim()))return true;toast('Use a published Google Forms responder link or forms.gle link.');return false});return true;
 }
 if(action==='copy-form-link'){
  navigator.clipboard.writeText(validFormUrl(preferences.googleFormUrl)).then(()=>toast('Enrollment form link copied.')).catch(()=>toast('Open the form and copy its address from your browser.'));return true;
 }
 if(action==='confirm-enrollment'){
  if(!state.csvRows||state.mapping.name===''){toast('Choose the Full name column before importing.');return true}
  let count=0,duplicates=0,missing=0;
  for(const row of state.csvRows){
   const record=importedClient(state,row);
   if(!record.name){missing++;continue}
   const key=responseKey(state,row);
   if(clients.some(client=>client.formResponse===key)){duplicates++;continue}
   clients.push({...record,id:'CL-'+crypto.randomUUID(),initials:record.name.split(/\s+/).map(part=>part[0]).slice(0,2).join('').toUpperCase(),status:'Active',color:'sage',enrolledVia:'Google Form',formResponse:key,formAnswers:responseAnswers(state,row)});count++;
  }
  const ok=saveData();
  if(ok){delete state.csvRows;delete state.csvHeaders;delete state.mapping}
  render();toast(ok?`${count} clients imported. ${duplicates} repeated responses and ${missing} unnamed rows skipped.`:'Import is available for this visit. Browser storage could not save it.');return true;
 }
 return false;
}

export function openFormResponsePicker(onSelect,onCancel){
 let search='';
 function showPicker(){
  const source=responseSource;
  const body=`<p>Choose a client’s response by name. Review the matched details in Add client before saving.</p>
   <label class="field">Responses CSV<input id="client-response-csv" type="file" accept=".csv,text/csv"></label>
   ${source?`<details class="question-mapping" ${source.mapping.name===''?'open':''}><summary>Match form questions</summary><p class="muted">Choose the form question for each client field. Leave fields without a matching question empty.</p><div class="form-grid">${importFields.map(([key,label])=>select(label,`response-map-${key}`,[{value:'',label:key==='name'?'Choose the name question':'No matching question'},...source.csvHeaders.map((question,index)=>({value:String(index),label:question}))],source.mapping[key])).join('')}</div></details>
   <label class="field">Find response by name<input id="response-name-search" type="search" value="${esc(search)}" placeholder="Enter the client’s name" autocomplete="off"></label><div id="response-results" class="response-results" aria-live="polite"></div>`:'<div class="note">Load the responses CSV downloaded from your Google Form. Questions are matched to the client fields, and you can adjust the matches.</div>'}`;
  dialog('Import from form',body,onCancel,'Back to Add client');
  const modal=document.querySelector('#dialog');
  modal.querySelector('.dialog-foot [data-close]').remove();
  const back=modal.querySelector('.dialog-foot [type=submit]');
  back.type='button';back.onclick=()=>{modal.close();onCancel()};
  modal.querySelector('form').onsubmit=event=>event.preventDefault();
  modal.querySelectorAll('[data-close]').forEach(button=>button.onclick=()=>{modal.close();onCancel()});
  modal.oncancel=event=>{event.preventDefault();modal.close();onCancel()};
  modal.querySelector('#client-response-csv').onchange=async event=>{
   const file=event.target.files[0];if(!file)return;
   try{
    const text=await file.text();
    if(event.target!==document.querySelector('#client-response-csv'))return;
    const [headers,...rows]=parseCSV(text);loadResponses(headers,rows);search='';showPicker();
   }
   catch(error){toast(error.message);event.target.value=''}
  };
  modal.querySelectorAll('[name^="response-map-"]').forEach(input=>input.onchange=()=>{
   source.mapping[input.name.slice('response-map-'.length)]=input.value;showPicker();
  });
  const input=modal.querySelector('#response-name-search');
  if(input){input.oninput=()=>{search=input.value;showResults()};showResults();input.focus()}
 }
 function showResults(){
  const source=responseSource;
  const container=document.querySelector('#response-results');
  if(source.mapping.name===''){container.innerHTML='<p class="note">Match the Full name field to the form’s name question to find responses.</p>';return}
  const query=search.trim().toLocaleLowerCase();
  const matches=source.csvRows.map((row,index)=>({row,index,record:importedClient(source,row)})).filter(({record})=>record.name&&record.name.toLocaleLowerCase().includes(query));
  container.innerHTML=matches.map(({row,index,record})=>{
   const existing=clients.find(client=>client.formResponse===responseKey(source,row));
   const timestamp=source.csvHeaders.findIndex(question=>question.trim().toLowerCase()==='timestamp');
   return `<div class="response-result"><div><strong>${esc(record.name)}</strong><small>${[record.email,record.phone,timestamp<0?'':row[timestamp],`Response ${index+1}`].filter(Boolean).map(esc).join(' · ')}</small></div><button type="button" class="btn secondary" data-response-index="${index}" ${existing?'disabled':''} aria-label="${existing?'Already imported':'Import'} ${esc(record.name)} response ${index+1}">${existing?'Already imported':'Use response'}</button></div>`;
  }).join('')||'<p class="note">No responses match this name. Check the spelling or load an updated responses CSV.</p>';
  container.querySelectorAll('[data-response-index]').forEach(button=>button.onclick=()=>{
   const row=source.csvRows[Number(button.dataset.responseIndex)];
   const record=importedClient(source,row);
   document.querySelector('#dialog').close();
   onSelect({...record,enrolledVia:'Google Form',formResponse:responseKey(source,row),formAnswers:responseAnswers(source,row)});
  });
 }
 showPicker();
}
