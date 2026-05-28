<template>
  <div class="canvas-view-container">
    <div class="view-header">
      <h3 class="view-title">{{ title }}</h3>
    </div>

    <!-- Canvas wrapper -->
    <div class="canvas-wrapper">
      <div class="canvas-container" :style="containerStyle">
        <!-- Video de fondo -->
        <video
          v-if="videoUrl"
          ref="backgroundVideoRef"
          :src="videoUrl"
          class="background-video-canvas"
          @loadedmetadata="onVideoLoaded"
          @canplay="onVideoCanPlay"
          @ended="onVideoEnded"
          muted
          playsinline
        ></video>

        <!-- Canvas principal -->
        <canvas
          ref="canvasRef"
          class="trajectory-canvas"
          :class="{ 'with-video': videoUrl }"
          :width="canvasWidth"
          :height="canvasHeight"
        ></canvas>
      </div>
    </div>

    <!-- Controls para esta vista -->
    <div class="view-controls">
      <button
        class="control-btn play-btn"
        @click="$emit('play')"
        :disabled="isPlaying"
        title="Reproducir animación"
      >
        <span class="icon">▶</span>
      </button>

      <button
        class="control-btn pause-btn"
        @click="$emit('pause')"
        :disabled="!isPlaying"
        title="Pausar animación"
      >
        <span class="icon">⏸</span>
      </button>

      <button
        class="control-btn reset-btn"
        @click="$emit('reset')"
        title="Reiniciar desde el inicio"
      >
        <span class="icon">⟲</span>
      </button>

      <div class="progress-container">
        <span class="progress-time">{{ formattedTime }}</span>
        <input
          type="range"
          class="progress-slider"
          :value="progress"
          min="0"
          max="100"
          step="0.1"
          @input="$emit('seek', parseFloat($event.target.value))"
        />
        <span class="progress-max">{{ formattedMaxTime }}</span>
      </div>

      <label class="fade-option">
        <input
          type="checkbox"
          v-model="enableFade"
          title="Desvanecimiento progresivo de la trayectoria"
        />
        <span class="fade-label">Fade trayectoria</span>
      </label>
    </div>

    <!-- Data Loader para esta vista -->
    <div class="view-data-loader">
      <DataLoader
        :points="points"
        @add-point="$emit('add-point', $event)"
        @remove-point="$emit('remove-point', $event)"
      />
    </div>

    <!-- Point Selector para esta vista -->
    <div v-if="points.length > 0" class="view-point-selector">
      <div class="point-selector-header">
        <h4>Puntos Cargados</h4>
        <div v-if="mode === 'splines'" class="fourier-buttons">
          <button
            v-for="point in points"
            :key="point.id"
            @click="openFourierAnalysis(point)"
            class="fourier-btn"
            :title="`Análisis de Fourier: ${point.name}`"
          >
            📊 ANÁLISIS DE FOURIER: {{ point.name }}
          </button>
        </div>
      </div>
      <PointSelector
        :points="points"
        :visiblePoints="visiblePoints"
        @toggle-point="$emit('toggle-point', $event)"
        @select-all="$emit('select-all')"
        @deselect-all="$emit('deselect-all')"
      />
    </div>

    <!-- Análisis de Fourier Modal -->
    <FourierAnalysis
      v-if="showFourierAnalysis && selectedPointForFourier"
      :splines="selectedPointForFourier.splines"
      :maxTime="maxTime"
      :pointName="selectedPointForFourier.name"
      @close="showFourierAnalysis = false"
    />
  </div>
</template>

<script setup>
import { ref, watch, onMounted, computed } from 'vue';
import DataLoader from './DataLoader.vue';
import PointSelector from './PointSelector.vue';
import FourierAnalysis from './FourierAnalysis.vue';
import { evaluateSpline, getSplineBounds } from '../services/splineService';
import { interpolateLinear, getDataPointsBounds } from '../services/linearInterpolationService';

const props = defineProps({
  title: { type: String, required: true },
  mode: { type: String, enum: ['splines', 'linear'], required: true },
  points: { type: Array, required: true },
  dataPoints: { type: Array, default: () => [] },
  currentTime: { type: Number, default: 0 },
  visiblePoints: { type: Array, required: true },
  maxTime: { type: Number, default: 1 },
  videoUrl: { type: String, default: null },
  isPlaying: { type: Boolean, default: false }
});

const emit = defineEmits(['play', 'pause', 'reset', 'seek', 'add-point', 'remove-point', 'toggle-point', 'select-all', 'deselect-all', 'video-ended']);

const canvasRef = ref(null);
const backgroundVideoRef = ref(null);
let canvasContext = null;

const MAX_HEIGHT = 800;
const canvasWidth = ref(800);
const canvasHeight = ref(500);
const zoomScale = ref(1);

const showFourierAnalysis = ref(false);
const selectedPointForFourier = ref(null);
const enableFade = ref(false);

const worldBounds = ref({
  minX: 0,
  maxX: 1,
  minY: 0,
  maxY: 1.85
});

let pixelsPerMeterX = 1;
let pixelsPerMeterY = 1;
let offsetX = 0;
let offsetY = 0;

const pointColors = ['#2563eb', '#dc2626', '#16a34a', '#ea580c', '#7c3aed', '#0891b2', '#db2777', '#854d0e'];

const containerStyle = computed(() => ({
  width: `${canvasWidth.value}px`,
  height: `${canvasHeight.value}px`
}));

const progress = computed(() => {
  return props.maxTime > 0 ? (props.currentTime / props.maxTime) * 100 : 0;
});

const formattedTime = computed(() => formatTime(props.currentTime));
const formattedMaxTime = computed(() => formatTime(props.maxTime));

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = (seconds % 60).toFixed(2);
  return `${mins}:${secs.padStart(5, '0')}`;
}

function calculateWorldBounds() {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

  if (props.mode === 'splines') {
    props.visiblePoints.forEach((pointId) => {
      const point = props.points.find(p => p.id === pointId);
      if (point && point.splines && point.splines.length > 0) {
        const bounds = getSplineBounds(point.splines);
        minX = Math.min(minX, bounds.minX);
        maxX = Math.max(maxX, bounds.maxX);
        minY = Math.min(minY, bounds.minY);
        maxY = Math.max(maxY, bounds.maxY);
      }
    });
  } else {
    // Para modo lineal
    props.visiblePoints.forEach((pointId) => {
      const point = props.points.find(p => p.id === pointId);
      if (point && point.dataPoints && point.dataPoints.length > 0) {
        const bounds = getDataPointsBounds(point.dataPoints);
        minX = Math.min(minX, bounds.minX);
        maxX = Math.max(maxX, bounds.maxX);
        minY = Math.min(minY, bounds.minY);
        maxY = Math.max(maxY, bounds.maxY);
      }
    });
  }

  if (isFinite(minX) && isFinite(maxX) && isFinite(minY) && isFinite(maxY)) {
    worldBounds.value = { minX, maxX, minY, maxY };
  }
}

function onVideoLoaded() {
  if (backgroundVideoRef.value) {
    const video = backgroundVideoRef.value;
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;

    if (videoWidth && videoHeight) {
      let width = videoWidth;
      let height = videoHeight;

      if (height > MAX_HEIGHT) {
        const ratio = MAX_HEIGHT / height;
        height = MAX_HEIGHT;
        width = width * ratio;
      }

      canvasWidth.value = Math.round(width);
      canvasHeight.value = Math.round(height);

      const rangeX = worldBounds.value.maxX - worldBounds.value.minX;
      const rangeY = worldBounds.value.maxY - worldBounds.value.minY;

      pixelsPerMeterX = canvasWidth.value / rangeX;
      pixelsPerMeterY = canvasHeight.value / rangeY;
      offsetX = worldBounds.value.minX;
      offsetY = worldBounds.value.minY;

      draw();
    }
  }
}

function onVideoCanPlay() {}

function onVideoEnded() {
  emit('video-ended');
}

function scaleX(x) {
  return ((x - offsetX) * pixelsPerMeterX * zoomScale.value);
}

function scaleY(y) {
  return canvasHeight.value - ((y - offsetY) * pixelsPerMeterY * zoomScale.value);
}

function drawBackground() {
  const canvas = canvasRef.value;
  if (!canvas || !canvasContext) return;

  const ctx = canvasContext;
  ctx.clearRect(0, 0, canvasWidth.value, canvasHeight.value);

  if (!props.videoUrl) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasWidth.value, canvasHeight.value);
  }

  // Ejes
  ctx.beginPath();
  ctx.strokeStyle = props.videoUrl ? 'rgba(255, 255, 255, 0.9)' : '#333';
  ctx.lineWidth = 2;
  ctx.moveTo(0, canvasHeight.value);
  ctx.lineTo(canvasWidth.value, canvasHeight.value);
  ctx.moveTo(0, 0);
  ctx.lineTo(0, canvasHeight.value);
  ctx.stroke();

  ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = props.videoUrl ? 'rgba(255, 255, 255, 0.9)' : '#333';
  ctx.fillText('X', canvasWidth.value - 15, canvasHeight.value - 5);
  ctx.fillText('Y', 5, 12);

  // Grid
  ctx.font = '8px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = props.videoUrl ? 'rgba(255, 255, 255, 0.7)' : '#666';
  ctx.strokeStyle = props.videoUrl ? 'rgba(255, 255, 255, 0.2)' : '#ddd';
  ctx.lineWidth = 0.5;

  const step = 0.2;

  for (let x = Math.ceil(worldBounds.value.minX / step) * step; x <= worldBounds.value.maxX; x += step) {
    const px = scaleX(x);
    if (px >= 0 && px <= canvasWidth.value) {
      ctx.beginPath();
      ctx.moveTo(px, canvasHeight.value - 2);
      ctx.lineTo(px, canvasHeight.value + 2);
      ctx.stroke();
    }
  }

  for (let y = Math.ceil(worldBounds.value.minY / step) * step; y <= worldBounds.value.maxY; y += step) {
    const py = scaleY(y);
    if (py >= 0 && py <= canvasHeight.value) {
      ctx.beginPath();
      ctx.moveTo(-2, py);
      ctx.lineTo(2, py);
      ctx.stroke();
    }
  }
}

function draw() {
  const canvas = canvasRef.value;
  if (!canvas) return;

  canvasContext = canvas.getContext('2d');
  if (!canvasContext) return;

  drawBackground();

  // Dibujar trayectorias
  props.visiblePoints.forEach((pointId, idx) => {
    const point = props.points.find(p => p.id === pointId);
    if (!point) return;

    const color = pointColors[idx % pointColors.length];

    if (props.mode === 'splines') {
      drawSplineTrajectory(point, color);
      drawSplinePoint(point, color);
    } else {
      drawLinearTrajectory(point, color);
      drawLinearPoint(point, color);
    }
  });

  // Dibujar conexiones (solo para splines)
  if (props.mode === 'splines') {
    drawConnections();
  }
}

function drawSplineTrajectory(point, color) {
  if (!point.splines || !canvasContext) return;

  const fadeWindow = 2.0; // segundos de historia visible
  const startT = enableFade.value ? Math.max(0, props.currentTime - fadeWindow) : 0;
  const endT = props.maxTime;

  canvasContext.lineWidth = 2;

  let first = true;
  for (let t = startT; t <= endT; t += 0.01) {
    if (enableFade.value && t > props.currentTime) break;
    
    const pos = evaluateSpline(point.splines, t);
    const x = scaleX(pos.x);
    const y = scaleY(pos.y);

    // Calcular opacidad basada en distancia del tiempo actual
    let alpha = 1;
    if (enableFade.value && t < props.currentTime) {
      const timeDiff = props.currentTime - t;
      alpha = Math.max(0.1, 1 - timeDiff / fadeWindow);
    }

    canvasContext.strokeStyle = adjustAlpha(color, alpha);
    
    if (first) {
      canvasContext.beginPath();
      canvasContext.moveTo(x, y);
      first = false;
    } else {
      canvasContext.lineTo(x, y);
      canvasContext.stroke();
      canvasContext.beginPath();
      canvasContext.moveTo(x, y);
    }
  }
  canvasContext.stroke();
}

function drawSplinePoint(point, color) {
  if (!point.splines || !canvasContext) return;

  const pos = evaluateSpline(point.splines, props.currentTime);
  const x = scaleX(pos.x);
  const y = scaleY(pos.y);

  canvasContext.beginPath();
  canvasContext.arc(x, y, 6, 0, 2 * Math.PI);
  canvasContext.fillStyle = color;
  canvasContext.fill();
  canvasContext.strokeStyle = 'white';
  canvasContext.lineWidth = 2;
  canvasContext.stroke();
}

// Helper para ajustar la opacidad de un color hex
function adjustAlpha(hexColor, alpha) {
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawLinearTrajectory(point, color) {
  if (!point.dataPoints || !canvasContext) return;

  const fadeWindow = 2.0;
  const filteredPoints = enableFade.value
    ? point.dataPoints.filter(p => p.t >= props.currentTime - fadeWindow && p.t <= props.currentTime)
    : point.dataPoints;

  // Dibujar líneas de conexión
  canvasContext.lineWidth = 2;
  canvasContext.setLineDash([5, 5]);

  let first = true;
  filteredPoints.forEach((dataPoint) => {
    const x = scaleX(dataPoint.x);
    const y = scaleY(dataPoint.y);

    // Calcular opacidad basada en distancia del tiempo actual
    let alpha = 1;
    if (enableFade.value && dataPoint.t < props.currentTime) {
      const timeDiff = props.currentTime - dataPoint.t;
      alpha = Math.max(0.1, 1 - timeDiff / fadeWindow);
    }

    canvasContext.strokeStyle = adjustAlpha(color, alpha);

    if (first) {
      canvasContext.beginPath();
      canvasContext.moveTo(x, y);
      first = false;
    } else {
      canvasContext.lineTo(x, y);
      canvasContext.stroke();
      canvasContext.beginPath();
      canvasContext.moveTo(x, y);
    }
  });
  canvasContext.stroke();
  canvasContext.setLineDash([]);

  // Dibujar puntos de datos como círculos pequeños (sin suavizado)
  filteredPoints.forEach((dataPoint) => {
    const x = scaleX(dataPoint.x);
    const y = scaleY(dataPoint.y);
    
    // Calcular opacidad para puntos también
    let alpha = 1;
    if (enableFade.value && dataPoint.t < props.currentTime) {
      const timeDiff = props.currentTime - dataPoint.t;
      alpha = Math.max(0.1, 1 - timeDiff / fadeWindow);
    }

    canvasContext.fillStyle = adjustAlpha(color, alpha);
    canvasContext.beginPath();
    canvasContext.arc(x, y, 3, 0, 2 * Math.PI);
    canvasContext.fill();
  });
}

function drawLinearPoint(point, color) {
  if (!point.dataPoints || !canvasContext) return;

  const pos = interpolateLinear(point.dataPoints, props.currentTime);
  const x = scaleX(pos.x);
  const y = scaleY(pos.y);

  canvasContext.beginPath();
  canvasContext.arc(x, y, 5, 0, 2 * Math.PI);
  canvasContext.fillStyle = color;
  canvasContext.fill();
  canvasContext.strokeStyle = 'white';
  canvasContext.lineWidth = 2;
  canvasContext.stroke();
}

function drawConnections() {
  // Las conexiones se dibujarían aquí si es necesario
}

function openFourierAnalysis(point) {
  if (props.mode === 'splines' && point.splines) {
    selectedPointForFourier.value = point;
    showFourierAnalysis.value = true;
  }
}

// Métodos de reproducción de video
function playVideo() {
  if (backgroundVideoRef.value) {
    backgroundVideoRef.value.play().catch(e => console.log('Error playing video:', e));
  }
}

function pauseVideo() {
  if (backgroundVideoRef.value) {
    backgroundVideoRef.value.pause();
  }
}

function resetVideo() {
  if (backgroundVideoRef.value) {
    backgroundVideoRef.value.currentTime = 0;
  }
}

function syncVideoToTime(timeInSeconds) {
  if (backgroundVideoRef.value) {
    const newTime = Math.min(timeInSeconds, backgroundVideoRef.value.duration || timeInSeconds);
    if (Math.abs(backgroundVideoRef.value.currentTime - newTime) > 0.05) {
      backgroundVideoRef.value.currentTime = newTime;
    }
  }
}

// Exponer métodos para el padre
defineExpose({
  playVideo,
  pauseVideo,
  resetVideo,
  syncVideoToTime,
  openFourierAnalysis
});

// Watchers
watch(() => props.currentTime, () => {
  draw();
});

watch(() => props.visiblePoints, () => {
  calculateWorldBounds();
  draw();
}, { deep: true });

watch(() => props.points, () => {
  calculateWorldBounds();
  draw();
}, { deep: true });

onMounted(() => {
  const canvas = canvasRef.value;
  if (canvas) {
    canvasContext = canvas.getContext('2d');
    calculateWorldBounds();
    draw();
  }
});
</script>

<style scoped>
.canvas-view-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: #f9fafb;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.view-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 8px;
  border-bottom: 2px solid #e5e7eb;
}

.view-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.canvas-wrapper {
  display: flex;
  justify-content: center;
  background: #fff;
  border-radius: 4px;
  overflow: hidden;
}

.canvas-container {
  position: relative;
}

.background-video-canvas,
.trajectory-canvas {
  display: block;
}

.background-video-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.trajectory-canvas {
  position: relative;
  z-index: 1;
  background: rgba(255, 255, 255, 0.95);
}

.trajectory-canvas.with-video {
  background: transparent;
}

.view-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  background: white;
  border-radius: 4px;
  border: 1px solid #e5e7eb;
}

.control-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px 12px;
  background: white;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
  min-width: 40px;
}

.control-btn:hover:not(:disabled) {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.control-btn:active:not(:disabled) {
  background: #e5e7eb;
}

.control-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.control-btn .icon {
  font-size: 14px;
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

.fade-option {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  cursor: pointer;
  user-select: none;
}

.fade-option input[type="checkbox"] {
  width: 16px;
  height: 16px;
  cursor: pointer;
  accent-color: #3b82f6;
}

.fade-label {
  font-size: 12px;
  font-weight: 500;
  color: #6b7280;
  cursor: pointer;
}

.progress-container {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
}

.progress-time,
.progress-max {
  font-size: 12px;
  color: #6b7280;
  white-space: nowrap;
}

.progress-slider {
  flex: 1;
  height: 4px;
  border-radius: 2px;
  cursor: pointer;
}

.view-data-loader,
.view-point-selector {
  background: white;
  padding: 8px;
  border-radius: 4px;
  border: 1px solid #e5e7eb;
  font-size: 13px;
}

.point-selector-header {
  margin-bottom: 8px;
}

.point-selector-header h4 {
  margin: 0 0 8px 0;
  font-size: 12px;
  font-weight: 600;
  color: #374151;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.fourier-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.fourier-btn {
  padding: 8px 14px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  flex: 1;
  min-width: 140px;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

.fourier-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.5);
  font-weight: 700;
}

.fourier-btn:active {
  transform: translateY(0);
}
</style>
