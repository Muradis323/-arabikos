import {awardFreeze,reconcileStreak,dayKey} from './streak';
import {lessons,words,canOpenLesson,type Progress} from './course';
export function finishLesson(p:Progress,id:number,score:number,now=new Date(),kind?:'vocabulary'):Progress{
 if(!canOpenLesson(p,id)||!Number.isInteger(score)||score<0||score>100)throw Error('Некорректный результат урока');
 p=reconcileStreak(p,now);
 const replay=p.completed.includes(id),completed=replay?[...p.completed]:[...p.completed,id],reviews={...p.reviews};
 if(!replay)for(const w of words.filter(w=>w.lesson===id))if(!reviews[w.id])reviews[w.id]={level:0,due:now.getTime(),seen:0};
 const old=p.lessonResults?.[id],day=dayKey(now);
 const result={...p,completed,reviews,lessonCompletions:{...p.lessonCompletions,[day]:[...new Set([...(p.lessonCompletions?.[day]??[]),id])]},...(!replay?{lesson:Math.min(completed.length,lessons.length-1),step:0}:{}),lessonResults:{...p.lessonResults,[id]:{best:Math.max(old?.best??0,score),last:score,runs:(old?.runs??0)+1,...(kind?{kind,...(old?{best:old.best,last:old.last}:{})}:{})}},days:{...p.days,[day]:(p.days[day]??0)+1}};
 if(result.attempt?.id===id)delete result.attempt;if(result.attempts){result.attempts=Object.fromEntries(Object.entries(result.attempts).filter(([key])=>Number(key)!==id));if(!Object.keys(result.attempts).length)delete result.attempts;}
 return score===100&&kind!=='vocabulary'?awardFreeze(result,now):result;
}
export const totalPoints=(p:Progress)=>Object.values(p.lessonResults??{}).reduce((sum,r)=>sum+r.best,0);

/** Vocabulary lessons record completion, without presenting an accuracy grade. */
export function finishVocabularyLesson(p:Progress,id:number,now=new Date()):Progress{return finishLesson(p,id,100,now,'vocabulary')}
