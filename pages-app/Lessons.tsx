import {CourseSky} from './CourseSky';
import {useEffect,useRef,Fragment,type CSSProperties} from 'react';
import {Check,Lock,BookOpen} from 'lucide-react';
import {lessons,BOOK1_COUNT,canOpenLesson,type Progress} from './lib/course';
import {newLessonWords} from './lib/short-lessons';
import './lesson-vocabulary.css';
export function newVocabularyLabel(count:number){const last=count%10,pair=count%100;return count+' '+(last===1&&pair!==11?'новое слово':last>=2&&last<=4&&(pair<12||pair>14)?'новых слова':'новых слов')}
const topics=[
 'Это', 'То', 'Артикль и признаки', 'Предлоги', 'Принадлежность', 'Женский род', 'Та', 'Определение',
 'Я и моё имя', 'Ты и твоя книга', 'Мой дом', 'Обращение к женщине', 'Эти и они', 'Вы и ваша школа',
 'Вы и они', 'Множественное число предметов', 'Формы множественного числа', 'Двойственное число',
 'Числа и мужской род', 'Числа и женский род', 'Повторение', 'Цвета и склонение', 'Родительный падеж',
 'Частицы усиления и надежды', 'Отрицание', 'Сравнение и числа', 'Прошедшее время', 'Действие и объект'
];
export function LessonsPage({progress,openLesson,compact=false,onAll,onExam}:{progress:Progress;openLesson:(id:number)=>void;compact?:boolean;onAll?:()=>void;onExam?:()=>void}){
 const active=useRef<HTMLDivElement|null>(null),current=Math.min(progress.completed.length,lessons.length-1),offsets=[-64,40,64,40,-40,-64];
 useEffect(()=>{if(compact)return;if(!current){window.scrollTo?.({top:0,behavior:'auto'});return}const frame=requestAnimationFrame(()=>active.current?.scrollIntoView({block:'center',behavior:'auto'}));return()=>cancelAnimationFrame(frame)},[]);
 const examReady=progress.completed.length>=BOOK1_COUNT,passed=!!progress.book1Exam?.passed;
 function examCard(){return <section className={'exam-gate '+(passed?'passed':'')}><span className="eyebrow">ТОМ 1 · ИТОГ</span><h2>{passed?'Экзамен сдан':'Экзамен первого тома'}</h2><p>{passed?`Лучший результат: ${progress.book1Exam!.best}/100. Второй том открыт.`:examReady?'23 урока позади. Сдайте экзамен на 80 баллов и откройте второй том.':'Откроется после всех 23 уроков первого тома. Проходной результат — 80 баллов.'}</p><button className="primary" disabled={!examReady} onClick={onExam}>{passed?'Повторить экзамен':progress.book1ExamAttempt?.length?'Продолжить экзамен':'Перейти к экзамену'}</button></section>}
 return <><div className="course-banner">
 <CourseSky/>
 <div className="course-caption"><div className="eyebrow">Мединский курс</div><h1>Путь знаний</h1>
 <span className="course-count">Пройдено уроков <b>{progress.completed.length} / {lessons.length}</b></span>
 <div className="course-marks" aria-hidden="true">{lessons.map(l=><i key={l.id} className={progress.completed.includes(l.id)?'filled':l.id===current?'here':''}/>)}</div></div>
 </div>
 <div className="volume-heading"><span>Том 1</span><i/><span>23 урока</span></div>{compact&&current>=BOOK1_COUNT&&!passed&&examCard()}<div className="lesson-path">{lessons.filter(l=>!compact||(l.id>=Math.max(0,current-1)&&l.id<=current+2)).map(l=>{
 const i=l.id,done=progress.completed.includes(i),locked=!canOpenLesson(progress,i),result=progress.lessonResults?.[i],newCount=newLessonWords(i).length,countLabel=newCount?newVocabularyLabel(newCount):'Новых слов нет · формы в практике',vocabulary=result?.kind==='vocabulary',x=offsets[i%offsets.length],previous=offsets[(i-1+offsets.length)%offsets.length];
 return <Fragment key={i}>{i===BOOK1_COUNT&&<div className="volume-divider">{!compact&&examCard()}<span className="eyebrow">НОВАЯ СТУПЕНЬ</span><h2>Том 2 · первые пять уроков</h2><p>{passed?'Продолжаем обучение.':'Уроки откроются после экзамена первого тома.'}</p></div>}<div className={'path-stop '+(done?'done':locked?'locked':'current')} style={{'--node-x':x+'px'} as CSSProperties} ref={i===current?active:undefined}>{i>0&&i!==BOOK1_COUNT&&(!compact||i>Math.max(0,current-1))&&<svg className="path-line" viewBox="0 0 360 190" preserveAspectRatio="none" aria-hidden="true"><path d={`M ${180+previous} 0 C ${180+previous} 95 ${180+x} 95 ${180+x} 190`} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray={done?'':'3 13'}/></svg>}<div className="path-node" style={{transform:`translateX(${x}px)`}}><button className="path-circle" aria-describedby={'lesson-vocab-count-'+i} disabled={locked} aria-label={(done?'Повторить':locked?'Закрыт':'Продолжить')+' урок '+l.number+(l.volume===2?' · том 2':'')} onClick={()=>openLesson(i)}>{locked?<Lock size={24}/>:done?<Check size={30}/>:<BookOpen size={29}/>}<svg className="seal-ornament" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="53"/>{Array.from({length:12},(_,j)=><path key={j} transform={`rotate(${j*30} 60 60)`} d="M60 5 C49 17 49 27 60 31 C71 27 71 17 60 5 M60 12 L56 21 L60 26 L64 21 Z"/>)}<circle cx="60" cy="60" r="39"/></svg><b>{l.number}</b></button><div className="path-stars path-vocabulary" aria-label={(result&&!vocabulary?'Сохранённая оценка '+result.best+' из 100':done?'Урок пройден':locked?'Урок закрыт':'Новый урок')+'. '+countLabel}>{result&&!vocabulary?<><span>{result.best>=50?'★':'☆'}{result.best>=80?'★':'☆'}{result.best===100?'★':'☆'}</span><strong>{result.best}/100</strong></>:done?<small className="path-vocab-status"><Check size={12} aria-hidden="true"/>Пройден</small>:null}<small id={'lesson-vocab-count-'+i} className="path-vocab-count">{countLabel}</small></div></div><div className={'topic-label '+(x>=0?'topic-left':'topic-right')}><span>{done?'Пройден':locked?'Урок '+l.number:'Сейчас · Урок '+l.number}</span><h2 className={'arabic path-title '+(x>=0?'title-left':'title-right')} lang="ar" dir="rtl">{l.title}</h2><div>{topics[i]}</div></div></div></Fragment>
 })}</div>{compact&&<button className="textbtn center" onClick={onAll}>Все уроки и экзамен →</button>}</>;
}
