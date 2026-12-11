import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{await page.route('https://fonts.googleapis.com/**',r=>r.abort())});
test.beforeEach(async({page})=>{await page.addInitScript(()=>{if(!localStorage.getItem('consult-workspace-v1'))localStorage.setItem('consult-workspace-v1',JSON.stringify({clients:[{id:'test-arjun',name:'Arjun Rao',initials:'AR',color:'sage',status:'Active',concerns:''},{id:'test-aanya',name:'Aanya Shah',initials:'AS',color:'sage',status:'Active',concerns:''}],appointments:[{id:'arjun-14',clientId:'test-arjun',date:'2026-12-14',time:'11:00',duration:'45 minutes',title:'Follow-up',notes:'',actions:'',meetUrl:''},{id:'aanya-11',clientId:'test-aanya',date:'2026-12-11',time:'10:00',duration:'45 minutes',title:'Follow-up',notes:'',actions:'',meetUrl:''}]}))})});
test('calendar details preserve selected client and gate Meet and capture behind consent',async({page})=>{
 await page.goto('http://127.0.0.1:5173/#calendar');
 await page.getByRole('button',{name:'14',exact:true}).click();
 await expect(page.getByText('Arjun Rao',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Details',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Agreed actions'})).toBeVisible();
 await page.getByRole('button',{name:'Join Meet',exact:true}).click();
 await expect(page.locator('h1')).toContainText('Arjun Rao');
 await expect(page.getByRole('button',{name:'Open Google Meet'})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Start audio recording'})).toBeDisabled();
 await page.locator('#session-meet-link').fill('https://meet.google.com/abc-defg-hij');
 await expect(page.getByRole('button',{name:'Open Google Meet'})).toBeDisabled();
 await page.locator('#participant-consent').check();
 await expect(page.getByRole('button',{name:'Open Google Meet'})).toBeEnabled();
 await expect(page.getByRole('button',{name:'Start audio recording'})).toBeEnabled();
 await expect(page.getByText('Not recording',{exact:true})).toBeVisible();
});
test('missing tab audio is rejected, denial is explained, synthetic audio can pause and download',async({page})=>{
 await page.addInitScript(()=>{
 window.captureCalls=0;window.captureMode='missing';
 navigator.mediaDevices.getDisplayMedia=async()=>{
  window.captureCalls++;
  if(window.captureMode==='denied')throw new DOMException('Denied','NotAllowedError');
  const canvas=document.createElement('canvas');canvas.width=10;canvas.height=10;
  const stream=canvas.captureStream(1);
  if(window.captureMode==='audio'){
   const context=new AudioContext();const oscillator=context.createOscillator();const dest=context.createMediaStreamDestination();oscillator.connect(dest);oscillator.start();stream.addTrack(dest.stream.getAudioTracks()[0]);window.testAudioContext=context;
  }
  return stream;
 };
 });
 await page.goto('http://127.0.0.1:5173/#prepare/aanya-11');
 await page.locator('#participant-consent').check();
 expect(await page.evaluate(()=>window.captureCalls)).toBe(0);
 await page.getByRole('button',{name:'Start audio recording'}).click();
 await expect(page.getByRole('alert')).toContainText('No tab audio');
 await page.evaluate(()=>window.captureMode='denied');
 await page.getByRole('button',{name:'Start audio recording'}).click();
 await expect(page.getByRole('alert')).toContainText('Nothing is being recorded');
 await page.evaluate(()=>window.captureMode='audio');
 await page.getByRole('button',{name:'Start audio recording'}).click();
 await expect(page.locator('#recorder-status')).toContainText('Recording audio');
 await page.getByRole('button',{name:'Pause',exact:true}).click();
 await expect(page.locator('#recorder-status')).toContainText('Paused');
 await page.getByRole('button',{name:'Resume',exact:true}).click();
 await page.getByRole('button',{name:'Stop recording',exact:true}).click();
 await expect(page.getByRole('dialog')).toContainText('Review session payment');
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(page.getByRole('link',{name:'Download audio'})).toBeVisible();
 const download=page.waitForEvent('download');await page.getByRole('link',{name:'Download audio'}).click();
 expect((await download).suggestedFilename()).toBe('consultation-audio.webm');
});
