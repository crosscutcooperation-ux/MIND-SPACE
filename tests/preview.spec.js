import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{await page.route('https://fonts.googleapis.com/**',r=>r.abort())});
test('dashboard periods and client search use saved records at desktop and mobile sizes',async({page})=>{
 await page.clock.install({time:new Date('2026-12-11T12:00:00')});
 await page.addInitScript(()=>localStorage.setItem('consult-workspace-v1',JSON.stringify({
  clients:[
   {id:'CL-1',name:'Test Client One',initials:'TC',color:'sage',status:'Active',concerns:'Sleep'},
   {id:'CL-2',name:'Test Client Two',initials:'TC',color:'sand',status:'Follow-up',concerns:'Focus'}
  ],
  appointments:['07','11','15'].map(day=>({id:'appointment-'+day,clientId:'CL-1',date:'2026-12-'+day,time:'10:00',duration:'45 minutes',title:'Follow-up'})),
  fees:[{clientId:'CL-1',fee:1000,paid:500}],tasks:[]
 })));
 await page.goto('http://127.0.0.1:5173/');
 await expect(page.getByRole('heading',{name:'Dashboard',exact:true})).toBeVisible();
 await expect(page.locator('.activity-summary strong')).toHaveText('2');
 await page.getByRole('button',{name:'Month',exact:true}).click();
 await expect(page.locator('.activity-summary strong')).toHaveText('3');
 await expect(page.locator('.plot-column')).toHaveCount(5);
 await page.getByRole('button',{name:'Year',exact:true}).click();
 await expect(page.locator('.activity-summary strong')).toHaveText('3');
 await expect(page.locator('.plot-column')).toHaveCount(12);
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('searchbox',{name:'Search your clients'}).fill('Sleep');
 await page.getByRole('button',{name:'Search',exact:true}).click();
 await expect(page.getByRole('button',{name:'Open Test Client One'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Open Test Client Two'})).toHaveCount(0);
 await page.getByRole('button',{name:'Archived',exact:true}).click();
 await expect(page.getByText('No clients match your search or filter.')).toBeVisible();
});
test('fresh workspace saves own client, notes, fees and appointments across refresh',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:5173/#clients');
 await expect(page.getByText('No clients yet. Click Add client to begin.')).toBeVisible();
 for(const route of ['dashboard','reports','sessions','followups','documents','intake']){
  await page.goto('http://127.0.0.1:5173/#'+route);
  await expect(page.locator('main')).not.toContainText('Aanya');
 }
 await page.goto('http://127.0.0.1:5173/#clients');
 await page.getByRole('button',{name:'Add client',exact:true}).click();
 await page.getByLabel('Full name').fill('My Test Client');
 await page.getByLabel('Reported concerns').fill('My own intake details');
 await page.getByRole('button',{name:'Save client',exact:true}).click();
 await page.reload();
 await page.getByRole('button',{name:'Open My Test Client'}).click();
 await page.getByRole('button',{name:'Notes',exact:true}).click();
 await page.getByLabel('Private notes').fill('My first note');
 await page.getByRole('button',{name:'Save notes'}).click();
 await page.reload();await page.getByRole('button',{name:'Notes',exact:true}).click();
 await expect(page.getByLabel('Private notes')).toHaveValue('My first note');
 await page.getByRole('button',{name:'Payments',exact:true}).click();
 await expect(page.getByText('No fee or payment records yet.')).toBeVisible();
 await page.getByRole('button',{name:'Add fee',exact:true}).click();
 await page.getByLabel('Session or description').fill('First consultation');
 await page.getByLabel('Fee (₹)').fill('1000');
 await page.getByRole('button',{name:'Add fee',exact:true}).last().click();
 await page.getByRole('button',{name:'Record payment'}).click();
 await page.getByLabel('Amount received').fill('500');
 await page.getByRole('button',{name:'Record payment'}).last().click();
 await page.getByRole('button',{name:'Schedule session',exact:true}).click();
 await page.getByRole('button',{name:'Preview appointment'}).click();
 await page.getByRole('button',{name:'Done',exact:true}).click();
 await page.goto('http://127.0.0.1:5173/#calendar');await page.reload();
 await page.getByRole('button',{name:'15',exact:true}).click();
 await page.getByRole('button',{name:'Details',exact:true}).click();
 await expect(page.getByRole('dialog')).toContainText('My Test Client');
 await page.getByRole('button',{name:'Join Meet',exact:true}).click();
 await expect(page.locator('h1')).toContainText('My Test Client');
 expect(errors).toEqual([]);
});
