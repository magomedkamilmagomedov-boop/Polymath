'use strict';
function metaUpdate(previous,attempt,now=Date.now()){
if(![0.33,0.66,0.95].includes(attempt.confidence)||typeof attempt.correct!=='boolean'||typeof attempt.hinted!=='boolean')throw Error('Invalid attempt');
const p=previous||{streak:0,attempts:0,brierSum:0};
const streak=attempt.correct&&!attempt.hinted?p.streak+1:0;
const days=[0,1,3,7,14,30][Math.min(streak,5)];
return {streak,attempts:p.attempts+1,brierSum:p.brierSum+(attempt.confidence-Number(attempt.correct))**2,due:now+(days?days*86400000:600000),support:streak>=3?0:streak>=1?1:2,diagnostic:attempt.correct?(attempt.confidence<.66?'underconfidence':'correct'):(attempt.confidence>.66?'overconfidence':'review'),last:now};
}
if(typeof module!=='undefined')module.exports=metaUpdate;
