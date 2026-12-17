import {ChoiceExercise,GapExercise,MatchExercise,TokenExercise,type ExerciseProps} from './LessonExercises';
import {useState,useRef,useEffect} from 'react';
import {lessons,type LessonAttempt} from './lib/course';
import {newLessonWords,shortLessonCursor,shortLessonTotal} from './lib/short-lessons';
import {usePronunciation} from './lib/pronunciation';
export function LessonRunner({id,startStep,sound,onStep,onFinish,onBack,attempt,onAttempt,onReward}:{id:number;startStep:number;sound:boolean;onStep:(step:number)=>void;onReward?:(points:number)=>void;onFinish:(score:number)=>void;onBack:()=>void;attempt?:LessonAttempt;onAttempt?:(a:LessonAttempt)=>void;onWordMiss?:(id:number)=>void;onWordCorrect?:(id:number)=>void;wordErrors?:Record<string,number>}){
 const lesson=lessons[id],vocabulary=newLessonWords(id),total=shortLessonTotal(id);
 // Saved positions keep the original raw index: old sessions and backups remain readable.
 const [index,Index]=useState(()=>shortLessonCursor(id,attempt?.id===id?attempt.step:startStep));
 const word=vocabulary[index],audio=usePronunciation(sound),advanced=useRef(-1),finishing=useRef(false);
 useEffect(()=>{if(word)audio.speak(word.ar)},[word?.id]);
 function next(){
  if(finishing.current||advanced.current===index)return;advanced.current=index;
  if(word)onReward?.(1);
  const nextWord=vocabulary[index+1];
  if(!nextWord){finishing.current=true;onFinish(100);return}
  Index(index+1);onStep(nextWord.rawStep);onAttempt?.({id,step:nextWord.rawStep,mistakes:[]});
 }
 const position=Math.min(index+1,total);
 return <>
  <button className="textbtn practice-back" onClick={onBack}>← К пути уроков</button>
  <div className="study-heading"><div><div className="eyebrow">{word?'НОВЫЕ СЛОВА · '+(index+1)+' / '+vocabulary.length:'ЗАВЕРШЕНИЕ УРОКА'}</div><p className="source">Том {lesson.volume} · урок {lesson.number}</p><h1 className="arabic lesson-topic" lang="ar" dir="rtl"><span className="lesson-digit" dir="ltr">{lesson.number}.</span><span>{lesson.title}</span></h1></div></div>
  <div className="line studyline" role="progressbar" aria-label="Прогресс урока" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(position/total*100)}><i style={{width:position/total*100+'%'}}/></div>
  {audio.message&&<p role="status">{audio.message}</p>}
  <section className="study-card" key={index}>
   {word?<><span className="eyebrow">СЛОВО {index+1} ИЗ {vocabulary.length}</span><button className="arabic pronunciation giant" lang="ar" dir="rtl" onClick={()=>audio.speak(word.ar)}>{word.ar}</button><h2>{word.ru}</h2></>:<><h2>{vocabulary.length?'Новые слова уже изучены':'В этом уроке нет новых слов'}</h2><p className="intro">{vocabulary.length?'Завершите урок и продолжайте по пути знаний.':'Здесь меняются формы знакомых слов. Завершите урок — эти формы откроются в практике «Формы слов».'}</p></>}
   <button className="primary" onClick={next}>{!word||index===vocabulary.length-1?'Завершить урок':'Дальше'}</button>
  </section>
  {word&&<p className="swipe-note">В уроке только новые слова. Повторение и разные формы — в практике.</p>}
 </>;
}
export function LessonQuestion(p:ExerciseProps){
 if(p.index>=10){const type=(p.index-10)%5;if(type===1)return <GapExercise {...p}/>;if(type===2)return <MatchExercise {...p}/>;if(type===3)return <TokenExercise {...p} spelling/>;if(type===4)return <TokenExercise {...p}/>;return <ChoiceExercise {...p}/>;}
 if(p.index===2)return <GapExercise {...p}/>;
 if(p.index===3||p.index===6)return <MatchExercise {...p}/>;
 if(p.index===4)return <TokenExercise {...p} spelling/>;
 if(p.index>=7)return <TokenExercise {...p}/>;
 return <ChoiceExercise {...p}/>;
}
