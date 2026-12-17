import {ChoiceExercise,GapExercise,MatchExercise,TokenExercise,type ExerciseProps} from './LessonExercises';
import {LessonVocabularyPractice} from './LessonVocabularyPractice';
import {useState,useRef,useEffect} from 'react';
import {lessons,type LessonAttempt} from './lib/course';
import {newLessonWords,lessonPracticeWords,shortLessonCursor,shortLessonTotal} from './lib/short-lessons';
import {usePronunciation} from './lib/pronunciation';
type Stage={phase:'learn'|'practice';index:number};
export function LessonRunner({id,startStep,sound,onStep,onFinish,onBack,attempt,onAttempt,onReward,onWordMiss,onWordCorrect}:{id:number;startStep:number;sound:boolean;onStep:(step:number)=>void;onReward?:(points:number)=>void;onFinish:(score:number)=>void;onBack:()=>void;attempt?:LessonAttempt;onAttempt?:(a:LessonAttempt)=>void;onWordMiss?:(id:number)=>void;onWordCorrect?:(id:number)=>void;wordErrors?:Record<string,number>}){
 const lesson=lessons[id],vocabulary=newLessonWords(id),practiceWords=lessonPracticeWords(id),total=shortLessonTotal(id),count=vocabulary.length,practiceCount=practiceWords.length;
 // Intro positions retain raw IDs; the optional practice index supports any lesson size.
 const [stage,Stage]=useState<Stage>(()=>{
  const saved=attempt?.id===id?attempt:undefined;
  if(saved?.practice?.kind==='new-words')return {phase:'practice',index:Math.max(0,Math.min(practiceCount,saved.practice.index))};
  const index=shortLessonCursor(id,saved?.step??startStep);
  return index<count?{phase:'learn',index}:{phase:'practice',index:0};
 });
 const word=stage.phase==='learn'?vocabulary[stage.index]:undefined,audio=usePronunciation(sound);
 const advanced=useRef(''),claimed=useRef(new Set<number>()),finishing=useRef(false),current=useRef(stage);current.current=stage;
 function finish(){if(finishing.current)return;finishing.current=true;onFinish(100)}
 useEffect(()=>{if(word)audio.speak(word.ar)},[word?.id]);
 // A reload during the final green feedback resumes completion without a second reward.
 useEffect(()=>{if(practiceCount>0&&stage.phase==='practice'&&stage.index>=practiceCount)finish()},[stage.phase,stage.index]);
 function persistPractice(index:number){
  onStep(lesson.words.length);
  onAttempt?.({id,step:lesson.words.length,mistakes:[],practice:{kind:'new-words',index}});
 }
 function nextWord(){
  const key='learn:'+stage.index;if(finishing.current||advanced.current===key)return;advanced.current=key;
  if(!word){finish();return}
  onReward?.(1);
  const nextWord=vocabulary[stage.index+1];
  if(nextWord){Stage({phase:'learn',index:stage.index+1});onStep(nextWord.rawStep);onAttempt?.({id,step:nextWord.rawStep,mistakes:[]});return}
  persistPractice(0);Stage({phase:'practice',index:0});
 }
 function correct(wordId:number){
  if(finishing.current||stage.phase!=='practice'||current.current.phase!=='practice'||current.current.index!==stage.index||practiceWords[stage.index]?.id!==wordId||claimed.current.has(stage.index))return;
  claimed.current.add(stage.index);onReward?.(1);onWordCorrect?.(wordId);
  // Commit next question before animation so interruption never repeats an awarded answer.
  persistPractice(stage.index+1);
 }
 function nextQuestion(){
  if(finishing.current||current.current.phase!=='practice'||current.current.index!==stage.index||!claimed.current.has(stage.index))return;
  if(stage.index+1>=practiceCount){finish();return}
  Stage({phase:'practice',index:stage.index+1});
 }
 const position=count?Math.min(total,(stage.phase==='learn'?0:count)+stage.index+1):1;
 const practicing=count>0&&stage.phase==='practice'&&stage.index<practiceCount;
 return <>
  <button className="textbtn practice-back" onClick={onBack}>← К пути уроков</button>
  <div className="study-heading"><div><div className="eyebrow">{word?'НОВЫЕ СЛОВА · '+(stage.index+1)+' / '+count:practicing?'ПРАКТИКА НОВЫХ СЛОВ · '+(stage.index+1)+' / '+practiceCount:'ЗАВЕРШЕНИЕ УРОКА'}</div><p className="source">Том {lesson.volume} · урок {lesson.number}</p><h1 className="arabic lesson-topic" lang="ar" dir="rtl"><span className="lesson-digit" dir="ltr">{lesson.number}.</span><span>{lesson.title}</span></h1></div></div>
  <div className="line studyline" role="progressbar" aria-label="Прогресс урока" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(position/total*100)}><i style={{width:position/total*100+'%'}}/></div>
  {word&&audio.message&&<p role="status">{audio.message}</p>}
  {practicing?<LessonVocabularyPractice key={stage.index} words={practiceWords} index={stage.index} sound={sound} onCorrect={correct} onMiss={wordId=>onWordMiss?.(wordId)} onNext={nextQuestion}/>:<section className="study-card" key={'learn:'+stage.index}>
   {word?<><span className="eyebrow">СЛОВО {stage.index+1} ИЗ {count}</span><button className="arabic pronunciation giant" lang="ar" dir="rtl" onClick={()=>audio.speak(word.ar)}>{word.ar}</button><h2>{word.ru}</h2></>:<><h2>{count?'Новые слова закреплены':'В этом уроке нет новых слов'}</h2><p className="intro">{count?'Завершаем урок…':'Здесь меняются формы знакомых слов. Завершите урок — эти формы откроются в практике «Формы слов».'}</p></>}
   {!count?<button className="primary" onClick={finish}>Завершить урок</button>:word?<button className="primary" onClick={nextWord}>{stage.index===count-1?'Потренировать новые слова':'Дальше'}</button>:null}
  </section>}
  {word&&<p className="swipe-note">Дальше — до шести заданий только на новые слова этого урока. После правильного ответа задания меняются автоматически.</p>}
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
