// frozen 세계에서 사용할 수 있는 장치의 설정만 관리한다.
// 3D 메시 생성과 상태 저장은 공통 시스템에서 처리한다.
export default [
        {
            id: 'arendelle-chest',
            area: 'market',
            kind: 'chest',
            x: 4.5,
            z: 6.5,
            name: '아렌델의 나무 보물 상자',
            color: '#8c6a5b',
            inside: '겨울 장갑'
        },
        {
            id: 'royal-cabinet',
            area: 'foyer',
            kind: 'cabinet',
            x: 4.3,
            z: 3.3,
            name: '왕궁의 장식장',
            color: '#a8b3d2',
            inside: '아렌델의 왕실 문장'
        },
        {
            id: 'ice-switch',
            area: 'iceHall',
            kind: 'lever',
            x: 3.7,
            z: 5.6,
            name: '얼음 궁전의 결정 스위치',
            color: '#9ddfeb'
        }
];
