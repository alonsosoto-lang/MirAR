import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.158.0/examples/jsm/loaders/GLTFLoader.js";

const canvas = document.getElementById("three-canvas");

// Mensajes en pantalla (progreso / errores)
function showMessage(text, isError = false) {
  let el = document.getElementById("three-message");
  if (!el) {
    el = document.createElement("div");
    el.id = "three-message";
    el.style.position = "absolute";
    el.style.top = "12px";
    el.style.left = "12px";
    el.style.padding = "8px 12px";
    el.style.background = "rgba(0,0,0,0.6)";
    el.style.color = "#fff";
    el.style.fontFamily = "sans-serif";
    el.style.fontSize = "13px";
    el.style.borderRadius = "6px";
    el.style.zIndex = 9999;
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.style.background = isError ? "rgba(150,20,20,0.9)" : "rgba(0,0,0,0.6)";
}

function clearMessage(timeout = 800) {
  const el = document.getElementById("three-message");
  if (!el) return;      
  setTimeout(() => el.remove(), timeout);
}

// ESCENA
const scene = new THREE.Scene();

// CÁMARA
const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.z = 2;

// RENDER
const renderer = new THREE.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
// Mejoras de color y mapeo de tonos
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

// LUZ
const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(1, 1, 2);
scene.add(light);

const ambient = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambient);

// CARGAR LENTES 3D
const loader = new GLTFLoader();
let glassesModel = null;
let rotateModel = true; // controla la rotación automática

// Mostrar mensaje inicial de carga
showMessage("Cargando modelo 3D...");

loader.load(
  "./assets/glasses.glb",
  (gltf) => {
    glassesModel = gltf.scene;
    glassesModel.scale.set(0.8, 0.8, 0.8);
    scene.add(glassesModel);
    console.log("Modelo 3D cargado correctamente");
    showMessage("Modelo 3D cargado correctamente");
    clearMessage(1200);
  },
  // progreso
  (xhr) => {
    if (xhr.lengthComputable) {
      const percent = Math.round((xhr.loaded / xhr.total) * 100);
      showMessage(`Cargando modelo... ${percent}%`);
    }
  },
  (error) => {
    console.error("Error cargando el modelo:", error);
    showMessage("Error cargando el modelo. Revisa la consola.", true);
  }
);

// Función para aplicar transformaciones del modelo basadas en landmarks (placeholder)
function applyFaceTransform({ position, rotation, scale } = {}) {
  if (!glassesModel) return;
  // Desactivar rotación automática cuando se aplica una transformación externa
  rotateModel = false;
  if (position) {
    glassesModel.position.set(position.x || 0, position.y || 0, position.z || 0);
  }
  if (rotation) {
    glassesModel.rotation.set(rotation.x || 0, rotation.y || 0, rotation.z || 0);
  }
  if (scale !== undefined) {
    glassesModel.scale.set(scale, scale, scale);
  }
}

// Permite volver a la rotación automática
function setAutoRotate(enabled) {
  rotateModel = !!enabled;
}

// LOOP
function animate() {
  requestAnimationFrame(animate);

  if (glassesModel) {
    if (rotateModel) glassesModel.rotation.y += 0.01; // solo para comprobar que existe
  }

  renderer.render(scene, camera);
}

animate();

// Manejo de redimensionado de ventana
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
}

window.addEventListener("resize", onWindowResize, { passive: true });

// Exportar helpers al scope global para facilitar pruebas desde la consola
window.applyFaceTransform = applyFaceTransform;
window.setThreeAutoRotate = setAutoRotate;
