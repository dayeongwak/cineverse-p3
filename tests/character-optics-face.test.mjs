import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { buildCharacterMaterial, detectCharacterTheme } from '../web/worlds/character-materials.js';
import { makeModel } from '../web/worlds/people.js';
import { FEATURED_FACE_IDS } from '../web/worlds/hero-face-sculpt.js';

const stage = createStage(new THREE.Group(), []);
const build = (theme, id, role, color = '#a6a5ad') =>
  buildCharacterMaterial(stage, color, { theme, id, role });

test('다섯 영화의 옷은 재질별 물리 반사/직물 광택을 실제로 사용', () => {
  const wool = build('wizard', 'harry', 'outfit');
  const cotton = build('spirit', 'chihiro', 'outfit');
  const joy = build('emotion', 'joy', 'outfit');
  const denim = build('mario', 'mario', 'outfit');
  const silk = build('frozen', 'elsa', 'outfit');
  const anna = build('frozen', 'anna', 'outfit');
  for (const material of [wool, cotton, joy, denim, silk, anna]) {
    assert.ok(material.isMeshPhysicalMaterial, `${material.name}: no physical BRDF`);
    assert.ok(material.map?.isDataTexture, `${material.name}: no cloth/ice texture`);
    assert.ok(material.normalMap?.isDataTexture, `${material.name}: no normal mapping`);
    assert.ok(material.roughnessMap?.isDataTexture, `${material.name}: no roughness variation`);
    assert.ok(material.sheen > 0, `${material.name}: no fabric sheen`);
  }
  assert.ok(wool.roughness > silk.roughness);
  assert.ok(cotton.roughness > anna.roughness);
  assert.ok(silk.clearcoat > denim.clearcoat);
});

test('얼굴·눈·모발·금속 장식은 서로 다른 반사를 갖고 얼굴을 투명하게 하지 않음', () => {
  const skin = build('wizard', 'hermione', 'skin', '#e8c4ad');
  const hair = build('wizard', 'hermione', 'hair', '#654639');
  const iris = build('wizard', 'hermione', 'eye', '#667b87');
  const eyeWhite = build('wizard', 'hermione', 'eyeWhite', '#fff8ef');
  const crown = build('mario', 'peach', 'trim', '#f5c452');
  const velvet = build('frozen', 'anna', 'outfit', '#5369a2');
  const fur = build('frozen', 'kristoff', 'trim', '#e9dcc9');
  for (const m of [skin, hair, iris, eyeWhite, crown, velvet, fur]) {
    assert.ok(m.isMeshPhysicalMaterial);
    assert.equal(m.transparent, false);
  }
  assert.equal(skin.metalness, 0);
  assert.equal(skin.transmission, 0);
  assert.ok(hair.anisotropy > 0);
  assert.ok(iris.clearcoat > skin.clearcoat);
  assert.ok(crown.metalness > velvet.metalness);
  assert.ok(fur.metalness < crown.metalness);
});

test('감정 캐릭터는 발광하면서도 피부가 불투명하고 표면 반사는 남음', () => {
  const joySkin = build('emotion', 'joy', 'skin', '#fff1aa');
  const hakuSkin = build('spirit', 'haku', 'skin', '#f1c9af');
  assert.ok(joySkin.emissiveIntensity > 0);
  assert.equal(joySkin.transparent, false);
  assert.ok(joySkin.clearcoat > hakuSkin.clearcoat);
});

test('내 캐릭터 얼굴 디테일은 기존 뼈·의상·표정 설정을 유지하며 추가됨', () => {
  const look = { face: 'round', hair: 'twin', eyes: 'wide', eyeColor: '#5872a6' };
  const model = makeModel(stage, 'player-lobby', 'human',
    ['#b695d8', '#eabd95', '#9d653e'], 1.77,
    { style: look, playerAvatar: true, cuteAvatar: true });
  const facial = model.root.getObjectByName('Unified smooth face');
  const costume = model.root.getObjectByName('Tailored costume contour');
  assert.ok(facial && costume);
  assert.ok(facial.material.map?.isDataTexture);
  assert.ok(facial.geometry.userData.continuousSurface);
  assert.ok(facial.userData.integratedFeatures.includes('nose'));
  assert.ok(model.root.getObjectByName('Continuous hairline'));
  assert.ok(costume.getObjectByName('Fabric sleeve fold') === undefined || costume.isGroup);
  assert.doesNotThrow(() => model.pose(.016, 'walk', 1, .3, false, 'happy'));
  assert.equal(look.hair, 'twin');
});

test('영화별 23명 얼굴 디테일 프로필이 남아 있고 주인공 구분이 유지됨', () => {
  assert.ok(FEATURED_FACE_IDS.length >= 23);
  for (const id of ['harry', 'hermione', 'chihiro', 'joy', 'mario', 'peach', 'elsa', 'anna']) {
    assert.ok(FEATURED_FACE_IDS.includes(id), id);
  }
  for (const [id, theme] of [['harry', 'wizard'], ['chihiro', 'spirit'],
    ['joy', 'emotion'], ['mario', 'mario'], ['elsa', 'frozen']]) {
    assert.equal(detectCharacterTheme(id), theme);
  }
});
