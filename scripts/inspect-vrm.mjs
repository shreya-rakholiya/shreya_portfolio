import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRMLoaderPlugin } from "@pixiv/three-vrm";
import { readFileSync } from "fs";
import { join } from "path";

const buf = readFileSync(join(process.cwd(), "public", "models", "shreya.vrm"));
const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

const loader = new GLTFLoader();
loader.register((parser) => new VRMLoaderPlugin(parser));

loader.parse(arrayBuffer, "", (gltf) => {
  const vrm = gltf.userData.vrm;
  console.log("VRM Meta Version:", vrm.meta?.metaVersion);
  console.log("VRM Humanoid bones available:", Object.keys(vrm.humanoid?.humanBones || {}));
  
  const bounds = new THREE.Box3().setFromObject(vrm.scene);
  const height = bounds.max.y - bounds.min.y;
  console.log("VRM Height:", height.toFixed(3), "meters");
  console.log("VRM Bounds Min Y:", bounds.min.y.toFixed(3), "Max Y:", bounds.max.y.toFixed(3));
  
  const hipsNode = vrm.humanoid?.getNormalizedBoneNode("hips");
  console.log("Normalized hips pos:", hipsNode?.position);
  console.log("Normalized rest pose hips:", vrm.humanoid?.normalizedRestPose?.hips);

  const expressions = vrm.expressionManager?.expressions?.map(e => e.expressionName);
  console.log("VRM Expressions:", expressions?.slice(0, 15));
}, (err) => {
  console.error("VRM Parse Error:", err);
});

