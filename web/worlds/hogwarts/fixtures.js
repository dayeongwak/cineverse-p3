// wizard 세계에서 사용할 수 있는 장치의 설정만 관리한다.
// 3D 메시 생성과 상태 저장은 공통 시스템에서 처리한다.
export default [
        {
            id: 'kings-locker',
            area: 'kingsCross',
            kind: 'cabinet',
            x: -5.2,
            z: 5.9,
            name: '승강장 여행 보관함',
            color: '#766b70',
            inside: '여행용 트렁크'
        },
        {
            id: 'library-chest',
            area: 'library',
            kind: 'chest',
            x: 4.6,
            z: 4.9,
            name: '마법 도서관의 비밀 상자',
            color: '#70535e',
            inside: '오래된 마법 두루마리'
        },
        {
            id: 'charms-lever',
            area: 'charms',
            kind: 'lever',
            x: -4.1,
            z: 4.1,
            name: '마법 실습실의 수정 스위치',
            color: '#b59dd9'
        }
];
