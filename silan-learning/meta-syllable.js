'use strict';
function diagnoseSyllable(expected,actual){const norm=s=>s.trim().toLowerCase().normalize('NFC');const split=s=>norm(s).match(/^([бтдкмлнрсзфхгвпшжч])([аиу])$/u);const e=split(expected),a=split(actual);if(!e||!a)return {status:'unclassified'};return {status:e[0]===a[0]?'correct':'review',consonant:e[1]===a[1],vowel:e[2]===a[2]};}
if(typeof module!=='undefined')module.exports=diagnoseSyllable;
