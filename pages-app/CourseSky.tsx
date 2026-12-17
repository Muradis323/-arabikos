
/** Decorative skyline drawn in layers so the landscape can settle as the path opens. */
export function CourseSky(){
 const id='medina-';
 const ref=(part:string)=>'#'+id+part;
 return <svg className="course-sky" viewBox="0 0 520 222" aria-hidden="true" focusable="false">
  <defs>
   <linearGradient id={id+'dome'}><stop stopColor="#c3dfbc"/><stop offset=".38" stopColor="#6eb59b"/><stop offset="1" stopColor="#23776c"/></linearGradient>
   <linearGradient id={id+'stone'}><stop stopColor="#fbe4ac"/><stop offset="1" stopColor="#b59564"/></linearGradient>
   <g id={id+'tower'} fill={'url('+ref('stone')+')'}>
    <path d="M-9 152L-7 52H7L9 152ZM-5 48V24L0 6L5 24V48Z"/>
    <path d="M-10 44H10V48L6 54H-6L-10 48ZM-12 87H12L8 95H-8Z" fill="#f5d697"/>
    <path d="M-6 34H6M-9 51H9M-8 58H8M-10 93H10M0 7V0" stroke="#d7af6a" strokeWidth="2"/>
    <path d="M-3 81V67Q0 58 3 67V81M-3 128V109Q0 100 3 109V128" fill="#487c70"/>
    <circle r="2.3" cy="4"/>
   </g>
   <g id={id+'palm'} fill="currentColor">
    <path d="M-5 120Q7 73-1 0L4 0Q16 65 6 120Z"/>
    {[-81,-51,-22,14,44,78].map(a=><path key={a} transform={'rotate('+a+')'} d="M0 1Q-8-29 26-44L17-31L17-36L9-24L8-29L3-15L1-18Z"/>)}
   </g>
   <path id={id+'star'} d="M0-6Q1-1 5 0Q1 1 0 6Q-1 1-5 0Q-1-1 0-6" fill="#ffda84"/>
  </defs>
  <g className="sky-lights">
   <circle cx="306" cy="114" r="86" fill="none" stroke="#edd59e" opacity=".35" strokeDasharray="1 5"/>
   <circle cx="306" cy="114" r="76" fill="#efce8f" opacity=".12" stroke="#ffe6b5"/>
   <circle cx="306" cy="114" r="64" fill="#f3d799"/>
   {[[110,109],[159,63],[234,23],[448,42],[493,69],[380,31],[208,92]].map(([x,y])=><use key={x} href={ref('star')} x={x} y={y}/>)}
   <path d="M151 99h129m-101-7h43m181-26h74M289 68q8-3 14 3q4-9 14-8m-61 11q6-2 9 3q3-6 9-6" fill="none" stroke="#fae1ae" opacity=".7" strokeLinecap="round"/>
  </g>
  <path fill="#528678" d="M0 222L103 172L152 159L196 122L257 151L326 114L371 136L446 88L498 122L520 102V222Z"/>
  <path fill="#326c64" d="M0 222L86 185L132 179L185 145L236 171L319 131L379 160L443 135L498 150L520 143V222Z"/>
  <g className="sky-city">
   <use href={ref('tower')} transform="translate(213 67) scale(.8)"/>
   <use href={ref('tower')} x="411" y="21"/>
   <use href={ref('tower')} transform="translate(268 23) scale(.95)"/>
   <path d="M166 184V166H225V145Q252 117 279 145V166H389V141H428V180Z" fill="#e0bd83"/>
   {[0,1,2,3,4,5,6,7].map(n=><path key={n} transform={'translate('+(160+n*41)+' 0)'} d="M0 172V161Q-1 149 18 141Q37 149 36 161V172" fill={'url('+ref('stone')+')'}/>)}
   <path d="M295 173V137H387V173Z" fill="#ead29d"/>
   <path d="M291 139C278 102 316 93 341 71C365 93 403 102 391 139Z" fill={'url('+ref('dome')+')'}/>
   {[-3,-2,-1,0,1,2,3].map(n=><path key={n} d={'M341 72Q'+(341+19*n)+' 110 '+(341+n*14)+' 138'} fill="none" stroke="#154839" opacity=".38"/>)}
   <path d="M341 72V54M290 139H392M296 144H386" stroke="#f2d493" strokeWidth="3"/>
   <circle cx="341" cy="66" r="4" fill="#e9c67e"/>
   <path d="M343 44a6 6 0 1 0 5 8a6 6 0 0 1-5-8" fill="#f8db99"/>
   {Array.from({length:10},(_,n)=><path key={n} transform={'translate('+(299+n*9)+' 0)'} d="M0 165V155Q3 147 6 155V165" fill="#27655a"/>)}
   <path d="M140 172H479V221H140Z" style={{fill:'url('+ref('stone')+')'}}/>
   <path stroke="#fad799" strokeWidth="3" d="M137 169H478"/>
   {Array.from({length:15},(_,n)=><path key={n} transform={'translate('+(144+n*22)+' 0)'} d="M0 206V189Q0 181 9 177Q18 181 18 189V206" fill="#1b5048"/>)}
  </g>
  <g fill="#143f39" color="#143f39">
   <use href={ref('palm')} transform="translate(149 154) scale(.6)"/>
   <use href={ref('palm')} transform="translate(465 119) scale(-.95 .95)"/>
   <use href={ref('palm')} transform="translate(504 151) scale(.67)"/>
   <path d="M0 222Q90 185 141 189T242 209T341 204T520 175V222Z"/>
  </g>
 </svg>
}
