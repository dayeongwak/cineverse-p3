/**
 * 장소 이름 뒤에 붙는 방향 조사(로/으로)를 고른다.
 * 받침이 없거나 ㄹ 받침이면 '로', 그 외 받침이 있으면 '으로'.
 */
export function directionParticle(name) {
  const value = String(name ?? '').trim().replace(/[\s.!?…,:;"'”’)}\]]+$/gu, '');
  const last = Array.from(value).at(-1) ?? '';
  const code = last.codePointAt(0);

  if (code !== undefined && code >= 0xac00 && code <= 0xd7a3) {
    const finalConsonant = (code - 0xac00) % 28;
    return finalConsonant === 0 || finalConsonant === 8 ? '로' : '으로';
  }

  // 숫자로 끝나는 장소 표지도 한국어 숫자 읽기를 기준으로 처리.
  const digitEnding = {
    '0': '으로', '1': '로', '2': '로', '3': '으로', '4': '로',
    '5': '로', '6': '으로', '7': '로', '8': '로', '9': '로',
  };
  return digitEnding[last] ?? '로';
}

export function destinationWithParticle(name) {
  const destination = String(name ?? '').trim() || '다음 장소';
  return `${destination}${directionParticle(destination)}`;
}

export function movingToMessage(name) {
  return `${destinationWithParticle(name)} 이동 중…`;
}
