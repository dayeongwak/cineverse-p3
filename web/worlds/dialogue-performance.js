/**
 * Film-character dialogue acting cues, authored for Project 3.
 * Data-only module: no network, no renderer allocations, no new textures.
 * Every cue uses the existing facial material and articulated animation rig.
 */
const CHARACTER = Object.freeze({
  harry: { manner: 'brave', energy: .78 },
  hermione: { manner: 'precise', energy: .76 },
  ron: { manner: 'playful', energy: .91 },
  snape: { manner: 'stern', energy: .52 },
  mcgonagall: { manner: 'precise', energy: .62 },
  dumbledore: { manner: 'gentle', energy: .55 },
  flitwick: { manner: 'playful', energy: .90 },
  hagrid: { manner: 'gentle', energy: .82 },
  mario: { manner: 'brave', energy: .97 },
  luigi: { manner: 'timid', energy: .82 },
  peach: { manner: 'regal', energy: .69 },
  toad: { manner: 'playful', energy: 1 },
  bowser: { manner: 'stern', energy: 1 },
  elsa: { manner: 'reserved', energy: .64 },
  anna: { manner: 'playful', energy: .97 },
  olaf: { manner: 'playful', energy: 1 },
  kristoff: { manner: 'reserved', energy: .72 },
  hans: { manner: 'regal', energy: .68 },
});

export const DIALOGUE_GESTURES = Object.freeze([
  'talk','nod','explain','ponder','comfort','celebrate','startle',
  'laugh','bow','shake','plead','greet',
]);

const MATCH = Object.freeze({
  alarm: /헉|으악|위험|놀랐|깜짝|조심|긴급|큰일|갑자기|놀라|oh no|watch out/i,
  fear: /무서|겁|두려|불안|떨리|긴장|걱정|실패|떨어지|안전|위급|무섭|scared|afraid/i,
  anger: /화가|화났|화내|부당|공평하지|방해하지|손대지 마|그만해|못하|안 돼|가만두|혼나|불쾌|angry|unfair/i,
  sad: /슬프|외로|속상|그리워|보고 싶|잃어버|상처|울었|눈물|미안|불쌍|sad|sorry/i,
  joy: /고마워|감사|좋아[!요 ]|기쁘|반가|축하|멋있|잘했|성공|해냈|행복|최고|신나|재미있|멋지|welcome|great/i,
  explain: /먼저|순서|방법|주의|기억|확인|정확|연습|규칙|중요|따라|방향|지팡이|마법|걸어|봐야|해야|책|지도를|지도를 열|practice|learn/i,
  thought: /아마|어떻게|왜 |생각|고민|모르|궁금|그렇구나|글쎄|maybe|think/i,
  reassure: /괜찮아|걱정하지 마|걱정하지 않아|겁내지 마|무서워하지 마|안심해|내가 도와|우리가 함께|넌 할 수 있어|it's okay/i,
  question: /[?？]|나요|까요|어때요|어떻게/i,
});

function signature(text = '') {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Classify the NPC's *spoken line* rather than the player's question.
 * A direct emotion has priority over habitual character temperament.
 */
export function dialogueCue(id, line = '', phase = 'reply') {
  const text = String(line ?? '');
  const actorId = id === 'elsa-icehall' ? 'elsa' : id === 'harry-charms' ? 'harry' :
    String(id).replace(/^story-standin-/, '');
  const persona = CHARACTER[actorId] ?? { manner: 'neutral', energy: .67 };
  const s = signature(`${id}/${text}/${phase}`);
  const entry = phase === 'greeting';
  const exit = phase === 'goodbye';
  const fear = MATCH.fear.test(text);
  const alarm = MATCH.alarm.test(text);
  const anger = MATCH.anger.test(text);
  const reassure = MATCH.reassure.test(text);
  const sad = MATCH.sad.test(text);
  const joy = MATCH.joy.test(text);
  const explain = MATCH.explain.test(text);
  const thought = MATCH.thought.test(text);
  const question = MATCH.question.test(text);
  let mood = 'calm';
  let gesture = 'talk';
  if (alarm && !fear && !anger) { mood = 'surprised'; gesture = 'startle'; }
  else if (anger) { mood = 'angry'; gesture = persona.manner === 'stern' ? 'shake' : 'explain'; }
  else if (reassure) { mood = persona.manner === 'timid' ? 'happy' : 'relieved'; gesture = 'comfort'; }
  else if (sad) { mood = 'sad'; gesture = persona.manner === 'gentle' || persona.manner === 'regal' ? 'comfort' : 'ponder'; }
  else if (fear) { mood = persona.manner === 'brave' || persona.manner === 'regal' ? 'focused' : 'nervous'; gesture = persona.manner === 'timid' ? 'plead' : 'comfort'; }
  else if (joy) { mood = persona.manner === 'reserved' || persona.manner === 'stern' ? 'relieved' : 'happy'; gesture = persona.manner === 'playful' ? 'celebrate' : 'nod'; }
  else if (explain) { mood = 'focused'; gesture = persona.manner === 'precise' || persona.manner === 'regal' ? 'explain' : 'nod'; }
  else if (thought || question) { mood = 'curious'; gesture = 'ponder'; }
  else if (entry) { mood = persona.manner === 'stern' ? 'calm' : 'happy'; gesture = 'greet'; }
  else { gesture = (s & 1) ? 'nod' : 'talk'; }
  if (exit) { gesture = 'bow'; mood = 'calm'; }
  if (persona.manner === 'timid' && mood === 'calm' && (alarm || question)) mood = 'nervous';
  if (persona.manner === 'reserved' && gesture === 'celebrate') gesture = 'nod';
  if (persona.manner === 'stern' && gesture === 'greet') gesture = 'nod';
  if (persona.manner === 'precise' && (gesture === 'talk' || (gesture === 'nod' && explain))) gesture = 'explain';
  if (persona.manner === 'playful' && gesture === 'nod' && joy && (s % 3 === 0)) gesture = 'laugh';
  return {
    mood, gesture, phase,
    intensity: Math.min(1, persona.energy * (alarm ? 1.12 : sad ? .72 : 1)),
    speaking: true,
  };
}

/** Contextual reactions for autonomous residents, without changing their path. */
export function situationCue(id, activity = '', action = '') {
  const text = String(activity ?? '');
  if (action === 'wand' || action === 'ice') return { mood: 'excited', gesture: action };
  if (/경계|위험|비상|경고|공포|두려|조심|사고|긴급/.test(text))
    return { mood: id === 'luigi' ? 'nervous' : 'surprised', gesture: 'startle' };
  if (/슬프|위로|걱정|속상|울고|다친|도움/.test(text))
    return { mood: 'sad', gesture: 'comfort' };
  if (/기뻐|축하|성공|환영|기분 좋|즐거|신나/.test(text))
    return { mood: 'happy', gesture: 'celebrate' };
  if (/수업|연구|고민|책|독서|공부|생각|자료/.test(text) && (action === 'look' || action === 'idle'))
    return { mood: 'calm', gesture: 'ponder' };
  return null;
}

/** A short emotional afterglow makes the exchange feel continuous. */
export function advanceDialoguePerformance(actor, dt) {
  const state = actor?.dialoguePerformance;
  if (!state) return null;
  if (state.active) return state;
  state.remaining = Math.max(0, (state.remaining ?? 0) - Math.max(0, dt));
  if (state.remaining <= 0) {
    actor.dialoguePerformance = null;
    return null;
  }
  return state;
}

export function setDialoguePerformance(actor, line, phase = 'reply') {
  if (!actor) return null;
  const cue = dialogueCue(actor.id, line, phase);
  actor.dialoguePerformance = { ...cue, active: true, remaining: 1.25 };
  return actor.dialoguePerformance;
}

export function finishDialoguePerformance(actor) {
  if (!actor?.dialoguePerformance) return;
  actor.dialoguePerformance.active = false;
  actor.dialoguePerformance.remaining = 1.25;
}

/** The player's reaction is a short listening beat, not dialogue speech. */
export function listenerCue(cue) {
  if (!cue) return null;
  if (cue.mood === 'sad' || cue.mood === 'nervous')
    return { mood: 'sad', gesture: 'comfort', duration: 2.2 };
  if (cue.mood === 'surprised')
    return { mood: 'surprised', gesture: 'startle', duration: 1.5 };
  if (cue.mood === 'angry')
    return { mood: 'focused', gesture: 'nod', duration: 1.8 };
  if (cue.mood === 'happy' || cue.mood === 'relieved')
    return { mood: 'happy', gesture: 'nod', duration: 1.75 };
  if (cue.mood === 'focused' || cue.mood === 'curious')
    return { mood: 'curious', gesture: 'ponder', duration: 1.7 };
  return { mood: 'calm', gesture: 'nod', duration: 1.25 };
}
