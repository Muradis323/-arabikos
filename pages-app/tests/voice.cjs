const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript');
const cache=new Map();function load(file){if(cache.has(file))return cache.get(file);const m={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:m,exports:m.exports,require:name=>name.startsWith('.')?load(path.resolve(path.dirname(file),name)+'.ts'):require(name),Date,structuredClone});cache.set(file,m.exports);return m.exports}
const {createHash}=require('node:crypto');
const lib=name=>load(path.resolve('pages-app/lib',name+'.ts'));
const {speechKey,selectVoice}=lib('pronunciation'),{voiceIndex}=lib('voice-index');
const c=lib('course'),short=lib('short-lessons'),{nawawiHadiths}=lib('nawawi-book');
const packs=new Map(),covered=new Set();
for(const word of [...c.words,...c.lessons.flatMap(l=>short.newLessonWords(l.id)),...nawawiHadiths.flatMap(h=>h.tokens)])covered.add(speechKey(word.ar));
for(const example of c.lessonSentenceBank.flat()){
 for(const part of example.parts??[example])covered.add(speechKey(part.ids.map(i=>c.words[i].ar).join(' ')));
}
for(const text of covered){
 const entry=voiceIndex.get(text);assert(entry,'Missing audio for '+text);
 const [file,start,size]=entry;
 if(!packs.has(file)){
  const bytes=fs.readFileSync(path.resolve('pages-app/assets',file));
  assert.equal(file,'ar-'+createHash('sha256').update(bytes).digest('hex').slice(0,12)+'.bin');
  packs.set(file,bytes);
 }
 const audio=packs.get(file).subarray(start,start+size);
 assert.equal(audio.length,size);assert(size>2500);
 assert.equal(audio.toString('ascii',0,3),'ID3');
}
assert.equal(covered.size,voiceIndex.size);
const english={lang:'en-US',name:'Natural',voiceURI:'other'},arabic={lang:'ar-EG',name:'Omar',voiceURI:'ar'},neural={lang:'ar-SA',name:'Natural',voiceURI:'ar2'};
assert.equal(selectVoice([english],'other'),undefined);
assert.equal(selectVoice([english,arabic,neural],'auto'),neural);
assert.equal(selectVoice([english,arabic,neural],'ar'),arabic);
assert.notEqual(speechKey('أَنْتَ'),speechKey('أَنْتِ'));
console.log('PASS:',covered.size,'pronunciations in',packs.size,'verified packs across lessons, forms, sentences and five hadiths. Arabic-only fallback and vowel distinctions.');
