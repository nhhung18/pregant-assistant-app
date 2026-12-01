/**
 * Dựng đối tượng three.js từ dữ liệu lưới thai nhi (fetusSdf) với:
 * - Shader da: màu theo đỉnh, che khuất nếp gấp (AO), ánh sáng xuyên qua vùng mỏng
 *   (tai, ngón tay) và viền ấm — giả lập tán xạ dưới da.
 * - "Xương" đơn giản (đầu, 2 tay, 2 chân) nội suy theo trọng số đỉnh trong vertex shader,
 *   để em bé cử động nhẹ (quay đầu, đạp chân, cử động tay, thở).
 * - Tóc, lông mày, lông mi (đường mảnh) và móng tay gắn theo xương.
 */
import * as THREE from 'three';
import type { FetusMeshData } from './fetusSdf';

export const BONE_HEAD = 0;
export const BONE_ARM_L = 1;
export const BONE_ARM_R = 2;
export const BONE_LEG_L = 3;
export const BONE_LEG_R = 4;
const NBONES = 5;

export interface SkinUniforms {
  uRot: { value: THREE.Matrix3[] };
  uPiv: { value: THREE.Vector3[] };
  uBreath: { value: number };
  uToLight: { value: THREE.Vector3 };
  uSSSColor: { value: THREE.Color };
  uSSS: { value: number };
}

export interface SdfFetus {
  root: THREE.Group;
  /** Group gắn theo từng xương (đã đặt pivot) */
  bones: THREE.Group[];
  uniforms: SkinUniforms;
  /** Cập nhật tư thế: góc Euler nhỏ cho từng xương + biên độ thở */
  setPose: (rots: THREE.Euler[], breath: number) => void;
  dispose: () => void;
}

function makeSkinMaterial(week: number, uniforms: SkinUniforms): THREE.MeshPhysicalMaterial {
  const late = THREE.MathUtils.smoothstep(week, 14, 36);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: THREE.MathUtils.lerp(0.42, 0.56, late),
    sheen: 0.35,
    sheenColor: new THREE.Color('#ffc8b0'),
    sheenRoughness: 0.6,
    clearcoat: THREE.MathUtils.lerp(0.35, 0.08, late),
    clearcoatRoughness: 0.45,
    specularIntensity: 0.45,
    specularColor: new THREE.Color('#ffe8de'),
    envMapIntensity: 0.4,
  });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aAO;
        attribute float aThin;
        attribute vec4 aW1;
        attribute vec2 aW2;
        uniform mat3 uRot[${NBONES}];
        uniform vec3 uPiv[${NBONES}];
        uniform float uBreath;
        varying float vAO;
        varying float vThin;`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `vec3 objectNormal = vec3( normal );
        vec3 skP = position;
        {
          float ws[${NBONES}];
          ws[0] = aW1.x; ws[1] = aW1.y; ws[2] = aW1.z; ws[3] = aW1.w; ws[4] = aW2.x;
          vec3 accP = vec3(0.0);
          vec3 accN = vec3(0.0);
          float wt = 0.0;
          for (int i = 0; i < ${NBONES}; i++) {
            float w = ws[i];
            accP += w * (uPiv[i] + uRot[i] * (position - uPiv[i]));
            accN += w * (uRot[i] * normal);
            wt += w;
          }
          skP = accP + (1.0 - wt) * position;
          objectNormal = normalize(accN + (1.0 - wt) * normal);
          skP += normal * aW2.y * uBreath;
        }
        vAO = aAO;
        vThin = aThin;`,
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = skP;');

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uToLight;
        uniform vec3 uSSSColor;
        uniform float uSSS;
        varying float vAO;
        varying float vThin;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Nếp gấp sẫm và hơi đỏ như da thật
        diffuseColor.rgb *= mix(vec3(0.55, 0.33, 0.3), vec3(1.0), vAO);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          vec3 Vv = normalize(vViewPosition);
          float rimF = 1.0 - clamp(dot(normal, Vv), 0.0, 1.0);
          vec3 Lh = normalize(uToLight + normal * 0.35);
          float trans = pow(clamp(dot(Vv, -Lh), 0.0, 1.0), 3.0);
          float sss = vThin * (0.1 + 1.5 * trans) + pow(rimF, 2.6) * 0.3;
          totalEmissiveRadiance += uSSSColor * sss * uSSS * mix(0.4, 1.0, vAO);
        }`,
      )
      .replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= mix(0.4, 1.0, vAO);
        reflectedLight.indirectSpecular *= mix(0.25, 1.0, vAO);
        reflectedLight.directSpecular *= mix(0.45, 1.0, vAO);
        reflectedLight.directDiffuse *= mix(0.7, 1.0, vAO);`,
      );
  };
  mat.customProgramCacheKey = () => 'fetus-sdf-skin';
  return mat;
}

/** Áp phép biến đổi xương cho line/mesh con: group đặt tại pivot */
function boneGroup(piv: THREE.Vector3): { outer: THREE.Group; inner: THREE.Group } {
  const outer = new THREE.Group();
  outer.position.copy(piv);
  const inner = new THREE.Group();
  inner.position.copy(piv).negate();
  outer.add(inner);
  return { outer, inner };
}

export function buildSdfFetus(d: FetusMeshData): SdfFetus {
  const root = new THREE.Group();
  const pivots = [d.pivots.head, d.pivots.armL, d.pivots.armR, d.pivots.legL, d.pivots.legR].map(
    (p) => new THREE.Vector3(p[0], p[1], p[2]),
  );

  const uniforms: SkinUniforms = {
    uRot: { value: pivots.map(() => new THREE.Matrix3()) },
    uPiv: { value: pivots },
    uBreath: { value: 0 },
    uToLight: { value: new THREE.Vector3(0, 0, -1) },
    uSSSColor: { value: new THREE.Color('#ff5a32') },
    uSSS: { value: THREE.MathUtils.lerp(0.75, 0.55, THREE.MathUtils.smoothstep(d.week, 12, 36)) },
  };

  /* Da */
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(d.positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(d.normals, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(d.colors, 3));
  geo.setAttribute('aAO', new THREE.BufferAttribute(d.ao, 1));
  geo.setAttribute('aThin', new THREE.BufferAttribute(d.thin, 1));
  geo.setAttribute('aW1', new THREE.BufferAttribute(d.w1, 4));
  geo.setAttribute('aW2', new THREE.BufferAttribute(d.w2, 2));
  geo.setIndex(new THREE.BufferAttribute(d.indices, 1));
  geo.computeBoundingSphere();
  // Chừa biên cho chuyển động trong shader để không bị cull sai
  if (geo.boundingSphere) geo.boundingSphere.radius *= 1.15;
  const skinMat = makeSkinMaterial(d.week, uniforms);
  const skin = new THREE.Mesh(geo, skinMat);
  root.add(skin);

  /* Xương cho phần đính kèm */
  const bones = pivots.map((p) => boneGroup(p));
  bones.forEach((b) => root.add(b.outer));

  const disposables: { dispose: () => void }[] = [geo, skinMat];

  /* Tóc + lông mày */
  if (d.hair.length) {
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.BufferAttribute(d.hair, 3));
    hg.setAttribute('color', new THREE.BufferAttribute(d.hairColors, 3));
    const hm = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false });
    const hair = new THREE.LineSegments(hg, hm);
    hair.renderOrder = 2;
    bones[BONE_HEAD].inner.add(hair);
    disposables.push(hg, hm);
  }
  /* Lông mi */
  if (d.lashes.length) {
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(d.lashes, 3));
    const lm = new THREE.LineBasicMaterial({ color: '#2a1a12', transparent: true, opacity: 0.6, depthWrite: false });
    const lashes = new THREE.LineSegments(lg, lm);
    lashes.renderOrder = 2;
    bones[BONE_HEAD].inner.add(lashes);
    disposables.push(lg, lm);
  }
  /* Móng tay */
  if (d.nails.length) {
    const ng = new THREE.SphereGeometry(1, 16, 10);
    const nm = new THREE.MeshPhysicalMaterial({
      color: '#f3cdc0',
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.15,
      sheen: 0.3,
      transparent: true,
      opacity: 0.92,
    });
    disposables.push(ng, nm);
    const basis = new THREE.Matrix4();
    for (let i = 0; i < d.nails.length; i += 13) {
      const n = d.nails;
      const pos = new THREE.Vector3(n[i], n[i + 1], n[i + 2]);
      const dir = new THREE.Vector3(n[i + 3], n[i + 4], n[i + 5]).normalize();
      const up = new THREE.Vector3(n[i + 6], n[i + 7], n[i + 8]).normalize();
      const x = new THREE.Vector3().crossVectors(up, dir).normalize();
      const y = new THREE.Vector3().crossVectors(dir, x).normalize();
      basis.makeBasis(x, y, dir);
      const mesh = new THREE.Mesh(ng, nm);
      mesh.position.copy(pos);
      mesh.quaternion.setFromRotationMatrix(basis);
      mesh.scale.set(n[i + 9], n[i + 10], n[i + 11]);
      bones[n[i + 12]].inner.add(mesh);
    }
  }

  const q = new THREE.Quaternion();
  const m4 = new THREE.Matrix4();
  const setPose = (rots: THREE.Euler[], breath: number) => {
    for (let i = 0; i < NBONES; i++) {
      const r = rots[i];
      if (!r) continue;
      bones[i].outer.rotation.copy(r);
      q.setFromEuler(r);
      m4.makeRotationFromQuaternion(q);
      uniforms.uRot.value[i].setFromMatrix4(m4);
    }
    uniforms.uBreath.value = breath;
  };

  return {
    root,
    bones: bones.map((b) => b.outer),
    uniforms,
    setPose,
    dispose: () => disposables.forEach((x) => x.dispose()),
  };
}
