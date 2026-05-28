<template>
  <div class="unified-video-uploader">
    <div class="uploader-content">
      <input
        ref="videoInput"
        type="file"
        accept="video/*"
        @change="handleVideoSelected"
        class="hidden-input"
      />
      
      <button
        v-if="!videoUrl"
        @click="triggerFileUpload"
        class="btn-upload"
        title="Cargar video para ambas vistas"
      >
        🎥 Cargar Video
      </button>

      <div v-else class="video-loaded">
        <span class="video-name">{{ videoFileName }}</span>
        <button
          @click="removeVideo"
          class="btn-remove"
          title="Eliminar video"
        >
          ✕
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const emit = defineEmits(['video-loaded', 'video-removed']);

const videoInput = ref(null);
const videoUrl = ref(null);
const videoFileName = ref('');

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
    emit('video-loaded', url);
  }
}

function removeVideo() {
  if (videoUrl.value) {
    URL.revokeObjectURL(videoUrl.value);
    videoUrl.value = null;
    videoFileName.value = '';
    emit('video-removed');
  }
}
</script>

<style scoped>
.unified-video-uploader {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px 16px;
  margin-bottom: 16px;
}

.uploader-content {
  display: flex;
  align-items: center;
  gap: 12px;
}

.hidden-input {
  display: none;
}

.btn-upload {
  padding: 8px 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 6px;
  font-weight: 500;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.btn-upload:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-upload:active {
  transform: translateY(0);
}

.video-loaded {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  padding: 6px 12px;
  background: #f0fdf4;
  border: 1px solid #86efac;
  border-radius: 6px;
}

.video-name {
  color: #166534;
  font-size: 12px;
  font-weight: 500;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.btn-remove {
  padding: 4px 8px;
  background: #fee2e2;
  color: #dc2626;
  border: none;
  border-radius: 4px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 12px;
  min-width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-remove:hover {
  background: #fca5a5;
  color: #7f1d1d;
}
</style>
