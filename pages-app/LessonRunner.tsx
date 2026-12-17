import {lessonStepPoints} from './lib/daily-points';
import {ChoiceExercise,GapExercise,MatchExercise,TokenExercise,type ExerciseProps} from './LessonExercises';
import {useState,useRef,useEffect} from 'react';
import {lessons,words,arabicText,lessonSteps,lessonTestCount,type LessonAttempt,type Word} from './lib/course';
import {playAnswerSound} from './lib/answer-sound';
import {usePronunciation} from './lib/pronunciation';
function shuffle<T>(values:T[]){const result=[...values];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}return result}
export function LessonRunner({id,startStep,sound,onStep,onFinish,onBack,attempt,onAttempt,onWordMiss,onWordCorrect,wordErrors,onReward}:{id:number;startStep:number;sound:boolean;onStep:(step:number)=>void;onReward?:(points:number)=>void;onFinish:(score:number)=>void;onBack:()=>void;attempt?:LessonAttempt;onAttempt?:(a:LessonAttempt)=>void;onWordMiss?:(id:number)=>void;onWordCorrect?:(id:number)=>void;wordErrors?:Record<string,number>}){
 const lesson=lessons[id],wordCount=lesson.words.length,total=lessonSteps(id),[step,Step]=useState(attempt?.id===id?attempt.step:startStep),[translated,T]=useState(false),mistakes=useRef(new Set<number>(attempt?.id===id?attempt.mistakes:[]));const audio=usePronunciation(sound),finishing=useRef(false);
 const text=step<wordCount?lesson.words[step].ar:step<wordCount+3?arabicText(lesson.examples[step-wordCount].ids):'';
 useEffect(()=>{if(text)audio.speak(text)},[step]);
 const advancedStep=useRef(-1);
 function next(){if(advancedStep.current===step)return;advancedStep.current=step;onReward?.(lessonStepPoints(id,step));if(step===total-1){if(finishing.current)return;finishing.current=true;onFinish(Math.max(0,100-Math.round(mistakes.current.size/lessonTestCount*100)));return}const n=step+1;Step(n);T(false);onStep(n);onAttempt?.({id,step:n,mistakes:[...mistakes.current]});}
 return <><button className="textbtn practice-back" onClick={onBack}>← К пути уроков</button><div className="study-heading"><div><div className="eyebrow">{step<wordCount?'СЛОВА И ФОРМЫ':step<wordCount+3?'ПРИМЕРЫ':'ПРОВЕРКА'} · {step+1} / {total}</div><p className="source">Том {lesson.volume} · урок {lesson.number}</p><h1 className="arabic lesson-topic" lang="ar" dir="rtl"><span className="lesson-digit" dir="ltr">{lesson.number}.</span><span>{lesson.title}</span></h1></div></div><div className="line studyline" role="progressbar" aria-label="Прогресс урока" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((step+1)/total*100)}><i style={{width:(step+1)/total*100+'%'}}/></div>{audio.message&&<p role="status">{audio.message}</p>}{step<wordCount+3?<section className="study-card" key={step}>{step===0&&<div className="course-rules"><h2>Что изучаем в этом уроке</h2>{lesson.rules.map(rule=><article key={rule.title}><h3>{rule.title}</h3><p>{rule.text}</p><div className="arabic" lang="ar" dir="rtl">{rule.ar}</div><small>{rule.ru}</small></article>)}</div>}<span className="eyebrow">{step<wordCount?'СЛОВО '+(step+1)+' ИЗ '+wordCount:'ПРЕДЛОЖЕНИЕ '+(step-wordCount+1)+' ИЗ 3'}</span><button className={'arabic pronunciation '+(step<wordCount?'giant':'sentence')} lang="ar" dir="rtl" onClick={()=>audio.speak(text)}>{text}</button>{step<wordCount?<h2>{lesson.words[step].ru}</h2>:<><button className="textbtn center" onClick={()=>T(!translated)}>{translated?'Скрыть перевод':'Показать перевод'}</button>{translated&&<h2>{lesson.examples[step-wordCount].ru}</h2>}</>}<button className="primary" onClick={next}>Дальше</button></section>:<LessonQuestion key={step} id={id} index={step-wordCount-3} sound={sound} next={next} wordErrors={wordErrors} onCorrect={onWordCorrect} onMiss={wordId=>{mistakes.current.add(step-wordCount-3);onAttempt?.({id,step,mistakes:[...mistakes.current]});if(wordId!==undefined)onWordMiss?.(wordId)}}/>}</>;
}
export function LessonQuestion(p:ExerciseProps){
 if(p.index>=10){const type=(p.index-10)%5;if(type===1)return <GapExercise {...p}/>;if(type===2)return <MatchExercise {...p}/>;if(type===3)return <TokenExercise {...p} spelling/>;if(type===4)return <TokenExercise {...p}/>;return <ChoiceExercise {...p}/>;}
 if(p.index===2)return <GapExercise {...p}/>;
 if(p.index===3||p.index===6)return <MatchExercise {...p}/>;
 if(p.index===4)return <TokenExercise {...p} spelling/>;
 if(p.index>=7)return <TokenExercise {...p}/>;
 return <ChoiceExercise {...p}/>;
}
