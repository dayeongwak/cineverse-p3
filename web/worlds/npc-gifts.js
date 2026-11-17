
import * as THREE from 'three';
import { ITEMS, itemModel } from './item-models.js';

// The five main worlds each have one meaningful, one-time NPC gift.
// These are real world items, not merely dialogue or badge rewards.
const GIVERS = Object.freeze({
    hermione: 'gift-feather',
    chihiro: 'gift-towel',
    joy: 'gift-memory',
    toad: 'gift-mushroom',
    elsa: 'gift-snowflake',
});

const BY_ID = new Map(ITEMS.filter(item => item.gift).map(item => [item.id, item]));
let inventory = null;

export function connectGiftInventory(adapter) {
    inventory = adapter;
}

export function giftOptionFor(actor) {
    const spec = BY_ID.get(GIVERS[actor?.id]);
    if (!spec || !inventory?.canReceive(spec.id)) return null;
    return spec;
}

export function receiveNpcGift(actor) {
    const spec = giftOptionFor(actor);
    if (!spec) return { ok: false, message: '이미 받았거나 지금 받을 수 없는 물건이야.' };
    const result = inventory.receive(spec.id);
    if (!result.ok) return result;

    // Attach a visible, temporary object to the NPC while they offer the gift.
    // Its position is approximate on procedural models; a dedicated hand socket
    // can replace this offset when character rigs are upgraded.
    if (actor?.model) {
        if (actor.giftOffer?.root) actor.giftOffer.root.removeFromParent();
        const gift = itemModel(spec).root;
        actor.model.add(gift);
        gift.position.set(.27, Math.min(1.36, actor.height * .65), .39);
        gift.scale.setScalar(.85);
        actor.giftOffer = { root: gift, remaining: 1.45, duration: 1.45 };
    }
    return { ok: true, message: `${actor.name}에게서 ${spec.name}을(를) 받았어. ${result.message}` };
}

export function advanceGiftOffer(actor, dt) {
    const offer = actor?.giftOffer;
    if (!offer) return false;
    offer.remaining = Math.max(0, offer.remaining - Math.min(.06, Math.max(0, dt)));
    offer.root.visible = offer.remaining > .68;
    const progress = 1 - offer.remaining / offer.duration;
    offer.root.position.z = .39 + .16 * THREE.MathUtils.smoothstep(progress, 0, .54);
    if (offer.remaining === 0) {
        offer.root.removeFromParent();
        actor.giftOffer = null;
        return false;
    }
    return true;
}
