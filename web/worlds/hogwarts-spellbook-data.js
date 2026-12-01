// Persistent, room-independent spell progression. No WebGL or DOM dependency.
export const HOGWARTS_SPELLS = Object.freeze([
  Object.freeze({ id: 'lumos', label: '루모스', icon: '✨', description: '지팡이 끝을 밝히는 빛 마법', teacher: 'flitwick', teacherName: '플리트윅 교수', area: 'charms', areaName: '마법 주문 교실', color: '#ffe7a6', duration: 9 }),
  Object.freeze({ id: 'leviosa', label: '윙가르디움 레비오사', icon: '🪶', description: '연습 깃털을 공중에 띄우는 마법', teacher: 'flitwick', teacherName: '플리트윅 교수', area: 'charms', areaName: '마법 주문 교실', color: '#c6dcff', duration: 4.8 }),
  Object.freeze({ id: 'reparo', label: '레파로', icon: '📖', description: '흩어진 책 조각을 다시 모으는 마법', teacher: 'hermione', teacherName: '헤르미온느', area: 'library', areaName: '도서관', color: '#bdebd6', duration: 4.6 }),
  Object.freeze({ id: 'protego', label: '프로테고', icon: '🛡️', description: '주변에 보호막을 만드는 방어 마법', teacher: 'mcgonagall', teacherName: '맥고나걸 교수', area: 'great', areaName: '대연회장', color: '#99eaff', duration: 4.4 }),
  Object.freeze({ id: 'expelliarmus', label: '엑스펠리아르무스', icon: '⚡', description: '연습용 허수아비의 지팡이를 떨어뜨리는 주문', teacher: 'snape', teacherName: '스네이프 교수', area: 'dungeon', areaName: '지하 마법 약 교실', color: '#ffad91', duration: 4.6 }),
]);
export const HOGWARTS_SPELL_IDS = Object.freeze(HOGWARTS_SPELLS.map(item => item.id));
const ids = new Set(HOGWARTS_SPELL_IDS);

export function validWizardSpells(input) {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.filter(value => typeof value === 'string' && ids.has(value)))];
}
export function learnWizardSpell(existing, spell) {
  const learned = validWizardSpells(existing);
  return ids.has(spell) && !learned.includes(spell) ? [...learned, spell] : learned;
}
export function teacherSpells(world, area, actorId) {
  return world === 'wizard' ? HOGWARTS_SPELLS.filter(spell => spell.area === area && spell.teacher === actorId) : [];
}
