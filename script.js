const video = document.getElementById('video');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const statusEl = document.getElementById('status');
const faceCountEl = document.getElementById('faceCount');
const lastSeenEl = document.getElementById('lastSeen');
const attendanceLogEl = document.getElementById('attendanceLog');

let stream = null;
let detectInterval = null;
let faceDetected = false;
let attendanceHistory = [];

async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    video.srcObject = stream;
    await video.play();
    overlay.width = video.videoWidth;
    overlay.height = video.videoHeight;
  } catch (error) {
    statusEl.textContent = 'Tidak dapat mengakses kamera. Periksa izin webcam.';
    console.error(error);
  }
}

function stopCamera() {
  if (detectInterval) {
    clearInterval(detectInterval);
    detectInterval = null;
  }
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }
  const context = overlay.getContext('2d');
  context.clearRect(0, 0, overlay.width, overlay.height);
}

function addAttendanceRecord() {
  const now = new Date();
  const timestamp = now.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  attendanceHistory.unshift({ time: timestamp });
  if (attendanceHistory.length > 8) attendanceHistory.pop();
  updateAttendanceLog();
}

function updateAttendanceLog() {
  faceCountEl.textContent = faceDetected ? '1' : '0';
  lastSeenEl.textContent = attendanceHistory.length ? attendanceHistory[0].time : '-';
  attendanceLogEl.innerHTML = attendanceHistory
    .map(record => `<li><span>Wajah terdeteksi</span><time>${record.time}</time></li>`)
    .join('');
}

async function detectFaces() {
  if (!video || video.readyState < 2) return;
  const canvas = overlay;
  const context = canvas.getContext('2d');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  context.clearRect(0, 0, canvas.width, canvas.height);

  if (!('FaceDetector' in window)) {
    statusEl.textContent = 'FaceDetector API tidak tersedia di browser ini.';
    stopBtn.click();
    return;
  }

  try {
    const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 4 });
    const faces = await detector.detect(video);
    const found = faces.length > 0;

    if (found) {
      context.strokeStyle = '#38bdf8';
      context.lineWidth = 4;
      faces.forEach(face => {
        const { width, height, top, left } = face.boundingBox;
        context.strokeRect(left, top, width, height);
      });
    }

    if (found && !faceDetected) {
      faceDetected = true;
      addAttendanceRecord();
      statusEl.textContent = 'Wajah terdeteksi! Absen dicatat.';
    } else if (!found && faceDetected) {
      faceDetected = false;
      statusEl.textContent = 'Menunggu wajah...';
    } else if (!found) {
      statusEl.textContent = 'Tidak ada wajah terdeteksi. Arahkan wajah Anda ke kamera.';
    }

    updateAttendanceLog();
  } catch (error) {
    console.error(error);
    statusEl.textContent = 'Terjadi kesalahan deteksi wajah. Coba lagi.';
  }
}

startBtn.addEventListener('click', async () => {
  startBtn.disabled = true;
  stopBtn.disabled = false;
  statusEl.textContent = 'Mengaktifkan kamera...';
  await startCamera();
  detectInterval = setInterval(detectFaces, 800);
});

stopBtn.addEventListener('click', () => {
  stopBtn.disabled = true;
  startBtn.disabled = false;
  statusEl.textContent = 'Deteksi dihentikan. Tekan Mulai Deteksi untuk memulai lagi.';
  stopCamera();
});

statusEl.textContent = 'Tekan "Mulai Deteksi" untuk memulai.';
