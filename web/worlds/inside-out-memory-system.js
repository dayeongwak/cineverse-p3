import * as THREE from 'three';
import { RILEY_SHOT_TITLES } from './riley-view.js';

// Memory orbs are small, saved snapshots of Riley's authored viewpoint scenes.
// Their metadata survives reloads; the world screen replays the matching scene.
export const MEMORY_STORAGE_KEY = 'movie-worlds-inside-out-orbs-v1';
export const MEMORY_SHOTS = RILEY_SHOT_TITLES;
export const MEMORY_EMOTIONS = Object.freeze([
  { id: 'joy', label: '기쁨', color: '#ffd75d' },
  { id: 'sadness', label: '슬픔', color: '#77c9ff' },
  { id: 'anger', label: '분노', color: '#ff7972' },
  { id: 'fear', label: '두려움', color: '#c7a0f0' },
  { id: 'disgust', label: '까칠함', color: '#a7e68e' },
  { id: 'anxiety', label: '불안', color: '#ffc18d' },
  { id: 'curiosity', label: '호기심', color: '#8aebd4' },
]);
const emotionById = id => MEMORY_EMOTIONS.find(item => item.id === id) ?? MEMORY_EMOTIONS[0];
export const MAX_MEMORY_ORBS = 36;
const MAX_ORBS = MAX_MEMORY_ORBS;
const cleanText = (value, limit) => String(value ?? '').trim().slice(0, limit);

// Every scene offers a hopeful and a difficult moment. Both create memories
// automatically, even when the player never types a note into the form.
export const MEMORY_MOMENTS = Object.freeze([
  { id: 'dinner', shotIndex: 0, title: '가족과 마주 앉은 저녁',
    hopeful: '함께 식사하면서 가족의 웃음을 기억했어.',
    difficult: '낯선 도시에서 가족과 마음이 엇갈렸어.' },
  { id: 'school', shotIndex: 1, title: '새 학교의 첫날',
    hopeful: '새 친구가 먼저 인사를 건네주었어.',
    difficult: '교실에서 고향 생각이 나 눈물이 났어.' },
  { id: 'hockey', shotIndex: 2, title: '하키 링크의 도전',
    hopeful: '팀과 함께 골을 넣고 하이파이브했어.',
    difficult: '실수했지만 팀원들이 다시 일으켜 주었어.' },
  { id: 'friends', shotIndex: 3, title: '공원에서 만난 친구들',
    hopeful: '친구들과 신나게 놀고 웃었어.',
    difficult: '친구를 기다리는 동안 외로움을 느꼈어.' },
  { id: 'moving', shotIndex: 4, title: '새집에 이사 온 날',
    hopeful: '새 방에 익숙한 사진을 놓으니 마음이 놓였어.',
    difficult: '떠나온 집이 그리워졌지만 새로운 하루도 시작됐어.' },
]);

export function normalizeEmotionMix(input, fallback = 'joy') {
  const entries = input && typeof input === 'object' && !Array.isArray(input)
    ? MEMORY_EMOTIONS.map(row => [row.id, Number(input[row.id])])
      .filter(([, amount]) => Number.isFinite(amount) && amount > 0)
    : [];
  if (!entries.length) return { [emotionById(fallback).id]: 1 };
  const total = entries.reduce((sum, [, amount]) => sum + amount, 0);
  return Object.fromEntries(entries.map(([key, amount]) => [key, Number((amount / total).toFixed(4))]));
}

export function dominantMemoryEmotion(mix, fallback = 'joy') {
  return Object.entries(normalizeEmotionMix(mix, fallback))
    .sort((a, b) => b[1] - a[1])[0][0];
}

export function memoryOrbColors(record) {
  const mix = normalizeEmotionMix(record?.emotionMix, record?.emotion);
  const sorted = Object.entries(mix).sort((a, b) => b[1] - a[1]);
  return [emotionById(sorted[0]?.[0]).color,
    emotionById(sorted[1]?.[0] ?? sorted[0]?.[0]).color];
}

export function createMomentMemory(momentId, outcome = 'hopeful', override = {}) {
  const moment = MEMORY_MOMENTS.find(row => row.id === momentId);
  if (!moment || !['hopeful', 'difficult'].includes(outcome)) return null;
  const hopeful = outcome === 'hopeful';
  const emotionMix = hopeful ? { joy: .8, curiosity: .2 }
    : { sadness: .55, joy: .3, fear: .15 };
  const payload = {
    title: moment.title, note: hopeful ? moment.hopeful : moment.difficult,
    shotIndex: moment.shotIndex, emotion: hopeful ? 'joy' : 'sadness',
    emotionMix, eventKey: `riley-${moment.id}-${outcome}`, automatic: true,
    ...override,
  };
  return payload;
}

export function memoryIslandLevels(records) {
  const archived = records.filter(record => record.sent && record.arrived !== false);
  const core = archived.filter(record => record.core);
  const count = index => Math.min(1, core.filter(record => record.shotIndex === index).length);
  const mixed = archived.filter(record => Object.keys(normalizeEmotionMix(record.emotionMix, record.emotion)).length > 1).length;
  const sorted = archived.filter(record => record.sorted).length;
  return Object.freeze({
    family: count(0) || count(4), friendship: count(1) || count(3), hockey: count(2),
    honesty: Math.min(1, sorted / 2), play: Math.min(1, mixed / 2),
  });
}

export function memoryArchiveMission(records) {
  const archived = records.filter(record => record.sent && record.arrived !== false);
  const scenes = new Set(archived.map(record => record.shotIndex));
  const sorted = archived.filter(record => record.sorted).length;
  const cores = archived.filter(record => record.core).length;
  const mixed = archived.filter(record => Object.keys(normalizeEmotionMix(record.emotionMix, record.emotion)).length > 1).length;
  return { archived: archived.length, scenes: scenes.size, sorted, cores, mixed,
    complete: scenes.size >= 3 && sorted >= 2 && cores >= 3 && mixed >= 2 };
}

export function createMemoryOrbStore(storage = globalThis.localStorage) {
  let raw = null;
  try { raw = JSON.parse(storage?.getItem(MEMORY_STORAGE_KEY) ?? 'null'); }
  catch { /* Damaged save data cannot interrupt the game. */ }
  const validate = item => {
    if (!item || typeof item !== 'object' || !/^orb-\d+$/.test(item.id)) return null;
    const shotIndex = Number(item.shotIndex);
    const emotionMix = normalizeEmotionMix(item.emotionMix, item.emotion);
    const emotion = dominantMemoryEmotion(emotionMix, item.emotion);
    return {
      id: item.id,
      title: cleanText(item.title, 38) || MEMORY_SHOTS[0],
      note: cleanText(item.note, 180),
      shotIndex: Number.isInteger(shotIndex) && shotIndex >= 0 && shotIndex < MEMORY_SHOTS.length ? shotIndex : 0,
      emotion, emotionMix, eventKey: cleanText(item.eventKey, 70),
      automatic: item.automatic === true,
      sent: item.sent === true,
      // A browser reload finishes the in-flight transition instead of losing the orb.
      arrived: item.sent === true ? true : false,
      sentAt: Number.isFinite(item.sentAt) ? item.sentAt : 0,
      sorted: item.sorted === true, core: item.core === true && item.sent === true,
    };
  };
  const records = (Array.isArray(raw?.orbs) ? raw.orbs : [])
    .slice(-MAX_ORBS).map(validate).filter(Boolean);
  let nextId = Math.max(0, Number.isSafeInteger(raw?.nextId) ? raw.nextId : 0,
    ...records.map(item => Number(item.id.slice(4)) || 0)) + 1;
  let selectedId = records.some(item => item.id === raw?.selectedId)
    ? raw.selectedId : (records.at(-1)?.id ?? null);
  const listeners = new Set();
  let version = 0;
  function persist() {
    version += 1;
    try { storage?.setItem(MEMORY_STORAGE_KEY, JSON.stringify({ orbs: records, selectedId, nextId: nextId - 1 })); }
    catch { /* Playing without localStorage is also supported. */ }
    for (const listener of listeners) listener();
  }
  return {
    get version() { return version; },
    list: () => records.map(item => ({ ...item, emotionMix: { ...item.emotionMix } })),
    selected: () => {
      const item = records.find(item => item.id === selectedId);
      return item ? { ...item, emotionMix: { ...item.emotionMix } } : null;
    },
    capture({ title, note = '', emotion = 'joy', emotionMix, shotIndex = 0,
      eventKey = '', automatic = false } = {}) {
      const index = Number(shotIndex);
      if (!Number.isInteger(index) || index < 0 || index >= MEMORY_SHOTS.length) return null;
      const key = cleanText(eventKey, 70);
      if (key) {
        const recorded = records.find(item => item.eventKey === key);
        if (recorded) { selectedId = recorded.id; persist(); return { ...recorded }; }
      }
      if (records.length >= MAX_ORBS) return null;
      const mix = normalizeEmotionMix(emotionMix, emotion);
      const item = {
        id: `orb-${nextId++}`, title: cleanText(title, 38) || MEMORY_SHOTS[index],
        note: cleanText(note, 180), emotion: dominantMemoryEmotion(mix, emotion),
        emotionMix: mix, shotIndex: index, eventKey: key,
        automatic: automatic === true, sent: false, arrived: false, sentAt:0,
        sorted: false, core: false,
      };
      records.push(item);
      selectedId = item.id;
      persist();
      return { ...item };
    },
    captureMoment(id, outcome = 'hopeful', details = {}) {
      const payload = createMomentMemory(id, outcome, details);
      return payload ? this.capture(payload) : null;
    },
    select(id) {
      if (!records.some(item => item.id === id)) return null;
      selectedId = id;
      persist();
      return this.selected();
    },
    send(id = selectedId) {
      const item = records.find(item => item.id === id);
      if (!item || item.sent) return null;
      item.sent = true;
      item.arrived = false;
      item.sentAt = Date.now();
      selectedId = id;
      persist();
      return { ...item };
    },
    markArrived(id) {
      const item = records.find(item => item.id === id);
      if (!item?.sent || item.arrived) return false;
      item.arrived = true;
      persist();
      return true;
    },
    flushArrivals(now = Date.now()) {
      const waiting = records.filter(item => item.sent && !item.arrived &&
        (item.sentAt <= 0 || now - item.sentAt >= 3700));
      if (!waiting.length) return 0;
      waiting.forEach(item => {item.arrived = true;});
      persist();
      return waiting.length;
    },
    classify(id, emotion) {
      const item = records.find(item => item.id === id);
      if (!item?.arrived || item.sorted) return false;
      if (emotionById(emotion).id !== item.emotion) return false;
      item.sorted = true;
      persist();
      return true;
    },
    setCore(id, value = true) {
      const item = records.find(item => item.id === id);
      if (!item?.arrived) return false;
      if (value && records.some(row => row.id !== id && row.core && row.shotIndex === item.shotIndex)) return false;
      if (item.core === !!value) return false;
      item.core = !!value;
      persist();
      return true;
    },
    remove(id = selectedId) {
      const index = records.findIndex(item => item.id === id);
      if (index < 0) return false;
      records.splice(index, 1);
      if (selectedId === id) selectedId = records.at(-1)?.id ?? null;
      persist();
      return true;
    },
    subscribe(callback) { listeners.add(callback); return () => listeners.delete(callback); },
    mission: () => memoryArchiveMission(records),
    islands: () => memoryIslandLevels(records),
  };
}

let memoryStore;
export function getMemoryOrbStore() {
  if (!memoryStore) memoryStore = createMemoryOrbStore();
  memoryStore.flushArrivals();
  return memoryStore;
}

let modal = null;
let modalUnsubscribe = null;
export function isMemoryPanelOpen() { return !!modal; }
export function closeMemoryPanel() {
  if (!modal) return;
  modalUnsubscribe?.();
  modalUnsubscribe = null;
  modal.remove();
  modal = null;
}

const STYLE_ID = 'movie-worlds-memory-orb-style';
function ensurePanelStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
  .mw-memory-backdrop{position:fixed;inset:0;z-index:9000;background:#141024bc;display:flex;justify-content:center;align-items:center;padding:16px;font-family:system-ui,sans-serif;color:#2f273e}
  .mw-memory-panel{width:min(720px,97vw);max-height:90vh;overflow:auto;background:linear-gradient(160deg,#fffaf5,#f5efff);border:2px solid #e5c5e6;border-radius:23px;box-shadow:0 25px 95px #15112b88;padding:22px;position:relative}
  .mw-memory-panel h2{margin:0 0 5px;font-size:23px;color:#664c8a}.mw-memory-panel p{margin:3px 0 12px;font-size:13px;color:#76668a}
  .mw-memory-panel label{display:block;font-size:12px;font-weight:700;margin:9px 0 5px}.mw-memory-panel input,.mw-memory-panel select,.mw-memory-panel textarea{box-sizing:border-box;width:100%;font:inherit;font-size:13px;background:white;color:#342b43;border:1px solid #d9cbe1;border-radius:9px;padding:9px}
  .mw-memory-panel textarea{min-height:58px;resize:vertical}.mw-memory-form{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mw-memory-form .span{grid-column:1/-1}
  .mw-memory-rows{display:grid;grid-template-columns:1fr 1fr;gap:17px}.mw-memory-rows>section{min-width:0}
  .mw-memory-panel button{cursor:pointer;font:700 13px system-ui,sans-serif;border:0;border-radius:10px;padding:10px 13px;transition:filter .15s}
  .mw-memory-panel button:hover{filter:brightness(.97)}.mw-memory-panel button:disabled{opacity:.45;cursor:not-allowed}
  .mw-memory-primary{color:white;background:#805cb3}.mw-memory-secondary{color:#71548d;background:#e8dced}.mw-memory-close{position:absolute;right:16px;top:16px;color:#75618c;background:#ede2f2}
  .mw-memory-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:9px}.mw-memory-list{display:flex;flex-direction:column;gap:5px;max-height:220px;overflow:auto}
  .mw-memory-entry{display:flex;align-items:center;gap:9px;background:#fff;border:1px solid #dfd5e4;border-radius:11px;padding:8px;text-align:left;width:100%;color:#40324c}
  .mw-memory-entry[aria-pressed=true]{outline:2px solid #ad82d4;background:#f7eafa}
  .mw-memory-dot{width:23px;height:23px;border-radius:50%;flex:none;box-shadow:inset -5px -5px 7px #3c31684a,inset 4px 4px 6px #ffffffc7,0 0 8px #be9fc2}
  .mw-memory-selected{border:1px solid #e5d5ea;border-radius:11px;padding:11px;margin-top:8px;background:#fff;min-height:65px;font-size:13px;white-space:pre-wrap}
  .mw-memory-status{margin-top:9px;color:#765393;font-size:12px;min-height:18px}
  .mw-memory-console{padding:11px;background:#eee2f4;border-radius:12px;margin:12px 0 15px}
  .mw-memory-console h3{margin:0 0 6px;font-size:14px;color:#614678}
  .mw-memory-console .mw-memory-actions{margin:6px 0}
  .mw-memory-console button{background:#fff9fd;color:#604379;border:1px solid #d7c3e1}
  .mw-memory-mission{font-weight:700;font-size:12px;line-height:1.65;background:#f7eafb;padding:10px;border-radius:11px;margin:10px 0}
  .mw-memory-ratio{display:flex;align-items:center;gap:8px}.mw-memory-ratio input{flex:1}
  .mw-memory-tip{font-size:11px;color:#765393}
  @media(max-width:630px){.mw-memory-rows{grid-template-columns:1fr}.mw-memory-panel{padding:17px}}
  `;
  document.head.appendChild(style);
}

export function openMemoryPanel({ screen = null, pipe = null, archive = false, notice = '' } = {}) {
  if (typeof document === 'undefined') return;
  ensurePanelStyle();
  closeMemoryPanel();
  const store = getMemoryOrbStore();
  const backdrop = document.createElement('div');
  backdrop.className = 'mw-memory-backdrop';
  backdrop.innerHTML = `
    <div class="mw-memory-panel" role="dialog" aria-modal="true" aria-label="인사이드 아웃 기억 구슬 작업실">
      <button class="mw-memory-close" type="button" data-action="close" aria-label="닫기">✕ 닫기</button>
      <h2>🔮 기억 구슬 작업실</h2>
      <p>라일리의 행동으로 기억을 자동 생성하거나, 나만의 구슬을 만든 뒤 화면·파이프·성격섬으로 연결할 수 있어요.</p>
      <div class="mw-memory-console" id="mw-memory-console">
        <h3>🎛 감정 통제실 · 라일리의 반응 선택</h3>
        <div class="mw-memory-actions" id="mw-memory-control-buttons"></div>
        <div class="mw-memory-tip">감정을 누르면 본부 화면의 라일리 시야가 반응하고 그 순간을 기억 구슬로 자동 기록해요.</div>
      </div>
      <div class="mw-memory-rows"><section>
        <strong>새 기억 저장</strong>
        <div class="mw-memory-form">
          <div><label for="mw-memory-scene">기억 장면</label><select id="mw-memory-scene"></select></div>
          <div><label for="mw-memory-emotion">주 감정 색상</label><select id="mw-memory-emotion"></select></div>
          <div class="span"><label for="mw-memory-second">함께 느낀 감정 (선택)</label><select id="mw-memory-second"><option value="">섞지 않음 · 단일 감정</option></select></div>
          <div class="span"><label for="mw-memory-ratio">보조 감정 비율</label><div class="mw-memory-ratio"><input id="mw-memory-ratio" type="range" min="10" max="60" step="10" value="30" /><span id="mw-memory-ratio-label">30%</span></div></div>
          <div class="span"><label for="mw-memory-title">구슬에 새길 이름</label><input id="mw-memory-title" maxlength="38" /></div>
          <div class="span"><label for="mw-memory-note">기억 내용 (직접 기록)</label><textarea id="mw-memory-note" maxlength="180" placeholder="이 장면에서 어떤 기억이 남았나요?"></textarea></div>
        </div>
        <div class="mw-memory-actions"><button class="mw-memory-primary" type="button" data-action="capture">● 나의 기억 구슬 저장</button></div>
        <hr style="border:0;border-top:1px solid #e3d3eb;margin:13px 0"/>
        <strong>🎬 라일리의 하루 체험</strong>
        <label for="mw-memory-moment">장면 선택 후 사건을 경험하면 기억이 자동 생성돼요.</label>
        <select id="mw-memory-moment"></select>
        <div class="mw-memory-actions">
          <button class="mw-memory-secondary" data-action="hopeful" type="button">😊 즐거운 사건</button>
          <button class="mw-memory-secondary" data-action="difficult" type="button">😔 어려운 사건</button>
        </div>
        <p>최대 ${MAX_ORBS}개의 구슬을 저장할 수 있어요.</p>
      </section><section>
        <strong>내 기억 구슬</strong><div class="mw-memory-list" id="mw-memory-list"></div>
        <div class="mw-memory-selected" id="mw-memory-selected">기억을 선택해 주세요.</div>
        <div class="mw-memory-actions">
          <button class="mw-memory-secondary" type="button" data-action="play">▶ 본부 화면에 띄우기</button>
          <button class="mw-memory-primary" type="button" data-action="send">↗ 파이프로 보내기</button>
          <button class="mw-memory-secondary" type="button" data-action="core">⭐ 핵심 기억으로 지정</button>
          <button class="mw-memory-secondary" type="button" data-action="delete">기억 삭제</button>
        </div>
        <div class="mw-memory-mission" id="mw-memory-mission"></div>
        <div class="mw-memory-form" style="grid-template-columns:1fr auto;align-items:end">
          <div><label for="mw-memory-classify">장기 기억 감정 분류</label><select id="mw-memory-classify"></select></div>
          <button class="mw-memory-secondary" type="button" data-action="classify">기억 정리하기</button>
        </div>
        <div class="mw-memory-status" aria-live="polite" id="mw-memory-status"></div>
      </section></div>
    </div>`;
  modal = backdrop;
  const $ = selector => backdrop.querySelector(selector);
  const scene = $('#mw-memory-scene');
  const emotion = $('#mw-memory-emotion');
  const title = $('#mw-memory-title');
  const note = $('#mw-memory-note');
  const second = $('#mw-memory-second');
  const ratio = $('#mw-memory-ratio');
  const ratioLabel = $('#mw-memory-ratio-label');
  const moment = $('#mw-memory-moment');
  const classify = $('#mw-memory-classify');
  const status = $('#mw-memory-status');
  MEMORY_SHOTS.forEach((item, i) => {
    const option = document.createElement('option'); option.value = String(i); option.textContent = item; scene.appendChild(option);
  });
  MEMORY_EMOTIONS.forEach(item => {
    const option = document.createElement('option'); option.value = item.id; option.textContent = item.label; emotion.appendChild(option);
    for(const select of [second,classify]) {
      const clone=document.createElement('option'); clone.value=item.id; clone.textContent=item.label;
      select.appendChild(clone);
    }
  });
  for(const entry of MEMORY_MOMENTS) {
    const option=document.createElement('option'); option.value=entry.id; option.textContent=entry.title;
    moment.appendChild(option);
  }
  const controls=$('#mw-memory-control-buttons');
  MEMORY_EMOTIONS.forEach(item=>{
    const button=document.createElement('button');
    button.type='button'; button.dataset.emotion=item.id;
    button.style.borderColor=item.color; button.textContent=`● ${item.label}`;
    controls.appendChild(button);
  });
  controls.addEventListener('click',event=>{
    const button=event.target.closest('[data-emotion]');
    if(!button || !screen)return;
    const id=button.dataset.emotion;
    const index=Number(screen.shotIndex ?? scene.value);
    if(screen.controlEmotion)screen.controlEmotion(id);
    else screen.react?.(id);
    const orb=store.capture({
      title:`${MEMORY_SHOTS[index]} · ${emotionById(id).label}`,
      note:`${emotionById(id).label}이 라일리의 반응을 바꿨어.`,
      shotIndex:index, emotion:id, automatic:true,
      eventKey:`control-${index}-${id}`,
    });
    if(orb)screen.selectMemory(orb);
    status.textContent=orb?`통제실에서 ${emotionById(id).label}을 선택해 기억을 기록했어.`:'기억 저장 공간이 가득 찼어.';
    renderList();
  });
  const updateRatio=()=>{ratioLabel.textContent=`${ratio.value}%`;ratio.disabled=!second.value || second.value===emotion.value;};
  ratio.addEventListener('input',updateRatio);
  second.addEventListener('change',updateRatio);
  emotion.addEventListener('change',updateRatio);
  if (archive) {
    const formSection = backdrop.querySelector('.mw-memory-rows > section');
    formSection.style.display = 'none';
    backdrop.querySelector('.mw-memory-console').style.display='none';
    backdrop.querySelector('.mw-memory-rows').style.gridTemplateColumns = '1fr';
  }
  updateRatio();
  scene.value = String(screen?.shotIndex ?? 0);
  emotion.value = screen?.emotion ?? 'joy';
  title.value = MEMORY_SHOTS[Number(scene.value)];
  scene.addEventListener('change', () => { title.value = MEMORY_SHOTS[Number(scene.value)]; });
  function renderList() {
    const list = $('#mw-memory-list');
    list.replaceChildren();
    const all = store.list().filter(item=>archive ? item.arrived : true);
    const selected = all.find(item=>item.id===store.selected()?.id) ?? null;
    if (!all.length) {
      const empty = document.createElement('p'); empty.textContent = '아직 저장된 기억이 없어요.'; list.appendChild(empty);
    }
    for (const item of all) {
      const button = document.createElement('button');
      button.className = 'mw-memory-entry'; button.type = 'button';
      button.setAttribute('aria-pressed', String(item.id === selected?.id));
      const dot = document.createElement('span'); dot.className = 'mw-memory-dot';
      dot.style.background = `linear-gradient(130deg,${memoryOrbColors(item).join(',')})`;
      const body = document.createElement('span');
      body.textContent = `${item.title} · ${Object.keys(item.emotionMix).length>1?'혼합 감정 · ':''}${emotionById(item.emotion).label}${item.core?' ⭐':''}${item.sent ? (item.arrived?' · 장기 저장':' · 전송 중') : ''}`;
      button.append(dot, body);
      button.addEventListener('click', () => { store.select(item.id); renderList(); });
      list.appendChild(button);
    }
    $('#mw-memory-selected').textContent = selected
      ? `${selected.title}\n${MEMORY_SHOTS[selected.shotIndex]} · ${Object.entries(selected.emotionMix).map(([id,w])=>`${emotionById(id).label} ${Math.round(w*100)}%`).join(' + ')}\n${selected.note || '기억 내용 없음'}\n${selected.sent ? (selected.arrived?'✓ 장기 기억 저장소에 보관됨':'↗ 파이프 안에서 전송 중') : '● 본부에 보관 중'}${selected.sorted?' · 분류 완료':''}${selected.core?' · 핵심 기억 ⭐':''}`
      : '기억을 선택해 주세요.';
    $('[data-action="play"]').disabled = !selected || !screen;
    $('[data-action="send"]').disabled = !selected || selected.sent || !pipe;
    $('[data-action="delete"]').disabled = !selected;
    $('[data-action="core"]').disabled = !selected?.arrived;
    $('[data-action="core"]').textContent = selected?.core?'⭐ 핵심 기억 해제':'⭐ 핵심 기억 지정';
    $('[data-action="classify"]').disabled = !selected?.arrived || selected?.sorted;
    const mission=store.mission();
    $('#mw-memory-mission').textContent = `장기 기억 미션 · 장면 ${mission.scenes}/3 · 분류 ${Math.min(2,mission.sorted)}/2 · 핵심 기억 ${Math.min(3,mission.cores)}/3 · 혼합 기억 ${Math.min(2,mission.mixed)}/2${mission.complete?'  🎉 모든 기억을 정리했어!':''}`;
    if (!screen && archive && !status.textContent) status.textContent = '여기서 도착한 구슬을 감정별로 분류하고 핵심 기억을 지정해 줘.';
  }
  $('[data-action="capture"]').addEventListener('click', () => {
    const secondary=second.value && second.value!==emotion.value ? second.value : null;
    const value=secondary ? Number(ratio.value)/100 : 0;
    const orb = store.capture({ title: title.value, note: note.value,
      shotIndex: Number(scene.value), emotion: emotion.value,
      emotionMix:secondary ? {[emotion.value]:1-value,[secondary]:value} : {[emotion.value]:1} });
    status.textContent = orb ? `「${orb.title}」 기억 구슬이 저장됐어요.` : `구슬은 최대 ${MAX_ORBS}개까지 저장할 수 있어요.`;
    if (orb) {
      note.value = '';
      if (screen) screen.selectMemory(orb);
    }
    renderList();
  });
  for(const outcome of ['hopeful','difficult']) {
    $(`[data-action="${outcome}"]`).addEventListener('click',()=>{
      const orb=store.captureMoment(moment.value,outcome);
      if(orb && screen)screen.selectMemory(orb);
      status.textContent=orb ? `「${orb.title}」 사건의 기억이 자동으로 만들어졌어.` : '이미 모든 기억을 저장했거나 공간이 가득 찼어.';
      renderList();
    });
  }
  $('[data-action="classify"]').addEventListener('click',()=>{
    const orb=store.selected();
    const success=orb && store.classify(orb.id,classify.value);
    status.textContent=success?'정답! 구슬을 알맞은 감정 선반에 정리했어.':'분류가 맞지 않아. 구슬의 주 감정을 다시 살펴봐.';
    renderList();
  });
  $('[data-action="core"]').addEventListener('click',()=>{
    const orb=store.selected();
    if(!orb)return;
    const success=store.setCore(orb.id,!orb.core);
    status.textContent=success?'핵심 기억이 성격섬에 연결됐어. 섬에 가서 변화를 확인해 봐.':'같은 장면의 핵심 기억이 이미 있거나 아직 도착하지 않은 구슬이야.';
    renderList();
  });
  $('[data-action="play"]').addEventListener('click', () => {
    const orb = store.selected();
    if (!orb || !screen) return;
    screen.selectMemory(orb);
    status.textContent = `「${orb.title}」을 라일리의 본부 화면에 띄웠어요.`;
  });
  $('[data-action="send"]').addEventListener('click', () => {
    const orb = store.selected();
    if (!orb || !pipe) return;
    const sent = pipe.send(orb.id);
    status.textContent = sent ? `「${orb.title}」 구슬을 파이프로 보내는 중…` : '이미 장기 저장된 기억이에요.';
    renderList();
  });
  $('[data-action="delete"]').addEventListener('click', () => {
    const selected = store.selected();
    if (!selected) return;
    if (globalThis.confirm && !globalThis.confirm(`「${selected.title}」 기억을 삭제할까요?`)) return;
    store.remove(selected.id);
    status.textContent = '선택한 기억을 삭제했어요.';
    renderList();
  });
  $('[data-action="close"]').addEventListener('click', closeMemoryPanel);
  backdrop.addEventListener('click', e => { if (e.target === backdrop) closeMemoryPanel(); });
  backdrop.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') closeMemoryPanel(); });
  document.body.appendChild(backdrop);
  modalUnsubscribe = store.subscribe(renderList);
  renderList();
  if(notice)status.textContent=cleanText(notice,180);
  backdrop.querySelector('button').focus();
}

const orbGeometry = new THREE.SphereGeometry(1, 32, 24);
const orbVertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
  }
`;
const orbFragmentShader = `
  uniform vec3 uFirst;
  uniform vec3 uSecond;
  uniform float uTime;
  uniform float uBlend;
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vec2 p = vUv - vec2(.5,.5);
    float angle = atan(p.y,p.x);
    float ripple = sin(angle * 5.0 + length(p)*18.0 - uTime*1.7);
    float ribbon = smoothstep(-.25,.55,ripple + .3*sin(vUv.y*22.0+uTime));
    float t = clamp(uBlend * (.20+.80*ribbon),0.,1.);
    vec3 color = mix(uFirst,uSecond,t);
    float glint = pow(max(0.,sin(vUv.x*32.+uTime*1.8)*sin(vUv.y*27.-uTime)),9.);
    float rim = pow(1.0 - abs(vNormal.z),2.0);
    color += vec3(.22,.20,.28)*rim + vec3(.43,.40,.29)*glint;
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createMemoryOrbShader(record = { emotion:'joy' }) {
  const [a,b] = memoryOrbColors(record);
  const mix = normalizeEmotionMix(record.emotionMix, record.emotion);
  const secondary = Object.entries(mix).sort((x,y)=>y[1]-x[1])[1]?.[1] ?? 0;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uFirst: {value:new THREE.Color(a)}, uSecond:{value:new THREE.Color(b)},
      uTime:{value:0}, uBlend:{value:Math.min(1,secondary*2)},
    },
    vertexShader:orbVertexShader, fragmentShader:orbFragmentShader,
    transparent:false, depthWrite:true,
  });
  material.name = '혼합 감정 기억 구슬 내부 소용돌이 셰이더';
  return material;
}

function updateOrbAppearance(orb, record) {
  const colors = memoryOrbColors(record);
  const mix = normalizeEmotionMix(record.emotionMix, record.emotion);
  const secondary = Object.entries(mix).sort((a,b)=>b[1]-a[1])[1]?.[1] ?? 0;
  orb.material.color.set(colors[0]);
  orb.material.emissive.set(colors[0]);
  const shader = orb.userData.innerShader;
  shader.uniforms.uFirst.value.set(colors[0]);
  shader.uniforms.uSecond.value.set(colors[1]);
  shader.uniforms.uBlend.value = Math.min(1,secondary*2);
}

function glowingOrb(s, record, parent, radius = .20) {
  const [color] = memoryOrbColors(record);
  const glass = new THREE.MeshPhysicalMaterial({
    color, roughness:.095, metalness:0, clearcoat:1, clearcoatRoughness:.04,
    emissive:color, emissiveIntensity:.16, transmission:.13, thickness:.24,
    transparent:true, opacity:.55, depthWrite:false, side:THREE.FrontSide,
  });
  const orb = s.mesh(orbGeometry,glass,0,0,0,radius,radius,radius,parent);
  orb.name = '저장된 기억 구슬';
  orb.castShadow = false;
  const shader = createMemoryOrbShader(record);
  const core = s.mesh(orbGeometry,shader,0,0,0,.70,.70,.70,orb);
  core.name = '기억 구슬 내부 감정 소용돌이';
  core.castShadow = false;
  core.receiveShadow = false;
  orb.userData.innerShader = shader;
  return orb;
}

function showOrbShelf(ctx, x, z, onlySent = false) {
  const { s } = ctx;
  const root = new THREE.Group();
  root.name = onlySent ? '장기 기억 저장 구슬 선반' : '감정 본부 기억 구슬 선반';
  s.group.add(root);
  s.box('#7b668f', x, .72, z, 2.66, 1.25, .68, root);
  s.box('#e4bfe9', x, 1.37, z, 2.8, .12, .81, root);
  s.box('#c4a2ca', x, 1.50, z, 2.75, .07, .71, root);
  const displayOrbs = Array.from({ length: 12 }, () => glowingOrb(s, {emotion:'joy'}, root, .17));
  let lastVersion = -1;
  let records = [];
  s.effects.push(time => {
    const store = getMemoryOrbStore();
    if (lastVersion !== store.version) {
      lastVersion = store.version;
      records = store.list().filter(item => onlySent ? item.sent && item.arrived : !item.sent).slice(-displayOrbs.length);
      for (let i = 0; i < displayOrbs.length; i++) {
        const item = records[i];
        const orb = displayOrbs[i];
        orb.visible = !!item;
        if (item) {
          updateOrbAppearance(orb, item);
          orb.name = `기억 구슬 / ${item.title}`;
        }
      }
    }
    displayOrbs.forEach((orb, i) => {
      if (!orb.visible) return;
      orb.position.set(x + (i % 6 - 2.5) * .41, 1.78 + Math.sin(time * 1.6 + i) * .055 + Math.floor(i / 6) * .42, z + .02);
      orb.rotation.y = time * .20 + i;
      orb.userData.innerShader.uniforms.uTime.value = time + i*.28;
      const item = records[i];
      orb.material.emissiveIntensity = item?.core ? .75 : .18;
    });
  });
  return root;
}

export function buildMemoryTransmissionPipe(ctx, store = getMemoryOrbStore()) {
  const { s } = ctx;
  const points = [
    [7.75, 1.75, 5.0], [7.75, 2.5, 5.0], [7.95, 3.9, 4.9],
    [9.3, 4.25, 4.5], [11.8, 4.55, 2.5], [13.0, 5.1, .6],
  ];
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)), false, 'centripetal', .48);
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 88, .37, 12, false),
    new THREE.MeshPhysicalMaterial({ color: '#bfa2e2', metalness: .04,
      roughness: .12, transmission: .27, thickness: .22, clearcoat: 1,
      transparent: true, opacity: .27, depthWrite: false, side: THREE.DoubleSide }));
  pipe.name = '기억 구슬 전송 투명 파이프';
  pipe.castShadow = false;
  s.group.add(pipe);
  const hoopMaterial = new THREE.MeshPhysicalMaterial({
    color:'#ebcef8', metalness:.66, roughness:.25, clearcoat:.43,
    emissive:'#b888e8', emissiveIntensity:.18,
  });
  for (let i = 1; i < 16; i++) {
    const t = i / 16;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.37, .027, 7, 20), hoopMaterial);
    ring.position.copy(curve.getPointAt(t));
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(t).normalize());
    ring.name = '파이프 금속 연결 고리';
    s.group.add(ring);
  }
  const progress = [];
  const sparks=[];
  const sparkMaterial=new THREE.MeshBasicMaterial({
    color:'#f2d4ff',transparent:true,opacity:.34,depthWrite:false,
  });
  for(let i=0;i<15;i++) {
    const spark=s.mesh(orbGeometry,sparkMaterial,0,0,0,.047,.047,.047);
    spark.name='파이프 내부 이동하는 에너지 입자';
    spark.castShadow=false;
    sparks.push(spark);
  }
  s.effects.push(time => {
    sparks.forEach((spark,i)=>{
      const pos=curve.getPointAt(((time*.065+i/15)%1+1)%1);
      spark.position.copy(pos);
      spark.scale.setScalar(.033+.014*Math.sin(time*3+i));
    });
    hoopMaterial.emissiveIntensity=.22+.26*(.5+.5*Math.sin(time*3));
    for (let i = progress.length - 1; i >= 0; i--) {
      const record = progress[i];
      if (record.start === null) record.start = time;
      const t = THREE.MathUtils.clamp((time - record.start) / 3.7, 0, 1);
      // Smooth acceleration and braking rather than constant-speed movement.
      const eased=t*t*(3-2*t);
      record.mesh.position.copy(curve.getPointAt(eased));
      record.mesh.scale.setScalar(.22 + .025 * Math.sin(time * 9));
      record.mesh.userData.innerShader.uniforms.uTime.value=time;
      if (t >= 1) {
        record.mesh.removeFromParent();
        record.mesh.userData.innerShader.dispose();
        record.mesh.material.dispose();
        progress.splice(i, 1);
        store.markArrived(record.id);
      }
    }
  });
  const controller = {
    send(id) {
      const sent = store.send(id);
      if (!sent) return null;
      const sphere = glowingOrb(s, sent, s.group, .22);
      sphere.name = `장기 기억 저장소로 이동하는 ${sent.title}`;
      sphere.position.copy(curve.getPointAt(0));
      progress.push({ id:sent.id, mesh: sphere, start: null });
      return sent;
    },
    get inTransit() { return progress.length; },
  };
  s.column('#b7a0d4', 7.75, .74, 5, .48, 1.48);
  s.ball('#ead3f4', 7.75, 1.52, 5, .48, .15, .48);
  s.label('장기 기억 전송 파이프', 7.75, 2.8, 5.25, 3.6, '#fce4ff');
  ctx.interactables.push({
    x: 7.75, z: 6.2, radius: 2.7,
    label: () => {
      const selected = store.selected();
      return selected && !selected.sent ? `E · 「${selected.title}」 파이프로 보내기` : 'E · 기억 전송 파이프 살펴보기';
    },
    run() {
      const selected = store.selected();
      if (selected && !selected.sent) controller.send(selected.id);
      else openMemoryPanel({ screen: ctx.screen, pipe: controller });
    },
  });
  return controller;
}

function createMemoryScreenCaption(s) {
  if (typeof document === 'undefined') return () => {};
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, depthWrite: false, transparent: true }));
  sprite.name = '기억 재생 화면 안내';
  sprite.position.set(0, 8.04, -10.37);
  sprite.scale.set(9.55, 1.19, 1);
  s.group.add(sprite);
  return memory => {
    context.clearRect(0, 0, 1024, 128);
    context.fillStyle = '#211c40ce'; context.fillRect(0, 0, 1024, 128);
    context.fillStyle = memory ? emotionById(memory.emotion).color : '#f9d7f6';
    context.textAlign = 'center';
    context.font = memory ? 'bold 36px system-ui, sans-serif' : 'bold 43px system-ui, sans-serif';
    context.fillText(memory ? `▶ 기억 재생 · ${memory.title}` : '라일리의 시선 · 기억 구슬을 골라 재생', 512, memory?.note ? 52 : 78, 960);
    if (memory?.note) {
      context.fillStyle = '#fffaf5';
      context.font = '25px system-ui, sans-serif';
      context.fillText(memory.note, 512, 99, 960);
    }
    texture.needsUpdate = true;
  };
}

export function buildInsideOutHeadquartersMemorySystem(ctx) {
  if (ctx.s.group.userData.insideOutOrbs) return ctx.s.group.userData.insideOutOrbs;
  showOrbShelf(ctx, -8.45, 4.4, false);
  const writeCaption = createMemoryScreenCaption(ctx.s);
  writeCaption(null);
  const originalSelect = ctx.screen?.selectMemory?.bind(ctx.screen);
  const originalNext = ctx.screen?.next?.bind(ctx.screen);
  if (ctx.screen && originalSelect) {
    ctx.screen.selectMemory = item => { originalSelect(item); writeCaption(item); };
    if (originalNext) ctx.screen.next = () => { originalNext(); writeCaption(null); };
  }
  const pipe = buildMemoryTransmissionPipe(ctx);
  ctx.s.column('#ad8bbf', -8.45, .67, 4.4, .47, 1.34);
  ctx.s.ball('#f5e0f7', -8.45, 1.45, 4.4, .44, .16, .44);
  ctx.s.label('기억 구슬 기록·재생대', -8.45, 2.69, 4.4, 3.7, '#fce4ff');
  ctx.interactables.push({
    x: -8.45, z: 5.65, radius: 2.7,
    label: 'E · 기억 구슬 저장하고 화면에 띄우기',
    run: () => openMemoryPanel({ screen: ctx.screen, pipe }),
  });
  ctx.interactables.push({
    x: -3.4, z: 7.2, radius: 2.25,
    label: 'E · 저장된 기억 구슬을 본부 화면에서 보기',
    run: () => openMemoryPanel({ screen: ctx.screen, pipe }),
  });
  const api = { pipe, store: getMemoryOrbStore() };
  ctx.s.group.userData.insideOutOrbs = api;
  return api;
}

// Sorting a memory is also visible in the 3D archive. Each color-coded rack
// fills with the memories actually classified by the player, not decoration.
function buildSortedMemoryRacks(ctx) {
  const {s}=ctx;
  const types=MEMORY_EMOTIONS.slice(0,5);
  const store=getMemoryOrbStore();
  for(const [index,type] of types.entries()) {
    const x=(index-2)*2.75;
    const z=6.72;
    const shelf=s.box('#847297',x,2.28,z,2.37,.15,.69);
    shelf.name=`${type.label} 기억 분류 선반`;
    s.box(type.color,x,2.34,z,2.33,.055,.72).castShadow=false;
    s.label(`${type.label} 기억`,x,3.45,z,1.8,type.color);
    const orbs=Array.from({length:3},()=>glowingOrb(s,{emotion:type.id},s.group,.15));
    let version=-1;
    let active=[];
    s.effects.push(time=>{
      if(version!==store.version){
        version=store.version;
        active=store.list().filter(record=>record.sorted && record.arrived && record.emotion===type.id).slice(-3);
        orbs.forEach((orb,i)=>{
          const record=active[i];
          orb.visible=!!record;
          if(record) {
            updateOrbAppearance(orb,record);
            orb.name=`${type.label} 분류 구슬 / ${record.title}`;
          }
        });
      }
      orbs.forEach((orb,i)=>{
        if(!orb.visible)return;
        orb.position.set(x+(i-1)*.59,2.65+.065*Math.sin(time*1.4+i),z);
        orb.rotation.y=time*.35+i;
        orb.userData.innerShader.uniforms.uTime.value=time+i;
      });
    });
  }
}

export function buildInsideOutLongTermArchive(ctx) {
  if (ctx.s.group.userData.memoryArchive) return;
  ctx.s.group.userData.memoryArchive = true;
  showOrbShelf(ctx, -3.2, 10.0, true);
  buildSortedMemoryRacks(ctx);
  ctx.s.label('도착한 기억 구슬 기록', -3.2, 2.7, 10.0, 3.5, '#e9d3ff');
  ctx.interactables.push({
    x: -2.1, z: 10.0, radius: 2.4,
    label: 'E · 장기 기억 저장소의 구슬 확인하기',
    run: () => openMemoryPanel({ archive: true }),
  });
}
