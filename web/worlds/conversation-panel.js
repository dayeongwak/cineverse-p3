import { getConversation } from './conversations.js';
import { characterConversation } from './dialogue-personality.js';
import { giftOptionFor, receiveNpcGift } from './npc-gifts.js';
import { setDialoguePerformance, finishDialoguePerformance, listenerCue } from './dialogue-performance.js';
import { relationshipGreeting, friendshipInvitation } from './npc-relationship-behavior.js';
import { recalledConversation } from './npc-conversation-memory.js';

// Three accessible choices maximum. The remaining choices are reachable
// through an explicit "other topics" level instead of tiny page buttons.
export function conversationChoiceSlice(options, offset = 0) {
  const start = Math.max(0, Math.floor(offset / 2) * 2);
  if (options.length <= 3 && start === 0) return { entries: options, next: null, previous: null };
  const entries = options.slice(start, start + 2);
  return {
    entries,
    next: start + 2 < options.length ? start + 2 : null,
    previous: start > 0 ? start - 2 : null,
  };
}

// Keeps the original quests, gifts, purchases, and follow-ups intact.
export function createConversationPanel(extraOptions = () => [], {
  getFriendship = () => null, getMemory = () => null, rememberTopic = () => {},
  getWorld = () => null, getArea = () => null,
} = {}) {
  const card = document.createElement('section');
  card.className = 'world-dialogue cineverse-dialogue';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-labelledby', 'world-dialogue-speaker');
  card.hidden = true;
  const header = document.createElement('div');
  header.className = 'cineverse-dialogue-header';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'cineverse-dialogue-back';
  back.textContent = '‹ 이전';
  back.hidden = true;
  back.setAttribute('aria-label', '이전 대화 주제로');
  const nameBox = document.createElement('div');
  nameBox.className = 'cineverse-dialogue-identity';
  const name = document.createElement('div');
  name.id = 'world-dialogue-speaker';
  const role = document.createElement('div');
  role.className = 'cineverse-dialogue-role';
  nameBox.append(name, role);
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'cineverse-dialogue-close';
  closeButton.textContent = '×';
  closeButton.setAttribute('aria-label', '대화 종료 (Esc)');
  header.append(back, nameBox, closeButton);
  const choiceLine = document.createElement('div');
  choiceLine.className = 'world-dialogue-choice';
  choiceLine.hidden = true;
  const line = document.createElement('p');
  line.setAttribute('aria-live', 'polite');
  const buttons = document.createElement('div');
  buttons.className = 'world-dialogue-buttons';
  const footer = document.createElement('div');
  footer.className = 'cineverse-dialogue-footer';
  footer.textContent = '1–3 선택 · ↑↓ 이동 · Enter / Space 확인 · Esc 닫기';
  card.append(header, choiceLine, line, buttons, footer);
  document.body.append(card);

  const invitation = document.createElement('div');
  invitation.className = 'cineverse-npc-invitation';
  invitation.setAttribute('role', 'status');
  invitation.hidden = true;
  document.body.append(invitation);

  let links = [];
  let visibleLinks = [];
  let offset = 0;
  let onClose = null;
  let previousFocus = null;
  let dialogueActor = null;
  let invitationTimer = null;

  function clearInvitation() {
    if (invitationTimer != null) clearTimeout(invitationTimer);
    invitationTimer = null;
    invitation.hidden = true;
  }

  function renderChoices(moveFocus = true) {
    const section = conversationChoiceSlice(links, offset);
    visibleLinks = [...section.entries];
    if (section.next !== null) visibleLinks.push([
      offset === 0 ? '다른 주제 이야기하기 ›' : '다음 주제 보기 ›',
      () => { offset = section.next; renderChoices(); },
    ]);
    const choices = visibleLinks.map(([label], index) => {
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
    back.hidden = section.previous === null;
    if (moveFocus) choices[0]?.focus({ preventScroll: true });
  }

  back.addEventListener('click', () => {
    if (offset <= 0) return;
    offset = Math.max(0, offset - 2);
    renderChoices();
  });
  closeButton.addEventListener('click', () => close());

  function close() {
    if (!onClose) return;
    const callback = onClose;
    onClose = null;
    links = [];
    visibleLinks = [];
    offset = 0;
    card.hidden = true;
    document.body.classList.remove('cineverse-dialogue-open');
    finishDialoguePerformance(dialogueActor);
    dialogueActor = null;
    previousFocus?.focus?.({ preventScroll: true });
    previousFocus = null;
    callback();
  }

  function pick(index) {
    visibleLinks[index]?.[1]();
  }

  function show(text, options, asked, phase = 'reply') {
    line.textContent = text;
    const cue = setDialoguePerformance(dialogueActor, text, phase);
    if (cue && typeof CustomEvent !== 'undefined' &&
      typeof globalThis.dispatchEvent === 'function') {
      globalThis.dispatchEvent(new CustomEvent('movie-worlds-dialogue-reaction', {
        detail: listenerCue(cue),
      }));
    }
    choiceLine.hidden = !asked;
    choiceLine.textContent = asked || '';
    links = options;
    offset = 0;
    renderChoices();
  }

  function open(actor, onFinish) {
    if (!actor || onClose) return;
    if (dialogueActor && dialogueActor !== actor) finishDialoguePerformance(dialogueActor);
    clearInvitation();
    dialogueActor = actor;
    const { greeting, topics } = characterConversation(actor, getConversation(actor));
    previousFocus = document.activeElement;
    onClose = typeof onFinish === 'function' ? onFinish : () => {};
    name.textContent = actor.name;
    role.textContent = actor.role || '영화 속 등장인물';
    if (typeof CustomEvent !== 'undefined' &&
        typeof globalThis.dispatchEvent === 'function') {
      globalThis.dispatchEvent(new CustomEvent('cineverse-npc-met', {
        detail: { id: String(actor.id ?? actor.name), name: actor.name },
      }));
    }
    card.hidden = false;
    document.body.classList.add('cineverse-dialogue-open');
    const relatedGreeting = relationshipGreeting(greeting, getFriendship(actor), actor);
    // Old conversations are recalled only when the player actually chose their
    // question; story characters never claim the player did something unrecorded.
    const recall = recalledConversation(getMemory(actor), topics, getWorld(), getArea());
    const goodbye = ['대화를 마칠게', close];
    let firstGreeting = true;
    const reopen = () => {
      const introduction = firstGreeting
        ? (recall.summary ? `${relatedGreeting}\n${recall.summary}` : relatedGreeting)
        : '다른 이야기도 나눠 볼까?';
      firstGreeting = false;
      show(introduction, options.filter(([label]) =>
        !(label.startsWith('선물 받기') || label.startsWith('구매하기')) || giftOptionFor(actor)),
      '', 'greeting');
    };
    const followUp = (follow, second) => show(second,
      [['다른 얘기를 할래', reopen], goodbye], follow, 'followup');
    const options = topics.map(([ask, reply, follow, second]) => [
      ask, () => {
        rememberTopic(actor, ask);
        show(reply, [
          [follow, () => followUp(follow, second)],
          ['다른 얘기를 할래', reopen], goodbye,
        ], ask);
      },
    ]);
    const gift = giftOptionFor(actor);
    if (gift) options.unshift([
      gift.costCoins ? `구매하기 · ${gift.name} (별 코인 ${gift.costCoins}개)` : `선물 받기 · ${gift.name}`,
      () => {
        const result = receiveNpcGift(actor);
        show(result.message, [['고마워! 다른 얘기도 할래', reopen], goodbye], '선물 교환', 'gift');
      },
    ]);
    // Story and activity options keep their original handlers and precedence.
    const extra = extraOptions(actor);
    for (const [label, action] of extra) options.unshift([label, () => {
      close();
      action();
    }]);
    // Keep scripted quests, purchases and activities before optional memories.
    // Only offer recollection when a saved topic still matches this NPC or an
    // actual shared activity was recorded for this same NPC in this film.
    const memories = [];
    if (recall.topic) {
      const [ask, reply, follow, second] = recall.topic;
      memories.push(['💬 지난 이야기 이어가기', () => show(
        `전에 ‘${ask}’라고 이야기했지. ${reply}`,
        [[follow, () => followUp(follow, second)], ['다른 얘기를 할래', reopen], goodbye],
        '', 'recall')]);
    }
    if (recall.activity) memories.push(['✨ 함께한 추억 떠올리기', () => show(
      recall.activityReply,
      [['다음에도 같이 구경하자', () => show(
        '좋아! 또 다른 장소에서 새로운 추억을 만들어 보자.',
        [['다른 얘기를 할래', reopen], goodbye], '', 'reply')],
      ['다른 얘기를 할래', reopen], goodbye], '', 'recall')]);
    options.splice(extra.length, 0, ...memories);
    options.push(goodbye);
    reopen();
  }

  function handleKey(event) {
    if (!onClose) return false;
    const { code } = event;
    const number = /^(?:Digit|Numpad)([1-3])$/.exec(code);
    if (number) {
      if (!event.repeat) pick(Number(number[1]) - 1);
      return true;
    }
    if (code === 'Escape') {
      if (!event.repeat) close();
      return true;
    }
    // E is reserved for STARTING an interaction, not ending a dialogue.
    if (code === 'KeyE') return true;
    if (code === 'Backspace' || code === 'ArrowLeft') {
      if (!event.repeat && offset > 0) back.click();
      return true;
    }
    if (code === 'Enter' || code === 'Space') {
      if (!event.repeat) {
        const focused = document.activeElement;
        const target = card.contains(focused) && focused?.tagName === 'BUTTON'
          ? focused : buttons.firstElementChild;
        target?.click();
      }
      return true;
    }
    if (code === 'Tab' || code === 'ArrowUp' || code === 'ArrowDown') {
      const controls = Array.from(buttons.children);
      if (!back.hidden) controls.push(back);
      controls.push(closeButton);
      if (!controls.length) return true;
      const focus = controls.indexOf(document.activeElement);
      const direction = event.shiftKey || code === 'ArrowUp' ? -1 : 1;
      controls[(focus + direction + controls.length) % controls.length]
        .focus({ preventScroll: true });
      return true;
    }
    // Consume all other gameplay keys while the conversation is active.
    return true;
  }

  globalThis.addEventListener?.('movie-worlds-npc-invitation', event => {
    const actor = event.detail?.actor;
    if (!actor || onClose || !card.hidden) return;
    invitation.textContent = friendshipInvitation(actor, Number(event.detail?.level) || 0);
    invitation.hidden = false;
    if (invitationTimer != null) clearTimeout(invitationTimer);
    invitationTimer = setTimeout(() => { invitation.hidden = true; invitationTimer = null; }, 4200);
  });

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