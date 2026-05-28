<template>
  <div class="main-container">
    <!-- Video Uploader Unificado en la Parte Superior -->
    <UnifiedVideoUploader
      @video-loaded="onVideoLoaded"
      @video-removed="onVideoRemoved"
    />

    <!-- Controles Globales -->
    <div class="global-controls">
      <button
        class="sync-btn play-btn"
        @click="playAll"
        :disabled="isPlaying"
        title="Reproducir ambas animaciones"
      >
        <span class="icon">▶</span>
      </button>

      <button
        class="sync-btn pause-btn"
        @click="pauseAll"
        :disabled="!isPlaying"
        title="Pausar ambas animaciones"
      >
        <span class="icon">⏸</span>
      </button>

      <button
        class="sync-btn reset-btn"
        @click="resetAll"
        title="Reiniciar ambas animaciones"
      >
        <span class="icon">⟲</span>
      </button>
    </div>

    <!-- Vistas Duales -->
    <div class="dual-view-container">
      <!-- Vista Izquierda: Sin Splines -->
      <CanvasView
        ref="leftViewRef"
        title="Vista Izquierda - Sin Splines"
        mode="linear"
        :points="pointsLeft"
        :currentTime="currentTime"
        :visiblePoints="visiblePointsLeft"
        :maxTime="maxTimeLeft"
        :videoUrl="videoUrl"
        :isPlaying="isPlaying"
        @play="play"
        @pause="pause"
        @reset="reset"
        @seek="(progress) => seek(progress, 'left')"
        @add-point="(data) => addPoint(data, 'left')"
        @remove-point="(id) => removePoint(id, 'left')"
        @toggle-point="(id) => togglePoint(id, 'left')"
        @select-all="selectAll('left')"
        @deselect-all="deselectAll('left')"
      />

      <!-- Vista Derecha: Con Splines -->
      <CanvasView
        ref="rightViewRef"
        title="Vista Derecha - Con Splines"
        mode="splines"
        :points="pointsRight"
        :currentTime="currentTime"
        :visiblePoints="visiblePointsRight"
        :maxTime="maxTimeRight"
        :videoUrl="videoUrl"
        :isPlaying="isPlaying"
        @play="play"
        @pause="pause"
        @reset="reset"
        @seek="(progress) => seek(progress, 'right')"
        @add-point="(data) => addPoint(data, 'right')"
        @remove-point="(id) => removePoint(id, 'right')"
        @toggle-point="(id) => togglePoint(id, 'right')"
        @select-all="selectAll('right')"
        @deselect-all="deselectAll('right')"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue';
import CanvasView from './CanvasView.vue';
import UnifiedVideoUploader from './UnifiedVideoUploader.vue';
import { AnimationController } from '../services/animationService';
import { getMaxTime } from '../services/splineService';
import { parseSplineCSV, parseDataPointsCSV, detectCSVType } from '../utils/csvParser';

// Refs
const leftViewRef = ref(null);
const rightViewRef = ref(null);

// Animation controller
const animation = ref(null);

// Estado - Vista Izquierda (sin splines)
const pointsLeft = ref([]);
const visiblePointsLeft = ref([]);
const maxTimeLeft = ref(1);
const nextPointIdLeft = ref(1);

// Estado - Vista Derecha (con splines)
const pointsRight = ref([]);
const visiblePointsRight = ref([]);
const maxTimeRight = ref(1);
const nextPointIdRight = ref(1);

// Estado compartido
const isPlaying = ref(false);
const currentTime = ref(0);
const videoUrl = ref(null);

const maxTimeGlobal = computed(() => {
  return Math.max(maxTimeLeft.value, maxTimeRight.value);
});

function initializeAnimation() {
  animation.value = new AnimationController();
  animation.value.onUpdate = (time) => {
    currentTime.value = time;
  };
  animation.value.setMaxTime(maxTimeGlobal.value);
}

function play() {
  if (isPlaying.value) return;

  isPlaying.value = true;
  if (animation.value) {
    animation.value.play();
  }

  // Reproducir videos en CanvasView
  if (leftViewRef.value) {
    leftViewRef.value.playVideo();
  }
  if (rightViewRef.value) {
    rightViewRef.value.playVideo();
  }
}

function pause() {
  if (!isPlaying.value) return;

  isPlaying.value = false;
  if (animation.value) {
    animation.value.pause();
  }

  // Pausar videos en CanvasView
  if (leftViewRef.value) {
    leftViewRef.value.pauseVideo();
  }
  if (rightViewRef.value) {
    rightViewRef.value.pauseVideo();
  }
}

function reset() {
  isPlaying.value = false;
  if (animation.value) {
    animation.value.reset();
  }
  currentTime.value = 0;

  // Reiniciar videos en CanvasView
  if (leftViewRef.value) {
    leftViewRef.value.resetVideo();
  }
  if (rightViewRef.value) {
    rightViewRef.value.resetVideo();
  }
}

function playAll() {
  play();
}

function pauseAll() {
  pause();
}

function resetAll() {
  reset();
}

function seek(progressValue, side) {
  const time = (progressValue / 100) * maxTimeGlobal.value;
  if (animation.value) {
    animation.value.setTime(time);
  }
}

function addPoint(pointData, side) {
  if (side === 'left') {
    const newPoint = {
      id: `point-left-${nextPointIdLeft.value++}`,
      name: pointData.name,
      dataPoints: pointData.dataPoints || []
    };
    pointsLeft.value.push(newPoint);
    visiblePointsLeft.value.push(newPoint.id);
    updateMaxTimeLeft();
  } else if (side === 'right') {
    const newPoint = {
      id: `point-right-${nextPointIdRight.value++}`,
      name: pointData.name,
      splines: pointData.splines || []
    };
    pointsRight.value.push(newPoint);
    visiblePointsRight.value.push(newPoint.id);
    updateMaxTimeRight();
  }
}

function removePoint(pointId, side) {
  if (side === 'left') {
    pointsLeft.value = pointsLeft.value.filter((p) => p.id !== pointId);
    visiblePointsLeft.value = visiblePointsLeft.value.filter((id) => id !== pointId);
    updateMaxTimeLeft();
  } else if (side === 'right') {
    pointsRight.value = pointsRight.value.filter((p) => p.id !== pointId);
    visiblePointsRight.value = visiblePointsRight.value.filter((id) => id !== pointId);
    updateMaxTimeRight();
  }
}

function togglePoint(pointId, side) {
  if (side === 'left') {
    const index = visiblePointsLeft.value.indexOf(pointId);
    if (index > -1) {
      visiblePointsLeft.value.splice(index, 1);
    } else {
      visiblePointsLeft.value.push(pointId);
    }
    visiblePointsLeft.value = [...visiblePointsLeft.value];
  } else if (side === 'right') {
    const index = visiblePointsRight.value.indexOf(pointId);
    if (index > -1) {
      visiblePointsRight.value.splice(index, 1);
    } else {
      visiblePointsRight.value.push(pointId);
    }
    visiblePointsRight.value = [...visiblePointsRight.value];
  }
}

function selectAll(side) {
  if (side === 'left') {
    visiblePointsLeft.value = pointsLeft.value.map((p) => p.id);
  } else if (side === 'right') {
    visiblePointsRight.value = pointsRight.value.map((p) => p.id);
  }
}

function deselectAll(side) {
  if (side === 'left') {
    visiblePointsLeft.value = [];
  } else if (side === 'right') {
    visiblePointsRight.value = [];
  }
}

function updateMaxTimeLeft() {
  let max = 0;
  pointsLeft.value.forEach((point) => {
    if (point.dataPoints && point.dataPoints.length > 0) {
      const time = point.dataPoints[point.dataPoints.length - 1].t;
      max = Math.max(max, time);
    }
  });
  maxTimeLeft.value = Math.max(max, 1);
  if (animation.value) {
    animation.value.setMaxTime(maxTimeGlobal.value);
  }
}

function updateMaxTimeRight() {
  let max = 0;
  pointsRight.value.forEach((point) => {
    if (point.splines && point.splines.length > 0) {
      const time = getMaxTime(point.splines);
      max = Math.max(max, time);
    }
  });
  maxTimeRight.value = Math.max(max, 1);
  if (animation.value) {
    animation.value.setMaxTime(maxTimeGlobal.value);
  }
}

// Eventos de Video Unificado
function onVideoLoaded(url) {
  videoUrl.value = url;
}

function onVideoRemoved() {
  videoUrl.value = null;
}

// Watchers
watch(currentTime, (newTime) => {
  if (leftViewRef.value && videoUrl.value) {
    leftViewRef.value.syncVideoToTime(newTime);
  }
  if (rightViewRef.value && videoUrl.value) {
    rightViewRef.value.syncVideoToTime(newTime);
  }
});

// Función auxiliar para cargar archivos CSV desde URLs
async function loadCSVFromUrl(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }
    return await response.text();
  } catch (error) {
    console.error(`Error cargando CSV desde ${url}:`, error);
    return null;
  }
}

// Función para cargar automáticamente los datos por defecto
async function loadDefaultData() {
  try {
    // Cargar video
    const videoUrl = new URL('../assets/videoplayback.mp4', import.meta.url).href;
    onVideoLoaded(videoUrl);

    // Cargar dataSet.csv para la vista izquierda
    const dataSetUrl = new URL('../assets/dataSet.csv', import.meta.url).href;
    const dataSetContent = await loadCSVFromUrl(dataSetUrl);
    if (dataSetContent) {
      const dataPoints = parseDataPointsCSV(dataSetContent);
      if (dataPoints.length > 0) {
        addPoint({
          name: 'dataSet',
          dataPoints: dataPoints
        }, 'left');
      }
    }

    // Cargar splines_coeficientes.csv para la vista derecha
    const splinesUrl = new URL('../assets/splines_coeficientes.csv', import.meta.url).href;
    const splinesContent = await loadCSVFromUrl(splinesUrl);
    if (splinesContent) {
      const splines = parseSplineCSV(splinesContent);
      if (splines.length > 0) {
        addPoint({
          name: 'splines',
          splines: splines
        }, 'right');
      }
    }
  } catch (error) {
    console.error('Error cargando datos por defecto:', error);
  }
}

onMounted(() => {
  initializeAnimation();
  loadDefaultData();
});
</script>

<style scoped>
.main-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  background: #f3f4f6;
  min-height: 100vh;
}

.dual-view-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  flex: 1;
}

@media (max-width: 1200px) {
  .dual-view-container {
    grid-template-columns: 1fr;
  }
}

.global-controls {
  display: flex;
  gap: 8px;
  justify-content: center;
}

.sync-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 16px;
  background: white;
  border: 2px solid #d1d5db;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
  min-width: 44px;
  height: 44px;
}

.sync-btn:hover:not(:disabled) {
  border-color: #9ca3af;
  background: #f3f4f6;
}

.sync-btn:active:not(:disabled) {
  background: #e5e7eb;
}

.sync-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.sync-btn .icon {
  font-size: 18px;
}

.play-btn:hover:not(:disabled) {
  border-color: #10b981;
  color: #10b981;
  background: #ecfdf5;
}

.pause-btn:hover:not(:disabled) {
  border-color: #f59e0b;
  color: #f59e0b;
  background: #fffbeb;
}

.reset-btn:hover:not(:disabled) {
  border-color: #ef4444;
  color: #ef4444;
  background: #fee2e2;
}
</style>
