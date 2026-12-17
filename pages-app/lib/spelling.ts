import {isWordLearned,type Progress} from './course';
import {unifiedDictionary} from './unified-dictionary';
import {canonicalCourseWord,courseLexemeForWord} from './course-lexicon';
export const isMark=(token:string)=>/^[\u064B-\u065F\u0670]$/.test(token);
export const spellingTokens=(word:string)=>Array.from(word.normalize('NFC'));
export const matchesSpelling=(tokens:string[],word:string)=>tokens.join('').normalize('NFC')===word.normalize('NFC');
export function weakWords(p:Progress){return unifiedDictionary(p).filter(e=>!e.mastered&&e.courseIds.length&&e.courseIds.some(id=>{const r=p.reviews[id];return r&&!r.spellingCleared&&(r.lastKnown===false||(r.misses??0)>0)})).map(e=>canonicalCourseWord(e.courseIds[0])!).sort((a,b)=>(p.reviews[a.id]?.level??0)-(p.reviews[b.id]?.level??0));}

export function clearDifficultWord(p:Progress,id:number,withoutHint:boolean):Progress{
 if(!withoutHint||!isWordLearned(p,id))return p;const reviews={...p.reviews};let changed=false;
 for(const related of courseLexemeForWord(id)?.ids??[id])if(isWordLearned(p,related)&&reviews[related]){reviews[related]={...reviews[related],spellingCleared:true};changed=true}
 return changed?{...p,reviews}:p;
}
