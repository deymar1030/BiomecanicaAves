<template>
  <div class="video-uploader-container">
    <div class="uploader-header">
      <h3 class="uploader-title">🎬 Video de Fondo</h3>
    </div>

    <div class="uploader-content">
      <div class="upload-area" :class="{ 'has-video': videoUrl }">
        <input
          ref="videoInput"
          type="file"
          accept="video/*"
          @change="handleVideoSelected"
          class="hidden-input"
        />
        
        <div class="upload-prompt">
          <div class="upload-icon">🎥</div>
          <p class="upload-text" v-if="!videoUrl">
            Selecciona un video para usar como fondo de la animación
          </p>
          <p class="upload-text" v-else>
            ✅ Video cargado: {{ videoFileName }}
          </p>
          <div class="upload-buttons">
            <button @click="triggerFileUpload" class="btn-upload">
              {{ videoUrl ? 'Cambiar video' : 'Seleccionar video' }}
            </button>
            <button v-if="videoUrl" @click="removeVideo" class="btn-remove">
              Eliminar video
            </button>
          </div>
          <p class="upload-hint">Formatos soportados: MP4, WebM, OGG</p>
        </div>
      </div>

      <div v-if="videoUrl" class="sync-controls">
        <div class="sync-option">
          <label class="checkbox-label">
            <input
              type="checkbox"
              v-model="syncWithAnimation"
              @change="onSyncToggle"
            />
            <span>Sincronizar video con la animación</span>
          </label>
        </div>
        <div v-if="!syncWithAnimation" class="manual-controls">
          <button @click="seekVideo(-5)" class="sync-btn">⏪ -5s</button>
          <button @click="seekVideo(-1)" class="sync-btn">◀ -1s</button>
          <button @click="seekVideo(1)" class="sync-btn">+1s ▶</button>
          <button @click="seekVideo(5)" class="sync-btn">+5s ⏩</button>
        </div>
      </div>
    </div>

    <!-- Video oculto para control (solo para emitir eventos, no se muestra) -->
    <video
      v-if="videoUrl"
      ref="videoRef"
      :src="videoUrl"
      style="display: none;"
      @loadedmetadata="onVideoLoadedMetadata"
      @timeupdate="onVideoTimeUpdate"
      @ended="onVideoEnded"
      muted
      playsinline
    ></video>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const emit = defineEmits(['video-loaded', 'video-time-update', 'video-play-state', 'video-sync', 'video-ended']);

const videoInput = ref(null);
const videoRef = ref(null);
const videoUrl = ref(null);
const videoFileName = ref('');
const videoDuration = ref(0);
const currentVideoTime = ref(0);
const syncWithAnimation = ref(true);

function triggerFileUpload() {
  videoInput.value.click();
}

function handleVideoSelected(event) {
  const file = event.target.files[0];
  if (file && file.type.startsWith('video/')) {
    if (videoUrl.value) {
      URL.revokeObjectURL(videoUrl.value);
    }
    const url = URL.createObjectURL(file);
    videoUrl.value = url;
    videoFileName.value = file.name;
    
    // Crear un elemento video temporal para obtener la duración
    const tempVideo = document.createElement('video');
    tempVideo.src = url;
    tempVideo.addEventListener('loadedmetadata', () => {
      videoDuration.value = tempVideo.duration;
      // EMITIR LA URL DEL VIDEO
      emit('video-loaded', {
        url: url,
        duration: tempVideo.duration,
        fileName: file.name
      });
    });
  }
}

function removeVideo() {
  if (videoUrl.value) {
    URL.revokeObjectURL(videoUrl.value);
    videoUrl.value = null;
    videoFileName.value = '';
    videoDuration.value = 0;
    currentVideoTime.value = 0;
    // EMITIR NULL PARA ELIMINAR EL VIDEO
    emit('video-loaded', null);
  }
}

function seekVideo(seconds) {
  const newTime = Math.max(0, Math.min(currentVideoTime.value + seconds, videoDuration.value));
  emit('video-time-update', newTime);
}

function onSyncToggle() {
  emit('video-sync', syncWithAnimation.value);
}

function onVideoLoadedMetadata() {
  if (videoRef.value) {
    videoDuration.value = videoRef.value.duration;
  }
}

function onVideoTimeUpdate() {
  if (videoRef.value) {
    currentVideoTime.value = videoRef.value.currentTime;
    emit('video-time-update', currentVideoTime.value);
  }
}

function onVideoEnded() {
  emit('video-ended');
}

// Métodos para el padre
function syncVideoToTime(timeInSeconds) {
  if (!syncWithAnimation.value) return;
  if (!videoUrl.value) return;
  if (!videoRef.value) return;
  
  const newTime = Math.min(timeInSeconds, videoDuration.value);
  if (Math.abs(videoRef.value.currentTime - newTime) > 0.05) {
    videoRef.value.currentTime = newTime;
    currentVideoTime.value = newTime;
    emit('video-time-update', newTime);
  }
}

function playVideo() {
  if (!videoUrl.value) return;
  if (!videoRef.value) return;
  
  videoRef.value.play().catch(e => console.log('Error playing video:', e));
  emit('video-play-state', true);
}

function pauseVideo() {
  if (!videoUrl.value) return;
  if (!videoRef.value) return;
  
  videoRef.value.pause();
  emit('video-play-state', false);
}

function resetVideo() {
  if (!videoUrl.value) return;
  if (!videoRef.value) return;
  
  videoRef.value.currentTime = 0;
  currentVideoTime.value = 0;
  emit('video-time-update', 0);
  
  // Si está reproduciendo, mantener reproducción
  // Si no, solo reiniciar posición
}

defineExpose({
  syncVideoToTime,
  playVideo,
  pauseVideo,
  resetVideo
});
</script>

<style scoped>
.video-uploader-container {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 16px;
  margin: 24px 0;
}

.uploader-header {
  margin-bottom: 16px;
  border-bottom: 2px solid #f3f4f6;
  padding-bottom: 12px;
}

.uploader-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.upload-area {
  background: #f9fafb;
  border-radius: 8px;
  border: 2px dashed #d1d5db;
  transition: all 0.2s ease;
}

.upload-area.has-video {
  border-color: #10b981;
  background: #f0fdf4;
}

.hidden-input {
  display: none;
}

.upload-prompt {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30px 20px;
  text-align: center;
}

.upload-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.upload-text {
  font-size: 14px;
  color: #6b7280;
  margin-bottom: 16px;
}

.upload-buttons {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}

.btn-upload {
  padding: 8px 20px;
  background: #3b82f6;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  color: white;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-upload:hover {
  background: #2563eb;
  transform: translateY(-1px);
}

.btn-remove {
  padding: 8px 20px;
  background: #ef4444;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  color: white;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-remove:hover {
  background: #dc2626;
  transform: translateY(-1px);
}

.upload-hint {
  font-size: 11px;
  color: #9ca3af;
  margin-top: 16px;
}

.sync-controls {
  margin-top: 16px;
  padding: 12px;
  background: #f3f4f6;
  border-radius: 6px;
}

.sync-option {
  margin-bottom: 12px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #374151;
  cursor: pointer;
}

.checkbox-label input {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.manual-controls {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.sync-btn {
  padding: 6px 12px;
  background: white;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
}

.sync-btn:hover {
  background: #e5e7eb;
  border-color: #9ca3af;
}
</style>