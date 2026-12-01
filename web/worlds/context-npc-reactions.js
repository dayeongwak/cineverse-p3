import * as THREE from 'three';

/** Situation cues only for background residents: authored story cast owns its acting. */
export function contextualReaction(world, area, actor, weather, hour, distance, busy = false) {
  if (busy || distance > 5.5 || !actor?.id?.startsWith(`${world}-${area}-`) ||
      actor.followingPlayer || actor.wait <= 0 || !actor.model?.visible) return null;
  if (weather === 'rain') return { action: 'shelter', mood: 'surprised', line: '비가 오네! ☔' };
  if (weather === 'snow') return { action: 'shiver', mood: 'curious', line: '눈꽃이 내려! ❄' };
  if (Number.isFinite(hour) && (hour >= 21 || hour < 5))
    return { action: 'yawn', mood: 'calm', line: '벌써 늦었네… 🌙' };
  return null;
}

export function isNearbySpellWitness(actor, world, area, at) {
  if (!actor?.model?.visible || actor.followingPlayer || !actor.id?.startsWith(`${world}-${area}-`)) return false;
  return Math.hypot(actor.model.position.x - at.x, actor.model.position.z - at.z) < 5.8;
}

const LINES = Object.freeze({
  lumos: '빛이 반짝였어! ✨', leviosa: '우와, 떠올랐어! ✨',
  protego: '보호 마법이다! ✨', reparo: '고쳐졌어! ✨', expelliarmus: '깜짝이야! ✨',
});
export function spellWitnessCue(spell) {
  return { action: spell === 'expelliarmus' ? 'startle' : 'celebrate',
    mood: 'excited', line: LINES[spell] ?? '멋진 마법이네! ✨' };
}

/** Bounded reaction bubbles mounted in the real 3D world, not a modal HUD. */
export function createContextNpcReactions() {
  const bubbles = new WeakMap();
  const cooldowns = new WeakMap();
  let lastEvent = null;
  let lastRoom = null;

  function spriteFor(actor) {
    if (bubbles.has(actor)) return bubbles.get(actor);
    // Created only on first visible reaction. CanvasTexture stays local to NPC.
    const canvas = document.createElement('canvas');
    canvas.width = 384;canvas.height = 108;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true,
      depthWrite: false, opacity: .92, sizeAttenuation: true });
    const sprite = new THREE.Sprite(material);
    sprite.name = 'CG · NPC contextual speech bubble';
    sprite.scale.set(2.1, .59, 1);
    sprite.position.set(0, (actor.height || 1.85) + .38, 0);
    sprite.visible = false;
    actor.model.add(sprite);
    const entry = { sprite, texture, canvas, line: '' };
    bubbles.set(actor, entry);
    return entry;
  }
  function show(actor, cue, seconds) {
    const bubble = spriteFor(actor);
    if (bubble.line !== cue.line) {
      const ctx = bubble.canvas.getContext('2d');
      ctx.clearRect(0,0,384,108);
      ctx.fillStyle = 'rgba(20,29,47,.91)';
      ctx.beginPath();ctx.roundRect(9,8,365,82,20);ctx.fill();
      ctx.strokeStyle = '#f6dfb2';ctx.lineWidth = 3;ctx.stroke();
      ctx.fillStyle = '#fff3df';ctx.textAlign = 'center';ctx.textBaseline = 'middle';
      ctx.font = 'bold 29px system-ui, sans-serif';
      ctx.fillText(cue.line,192,49,344);
      bubble.texture.needsUpdate = true;
      bubble.line = cue.line;
    }
    bubble.sprite.visible = true;
    bubble.sprite.material.opacity = .94;
    actor.contextReaction = cue;
    actor.contextReactionUntil = seconds + 2.7;
  }
  function onSpell(spell, world, area, position, seconds) {
    if (world !== 'wizard' || !spell || !position) return;
    lastEvent = { spell, world, area, position: { x: position.x, z: position.z }, seconds };
  }

  function update({ actors = [], world, area, weather = 'clear', hour = 12,
                    player, seconds = 0, busy = false, room = null } = {}) {
    if (room !== lastRoom) { lastRoom = room; lastEvent = null; }
    if (!player || !room || busy) {
      for (const actor of actors) {
        if (actor.contextReaction) actor.contextReactionUntil = 0;
        const bubble = bubbles.get(actor); if (bubble) bubble.sprite.visible = false;
      }
      return;
    }
    const spell = lastEvent && lastEvent.world === world && lastEvent.area === area &&
      seconds - lastEvent.seconds >= 0 && seconds - lastEvent.seconds < 1.0 ? lastEvent : null;
    if (lastEvent && seconds - lastEvent.seconds >= 1) lastEvent = null;
    let quota = 2;
    for (const actor of actors) {
      const bubble = bubbles.get(actor);
      if (actor.contextReaction && seconds > actor.contextReactionUntil) actor.contextReaction = null;
      if (bubble) {
        const remaining = (actor.contextReactionUntil || 0) - seconds;
        bubble.sprite.visible = remaining > 0;
        if (remaining > 0) bubble.sprite.material.opacity = Math.min(.94, remaining / .7);
      }
      const witnessed = Boolean(spell && isNearbySpellWitness(actor, world, area, spell.position));
      if (quota <= 0 || actor.contextReaction || (!witnessed && (cooldowns.get(actor) || 0) > seconds)) continue;
      const distance = Math.hypot(actor.model.position.x - player.x, actor.model.position.z - player.z);
      let cue = witnessed ? spellWitnessCue(spell.spell) : null;
      if (!cue && seconds > 9 && Math.floor(seconds + (actor.phase || 0)) % 16 < 1)
        cue = contextualReaction(world, area, actor, weather, hour, distance);
      if (!cue) continue;
      show(actor, cue, seconds);
      cooldowns.set(actor, seconds + (spell ? 12 : 23));
      quota--;
    }
  }
  return { update, onSpell };
}
