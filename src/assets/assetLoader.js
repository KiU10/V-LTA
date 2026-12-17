import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const cache = new Map();

export function loadGLB(path) {
  if (cache.has(path)) {
    return cache.get(path).then((gltf) => ({ ...gltf, scene: gltf.scene.clone(true) }));
  }
  const promise = loader.loadAsync(path);
  cache.set(path, promise);
  return promise.then((gltf) => ({ ...gltf, scene: gltf.scene.clone(true) }));
}

export const ASSET_LIMITATIONS = Object.freeze({
  externalAssets: [
    'dirty-soccer-ball.glb',
    'low-poly-soccer-player.glb'
  ],
  reason: 'Uploaded GLB assets are stored locally under public/models.'
});
