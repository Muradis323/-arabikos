const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript');
const cache=new Map();function load(file){if(cache.has(file))return cache.get(file);const m={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:m,exports:m.exports,require:name=>name.startsWith('.')?load(path.resolve(path.dirname(file),name)+'.ts'):require(name),Date,structuredClone});cache.set(file,m.exports);return m.exports}
const c=load(path.resolve('pages-app/lib/course.ts')),short=load(path.resolve('pages-app/lib/short-lessons.ts')),KEY='arabikos-madinah-v1',url=process.env.ARABIKOS_TEST_URL||'http://127.0.0.1:4173/';
const initialFor=lesson=>({...structuredClone(c.initial),completed:Array.from({length:lesson},(_,i)=>i),lesson,reviews:{[c.wordId('house')]:{level:5,seen:14,due:987654321}},reading:{storyId:'nawawi-forty-v1',paragraph:4,font:34,bookmarks:{'nawawi-forty-v1':4},cards:{old:{ar:'صَبَرَ',ru:'терпел',level:4,seen:7,due:87654321}}},...(lesson>=23?{book1Exam:{best:100,last:100,runs:1,passed:true}}:{})});
const lessonLabel=(id,replay=false)=>(replay?'Повторить':'Продолжить')+' урок '+(id<23?id+1:id-22)+(id>=23?' · том 2':'');
const emptyLesson=c.lessons.find(l=>short.newLessonWords(l.id).length===0),singleLesson=c.lessons.find(l=>short.newLessonWords(l.id).length===1),gapped=c.lessons.find(l=>short.newLessonWords(l.id).some((w,i)=>i>0&&w.rawStep>short.newLessonWords(l.id)[i-1].rawStep+1));
const graphemes=ar=>[...new Intl.Segmenter('ar',{granularity:'grapheme'}).segment(ar.normalize('NFC'))].map(piece=>piece.segment);
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});try{
 for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===390,isMobile:width===390}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY),points=async()=>Object.values((await saved()).dailyPoints??{}).reduce((n,v)=>n+v,0),seed=async progress=>{await page.evaluate(({key,progress})=>{localStorage.setItem(key,JSON.stringify(progress));localStorage.setItem('arabikos-sound','off')},{key:KEY,progress});await page.reload()},open=async(id,replay=false)=>page.getByRole('button',{name:lessonLabel(id,replay),exact:true}).click();
  const practiceMarker=async id=>(await saved()).attempts?.[id]?.practice??(await saved()).attempt?.practice;
  async function assertQuestion(target,pool){
   assert.equal(await page.locator('.lesson-vocabulary-practice').count(),1);assert.equal(await page.locator('.lesson-vocabulary-practice').getByRole('button',{name:/Дальше|Следующ|Продолжить|Завершить/}).count(),0,'Practice advances automatically without a Next button');
   if(await page.locator('button.lvp-choice').count()){
    assert.equal(await page.locator('.lvp-prompt-ar').innerText(),target.ar);const texts=await page.locator('button.lvp-choice').allInnerTexts();assert(texts.length>=2);assert(texts.every(text=>pool.some(word=>word.ru===text)),'Every distractor belongs to this lesson’s newly introduced words: '+JSON.stringify({texts,allowed:pool.map(word=>word.ru)}));assert.equal(new Set(texts).size,texts.length);
   }else{
    assert.equal(await page.locator('.lvp-meaning').innerText(),target.ru);const labels=await page.locator('.lvp-letter-bank button').evaluateAll(buttons=>buttons.map(button=>button.getAttribute('aria-label')));assert.deepEqual(labels.slice().sort(),graphemes(target.ar).map(piece=>piece.trim()?'Буква '+piece:'Пробел').sort(),'Spelling contains only this new word’s letters');
   }
  }
  async function correct(target){
   if(await page.locator('button.lvp-choice').count()){
    const choices=page.locator('button.lvp-choice'),texts=await choices.allInnerTexts(),index=texts.indexOf(target.ru);assert(index>=0);await choices.nth(index).evaluate(button=>{button.click();button.click()});
   }else for(const piece of graphemes(target.ar)){
    const label=piece.trim()?'Буква '+piece:'Пробел',enabled=page.locator('.lvp-letter-bank button:enabled'),index=await enabled.evaluateAll((buttons,label)=>buttons.findIndex(button=>button.getAttribute('aria-label')===label),label);assert(index>=0);await enabled.nth(index).evaluate(button=>{button.click();button.click()});
   }
   assert.equal(await page.locator('.lvp-success').count(),1,'A correct answer shows its brief green feedback');
  }
  await page.goto(url);const id=1,fresh=short.newLessonWords(id),pool=short.lessonPracticeWords(id),old=initialFor(id);await seed(old);await open(id);
  for(let i=0;i<fresh.length;i++){
   assert.equal(await page.locator('.study-card .giant').innerText(),fresh[i].ar);assert.equal(await page.locator('.course-rules,.exercise,.study-card .sentence').count(),0,'Intro contains new vocabulary only');
   const button=page.locator('.study-card .primary');await button.evaluate(el=>{el.click();el.click()});assert.equal(await points(),i+1,'One point per new card; a stale double click cannot award twice');
   if(i===0&&fresh.length>1){assert.equal((await saved()).step,fresh[1].rawStep);await page.reload();await open(id);assert.equal(await page.locator('.study-card .giant').innerText(),fresh[1].ar,'Raw cursor resumes on the next new word')}
  }
  assert.equal((await saved()).completed.includes(id),false,'New cards lead to brief practice before lesson completion');assert.deepEqual(await practiceMarker(id),{kind:'new-words',index:0});
  for(let i=0;i<pool.length;i++){
   await assertQuestion(pool[i],pool);
   if(i===0){const options=page.locator('button.lvp-choice'),texts=await options.allInnerTexts(),wrong=options.nth(texts.findIndex(text=>text!==pool[i].ru)),before=await points();await wrong.click();assert(await wrong.isDisabled());assert.equal(await points(),before,'Wrong answers never earn points');assert.equal((await practiceMarker(id)).index,0);await page.waitForTimeout(720);await assertQuestion(pool[i],pool);}
   await correct(pool[i]);assert.equal(await points(),fresh.length+i+1,'Exactly one point per correct practice answer');assert.deepEqual(await practiceMarker(id),{kind:'new-words',index:i+1},'The next practice index is saved before its transition timer');assert.equal((await saved()).completed.includes(id),false);
   if(i===0){await page.reload();await open(id);assert.equal(await points(),fresh.length+1,'Reload during green feedback does not repeat a rewarded answer');await assertQuestion(pool[i+1],pool);}
   else if(i===1){await page.getByRole('button',{name:'← К пути уроков',exact:true}).click();await page.waitForTimeout(720);assert.equal(await page.locator('.lesson-path').count(),1);assert.equal((await saved()).completed.includes(id),false,'Unmounting cancels the pending automatic transition');await open(id);await assertQuestion(pool[i+1],pool);}
   else if(i===pool.length-1){await page.reload();await open(id);await page.getByRole('heading',{name:'Новые слова изучены',exact:true}).waitFor();assert.equal(await points(),fresh.length+pool.length,'Final saved practice index resumes completion without a second award');}
   else{await page.waitForTimeout(720);await assertQuestion(pool[i+1],pool);}
  }
  assert(await page.getByRole('heading',{name:'Новые слова изучены',exact:true}).isVisible());let p=await saved();assert.equal(p.lesson,id+1);assert.deepEqual(p.completed,[0,1]);assert.equal(p.lessonResults[id].kind,'vocabulary');assert.equal(p.streakProtection?.credits??0,0);assert.equal(p.reviews[c.wordId('house')].due,987654321);assert.equal(p.reading.cards.old.due,87654321);assert.equal(p.reading.bookmarks['nawawi-forty-v1'],4);assert.equal(await page.locator('.vocabulary-completion').getByText(/100|Правильных ответов/).count(),0,'Vocabulary completion must not claim an accuracy grade');
  await page.getByRole('button',{name:'К пути уроков',exact:true}).click();await open(id,true);assert.equal(await page.locator('.study-card .giant').innerText(),fresh[0].ar,'An explicitly selected replay introduces only that lesson’s new words');
  // Existing mid-lesson raw cursors skip previously introduced variants.
  const gapWords=short.newLessonWords(gapped.id),gapIndex=gapWords.findIndex((w,i)=>i>0&&w.rawStep>gapWords[i-1].rawStep+1),cursor=gapWords[gapIndex-1].rawStep+1,partial={...initialFor(gapped.id),step:cursor,attempt:{id:gapped.id,step:cursor,mistakes:[0,7]},attempts:{[gapped.id]:{id:gapped.id,step:cursor,mistakes:[0,7]}}};await seed(partial);await open(gapped.id);assert.equal(await page.locator('.study-card .giant').innerText(),gapWords[gapIndex].ar);assert.equal(await points(),0);
  // Old scored-test cursors begin the new brief practice without repeating intro cards.
  const quizCursor=c.lessons[gapped.id].words.length+5,legacy={...initialFor(gapped.id),step:quizCursor,attempt:{id:gapped.id,step:quizCursor,mistakes:[1]},attempts:{[gapped.id]:{id:gapped.id,step:quizCursor,mistakes:[1]}}};await seed(legacy);await open(gapped.id);assert.equal(await page.locator('.study-card .giant,.exercise').count(),0);await assertQuestion(short.lessonPracticeWords(gapped.id)[0],short.lessonPracticeWords(gapped.id));assert.equal(await points(),0);
  // A one-word lesson spells that same word, with no old-word distractors.
  const singleWords=short.newLessonWords(singleLesson.id);await seed(initialFor(singleLesson.id));await open(singleLesson.id);assert.equal(await page.locator('.study-card .giant').innerText(),singleWords[0].ar);await page.locator('.study-card .primary').click();await assertQuestion(singleWords[0],singleWords);assert.equal(await page.locator('button.lvp-choice').count(),0);await correct(singleWords[0]);assert.equal(await points(),2);await page.waitForTimeout(720);assert(await page.getByRole('heading',{name:'Новые слова изучены',exact:true}).isVisible());assert.equal((await saved()).lesson,singleLesson.id+1);
  // A grammar-only topic completes explicitly without inventing a word or point.
  await seed(initialFor(emptyLesson.id));await open(emptyLesson.id);assert(await page.getByRole('heading',{name:'В этом уроке нет новых слов',exact:true}).isVisible());assert.equal(await page.locator('.study-card .giant,.lesson-vocabulary-practice,.exercise').count(),0);await page.getByRole('button',{name:'Завершить урок',exact:true}).click();assert(await page.getByRole('heading',{name:'Урок пройден',exact:true}).isVisible());assert.equal(await points(),0);assert.equal((await saved()).lesson,emptyLesson.id+1);assert.equal((await saved()).reading.cards.old.due,87654321);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);await context.close();console.log(`PASS: ${width}px new-word intros plus brief current-word practice, new-only distractors, retry and automatic next, immediate answer persistence, reload/unmount/final-index recovery without duplicate points, singleton spelling, legacy/zero resume and old SRS/reader preservation`);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
