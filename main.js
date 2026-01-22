import {
  FaceLandmarker,
  FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision";

// ==============================
// ELEMENTOS DOM
// ==============================
const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

console.log("main.js cargado (modo 3D)");

// ==============================
// CÁMARA
// ==============================
async function setupCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: 1920, height: 1080 }
  });

  video.srcObject = stream;

  return new Promise(resolve => {
    video.onloadedmetadata = () => {
      video.play();
      resolve(video);
    };
  });
}

// ==============================
// SUAVIZADO (ANTI-JITTER)
// ==============================
let smoothX = 0;
let smoothY = 0;
let smoothZ = 0;
let smoothAngle = 0;
let smoothPitch = 0;
let smoothScale = 1;

const lerp = (a, b, t) => a + (b - a) * t;

// ==============================
// MAIN
// ==============================
async function main() {
  await setupCamera();

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm"
  );

  const faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task"
    },
    runningMode: "VIDEO",
    numFaces: 1
  });

  // ==============================
  // RENDER LOOP
  // ==============================
  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Video base
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const results = faceLandmarker.detectForVideo(
      video,
      performance.now()
    );

    if (results.faceLandmarks && results.faceLandmarks.length > 0) {
      const landmarks = results.faceLandmarks[0];

      // ==============================
      // LANDMARKS CLAVE
      // ==============================
      // Landmarks existentes (YAW y posición):
      const leftEye = landmarks[33];   // Ojo izquierdo (para YAW)
      const rightEye = landmarks[263];  // Ojo derecho (para YAW)
      const nose = landmarks[168];      // Punta de la nariz (para posición)
      
      // Landmarks adicionales para PITCH:
      const forehead = landmarks[10];   // Punto en la frente/entrecejo (para PITCH)
      const chin = landmarks[152];      // Punto en la barbilla (para PITCH)

      // Coordenadas en píxeles
      const lx = leftEye.x * canvas.width;
      const ly = leftEye.y * canvas.height;
      const rx = rightEye.x * canvas.width;
      const ry = rightEye.y * canvas.height;

      const nx = nose.x * canvas.width;
      const ny = nose.y * canvas.height;
      const nz = nose.z; // profundidad relativa

      // Coordenadas adicionales para PITCH
      const foreheadY = forehead.y * canvas.height;
      const chinY = chin.y * canvas.height;

      // ==============================
      // ROTACIÓN (YAW)
      // ==============================
      const angle = Math.atan2(ry - ly, rx - lx);

      // ==============================
      // ROTACIÓN (PITCH) - arriba/abajo
      // ==============================
      // PITCH: diferencia vertical entre puntos faciales clave
      // Usar nariz como referencia central y comparar con frente y barbilla
      // Si la nariz está más cerca de la barbilla → cabeza inclinada hacia abajo (pitch negativo)
      // Si la nariz está más cerca de la frente → cabeza inclinada hacia arriba (pitch positivo)
      const pitch = Math.atan2(ny - chinY, Math.abs(foreheadY - chinY));

      // ==============================
      // ESCALA
      // ==============================
      const eyeDistance = Math.hypot(rx - lx, ry - ly);
      const scale = eyeDistance / 180; // ajusta según tu modelo GLB

      // ==============================
      // SUAVIZADO
      // ==============================
      smoothX = lerp(smoothX, nx, 0.2);
      smoothY = lerp(smoothY, ny, 0.2);
      smoothZ = lerp(smoothZ, nz, 0.2);
      smoothAngle = lerp(smoothAngle, angle, 0.2);
      smoothPitch = lerp(smoothPitch, pitch, 0.2);
      smoothScale = lerp(smoothScale, scale, 0.2);

      // ==============================
      // ENVIAR A THREE.JS
      // ==============================
      if (window.applyFaceTransform) {
        window.applyFaceTransform({
          position: {
            x: (smoothX / canvas.width - 0.5) * 2,
            y: -(smoothY / canvas.height - 0.5) * 2,
            z: -smoothZ * 2
          },
          rotation: {
            x: smoothPitch,  // PITCH (rotación arriba/abajo)
            y: 0,
            z: -smoothAngle  // YAW (rotación lateral, mantener como está)
          },
          scale: smoothScale
        });
      }
    }

    requestAnimationFrame(render);
  }

  render();
}

main();

