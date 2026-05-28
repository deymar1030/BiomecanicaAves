<template>
  <div class="canvas-wrapper">
    <div class="canvas-container" :style="containerStyle">
      <!-- Video de fondo (sin loop, controlado por la animación) -->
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
</template>

<script setup>
import { ref, watch, onMounted, computed } from 'vue';
import { evaluateSpline, getSplineBounds } from '../services/splineService';

const props = defineProps({
  points: { type: Array, required: true },
  currentTime: { type: Number, default: 0 },
  visiblePoints: { type: Array, required: true },
  maxTime: { type: Number, default: 1 },
  enabledConnections: { type: Object, default: () => ({}) },
  videoUrl: { type: String, default: null },
  videoCurrentTime: { type: Number, default: 0 },
  isVideoPlaying: { type: Boolean, default: false }
});

const emit = defineEmits(['video-ended']);

const canvasRef = ref(null);
const backgroundVideoRef = ref(null);
let canvasContext = null;

const MAX_HEIGHT = 700;
const canvasWidth = ref(800);
const canvasHeight = ref(600);
const zoomScale = ref(1);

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

const containerStyle = computed(() => ({
  width: `${canvasWidth.value}px`,
  height: `${canvasHeight.value}px`
}));

const pointColors = ['#2563eb', '#dc2626', '#16a34a', '#ea580c', '#7c3aed', '#0891b2', '#db2777', '#854d0e'];

function calculateWorldBounds() {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  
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
  
  if (isFinite(minX) && isFinite(maxX) && isFinite(minY) && isFinite(maxY)) {
    const rangeX = maxX - minX;
    if (rangeX < 1.5 && minX >= -0.1 && minY >= -0.1) {
      console.log('✅ TRACKER detectado - Límites FIJOS');
    }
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
      
      console.log('========== CALIBRACIÓN ==========');
      console.log(`Canvas: ${canvasWidth.value}x${canvasHeight.value} px`);
      console.log('================================');
      
      draw();
    }
  }
}

function onVideoCanPlay() {
  // No auto-reproducir, esperar comando del padre
}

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
  
  ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = props.videoUrl ? 'rgba(255, 255, 255, 0.9)' : '#333';
  ctx.fillText('X (m)', canvasWidth.value - 25, canvasHeight.value - 5);
  ctx.fillText('Y (m)', 5, 15);
  
  ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = props.videoUrl ? 'rgba(255, 255, 255, 0.7)' : '#666';
  ctx.strokeStyle = props.videoUrl ? 'rgba(255, 255, 255, 0.3)' : '#ccc';
  ctx.lineWidth = 1;
  
  const step = 0.2;
  
  for (let x = Math.ceil(worldBounds.value.minX / step) * step; x <= worldBounds.value.maxX; x += step) {
    const px = scaleX(x);
    if (px >= 0 && px <= canvasWidth.value) {
      ctx.beginPath();
      ctx.moveTo(px, canvasHeight.value - 3);
      ctx.lineTo(px, canvasHeight.value + 3);
      ctx.stroke();
      if (Math.abs(x) > 0.01) {
        ctx.fillText(x.toFixed(1), px - 6, canvasHeight.value + 15);
      }
    }
  }
  
  for (let y = Math.ceil(worldBounds.value.minY / step) * step; y <= worldBounds.value.maxY; y += step) {
    const py = scaleY(y);
    if (py >= 0 && py <= canvasHeight.value) {
      ctx.beginPath();
      ctx.moveTo(-3, py);
      ctx.lineTo(3, py);
      ctx.stroke();
      if (Math.abs(y) > 0.01) {
        ctx.fillText(y.toFixed(1), -25, py + 4);
      }
    }
  }
  
  // Cuadrícula
  ctx.strokeStyle = props.videoUrl ? 'rgba(255, 255, 255, 0.15)' : '#e8e8e8';
  ctx.setLineDash([5, 5]);
  
  for (let x = Math.ceil(worldBounds.value.minX / step) * step; x <= worldBounds.value.maxX; x += step) {
    const px = scaleX(x);
    if (px >= 0 && px <= canvasWidth.value) {
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, canvasHeight.value);
      ctx.stroke();
    }
  }
  
  for (let y = Math.ceil(worldBounds.value.minY / step) * step; y <= worldBounds.value.maxY; y += step) {
    const py = scaleY(y);
    if (py >= 0 && py <= canvasHeight.value) {
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(canvasWidth.value, py);
      ctx.stroke();
    }
  }
  
  ctx.setLineDash([]);
}

function drawTrajectory(pointId, color) {
  const point = props.points.find(p => p.id === pointId);
  if (!point?.splines?.length) return;
  
  const ctx = canvasContext;
  if (!ctx) return;
  
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 4]);
  
  const maxT = point.splines[point.splines.length - 1].t_fin;
  let first = true;
  
  for (let t = 0; t <= maxT; t += 0.05) {
    const { x, y } = evaluateSpline(point.splines, t);
    if (!isFinite(x) || !isFinite(y)) continue;
    
    const sx = scaleX(x);
    const sy = scaleY(y);
    
    if (sx < 0 || sx > canvasWidth.value || sy < 0 || sy > canvasHeight.value) {
      first = true;
      continue;
    }
    
    if (first) {
      ctx.moveTo(sx, sy);
      first = false;
    } else {
      ctx.lineTo(sx, sy);
    }
  }
  
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPoint(pointId, color, label) {
  const point = props.points.find(p => p.id === pointId);
  if (!point?.splines?.length) return;
  
  const { x, y } = evaluateSpline(point.splines, props.currentTime);
  if (!isFinite(x) || !isFinite(y)) return;
  
  const sx = scaleX(x);
  const sy = scaleY(y);
  
  if (sx < 0 || sx > canvasWidth.value || sy < 0 || sy > canvasHeight.value) return;
  
  const ctx = canvasContext;
  if (!ctx) return;
  
  ctx.shadowBlur = 12;
  ctx.shadowColor = color + '80';
  
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(sx, sy, 10, 0, 2 * Math.PI);
  ctx.fill();
  
  ctx.fillStyle = 'white';
  ctx.beginPath();
  ctx.arc(sx, sy, 6, 0, 2 * Math.PI);
  ctx.fill();
  
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(sx, sy, 3, 0, 2 * Math.PI);
  ctx.fill();
  
  ctx.shadowBlur = 0;
  
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, 14, 0, 2 * Math.PI);
  ctx.stroke();
  
  ctx.fillStyle = color;
  ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(label, sx - 6, sy - 15);
}

function drawConnectingLines(pointPositions) {
  if (!props.enabledConnections) return;
  
  const ctx = canvasContext;
  if (!ctx) return;
  
  for (const [key, enabled] of Object.entries(props.enabledConnections)) {
    if (!enabled) continue;
    
    const [fromId, toId] = key.split('-');
    const fromPos = pointPositions[fromId];
    const toPos = pointPositions[toId];
    
    if (!fromPos || !toPos) continue;
    
    const x1 = scaleX(fromPos.x);
    const y1 = scaleY(fromPos.y);
    const x2 = scaleX(toPos.x);
    const y2 = scaleY(toPos.y);
    
    const visible = (x1 >= 0 && x1 <= canvasWidth.value && y1 >= 0 && y1 <= canvasHeight.value) ||
                    (x2 >= 0 && x2 <= canvasWidth.value && y2 >= 0 && y2 <= canvasHeight.value);
    
    if (!visible) continue;
    
    ctx.beginPath();
    ctx.strokeStyle = '#6c5ce7';
    ctx.lineWidth = 3;
    ctx.setLineDash([]);
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
}

function draw() {
  if (!canvasContext) return;
  
  drawBackground();
  
  const pointPositions = {};
  props.visiblePoints.forEach(pointId => {
    const point = props.points.find(p => p.id === pointId);
    if (point?.splines) {
      pointPositions[pointId] = evaluateSpline(point.splines, props.currentTime);
    }
  });
  
  props.visiblePoints.forEach((pointId, index) => {
    const color = pointColors[index % pointColors.length];
    drawTrajectory(pointId, color);
  });
  
  drawConnectingLines(pointPositions);
  
  props.visiblePoints.forEach((pointId, index) => {
    const color = pointColors[index % pointColors.length];
    const point = props.points.find(p => p.id === pointId);
    const label = point ? point.name.charAt(0).toUpperCase() : `P${index + 1}`;
    drawPoint(pointId, color, label);
  });
}

// ============= WATCHERS =============

// Recalcular bounds cuando cambian los puntos visibles
watch(() => props.visiblePoints, () => {
  calculateWorldBounds();
  if (backgroundVideoRef.value?.videoWidth) {
    onVideoLoaded();
  } else {
    draw();
  }
}, { deep: true });

// Redibujar cuando cambia el tiempo actual
watch(() => props.currentTime, (newTime, oldTime) => {
  draw();
  // Reset del video cuando el tiempo vuelve a 0
  if (newTime === 0 && backgroundVideoRef.value) {
    backgroundVideoRef.value.currentTime = 0;
    if (!props.isVideoPlaying) {
      backgroundVideoRef.value.pause();
    }
  }
});

// Redibujar cuando cambian las conexiones
watch(() => props.enabledConnections, () => draw(), { deep: true });

// Cargar video cuando cambia la URL
watch(() => props.videoUrl, () => {
  if (backgroundVideoRef.value?.videoWidth) {
    onVideoLoaded();
  }
});

// Control de reproducción del video
watch(() => props.isVideoPlaying, (newVal) => {
  if (!backgroundVideoRef.value) return;
  
  if (newVal) {
    backgroundVideoRef.value.play().catch(e => console.log('Error playing video:', e));
  } else {
    backgroundVideoRef.value.pause();
  }
});

// Sincronizar tiempo del video
watch(() => props.videoCurrentTime, (newVal) => {
  if (!backgroundVideoRef.value) return;
  if (Math.abs(backgroundVideoRef.value.currentTime - newVal) > 0.05) {
    backgroundVideoRef.value.currentTime = newVal;
  }
});

// Zoom
watch(() => zoomScale.value, () => draw());

// ============= LIFECYCLE =============

onMounted(() => {
  if (canvasRef.value) {
    canvasContext = canvasRef.value.getContext('2d');
    calculateWorldBounds();
    
    if (props.videoUrl && backgroundVideoRef.value) {
      if (backgroundVideoRef.value.readyState >= 1) {
        onVideoLoaded();
      }
    } else {
      canvasWidth.value = 800;
      canvasHeight.value = 600;
      const rangeX = worldBounds.value.maxX - worldBounds.value.minX;
      const rangeY = worldBounds.value.maxY - worldBounds.value.minY;
      pixelsPerMeterX = canvasWidth.value / rangeX;
      pixelsPerMeterY = canvasHeight.value / rangeY;
      offsetX = worldBounds.value.minX;
      offsetY = worldBounds.value.minY;
      draw();
    }
  }
});

defineExpose({
  zoomScale
});
</script>

<style scoped>
.canvas-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  background: #f5f5f5;
  border-radius: 8px;
  padding: 16px;
  margin: 24px 0;
}

.canvas-container {
  position: relative;
  display: inline-block;
  overflow: visible;
  border-radius: 4px;
  background: #000;
}

.background-video-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 4px;
  z-index: 1;
  pointer-events: none;
  background: #000;
}

.trajectory-canvas {
  position: relative;
  display: block;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background: transparent;
  cursor: crosshair;
  z-index: 2;
}

.trajectory-canvas.with-video {
  background: transparent;
}
</style>