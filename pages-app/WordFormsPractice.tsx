import {Listen} from './Listen';
import type {Speech} from './lib/pronunciation';
import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Check,ChevronRight,Layers3,RotateCcw,Search} from 'lucide-react';
import {type Progress} from './lib/course';
import {learnedFormFamilies} from './lib/course-lexicon';
import {playAnswerSound} from './lib/answer-sound';
import {tactile} from './lib/haptics';
import './word-forms.css';

type Family = ReturnType<typeof learnedFormFamilies>[number];
type Form = Family['forms'][number];
type Question = {key:string;family:Family;target:Form;clarify:boolean;options:{ar:string;key:string}[]};
type Props = {audio?:Speech;progress:Progress;sound:boolean;onSuccess:()=>void;onBack:()=>void};
const normalize = (value:string) => value.normalize('NFC').trim().replace(/\s+/g,' ');
const promptKey = (value:string) => normalize(value).toLocaleLowerCase('ru');
const shuffle = <T,>(items:readonly T[]) => [...items].map(value=>({value,order:Math.random()})).sort((a,b)=>a.order-b.order).map(item=>item.value);

// Keep short vowels: case endings are precisely what this practice teaches.
// A label (or label + translation) must identify one Arabic spelling in its family.
export function wordFormQuestions(families:readonly Family[]):Question[] {
 return families.flatMap(family=>{
  const unique = [...new Map(family.forms.map(form=>[normalize(form.ar),{ar:form.ar,key:normalize(form.ar)}])).values()];
  if(unique.length<2)return [];
  const used = new Set<string>();
  return family.forms.flatMap(target=>{
   const label = promptKey(target.label);
   if(!label)return [];
   const sameLabel = family.forms.filter(form=>promptKey(form.label)===label);
   const clarify = new Set(sameLabel.map(form=>normalize(form.ar))).size>1;
   const matches = clarify?sameLabel.filter(form=>promptKey(form.ru)===promptKey(target.ru)):sameLabel;
   if(new Set(matches.map(form=>normalize(form.ar))).size!==1)return [];
   const key = family.key+':'+normalize(target.ar);
   if(used.has(key))return [];
   used.add(key);
   return [{key,family,target,clarify,options:unique}];
  });
 });
}

export function WordFormsPractice({audio,progress,sound,onSuccess,onBack}:Props) {
 const families = useMemo(()=>learnedFormFamilies(progress),[progress]);
 const [query,Query] = useState('');
 const [selected,Select] = useState<string|null>(null);
 const [session,Session] = useState<{questions:Question[];index:number;id:number}|null>(null);
 const sessionId = useRef(0);
 const family = families.find(item=>item.key===selected);
 const allQuestions = useMemo(()=>wordFormQuestions(families),[families]);
 const needle = promptKey(query);
 const visible = families.filter(item=>!needle||[item.ar,item.ru,...item.forms.flatMap(form=>[form.ar,form.ru,form.label])].some(value=>promptKey(value).includes(needle)));
 const formCount = families.reduce((count,item)=>count+item.forms.length,0);
 const title = useId();
 const input = useId();
 function start(items:readonly Family[]) {
  const questions = shuffle(wordFormQuestions(items)).slice(0,6).map(question=>({...question,options:shuffle(question.options)}));
  if(!questions.length)return;
  Session({questions,index:0,id:++sessionId.current});
  window.scrollTo({top:0,behavior:'auto'});
 }
 function showFamily(key:string) {Select(key);window.scrollTo({top:0,behavior:'auto'});}
 function backToForms() {Session(null);window.scrollTo({top:0,behavior:'auto'});}
 const question = session?.questions[session.index];
 return <section className="word-forms-page" aria-labelledby={title}>
  <button className="textbtn wf-library-back" onClick={onBack}><ArrowLeft size={16}/> Книжная полка</button>
  <div className="wf-heading"><div><span className="eyebrow">МАЛЕНЬКАЯ ПРАКТИКА ГРАММАТИКИ</span><h1 id={title}>Формы слов</h1><p>Одно слово — разные формы. Рассмотрите их и потренируйтесь узнавать.</p></div><Layers3 size={38} strokeWidth={1.2} aria-hidden="true"/></div>
  {session?question?<>
   <div className="wf-session-top"><span>Задание {session.index+1} из {session.questions.length}</span><button className="textbtn" onClick={backToForms}>Завершить подход</button></div>
   <div className="wf-progress" role="progressbar" aria-label="Завершённые задания" aria-valuemin={0} aria-valuemax={session.questions.length} aria-valuenow={session.index}><span style={{width:`${session.index/session.questions.length*100}%`}}/></div>
   <FormRound key={session.id+':'+session.index} question={question} sound={sound} onSuccess={onSuccess} onNext={()=>Session(current=>current?{...current,index:current.index+1}:null)}/>
  </>:<div className="wf-complete"><span className="wf-complete-mark"><Check size={30}/></span><span className="eyebrow">ПОДХОД ЗАВЕРШЁН</span><h2>Формы становятся знакомее</h2><p>Вы повторили {session.questions.length} форм. Можно продолжить или вернуться к справочнику.</p><div className="wf-complete-actions"><button className="primary" onClick={()=>start(family?[family]:families)}><RotateCcw size={16}/> Ещё один подход</button><button className="textbtn" onClick={backToForms}>К формам слов</button></div></div>:family?<>
   <button className="textbtn wf-list-back" onClick={()=>Select(null)}><ArrowLeft size={15}/> Все слова с формами</button>
   <section className="wf-family-heading"><span className="eyebrow">СЛОВО И ЕГО ФОРМЫ</span><strong className="wf-family-ar" lang="ar" dir="rtl">{family.ar}</strong><h2>{family.ru}</h2><p>Здесь только формы, которые уже встречались вам в уроках.</p>{wordFormQuestions([family]).length>0?<button className="primary" onClick={()=>start([family])}>Потренировать эти формы <ArrowRight size={16}/></button>:<p className="wf-quiet-note">Пока можно сравнить формы ниже. Задания появятся по мере изучения новых форм.</p>}</section>
   <div className="wf-variant-list" aria-label="Изученные формы слова">{family.forms.map((form,index)=><article className="wf-variant" key={form.id+':'+index}><span className="wf-variant-number" aria-hidden="true">{String(index+1).padStart(2,'0')}</span><div className="wf-variant-description"><h3>{form.label}</h3><p>{form.ru}</p></div><strong lang="ar" dir="rtl">{form.ar}</strong>{audio?.sound&&<Listen audio={audio} inline text={form.ar}/>}</article>)}</div>
  </>:!families.length?<div className="wf-empty"><Layers3 size={40} strokeWidth={1.25}/><h2>У каждого слова своя история</h2><p>Изучайте слова в уроках. Когда встретится изменение формы знакомого слова, здесь появится его сравнение с основной формой.</p><button className="primary" onClick={onBack}>На книжную полку</button></div>:<>
   <div className="wf-overview"><div><strong>{families.length}</strong><span>слов с формами</span></div><div><strong>{formCount}</strong><span>изученных форм</span></div>{allQuestions.length>0&&<button className="primary" onClick={()=>start(families)}>Короткий подход <ArrowRight size={16}/></button>}</div>
   <div className="wf-search"><Search size={18} aria-hidden="true"/><label className="wf-sr-only" htmlFor={input}>Найти слово или форму</label><input id={input} type="search" value={query} onChange={event=>Query(event.target.value)} placeholder="Найти слово или форму" autoComplete="off"/></div>
   <div className="wf-catalog-heading"><h2>Слова и формы</h2><span>{visible.length} из {families.length}</span></div>
   {visible.length?<div className="wf-family-list">{visible.map(item=><button className="wf-family-choice" key={item.key} onClick={()=>showFamily(item.key)}><span lang="ar" dir="rtl" className="wf-choice-ar">{item.ar}</span><span className="wf-choice-description"><strong>{item.ru}</strong><span>Изучено форм: {item.forms.length}</span></span><ChevronRight size={18} aria-hidden="true"/></button>)}</div>:<p className="wf-no-results" role="status">Такого слова пока нет в изученных формах. Попробуйте другой запрос.</p>}
   <p className="wf-source-note">Новые формы добавляются по мере прохождения уроков. Основные слова остаются в вашем словаре.</p>
  </>}
 </section>;
}

function FormRound({question,sound,onSuccess,onNext}:{question:Question;sound:boolean;onSuccess:()=>void;onNext:()=>void}) {
 const [wrong,Wrong] = useState<string[]>([]);
 const [correct,Correct] = useState(false);
 const locked = useRef(false);
 const timer = useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current)},[]);
 const promptId = useId();
 const feedbackId = useId();
 function answer(ar:string) {
  if(locked.current||wrong.includes(ar))return;
  const ok = normalize(ar)===normalize(question.target.ar);
  if(sound)playAnswerSound(ok);
  tactile(ok?'success':'error');
  if(!ok) {Wrong(previous=>[...previous,ar]);return;}
  locked.current=true;
  Correct(true);
  onSuccess();
  timer.current=setTimeout(onNext,650);
 }
 return <section className="wf-round">
  <div className="wf-round-family"><span className="eyebrow">{question.family.ru}</span></div>
  <p className="wf-question-lead">Выберите нужную форму</p><h2 id={promptId}>{question.target.label}</h2>{question.clarify&&<p className="wf-question-clarification">Значение: {question.target.ru}</p>}
  <div className="wf-answer-options" aria-labelledby={promptId}>{question.options.map(option=><button type="button" lang="ar" dir="rtl" key={option.key} disabled={correct||wrong.includes(option.ar)} aria-describedby={feedbackId} className={(correct&&option.key===normalize(question.target.ar)?'wf-correct':wrong.includes(option.ar)?'wf-wrong':'')} onClick={()=>answer(option.ar)}>{option.ar}{correct&&option.key===normalize(question.target.ar)&&<Check size={20} aria-hidden="true"/>}</button>)}</div>
  <div id={feedbackId} className={'wf-answer-feedback'+(correct?' wf-feedback-correct':wrong.length?' wf-feedback-retry':'')} role="status" aria-live="polite">{correct?<><Check size={17}/><span>Верно! <span lang="ar" dir="rtl" className="wf-feedback-ar">{question.target.ar}</span> — {question.target.ru}.</span></>:wrong.length?'Это другая форма. Посмотрите на огласовки и попробуйте ещё раз.':'Сравните написание и окончания. Подсказки появятся после ответа.'}</div>
 </section>;
}
