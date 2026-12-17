import {lessons,words,type Word} from './course';
import {courseLexemes} from './course-lexicon';

export type NewLessonWord=Word&{rawStep:number;familyKey:string};

// Keep the original course, IDs and raw lesson positions intact. A lexical
// family is introduced only at its earliest original occurrence, even when
// the family's preferred dictionary base occurs later (lessonA / lessonN).
const byLesson:NewLessonWord[][]=lessons.map(()=>[]);
for(const lexeme of courseLexemes){
 const firstId=Math.min(...lexeme.ids),source=words[firstId];
 const rawStep=lessons[source.lesson].words.findIndex(word=>word.id===firstId);
 if(rawStep<0)throw Error('Missing original lesson position for '+source.key);
 byLesson[source.lesson].push({...source,ar:lexeme.ar,ru:lexeme.ru,rawStep,familyKey:lexeme.key});
}
for(const lessonWords of byLesson)lessonWords.sort((a,b)=>a.rawStep-b.rawStep);

/** Canonical new vocabulary only; source IDs and raw positions are preserved. */
export function newLessonWords(id:number):NewLessonWord[]{
 return (byLesson[id]??[]).map(word=>({...word}));
}

/** Resume at the first new word not already passed in the legacy raw cursor. */
export function shortLessonCursor(id:number,rawStep:number):number{
 const lessonWords=byLesson[id]??[],index=lessonWords.findIndex(word=>word.rawStep>=rawStep);
 return index<0?lessonWords.length:index;
}

/** A brief check samples only new words from this lesson, spread across its vocabulary. */
export function lessonPracticeWords(id:number):NewLessonWord[]{
 const fresh=newLessonWords(id),count=Math.min(6,fresh.length);
 return Array.from({length:count},(_,index)=>fresh[count===1?0:Math.round(index*(fresh.length-1)/(count-1))]);
}
/** Empty topics have one completion screen; vocabulary gets at most six checks. */
export function shortLessonTotal(id:number):number{return Math.max(1,newLessonWords(id).length+lessonPracticeWords(id).length)}
