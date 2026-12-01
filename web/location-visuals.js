/** Event-driven chapter heading: no animation-frame listeners or DOM polling. */
const notice = document.createElement('div');
notice.id = 'movie-location-chapter';
notice.setAttribute('aria-live','polite');
notice.hidden = true;
notice.innerHTML = '<span class="movie-chapter-kicker"></span><strong class="movie-chapter-title"></strong><small class="movie-chapter-hint"></small>';
document.body.append(notice);
let hideTimer;
let previousPlace = '';
let previousAt = 0;
const names = {
  wizard: '마법학교와 비밀의 통로',
  spirit: '신들의 세계',
  emotion: '마음속 다섯 감정',
  mario: '버섯 왕국의 모험',
  frozen: '아렌델의 겨울',
};
window.addEventListener('movie-worlds-location', event => {
  const {world,area,recovered} = event.detail ?? {};
  if (!world || !area) return;
  const key = `${world}/${area}`;
  const now = performance.now();
  if (previousPlace === key && now - previousAt < 2000) return;
  previousPlace = key;
  previousAt = now;
  notice.querySelector('.movie-chapter-kicker').textContent = names[world] ?? '영화 속 세계';
  notice.querySelector('.movie-chapter-title').textContent = area;
  notice.querySelector('.movie-chapter-hint').textContent = recovered ? '장면 복구됨' : ''; 
  notice.hidden = false;
  notice.classList.remove('movie-chapter-show');
  // Trigger transition once per room arrival, not on every render tick.
  void notice.offsetWidth;
  notice.classList.add('movie-chapter-show');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { notice.hidden = true; }, recovered ? 1800 : 1200);
});
