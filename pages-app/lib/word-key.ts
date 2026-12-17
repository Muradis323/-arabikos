export const readingWordKey=(ar:string)=>ar.normalize('NFKC').replace(/ٱ/g,'ا').replace(/[\u0640\u064b-\u065f\u0670]/g,'').replace(/[^\u0621-\u063a\u0641-\u064a]/g,'');
export function dictionaryReadingKey(ar:string){const key=readingWordKey(ar);return key.startsWith('ال')&&key!=='الله'?key.slice(2):key}
/** Different meanings can share Arabic spelling; a new card must not overwrite history. */
export function unusedReadingCardKey(cards:Record<string,unknown>,ar:string){let key=ar,n=2;while(Object.prototype.hasOwnProperty.call(cards,key))key=ar+'#'+n++;return key}
