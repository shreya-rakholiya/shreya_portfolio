import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import type { VRM, VRMHumanBoneName } from "@pixiv/three-vrm";
import { mixamoVRMRigMap } from "./mixamoVRMRigMap";

export type MixamoLoadOptions = {
  /** Drop hips translation so we can drive world position ourselves. */
  ignoreHipsPosition?: boolean;
  /** Keep only hips Y (useful for seated crouch without lateral root motion). */
  hipsPositionYOnly?: boolean;
};

/**
 * Load a Mixamo FBX animation and retarget it to a VRM humanoid.
 * Based on the official pixiv/three-vrm Mixamo example.
 */
export async function loadMixamoAnimation(
  url: string,
  vrm: VRM,
  clipName = "vrmAnimation",
  options: MixamoLoadOptions = {},
): Promise<THREE.AnimationClip | null> {
  const loader = new FBXLoader();
  const asset = await loader.loadAsync(url);
  asset.updateMatrixWorld(true);

  const clip =
    THREE.AnimationClip.findByName(asset.animations, "mixamo.com") ??
    asset.animations[0];

  if (!clip) return null;

  const tracks: THREE.KeyframeTrack[] = [];
  const restRotationInverse = new THREE.Quaternion();
  const parentRestWorldRotation = new THREE.Quaternion();
  const quatA = new THREE.Quaternion();

  const hips = asset.getObjectByName("mixamorigHips");
  if (!hips || !vrm.humanoid) return null;

  const motionHipsHeight = hips.position.y || 1;
  const vrmHipsY = vrm.humanoid.normalizedRestPose.hips?.position?.[1] ?? 1;
  const hipsPositionScale = vrmHipsY / motionHipsHeight;

  for (const track of clip.tracks) {
    const [mixamoRigName, propertyName] = track.name.split(".");
    if (!mixamoRigName || !propertyName) continue;

    const vrmBoneName = mixamoVRMRigMap[mixamoRigName] as
      | VRMHumanBoneName
      | undefined;
    if (!vrmBoneName) continue;

    const vrmNodeName =
      vrm.humanoid.getNormalizedBoneNode(vrmBoneName)?.name;
    const mixamoRigNode = asset.getObjectByName(mixamoRigName);
    if (!vrmNodeName || !mixamoRigNode?.parent) continue;

    mixamoRigNode.getWorldQuaternion(restRotationInverse).invert();
    mixamoRigNode.parent.getWorldQuaternion(parentRestWorldRotation);

    if (track instanceof THREE.QuaternionKeyframeTrack) {
      const values = track.values.slice();
      for (let i = 0; i < values.length; i += 4) {
        quatA.fromArray(values, i);
        quatA
          .premultiply(parentRestWorldRotation)
          .multiply(restRotationInverse);
        quatA.toArray(values, i);
      }

      const flipped =
        vrm.meta?.metaVersion === "0"
          ? values.map((v, i) => (i % 2 === 0 ? -v : v))
          : values;

      tracks.push(
        new THREE.QuaternionKeyframeTrack(
          `${vrmNodeName}.${propertyName}`,
          track.times,
          flipped,
        ),
      );
    } else if (track instanceof THREE.VectorKeyframeTrack) {
      if (mixamoRigName === "mixamorigHips" && propertyName === "position") {
        if (options.ignoreHipsPosition) continue;
        if (options.hipsPositionYOnly) {
          const values = track.values.slice();
          for (let i = 0; i < values.length; i += 3) {
            values[i] = 0;
            values[i + 1] = values[i + 1]! * hipsPositionScale;
            values[i + 2] = 0;
          }
          tracks.push(
            new THREE.VectorKeyframeTrack(
              `${vrmNodeName}.${propertyName}`,
              track.times,
              values,
            ),
          );
          continue;
        }
      }

      const values = track.values.map((v, i) => {
        const mirrored =
          vrm.meta?.metaVersion === "0" && i % 3 !== 1 ? -v : v;
        return mirrored * hipsPositionScale;
      });
      tracks.push(
        new THREE.VectorKeyframeTrack(
          `${vrmNodeName}.${propertyName}`,
          track.times,
          values,
        ),
      );
    }
  }

  if (!tracks.length) return null;
  return new THREE.AnimationClip(clipName, clip.duration, tracks);
}
