// emotion 세계에서 사용할 수 있는 장치의 설정만 관리한다.
// 3D 메시 생성과 상태 저장은 공통 시스템에서 처리한다.
export default [
        {
            id: 'emotion-panel',
            area: 'headquarters',
            kind: 'button',
            x: 2.3,
            z: 5.4,
            name: '감정 본부의 반응 버튼',
            color: '#e7a8ed'
        },
        {
            id: 'memory-cabinet',
            area: 'longterm',
            kind: 'cabinet',
            x: 4.4,
            z: 4.3,
            name: '기억 보관함',
            color: '#9e9cd9',
            inside: '빛나는 기억'
        }
];
