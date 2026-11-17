// spirit 세계에서 사용할 수 있는 장치의 설정만 관리한다.
// 3D 메시 생성과 상태 저장은 공통 시스템에서 처리한다.
export default [
        {
            id: 'tunnel-cabinet',
            area: 'tunnel',
            kind: 'cabinet',
            x: 3.0,
            z: 4.7,
            name: '붉은 터널의 나무 보관함',
            color: '#945e4e',
            inside: '낡은 손전등'
        },
        {
            id: 'bath-drawer',
            area: 'baths',
            kind: 'drawer',
            x: -4.1,
            z: 4.7,
            name: '약탕의 수건 서랍',
            color: '#ae8565',
            inside: '깨끗한 수건'
        },
        {
            id: 'boiler-lever',
            area: 'boiler',
            kind: 'lever',
            x: 2.9,
            z: 2.6,
            name: '보일러실의 증기 조절 레버',
            color: '#c17e56'
        }
];
