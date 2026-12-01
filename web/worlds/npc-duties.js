// Morning, afternoon, evening and night. Coordinates are local to the named room.
const duty=(area,x,z,action,yaw,activity)=>({area,x,z,action,yaw,activity});

export const NPC_DUTIES={
  wizard:{
    harry:[
      duty('great',-1.68,3.4,'eat',Math.PI/2,'아침 식사를 하는 중'),
      duty('entry',1.4,-3.9,'wand',Math.PI,'지팡이 주문을 연습하는 중'),
      duty('great',-1.68,-3.7,'book',-Math.PI/2,'수업 노트를 복습하는 중'),
      duty('great',-1.68,5.6,'book',Math.PI/2,'과제를 마무리하는 중'),
    ],
    hermione:[
      duty('library',1.85,-5.6,'book',0,'도서관에서 공부하는 중'),
      duty('charms',-1.6,2.65,'wand',Math.PI,'주문 수업에 참여하는 중'),
      duty('library',1.85,.3,'book',0,'주문 참고서를 읽는 중'),
      duty('library',1.85,4.2,'write',Math.PI,'숙제를 정리하는 중'),
    ],
    mcgonagall:[
      duty('great',7.95,-10.2,'look',0,'대연회장의 학생들을 살피는 중'),
      duty('entry',-2.6,-4.2,'greet',0,'수업에 가는 학생들을 안내하는 중'),
      duty('entry',1.5,4.7,'book',Math.PI,'다음 날 변신술 수업을 준비하는 중'),
      duty('great',9.05,-6.75,'write',-Math.PI/2,'기숙사 점수를 정리하는 중'),
    ],
  },
  spirit:{
    haku:[
      duty('bridge',-1.1,4.0,'look',0,'붉은 다리에서 길을 안내하는 중'),
      duty('lobby',-1.1,4.0,'greet',0,'목욕탕 입구를 안내하는 중'),
    ],
    chihiro:[
      duty('baths',2.76,4.25,'scrub',Math.PI,'약탕 바닥을 닦는 중'),
      duty('lobby',3.75,4.9,'carry',0,'접수 홀에 깨끗한 수건을 가져다두는 중'),
      duty('baths',2.76,-3.83,'carry',-Math.PI/2,'손님용 목욕용품을 나르는 중'),
      duty('quarters',1.95,.3,'eat',0,'직원 숙소에서 쉬는 중'),
    ],
    lin:[
      duty('quarters',-2.73,-4.21,'carry',0,'직원 숙소에서 수건을 챙기는 중'),
      duty('baths',-2.7,2.95,'greet',0,'약탕 손님을 맞이하는 중'),
      duty('baths',-2.75,-4.15,'scrub',Math.PI/2,'다음 손님을 위해 약탕을 손질하는 중'),
      duty('quarters',-2.73,4.55,'eat',0,'하루 일을 마치고 식사하는 중'),
    ],
    kamaji:[
      duty('boiler',-1.56,-1.4,'stoke',Math.PI,'보일러에 석탄을 넣는 중'),
      duty('boiler',.6,-1.4,'lever',Math.PI,'탕으로 보낼 온수를 조절하는 중'),
      duty('boiler',-1.56,-1.4,'stoke',Math.PI,'보일러의 불을 다시 지피는 중'),
      duty('boiler',.6,-1.4,'write',Math.PI,'약탕 재료와 온도를 기록하는 중'),
    ],
  },
  emotion:{
    joy:[
      duty('headquarters',-2.28,-.79,'lever',Math.PI,'라일리의 하루를 시작하는 중'),
      duty('walkway',.98,4.3,'memory',Math.PI/2,'성격섬으로 보낼 기억을 옮기는 중'),
      duty('headquarters',-5.2,-.79,'memory',Math.PI/2,'하루 동안의 좋은 기억을 분류하는 중'),
      duty('headquarters',-4.25,2.4,'write',Math.PI,'다음 날을 준비하는 중'),
    ],
    sadness:[
      duty('headquarters',-7.81,-7.8,'book',0,'감정 통제실에서 안내서를 읽는 중'),
      duty('headquarters',-7.81,-3.28,'memory',0,'슬픈 기억을 살펴보는 중'),
      duty('walkway',-.98,4.35,'memory',Math.PI,'되돌아온 기억을 받는 중'),
      duty('headquarters',-7.81,1.05,'write',Math.PI,'보관한 기억의 목록을 정리하는 중'),
    ],
    anger:[
      duty('headquarters',.95,-4.55,'lever',0,'감정 콘솔을 조작하는 중'),
      duty('headquarters',1.9,-5.2,'argue',0,'감정 회의에서 의견을 내는 중'),
      duty('headquarters',3.42,1.55,'write',Math.PI,'신경 쓰였던 일을 기록하는 중'),
      duty('headquarters',1.9,-5.2,'look',0,'야간 콘솔을 살피는 중'),
    ],
    fear:[
      duty('headquarters',7.71,-7.45,'write',0,'위험한 상황을 점검하는 중'),
      duty('headquarters',7.71,-3.05,'look',Math.PI,'라일리 주변의 위험을 살피는 중'),
      duty('headquarters',3.05,-.78,'lever',Math.PI,'위험 신호 제어 장치를 점검하는 중'),
      duty('headquarters',7.71,1.8,'write',Math.PI,'예방 방법을 적는 중'),
    ],
    disgust:[
      duty('headquarters',3.12,-.82,'lever',Math.PI,'좋지 않은 신호를 거르는 중'),
      duty('headquarters',6.38,-.82,'argue',Math.PI,'감정 회의에 참여하는 중'),
      duty('headquarters',6.38,-3.8,'look',0,'라일리 주변을 살피는 중'),
      duty('headquarters',3.12,-.82,'lever',Math.PI,'콘솔을 다시 조절하는 중'),
    ],
  },
  mario:{
    toad:[
      duty('mushroom',2.05,7.78,'greet',0,'광장에서 방문객을 맞이하는 중'),
      duty('mushroom',4.83,1.24,'carry',0,'버섯 마을의 물건을 옮기는 중'),
      duty('peachCastle',-3.37,6.70,'greet',0,'알현실 입구를 안내하는 중'),
      duty('mushroom',2.12,4.21,'look',0,'광장 통로를 살피는 중'),
    ],
    mario:[
      duty('mushroom',-2.16,5.05,'greet',0,'광장에서 키노피오를 돕는 중'),
      duty('peachCastle',-4.90,5.40,'greet',0,'피치 성에 들른 중'),
      duty('mushroom',5.30,3.68,'trade',Math.PI/2,'파이프로 갈 준비를 하는 중'),
      duty('mushroom',-2.76,.38,'scrub',0,'정비 도구를 점검하는 중'),
    ],
    peach:[
      duty('peachCastle',1.98,-6.36,'greet',0,'왕좌 앞에서 손님을 맞이하는 중'),
      duty('mushroom',-3.37,-7.65,'greet',0,'성 앞 광장에서 주민들을 만나는 중'),
      duty('peachCastle',3.92,-6.8,'write',Math.PI,'왕국 소식을 정리하는 중'),
      duty('peachCastle',.90,-6.62,'book',Math.PI,'다음 날의 알현 일정을 읽는 중'),
    ],
    dk:[
      duty('jungle',1.79,.16,'greet',0,'콩 경기장의 관람객을 맞이하는 중'),
      duty('jungle',2.55,1.82,'carry',0,'경기 도구를 옮기는 중'),
      duty('jungle',.55,-3.0,'look',0,'다음 경기를 준비하는 중'),
      duty('jungle',-2.48,2.04,'greet',0,'경기가 끝나고 관람객에게 인사하는 중'),
    ],
  },
  frozen:{
    anna:[
      duty('ballroom',1.45,-1.75,'greet',0,'대관식에서 엘사와 한스 이야기를 나누는 중'),
      duty('ballroom',2.91,2.54,'greet',0,'축하 손님들을 맞이하는 중'),
      duty('ballroom',1.45,-1.75,'look',Math.PI,'언니의 마음을 살피는 중'),
      duty('ballroom',2.91,-4.43,'look',0,'대관식 연회장을 살피는 중'),
    ],
    elsa:[
      duty('ballroom',-2.6,-1.9,'look',0,'대관식 연회장에 참석한 중'),
      duty('ballroom',-2.2,-2.7,'look',Math.PI,'안나의 선택을 걱정하는 중'),
      duty('ballroom',-2.6,-1.9,'look',0,'손님들에게 인사하는 중'),
      duty('ballroom',-2.2,-2.7,'look',Math.PI,'안나를 기다리는 중'),
    ],
    kristoff:[
      duty('icefield',4.25,5,'carry',0,'호수에서 얼음을 채집하는 중'),
      duty('forest',5.35,-5.0,'carry',0,'숲길을 따라 얼음 짐을 옮기는 중'),
      duty('icefield',4.25,-3.84,'trade',0,'운반할 얼음 조각을 골라내는 중'),
      duty('forest',5.35,-1.65,'look',0,'다음 날 쓸 눈길을 살피는 중'),
    ],
  },
};
