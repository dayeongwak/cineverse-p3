// mario 세계에서 사용할 수 있는 장치의 설정만 관리한다.
// 3D 메시 생성과 상태 저장은 공통 시스템에서 처리한다.
export default [
        {
            id: 'mario-question',
            area: 'mushroom',
            kind: 'question',
            x: -4.5,
            z: 7.0,
            name: '물음표 블록',
            color: '#f2c45e'
        },
        {
            id: 'peach-chest',
            area: 'peachCastle',
            kind: 'chest',
            x: 7.2,
            z: 5.6,
            name: '피치 성의 보물 상자',
            color: '#e2a7ba',
            inside: '왕국의 별 문장'
        },
        {
            id: 'jungle-lever',
            area: 'jungle',
            kind: 'lever',
            x: -3.4,
            z: 5.3,
            name: '콩 경기장의 장치 레버',
            color: '#79c48b'
        }
];
