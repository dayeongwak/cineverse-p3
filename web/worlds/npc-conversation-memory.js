import { resolveCompanionChoice } from './npc-companion-activities.js';

/** Remember only dialogue choices the player actually selected, and activities
 * the player actually completed. Records are world + NPC scoped and bounded.
 * This save key is independent of the legacy album, friendship and quest saves.
 */
export const NPC_CONVERSATION_MEMORY_KEY = 'cineverse-npc-conversation-memory-v1';
const WORLDS = new Set(['wizard', 'mario', 'frozen']);
const ACTOR_ID = /^[a-zA-Z0-9-]{1,90}$/;
const AREA_ID = /^[a-zA-Z0-9-]{1,48}$/;
const MAX_NPCS = 100;
const MAX_TOPICS = 3;

function safeKey(world, actorId) {
  return WORLDS.has(world) && typeof actorId === 'string' && ACTOR_ID.test(actorId)
    ? `${world}/${actorId}` : null;
}
function cleanQuestion(question) {
  return typeof question === 'string' && question.trim().length > 0 && question.length <= 120
    ? question.trim() : null;
}
function cleanActivity(world, value) {
  if (!value || typeof value !== 'object') return null;
  const id = typeof value.id === 'string' ? value.id : '';
  if (!resolveCompanionChoice(world, id) || !AREA_ID.test(value.area ?? '')) return null;
  return { id, area: value.area };
}
export function normalizeNpcConversationMemories(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const records = {};
  for (const [key, value] of Object.entries(source).slice(-MAX_NPCS)) {
    const [world, actorId, ...rest] = key.split('/');
    if (rest.length || !safeKey(world, actorId) || !value ||
      typeof value !== 'object' || Array.isArray(value)) continue;
    const lastQuestions = Array.isArray(value.topics) ? value.topics : [];
    const topics = [];
    for (const item of lastQuestions) {
      const question = cleanQuestion(item);
      if (!question) continue;
      const existing = topics.indexOf(question);
      if (existing !== -1) topics.splice(existing, 1);
      topics.push(question);
    }
    const activity = cleanActivity(world, value.activity);
    if (!topics.length && !activity) continue;
    records[key] = {topics:topics.slice(-MAX_TOPICS),activity};
  }
  return records;
}

export function createNpcConversationMemory({storage = globalThis.localStorage} = {}) {
  let data;
  try { data = normalizeNpcConversationMemories(JSON.parse(
    storage?.getItem(NPC_CONVERSATION_MEMORY_KEY) ?? 'null'));
  } catch { data = {}; }
  function save() {
    try { storage?.setItem(NPC_CONVERSATION_MEMORY_KEY, JSON.stringify(data)); return true; }
    catch { return false; }
  }
  function recordFor(key) {
    if (!data[key]) {
      const keys = Object.keys(data);
      if (keys.length >= MAX_NPCS) delete data[keys[0]];
      data[key] = {topics:[],activity:null};
    }
    return data[key];
  }
  function get(world, actorId) {
    const key = safeKey(world,actorId);
    const rec = key ? data[key] : null;
    return {topics:rec?.topics.slice() ?? [], activity:rec?.activity ? {...rec.activity} : null};
  }
  function rememberTopic(world, actor, question) {
    const key = safeKey(world,actor?.id);
    const cleaned = cleanQuestion(question);
    if (!key || !cleaned) return false;
    const record = recordFor(key);
    const previous = record.topics.indexOf(cleaned);
    if (previous !== -1) record.topics.splice(previous,1);
    record.topics.push(cleaned);
    record.topics = record.topics.slice(-MAX_TOPICS);
    save();
    return true;
  }
  function rememberActivity(detail) {
    const key = safeKey(detail?.world, detail?.actorId);
    const activity = cleanActivity(detail?.world, {
      id:detail?.activityId, area:detail?.area,
    });
    if (!key || !activity) return false;
    const record = recordFor(key);
    record.activity = activity;
    save();
    return true;
  }
  return {get, rememberTopic, rememberActivity};
}

const RECALL_ENDINGS = Object.freeze({
  wizard: '그때처럼 차근차근 다시 해 보자.',
  mario: '다음에도 재미있는 걸 찾아보자!',
  frozen: '그 장면을 다시 떠올리니 마음이 따뜻해지네.',
});

/** Only recall a question if it still exists in this actor's authored dialogue. */
export function recalledConversation(memory, topics, world, currentArea = null) {
  const recent = Array.isArray(memory?.topics) ? memory.topics : [];
  let topic = null;
  for (let i = recent.length - 1; i >= 0; i--) {
    const found = topics?.find(row => row[0] === recent[i] &&
      row.length >= 4 && row.every(text => typeof text === 'string'));
    if (found) {topic = found;break;}
  }
  const item = memory?.activity ? resolveCompanionChoice(world, memory.activity.id) : null;
  const activityPlace = item && currentArea && memory?.activity?.area === currentArea
    ? '여기서' : '전에';
  return {
    topic,
    activity:item,
    summary: item
      ? `${activityPlace} 같이 ‘${item.name}’ 했던 거 기억나? ${RECALL_ENDINGS[world]}`
      : topic ? `전에 ‘${topic[0]}’라고 물어봤었지. 그 이야기를 더 해 볼까?` : '',
    activityReply: item
      ? `${activityPlace} 함께한 ‘${item.name}’ 말이야. ${item.description} ${RECALL_ENDINGS[world]}`
      : '',
  };
}
