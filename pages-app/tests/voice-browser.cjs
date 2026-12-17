const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
const url=process.env.ARABIKOS_TEST_URL||'http://127.0.0.1:4180/pages-dist/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>{
  window.media=[];window.starts=[];
  const Original=window.Audio;
  window.Audio=class extends Original {
   constructor(...a){
    super(...a);window.media.push(this);
    this.addEventListener('playing',()=>{
     if(this.src.startsWith('blob:'))window.starts.push([this.playbackRate,this.duration]);
    });
   }
  };
  Object.defineProperty(window,'speechSynthesis',{value:undefined});
 });
 page.setDefaultTimeout(10000);
 await page.goto(url);
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const press=name=>page.getByRole('button',{name,exact:true}).click();
 const silence=()=>page.waitForFunction(()=>window.media.every(m=>m.paused));
 const playing=async(rate)=>{
  await page.waitForFunction(rate=>window.starts.length&&window.starts.at(-1)[0]===rate&&window.media.some(m=>m.src.startsWith('blob:')&&!m.paused&&m.currentTime>.03),rate);
  assert(await page.evaluate(()=>window.starts.at(-1)[1]>.25));
  await page.evaluate(()=>{window.starts=[]});
 };
 await press('Продолжить урок 1');await playing(1);
 await press('Слушать медленно');await playing(.68);
 await press('Отключить звук');await silence();
 await press('Включить звук');await press('Слушать');await playing(1);
 await press('Настройки');await silence();await press('0,75×');await press('Послушать');await playing(.75);
 await page.getByLabel('Анимации и переходы').uncheck();
 await press('Уроки');await press('Продолжить урок 1');await playing(.75);
 assert.equal(await page.locator('.study-card').evaluate(el=>getComputedStyle(el).animationName),'none');
 await press('Дальше');await playing(.75);
 await page.getByRole('button',{name:/^Мой словарь/}).click();await silence();
 await page.locator('.dictionary-word-face .pronunciation').first().click();await playing(.75);
 await press('Практика');await silence();
 await page.getByRole('button',{name:/40 хадисов/}).click();
 await page.locator('[data-nawawi-word]').first().press('Enter');
 await page.locator('.nawawi-popover .listen').click();await playing(.75);
 await ctx.setOffline(true);await page.reload();await press('Продолжить урок 1');await playing(.75);
 assert.equal(await page.locator('.study-card').evaluate(el=>getComputedStyle(el).animationName),'none');
 assert.deepEqual(errors,[]);
 console.log('PASS: real MP3 playback with no system voices, immediate mute and navigation stop, slow mode, settings, next word, dictionary, hadith, persisted speed, reduced motion and offline replay.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
