const MODEL_URL = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights';
const video = document.getElementById('video');
const imagePreview = document.getElementById('imagePreview');
const overlay = document.getElementById('overlay');
const statusText = document.getElementById('status');
const startButton = document.getElementById('startButton');
const stopButton = document.getElementById('stopButton');
const imageUpload = document.getElementById('imageUpload');
const ctx = overlay.getContext('2d');

let stream = null;
let detectionLoop = null;
let modelsLoaded = false;

async function loadModels() {
  try {
    statusText.textContent = 'Memuat model deteksi wajah...';
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
    ]);
    modelsLoaded = true;
    statusText.textContent = 'Model siap. Mulai kamera atau unggah gambar.';
  } catch (error) {
    console.error(error);
    statusText.textContent = 'Gagal memuat model. Periksa koneksi internet.';
  }
}

function resizeOverlay(width, height) {
  overlay.width = width;
  overlay.height = height;
}

function clearOverlay() {
  ctx.clearRect(0, 0, overlay.width, overlay.height);
}

function drawResults(detections, scale = 1) {
  clearOverlay();
  detections.forEach((result) => {
    const box = result.detection.box;
    const x = box.x * scale;
    const y = box.y * scale;
    const width = box.width * scale;
    const height = box.height * scale;

    ctx.strokeStyle = '#4d76ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, width, height);

    ctx.fillStyle = 'rgba(77, 118, 255, 0.25)';
    ctx.fillRect(x, y, width, height);
  });
}

async function detectFrame() {
  if (!modelsLoaded || video.paused || video.ended) {
    return;
  }

  const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
  const detections = await faceapi.detectAllFaces(video, options);

  drawResults(detections);
  statusText.textContent = detections.length
    ? `${detections.length} wajah terdeteksi` 
    : 'Tidak ada wajah yang terdeteksi saat ini.';

  detectionLoop = requestAnimationFrame(detectFrame);
}

async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    statusText.textContent = 'Browser Anda tidak mendukung kamera.';
    return;
  }

  try {
    stopCamera();
    imagePreview.style.display = 'none';
    video.style.display = 'block';

    stream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = stream;
    startButton.disabled = true;
    stopButton.disabled = false;
    imageUpload.value = '';
    statusText.textContent = 'Kamera aktif. Menunggu wajah...';

    await video.play();
    resizeOverlay(video.videoWidth, video.videoHeight);
    detectionLoop = requestAnimationFrame(detectFrame);
  } catch (error) {
    console.error(error);
    statusText.textContent = 'Tidak dapat mengakses kamera. Izin ditolak atau perangkat tidak tersedia.';
  }
}

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
    stream = null;
  }

  startButton.disabled = false;
  stopButton.disabled = true;
  cancelAnimationFrame(detectionLoop);
  detectionLoop = null;
  clearOverlay();
  statusText.textContent = 'Kamera dihentikan. Unggah gambar atau mulai kembali kamera.';
}

async function detectImage(file) {
  stopCamera();
  clearOverlay();

  const objectUrl = URL.createObjectURL(file);
  imagePreview.src = objectUrl;
  imagePreview.style.display = 'block';
  video.style.display = 'none';

  imagePreview.onload = async () => {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = imagePreview.naturalWidth;
    tempCanvas.height = imagePreview.naturalHeight;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(imagePreview, 0, 0);

    resizeOverlay(imagePreview.clientWidth, imagePreview.clientHeight);
    overlay.style.display = 'block';

    const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.5 });
    const detections = await faceapi.detectAllFaces(tempCanvas, options);

    const scale = imagePreview.clientWidth / tempCanvas.width;
    drawResults(detections, scale);

    statusText.textContent = detections.length
      ? `${detections.length} wajah terdeteksi dalam gambar.`
      : 'Tidak ada wajah terdeteksi dalam gambar.';

    URL.revokeObjectURL(objectUrl);
  };

  imagePreview.onerror = () => {
    statusText.textContent = 'Gagal memuat gambar. Coba file lain.';
    URL.revokeObjectURL(objectUrl);
  };
}

startButton.addEventListener('click', startCamera);
stopButton.addEventListener('click', stopCamera);
imageUpload.addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  if (!modelsLoaded) {
    statusText.textContent = 'Tunggu sampai model selesai dimuat.';
    return;
  }
  await detectImage(file);
});

window.addEventListener('load', loadModels);
