import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { readFileSync } from "fs";
import { join } from "path";

// Inspect FBX files
const animations = [
  "Sitting_Idle.fbx",
  "Sitting.fbx",
  "Waving.fbx",
  "Pointing.fbx",
  "Pointing_2.fbx",
  "Walking.fbx",
  "Typing.fbx",
  "Idle.fbx",
  "Standing_Idle.fbx"
];

const animDir = join(process.cwd(), "public", "models", "animations");

for (const name of animations) {
  try {
    const loader = new FBXLoader();
    const buf = readFileSync(join(animDir, name));
    const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const asset = loader.parse(arrayBuffer, "");
    const clip = THREE.AnimationClip.findByName(asset.animations, "mixamo.com") ?? asset.animations[0];
    if (clip) {
      console.log(`[FBX] ${name.padEnd(25)} duration: ${clip.duration.toFixed(2)}s, tracks: ${clip.tracks.length}`);
    } else {
      console.log(`[FBX] ${name.padEnd(25)} NO CLIP FOUND!`);
    }
  } catch (e) {
    console.error(`[FBX] ${name} error:`, e.message);
  }
}

