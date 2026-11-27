(function (root, factory) {
  const api=factory();
  if (typeof module==='object' && module.exports) module.exports=api;
  else root.SinotekaLogic=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const normalize=v=>String(v||'').toLocaleLowerCase('ru-RU').replace(/ё/g,'е').replace(/[^a-zа-я0-9\s-]/gi,' ').replace(/\s+/g,' ').trim();
  const stem=w=>w.startsWith('кита')?'кита':w.replace(/(иями|ами|ями|ого|ему|ому|иях|иям|ах|ях|ов|ев|ой|ый|ий|ая|ые|ое|ую|ом|ем|ие|ии|а|у|ы|и|е)$/,'');
  const synonyms={грант:['грант','стипенд'],стипенд:['грант','стипенд'],бесплатн:['бесплат','стипенд','грант'],вуз:['вуз','университет','институт'],университет:['вуз','университет','институт'],универ:['вуз','университет'],общаг:['общежит'],общежит:['общежит'],док:['документ'],хск:['hsk'],цска:['csca'],внж:['внж','вид на жительство','residence']};
  const stop=new Set(['в','во','на','по','как','и','с','со','для','из','ли','что','а','к','об','о','за']);
  function tokens(q){return normalize(q).split(' ').filter(w=>w&&!stop.has(w)).map(w=>{const s=stem(w);const key=Object.keys(synonyms).find(k=>s.startsWith(k));return key?synonyms[key]:[s];});}
  function score(entry,query){const groups=Array.isArray(query)?query:tokens(query);const title=normalize(entry.title);const hay=normalize(entry.title+' '+entry.description+' '+entry.category_name+' '+(entry.keywords||[]).join(' '));if(!groups.length)return 1;let n=0;for(const variants of groups){if(!variants.some(v=>hay.includes(v)))return -1;n+=variants.some(v=>title.includes(v))?5:1;}return n;}
  function budget(input){const v={};const keys=['months','tuition','housing','food','transport','personal','oneoff','stipend','stipendmonths','reserve','rate'];keys.forEach(k=>{const n=Number(input[k]);v[k]=Number.isFinite(n)?Math.max(0,Math.min(10000000,n)):0;});v.months=Math.min(120,Math.max(1,Math.trunc(v.months)));v.stipendmonths=Math.min(v.months,Math.max(0,Math.trunc(v.stipendmonths)));v.reserve=Math.min(100,v.reserve);const monthly=v.housing+v.food+v.transport+v.personal;const living=monthly*v.months;const expenses=v.tuition+v.oneoff+living;const reserve=expenses*v.reserve/100;const grant=v.stipend*v.stipendmonths;const total=Math.max(0,expenses+reserve-grant);return {input:v,monthly,living,expenses,reserve,grant,total,rubles:total*v.rate};}
  return {normalize,tokens,score,budget};
});
