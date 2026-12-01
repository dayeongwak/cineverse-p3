/** Readable display labels from the three active film layout definitions. */
const LABELS = Object.freeze({
  "wizard": {
    "privet": "프리벳가 4번지",
    "london": "런던 거리",
    "alley": "다이애건 앨리",
    "wands": "올리밴더 가게",
    "bank": "그린고트 은행",
    "kingsCross": "킹스크로스",
    "platform": "9와 ¾번 승강장",
    "station": "호그스미드역",
    "launch": "검은 호수 남쪽 선착장",
    "lake": "검은 호수 성 아래 선착장",
    "entry": "호그와트 입구 홀",
    "great": "대연회장",
    "stairs": "움직이는 대계단",
    "library": "호그와트 도서관",
    "charms": "마법 주문 교실",
    "dungeon": "지하 마법 약 교실",
    "corridor": "3층 금지된 복도",
    "mirror": "소망의 거울 방",
    "keys": "날아다니는 열쇠 방",
    "chess": "마법사 체스 방",
    "relic": "마법사의 돌 제단",
    "grounds": "호그와트 교정",
    "hut": "해그리드 오두막 앞",
    "hutRoom": "해그리드 오두막 내부",
    "forest": "금지된 숲",
    "pitch": "퀴디치 경기장"
  },
  "mario": {
    "mushroom": "버섯 왕국 · 피치 성 광장",
    "peachCastle": "피치 성 알현실",
    "jungle": "정글 왕국 · 콩 경기장",
    "rainbow": "레인보우 로드",
    "darklands": "다크 랜드 · 쿠파 요새",
    "peachGallery": "피치 성 왕실 갤러리",
    "peachTraining": "피치의 훈련장",
    "bowserKeep": "쿠파 성 왕좌 홀"
  },
  "frozen": {
    "market": "아렌델 시장과 항구",
    "causeway": "성으로 가는 다리",
    "court": "아렌델 성 안뜰",
    "foyer": "아렌델 성 중앙 현관",
    "chapel": "대관식 예배당",
    "ballroom": "대관식 연회장",
    "gallery": "위층 초상화 복도",
    "bedroom": "안나의 방",
    "docks": "성의 선착장",
    "forest": "눈 덮인 숲",
    "post": "오큰의 산장 앞",
    "shop": "오큰의 산장 상점",
    "icefield": "얼음 채집 호수",
    "trolls": "트롤의 바위 골짜기",
    "mountain": "북쪽 산과 얼음궁전",
    "iceHall": "얼음궁전 눈꽃 홀",
    "balcony": "얼음궁전 위층 발코니",
    "ravine": "얼음궁전 아래 협곡"
  }
});
export function albumAreaLabel(world,area) {
  return LABELS[world]?.[area] ?? String(area ?? '알 수 없는 장소');
}
