
import { getConversation } from './conversations.js';
import { giftOptionFor, receiveNpcGift } from './npc-gifts.js';

export function createConversationPanel(extraOptions = () => []) {
  const card = document.createElement('section');
  card.className = 'world-dialogue';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-labelledby', 'world-dialogue-speaker');
  card.hidden = true;

  const name = document.createElement('div');
  name.id = 'world-dialogue-speaker';
  const choiceLine = document.createElement('div');
  choiceLine.className = 'world-dialogue-choice';
  choiceLine.hidden = true;
  const line = document.createElement('p');
  line.setAttribute('aria-live', 'polite');
  const buttons = document.createElement('div');
  buttons.className = 'world-dialogue-buttons';
  card.append(name, choiceLine, line, buttons);
  document.body.append(card);

  let links = [];
  let onClose = null;
  let previousFocus = null;

  function close() {
    if (!onClose) return;
    const callback = onClose;
    onClose = null;
    links = [];
    card.hidden = true;
    previousFocus?.focus?.({ preventScroll: true });
    previousFocus = null;
    callback();
  }

  function pick(index) {
    links[index]?.[1]();
  }

  function show(text, options, asked) {
    line.textContent = text;
    choiceLine.hidden = !asked;
    choiceLine.textContent = asked || '';
    links = options;
    const choices = options.map(([label], index) => {
      const button = document.createElement('button');
      button.type = 'button';
      const key = document.createElement('kbd');
      key.textContent = String(index + 1);
      const caption = document.createElement('span');
      caption.textContent = label;
      button.append(key, caption);
      button.addEventListener('click', () => pick(index));
      return button;
    });
    buttons.replaceChildren(...choices);
    choices[0]?.focus({ preventScroll: true });
  }

  function open(actor, onFinish) {
    const { greeting, topics } = getConversation(actor);
    previousFocus = document.activeElement;
    onClose = onFinish;
    name.textContent = actor.name + ' · ' + actor.role;
    card.hidden = false;
    const goodbye = ['다음에 또 얘기해', close];
    const reopen = () => show(greeting, options.filter(([label]) => !(label.startsWith('선물 받기') || label.startsWith('구매하기')) || giftOptionFor(actor)));
    const options = topics.map(([ask, reply, follow, second]) => [
      ask, () => show(reply, [
        [follow, () => show(second, [['다른 얘기를 할래', reopen], goodbye], follow)],
        ['다른 얘기를 할래', reopen], goodbye,
      ], ask),
    ]);
    // An actual 3D item is transferred into the player's world inventory.
    // Gifts are offered only once and never copied into another film world.
    const gift = giftOptionFor(actor);
    if (gift) {
      options.unshift([
        gift.costCoins ? `구매하기 · ${gift.name} (별 코인 ${gift.costCoins}개)` : `선물 받기 · ${gift.name}`,
        () => {
          const result = receiveNpcGift(actor);
          show(result.message, [['고마워! 다른 얘기도 할래', reopen], goodbye], '선물 교환');
        },
      ]);
    }
    const activities = extraOptions(actor);
    for (const [label, action] of activities) {
      options.unshift([label, () => {
        close();
        action();
      }]);
    }
    options.push(goodbye);
    reopen();
  }

  function handleKey(event) {
    if (!onClose) return false;
    const { code } = event;
    const number = /^(?:Digit|Numpad)([1-9])$/.exec(code);
    if (number) {
      if (!event.repeat) pick(Number(number[1]) - 1);
      return true;
    }
    if (code === 'Escape' || code === 'KeyE') {
      if (!event.repeat) close();
      return true;
    }
    if (code === 'Tab' || code === 'ArrowUp' || code === 'ArrowDown') {
      const options = Array.from(buttons.children);
      if (!options.length) return true;
      const focus = options.indexOf(document.activeElement);
      const direction = event.shiftKey || code === 'ArrowUp' ? -1 : 1;
      options[(focus + direction + options.length) % options.length].focus({ preventScroll: true });
      return true;
    }
    return false;
  }

  return { get openNow() { return onClose !== null; }, open, close, handleKey };
}

export function createPlacePanel() {
  const card = document.createElement('section');
  card.className = 'world-places';
  card.hidden = true;
  const title = document.createElement('h2');
  const list = document.createElement('ul');
  card.append(title, list);
  document.body.append(card);
  let rows = [];

  function open(world, places) {
    title.textContent = world.label + ' · 장소';
    rows = places.map(([label, x, z]) => {
      const row = document.createElement('li');
      const name = document.createElement('span');
      const bearing = document.createElement('span');
      name.textContent = label;
      row.append(name, bearing);
      return { row, bearing, x, z };
    });
    list.replaceChildren(...rows.map(({ row }) => row));
    card.hidden = false;
  }

  function close() { card.hidden = true; }

  function update(position) {
    if (card.hidden) return;
    for (const { bearing, x, z } of rows) {
      const dx = x - position.x;
      const dz = z - position.z;
      const distance = Math.round(Math.hypot(dx, dz));
      if (distance <= 4) {
        bearing.textContent = '근처';
      } else {
        const horizontal = Math.abs(dx) > 2.5 && Math.abs(dx) > Math.abs(dz) * .48 ? (dx < 0 ? '서' : '동') : '';
        const vertical = Math.abs(dz) > 2.5 && Math.abs(dz) > Math.abs(dx) * .48 ? (dz < 0 ? '북' : '남') : '';
        bearing.textContent = vertical + horizontal + '쪽 ' + distance + ' m';
      }
    }
  }

  return { get openNow() { return !card.hidden; }, open, close, update };
}
