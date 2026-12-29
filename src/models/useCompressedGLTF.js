import { useLoader } from "@react-three/fiber";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { LoadingManager } from "three";
import wasm from "three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url";
import wrapper from "three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url";
import fallback from "three/examples/jsm/libs/draco/gltf/draco_decoder.js?url";

const decoderFiles = {
  "draco_decoder.wasm": wasm,
  "draco_wasm_wrapper.js": wrapper,
  "draco_decoder.js": fallback,
};

const manager = new LoadingManager();
manager.setURLModifier((url) => decoderFiles[url] || url);
const decoder = new DRACOLoader(manager).setWorkerLimit(2);

function configureDecoder(loader) {
  loader.setDRACOLoader(decoder);
}

export function useCompressedGLTF(url) {
  return useLoader(GLTFLoader, url, configureDecoder);
}
