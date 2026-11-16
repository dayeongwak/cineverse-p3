export const MOODS={
  calm:'편안함', happy:'행복', sad:'슬픔', angry:'화남', nervous:'긴장', excited:'신남',
};
export const ANIMAL_FORMS=[
  {id:'fox',name:'여우',height:1.9,focus:1.42,radius:.35,colors:['#76a95a','#d78550','#f1dabb']},
  {id:'rabbit',name:'토끼',height:1.41,focus:1.08,radius:.26,colors:['#4289bb','#a9a5b3','#e8dce2']},
  {id:'bear',name:'곰',height:2.35,focus:1.76,radius:.43,colors:['#bf8060','#956849','#d6ae81']},
];
export const STYLES={
  lobby:{name:'영화관 드레스룸',height:1.77,colors:['#b695d8','#eabd95','#9d653e'],clothes:['나들이 의상','가디건'],hair:'twin'},
  wizard:{name:'호그와트 교복 거울',height:1.77,colors:['#393240','#e5b393','#42312c'],clothes:['교복 망토','기숙사 니트'],hair:'short'},
  spirit:{name:'목욕탕 탈의실',height:1.68,colors:['#c26157','#e8bf9d','#514039'],clothes:['목욕탕 작업복','직원 앞치마'],hair:'bun'},
  emotion:{name:'감정 변환 장치',height:1.62,colors:['#996acb','#f3c68b','#4c83c1'],clothes:['감정 탐험복','기억 정리복'],hair:'bob'},
  animal:{name:'사바나 센트럴 의상 거울',clothes:['도시 재킷','산책복']},
  frozen:{name:'아렌델 옷장',height:1.74,colors:['#3d809e','#eac5aa','#c88b51'],clothes:['겨울 외투','아렌델 조끼'],hair:'braid'},
};

const choices={
  face:['round','soft','slim'],
  eyes:['soft','wide','almond'],
  eyebrows:['soft','straight','defined'],
  hair:['short','bob','braid','bun','twin'],
  outfit:['classic','casual'],
  accessory:['none','glasses','scarf','badge'],
};
const colorKeys=['skin','hairColor','eyeColor','outfitColor','shoeColor'];
const isColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);

export function cleanLook(value){
  if(!value||typeof value!=='object')return null;
  const result={};
  for(const [key,items] of Object.entries(choices)){
    if(items.includes(value[key]))result[key]=value[key];
  }
  for(const key of colorKeys){
    if(isColor(value[key]))result[key]=value[key].toLowerCase();
  }
  return Object.keys(result).length?result:null;
}

export function lookKey(scope,form){
  return scope==='animal'?'animal/'+form:scope;
}

export function defaultLook(scope,form='fox'){
  const style=STYLES[scope];
  const [outfitColor,skin,hairColor]=style.colors??ANIMAL_FORMS.find(animal=>animal.id===form).colors;
  return {
    face:'soft', eyes:'soft', eyebrows:'soft', hair:style.hair??'short',
    outfit:'classic', accessory:'none',
    skin,hairColor,eyeColor:'#614e42',outfitColor,shoeColor:'#493c54',
  };
}

export function readWardrobe(saved){
  const keys=['lobby','wizard','spirit','emotion','frozen',...ANIMAL_FORMS.map(animal=>lookKey('animal',animal.id))];
  const looks={},presets={};
  for(const key of keys){
    const look=cleanLook(saved?.looks?.[key]);
    if(look)looks[key]=look;
    const slots=saved?.presets?.[key];
    if(Array.isArray(slots))presets[key]=Array.from({length:3},(_,index)=>cleanLook(slots[index]));
  }
  return {looks,presets,mood:Object.hasOwn(MOODS,saved?.mood)?saved.mood:'calm'};
}
