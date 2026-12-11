const key='consult-workspace-v1';
export const consultationTypes=['Initial consultation','Follow-up'];
export const referralSources=['Not specified','Google search','Instagram','Facebook','YouTube','Website','Client referral','Professional referral','Friend / family','Walk-in','Other'];
let saved;try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{saved={}}
export const clients=saved.clients||[];
export const fees=saved.fees||[];
export const tasks=saved.tasks||[];
export const documents=saved.documents||[];
export const bookings=saved.appointments||[];
export const preferences=saved.preferences||{};
fees.forEach(row=>{row.id ||= crypto.randomUUID()});
export function saveData(){try{localStorage.setItem(key,JSON.stringify({clients,fees,tasks,documents,appointments:bookings,preferences}));return true}catch{return false}}
