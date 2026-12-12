'use strict';
const phonoPalette={"َ":["#A12F24","#FF9C90"],"ِ":["#205DA0","#9CCBFF"],"ُ":["#146B50","#85E2B8"],"ْ":["#505A65","#BBC5D0"],"ّ":["#733BA1","#D8B5FF"],"ٰ":["#A12F24","#FF9C90"],"ً":["#A12F24","#FF9C90"],"ٍ":["#205DA0","#9CCBFF"],"ٌ":["#146B50","#85E2B8"],"ٓ":["#865500","#FFD18A"]};
function phonoTokens(text){return Array.from(text,c=>({text:c,kind:Object.hasOwn(phonoPalette,c)?'mark':/\p{M}/u.test(c)?'other-mark':'base',colors:phonoPalette[c]||null}));}
if(typeof module!=='undefined')module.exports={phonoPalette,phonoTokens};
