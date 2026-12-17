import {Listen} from './Listen';
import type {Speech} from './lib/pronunciation';
import {useEffect,useId,useRef,useState} from 'react';
import {Check,RotateCcw} from 'lucide-react';
import {type NewLessonWord} from './lib/short-lessons';
import {playAnswerSound} from './lib/answer-sound';
import {tactile} from './lib/haptics';
import './lesson-vocabulary-practice.css';

type Props={words:NewLessonWord[];index:number;sound:boolean;onCorrect:(wordId:number)=>void;onMiss:(wordId:number)=>void;onNext:()=>void};
type Piece={key:number;text:string};
type VocabularyQuestion={kind:'choice';target:NewLessonWord;options:NewLessonWord[]}|{kind:'spelling';target:NewLessonWord;pieces:Piece[]};
const normalize=(value:string)=>value.normalize('NFC').trim().replace(/\s+/g,' ');
const meaningKey=(value:string)=>normalize(value).toLocaleLowerCase('ru');
export function vocabularyMeaningAtoms(value:string):string[]{return meaningKey(value).replace(/\([^)]*\)/g,'').split(/[;,/|]+/u).map(atom=>atom.replace(/[.!?:«»]/g,'').trim()).filter(Boolean)}
function overlapsMeaning(a:NewLessonWord,b:NewLessonWord){const atoms=new Set(vocabularyMeaningAtoms(a.ru));return vocabularyMeaningAtoms(b.ru).some(atom=>atoms.has(atom))}
function shuffle<T>(items:readonly T[]){const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}return result}

/** A selectable letter keeps its own vowel marks, shadda and hamza marks. */
export function vocabularyGraphemes(word:string):string[]{
 const value=word.normalize('NFC');
 if(typeof Intl.Segmenter==='function')return [...new Intl.Segmenter('ar',{granularity:'grapheme'}).segment(value)].map(piece=>piece.segment);
 const pieces:string[]=[];
 for(const point of Array.from(value)){if(/\p{Mark}/u.test(point)&&pieces.length)pieces[pieces.length-1]+=point;else pieces.push(point)}
 return pieces;
}

/** This lesson's canonical new words are the entire question pool. */
export function lessonVocabularyQuestion(words:readonly NewLessonWord[],index:number):VocabularyQuestion|null{
 const target=words[index];
 if(!target)return null;
 const duplicate=words.some(word=>word.id!==target.id&&(normalize(word.ar)===normalize(target.ar)||meaningKey(word.ru)===meaningKey(target.ru)));
 const ordered=vocabularyGraphemes(target.ar).map((text,key)=>({text,key}));
 const realLetters=Array.from(target.ar).filter(point=>/\p{Letter}/u.test(point)&&point!=='ـ').length;
 const canSpell=realLetters>=2&&!/\s|ـ/u.test(target.ar.trim());
 const others:NewLessonWord[]=[];
 for(const word of shuffle(words)){
  if(word.id===target.id||normalize(word.ar)===normalize(target.ar)||overlapsMeaning(target,word)||others.some(other=>overlapsMeaning(other,word)))continue;
  others.push(word);if(others.length===3)break;
 }
 if(!canSpell||index%3!==2&&!duplicate&&others.length){
  return {kind:'choice',target,options:shuffle([target,...others])};
 }
 let pieces=shuffle(ordered);
 // A stable rotation avoids accidentally presenting the complete answer in order.
 if(pieces.length>1&&pieces.map(piece=>piece.text).join('')===target.ar.normalize('NFC'))pieces=[...pieces.slice(1),pieces[0]];
 return {kind:'spelling',target,pieces};
}

export function LessonVocabularyPractice({audio,words,index,sound,onCorrect,onMiss,onNext}:Props & {audio?:Speech}){
 // The runner keys each question by its index, keeping the shuffled bank stable
 // while the parent immediately persists a correct answer and daily points.
 const [question]=useState(()=>lessonVocabularyQuestion(words,index));
 const [selected,Selected]=useState<number[]>([]);
 const [wrongChoices,WrongChoices]=useState<number[]>([]);
 const [spellingWrong,SpellingWrong]=useState(false);
 const [correct,Correct]=useState(false);
 const locked=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const selectedRef=useRef<number[]>([]),misses=useRef(new Set<string>());
 const heading=useId(),feedback=useId();
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current)},[]);
 if(!question)return null;
 const {target}=question;
 function miss(key:string){if(misses.current.has(key))return;misses.current.add(key);onMiss(target.id);if(sound)playAnswerSound(false);tactile('error')}
 function succeed(){
  if(locked.current)return;
  locked.current=true;
  Correct(true);
  if(sound)playAnswerSound(true);
  tactile('success');
  onCorrect(target.id);
  timer.current=setTimeout(onNext,650);
 }
 function choose(word:NewLessonWord){
  if(locked.current||misses.current.has('choice:'+word.id))return;
  if(word.id===target.id){succeed();return}
  WrongChoices(previous=>[...previous,word.id]);
  miss('choice:'+word.id);
 }
 function assemble(piece:Piece){
  if(locked.current||question?.kind!=='spelling'||selectedRef.current.includes(piece.key))return;
  const next=[...selectedRef.current,piece.key];
  selectedRef.current=next;Selected(next);SpellingWrong(false);
  if(next.length!==question.pieces.length)return;
  const answer=next.map(key=>question.pieces.find(token=>token.key===key)!.text).join('');
  if(answer.normalize('NFC')===target.ar.normalize('NFC')){succeed();return}
  SpellingWrong(true);miss('spelling:'+answer.normalize('NFC'));
 }
 function remove(position:number){
  if(locked.current)return;
  selectedRef.current=selectedRef.current.filter((_,i)=>i!==position);Selected(selectedRef.current);SpellingWrong(false);
 }
 function reset(){if(locked.current)return;selectedRef.current=[];Selected([]);SpellingWrong(false)}
 return <section className={'lesson-vocabulary-practice lvp-mode-'+question.kind+(correct?' lvp-success':'')} aria-labelledby={heading}>
  <span className="eyebrow">ПРАКТИКА НОВЫХ СЛОВ · {index+1}/{words.length}</span>
  <h2 id={heading}>{question.kind==='choice'?'Что означает слово?':'Соберите арабское слово'}</h2>
  {question.kind==='choice'?<>
   <div className="lvp-spoken"><div className="lvp-prompt-ar" lang="ar" dir="rtl">{target.ar}</div>{audio?.sound&&<Listen audio={audio} inline text={target.ar}/>}</div>
   <div className="lvp-choices" aria-labelledby={heading}>{question.options.map(option=><button type="button" className={'lvp-choice'+(correct&&option.id===target.id?' lvp-correct':wrongChoices.includes(option.id)?' lvp-wrong':'')} key={option.id} disabled={correct||wrongChoices.includes(option.id)} aria-describedby={feedback} onClick={()=>choose(option)}>{option.ru}{correct&&option.id===target.id&&<Check size={18} aria-hidden="true"/>}</button>)}</div>
  </>:<>
   <p className="lvp-meaning">{target.ru}</p>
   <div className={'lvp-assembled'+(spellingWrong?' lvp-spelling-wrong':'')} dir="rtl" lang="ar" aria-label="Ваше слово">{selected.length?selected.map((key,position)=>{const piece=question.pieces.find(token=>token.key===key)!;return <button type="button" className="lvp-letter" key={piece.key} disabled={correct} aria-label={'Убрать букву '+piece.text} onClick={()=>remove(position)}>{piece.text.trim()?piece.text:<span className="lvp-space" aria-label="Пробел">␣</span>}</button>}):<span className="lvp-placeholder" lang="ru">Выбирайте буквы справа налево</span>}</div>
   <div className="lvp-letter-bank" dir="rtl" lang="ar" aria-label="Буквы слова">{question.pieces.map(piece=><button type="button" className="lvp-letter" key={piece.key} disabled={correct||selected.includes(piece.key)} aria-label={piece.text.trim()?'Буква '+piece.text:'Пробел'} onClick={()=>assemble(piece)}>{piece.text.trim()?piece.text:<span className="lvp-space" aria-label="Пробел">␣</span>}</button>)}</div>
   <button className="textbtn lvp-reset" disabled={correct||!selected.length} onClick={reset}><RotateCcw size={14}/> Собрать заново</button>
  </>}
  <div id={feedback} className={'lvp-feedback'+(correct?' lvp-feedback-correct':spellingWrong||wrongChoices.length?' lvp-feedback-retry':'')} role="status" aria-live="polite">{correct?<><Check size={17}/><span>Верно! <span lang="ar" dir="rtl" className="lvp-feedback-ar">{target.ar}</span> — {target.ru}</span></>:spellingWrong?'Проверьте порядок букв. Нажмите на букву в ответе, чтобы убрать её.':wrongChoices.length?'Это другое значение. Попробуйте ещё раз.':question.kind==='spelling'?'Буквы уже с огласовками. Проверка произойдёт автоматически.':'Выберите перевод. После правильного ответа откроется следующее слово.'}</div>
 </section>;
}
