export const MOODS={
  calm:'편안함', happy:'행복', sad:'슬픔', angry:'화남', nervous:'긴장', excited:'신남',
};
export const STYLES={
  lobby:{name:'영화관 드레스룸',height:1.77,colors:['#b695d8','#eabd95','#9d653e'],clothes:['나들이 의상','가디건'],hair:'twin'},
  wizard:{name:'호그와트 교복 거울',height:1.77,colors:['#393240','#e5b393','#42312c'],clothes:['교복 망토','기숙사 니트'],hair:'short'},
  spirit:{name:'목욕탕 탈의실',height:1.68,colors:['#c26157','#e8bf9d','#514039'],clothes:['목욕탕 작업복','직원 앞치마'],hair:'bun'},
  emotion:{name:'감정 변환 장치',height:1.62,colors:['#996acb','#f3c68b','#4c83c1'],clothes:['감정 탐험복','기억 정리복'],hair:'bob'},
  mario:{name:'버섯 왕국 의상 거울',height:1.71,colors:['#e6454f','#efbf9a','#59382d'],clothes:['모자와 멜빵','정비 작업복'],hair:'short'},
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

export function defaultLook(scope){
  const style=STYLES[scope];
  const [outfitColor,skin,hairColor]=style.colors;
  return {
    face:'soft', eyes:'soft', eyebrows:'soft', hair:style.hair??'short',
    outfit:'classic', accessory:'none',
    skin,hairColor,eyeColor:'#614e42',outfitColor,shoeColor:'#493c54',
  };
}

const wardrobePalettes={
  lobby:['#b695d8','#62aab3','#e48389','#e0b35c','#496e92','#765f91'],
  wizard:['#393240','#863b46','#385d4e','#405a89','#866735','#6b506e'],
  spirit:['#c26157','#d88072','#a9694d','#b97688','#79546f','#627a68'],
  emotion:['#996acb','#59b6be','#e9996f','#78a75a','#608bd3','#d36caa'],
  mario:['#e6454f','#389b61','#9760c0','#ea9b37','#3178c5','#db6f95'],
  frozen:['#3d809e','#7b6ca6','#567b60','#a65374','#65a9b9','#b7885d'],
};
const skinTones=['#f4d4bc','#e9b992','#d49a71','#b77755','#995b41','#764832','#583829'];
export function randomLook(scope,previous){
  const current={...defaultLook(scope),...previous};
  const pick=items=>items[Math.floor(Math.random()*items.length)];
  const look={...current};
  for(const [key,items] of Object.entries(choices)){
    look[key]=pick(items);
  }
  look.skin=pick(scope==='emotion'?['#f3c68b','#91cce7','#d1a1e4','#a9d694','#f1a2a5']:skinTones);
  look.hairColor=pick(scope==='emotion'?['#4c83c1','#705fc2','#b46b94','#468f87','#ae534d']:
      ['#302628','#574034','#8f563e','#bd854b','#d5b884','#a95d4a']);
  look.eyeColor=pick(['#513b32','#7d5d42','#42666f','#536d4b','#647999']);
  look.outfitColor=pick(wardrobePalettes[scope].filter(color=>color!==current.outfitColor));
  look.shoeColor=pick(['#483545','#314253','#694738','#393139','#786353']);
  return look;
}

export function readWardrobe(saved){
  const looks={},presets={};
  for(const key of Object.keys(STYLES)){
    const look=cleanLook(saved?.looks?.[key]);
    if(look)looks[key]=look;
    const slots=saved?.presets?.[key];
    if(Array.isArray(slots))presets[key]=Array.from({length:3},(_,index)=>cleanLook(slots[index]));
  }
  return {looks,presets,mood:Object.hasOwn(MOODS,saved?.mood)?saved.mood:'calm'};
}
