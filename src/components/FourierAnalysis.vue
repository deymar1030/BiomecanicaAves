<template>
  <div class="fourier-modal-overlay" @click.self="closeAnalysis">
    <div class="fourier-modal">
      <div class="modal-header">
        <h2>Análisis de Fourier - {{ pointName }}</h2>
        <button class="close-btn" @click="closeAnalysis">✕</button>
      </div>

      <div class="modal-content">
        <!-- Frecuencia Dominante Resultado -->
        <div class="dominant-frequency-section">
          <h3>Frecuencias Dominantes Detectadas</h3>
          <div class="freq-results">
            <div class="freq-result-card">
              <div class="freq-label">Movimiento en X</div>
              <div class="freq-value">{{ getDominantNonZeroFrequency(dominantFreqX)?.frequency.toFixed(2) || 'N/A' }} Hz</div>
              <div class="freq-magnitude">Magnitud: {{ getDominantNonZeroFrequency(dominantFreqX)?.magnitude.toFixed(1) || 'N/A' }}%</div>
            </div>
            <div class="freq-result-card">
              <div class="freq-label">Movimiento en Y</div>
              <div class="freq-value">{{ getDominantNonZeroFrequency(dominantFreqY)?.frequency.toFixed(2) || 'N/A' }} Hz</div>
              <div class="freq-magnitude">Magnitud: {{ getDominantNonZeroFrequency(dominantFreqY)?.magnitude.toFixed(1) || 'N/A' }}%</div>
            </div>
          </div>
        </div>

        <!-- Gráfico del Espectro de Magnitud -->
        <div class="chart-section">
          <h3>Espectro de Magnitud (X)</h3>
          <canvas
            ref="canvasX"
            class="spectrum-canvas"
            width="1000"
            height="300"
          ></canvas>
        </div>

        <div class="chart-section">
          <h3>Espectro de Magnitud (Y)</h3>
          <canvas
            ref="canvasY"
            class="spectrum-canvas"
            width="1000"
            height="300"
          ></canvas>
        </div>

        <!-- Frecuencias Dominantes -->
        <div class="frequencies-section">
          <div class="freq-column">
            <h3>Frecuencias Dominantes (X)</h3>
            <table class="freq-table">
              <thead>
                <tr>
                  <th>Frecuencia (Hz)</th>
                  <th>Magnitud</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(freq, idx) in dominantFreqX" :key="`x-${idx}`">
                  <td>{{ freq.frequency.toFixed(3) }}</td>
                  <td>{{ freq.magnitude.toFixed(2) }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="freq-column">
            <h3>Frecuencias Dominantes (Y)</h3>
            <table class="freq-table">
              <thead>
                <tr>
                  <th>Frecuencia (Hz)</th>
                  <th>Magnitud</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(freq, idx) in dominantFreqY" :key="`y-${idx}`">
                  <td>{{ freq.frequency.toFixed(3) }}</td>
                  <td>{{ freq.magnitude.toFixed(2) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import {
  fft,
  getMagnitude,
  extractXDataFromSplines,
  extractYDataFromSplines,
  findDominantFrequencies
} from '../services/fourierService';

const props = defineProps({
  splines: { type: Array, required: true },
  maxTime: { type: Number, required: true },
  pointName: { type: String, default: 'Punto' }
});

const emit = defineEmits(['close']);

const canvasX = ref(null);
const canvasY = ref(null);
const dominantFreqX = ref([]);
const dominantFreqY = ref([]);

const SAMPLING_RATE = 100; // Hz

function closeAnalysis() {
  emit('close');
}

// Obtiene la primera frecuencia dominante no-cero
function getDominantNonZeroFrequency(freqArray) {
  if (!freqArray || freqArray.length === 0) return null;
  // Busca la primera frecuencia > 0.1 Hz (ignora DC component)
  const nonZero = freqArray.find(f => f.frequency > 0.1);
  return nonZero || freqArray[0]; // Si no encuentra, retorna la primera
}

function drawSpectrum(canvas, magnitude, title) {
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = 1000;
  const height = 300;
  
  // Limpiar canvas
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Encontrar máximo
  const magHalf = magnitude.slice(0, Math.floor(magnitude.length / 2));
  const maxMagnitude = Math.max(...magHalf);
  if (maxMagnitude === 0) return;

  // Padding
  const padding = 50;
  const graphWidth = width - 2 * padding;
  const graphHeight = height - 2 * padding;

  // Dibujar ejes
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, height - padding);
  ctx.lineTo(width - padding, height - padding);
  ctx.stroke();

  // Etiqueta X
  ctx.fillStyle = '#333';
  ctx.font = 'bold 12px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('Frecuencia (Hz)', width / 2, height - 20);

  // Dibujar espectro con suavizado (usando Catmull-Rom interpolation)
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 1.5;
  ctx.beginPath();

  // Usar más puntos para suavizado visual
  const numSegments = Math.min(magHalf.length, 500);
  
  for (let seg = 0; seg < numSegments; seg++) {
    const i = Math.floor((seg / numSegments) * (magHalf.length - 1));
    const mag = magHalf[i];
    const freq = (i * SAMPLING_RATE) / magHalf.length;
    const x = padding + (freq / (SAMPLING_RATE / 2)) * graphWidth;
    const y = height - padding - (mag / maxMagnitude) * graphHeight;

    if (seg === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.stroke();
  
  // Dibujar círculos en picos para mayor claridad
  ctx.fillStyle = '#2563eb';
  for (let i = 0; i < magHalf.length; i += Math.max(1, Math.floor(magHalf.length / 50))) {
    const mag = magHalf[i];
    const freq = (i * SAMPLING_RATE) / magHalf.length;
    const x = padding + (freq / (SAMPLING_RATE / 2)) * graphWidth;
    const y = height - padding - (mag / maxMagnitude) * graphHeight;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, 2 * Math.PI);
    ctx.fill();
  }

  // Escala de frecuencia (X)
  ctx.fillStyle = '#666';
  ctx.font = '10px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  
  for (let i = 0; i <= 5; i++) {
    const freq = (i / 5) * (SAMPLING_RATE / 2);
    const x = padding + (i / 5) * graphWidth;
    ctx.fillText(freq.toFixed(1), x, height - padding + 10);
  }

  // Escala de magnitud (Y)
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  
  for (let i = 0; i <= 5; i++) {
    const mag = (i / 5) * maxMagnitude;
    const y = height - padding - (i / 5) * graphHeight;
    ctx.fillText(mag.toFixed(0), padding - 10, y);
  }
}

onMounted(() => {
  // Extraer datos
  const dataX = extractXDataFromSplines(props.splines, props.maxTime, SAMPLING_RATE);
  const dataY = extractYDataFromSplines(props.splines, props.maxTime, SAMPLING_RATE);

  // Rellenar con ceros para potencia de 2
  const nextPowerOf2 = (n) => Math.pow(2, Math.ceil(Math.log2(n)));
  const N = nextPowerOf2(Math.max(dataX.length, dataY.length));

  const dataX_padded = [...dataX, ...Array(N - dataX.length).fill(0)];
  const dataY_padded = [...dataY, ...Array(N - dataY.length).fill(0)];

  // Aplicar ventana de Hann para reducir dispersión espectral
  const hannWindow = Array.from({ length: dataX.length }, (_, i) =>
    0.5 * (1 - Math.cos((2 * Math.PI * i) / (dataX.length - 1)))
  );

  for (let i = 0; i < dataX.length; i++) {
    dataX_padded[i] *= hannWindow[i];
    dataY_padded[i] *= hannWindow[i];
  }

  // Calcular FFT
  const fft_X = fft(dataX_padded, Array(N).fill(0));
  const fft_Y = fft(dataY_padded, Array(N).fill(0));

  const magX = getMagnitude(fft_X);
  const magY = getMagnitude(fft_Y);

  // Normalizar
  const maxMagX = Math.max(...magX);
  const maxMagY = Math.max(...magY);
  const normalizedMagX = magX.map(m => m / maxMagX * 100);
  const normalizedMagY = magY.map(m => m / maxMagY * 100);

  // Encontrar frecuencias dominantes
  dominantFreqX.value = findDominantFrequencies(normalizedMagX, SAMPLING_RATE, 5);
  dominantFreqY.value = findDominantFrequencies(normalizedMagY, SAMPLING_RATE, 5);

  // Dibujar gráficos
  setTimeout(() => {
    drawSpectrum(canvasX.value, normalizedMagX, 'Espectro X');
    drawSpectrum(canvasY.value, normalizedMagY, 'Espectro Y');
  }, 0);
});
</script>

<style scoped>
.fourier-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.fourier-modal {
  background: white;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  width: 90%;
  max-width: 1200px;
  max-height: 90vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 2px solid #e5e7eb;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.modal-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}

.close-btn {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: none;
  width: 40px;
  height: 40px;
  border-radius: 6px;
  font-size: 24px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.modal-content {
  padding: 24px;
  flex: 1;
  overflow-y: auto;
}

.explanation-section {
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border-left: 4px solid #667eea;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 24px;
}

.explanation-section h3 {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #1e40af;
}

.explanation-section p {
  margin: 0 0 8px 0;
  font-size: 13px;
  color: #1f2937;
  line-height: 1.4;
}

.explanation-section ul {
  margin: 8px 0 0 0;
  padding-left: 20px;
  list-style: none;
}

.explanation-section li {
  font-size: 13px;
  color: #374151;
  margin: 4px 0;
  line-height: 1.4;
}

.explanation-section li:before {
  content: "▸ ";
  color: #667eea;
  font-weight: bold;
  margin-right: 6px;
}

.dominant-frequency-section {
  background: linear-gradient(135deg, #fef3c7 0%, #fcd34d 100%);
  border-left: 4px solid #f59e0b;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 28px;
}

.dominant-frequency-section h3 {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 700;
  color: #92400e;
}

.freq-results {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.freq-result-card {
  background: white;
  border-radius: 8px;
  padding: 16px;
  border: 2px solid #f59e0b;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.freq-label {
  font-size: 12px;
  font-weight: 600;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 8px;
}

.freq-value {
  font-size: 28px;
  font-weight: 800;
  color: #f59e0b;
  margin-bottom: 6px;
  font-family: 'Courier New', monospace;
}

.freq-magnitude {
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.chart-section {
  margin-bottom: 32px;
}

.chart-section h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.spectrum-canvas {
  width: 100%;
  height: 300px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: white;
}

.frequencies-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 2px solid #e5e7eb;
}

.freq-column h3 {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
}

.freq-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.freq-table thead {
  background: #f3f4f6;
}

.freq-table th {
  padding: 8px;
  text-align: left;
  font-weight: 600;
  color: #374151;
  border-bottom: 2px solid #e5e7eb;
}

.freq-table td {
  padding: 8px;
  border-bottom: 1px solid #e5e7eb;
  color: #666;
}

.freq-table tr:hover {
  background: #f9fafb;
}

@media (max-width: 900px) {
  .frequencies-section {
    grid-template-columns: 1fr;
  }

  .spectrum-canvas {
    height: 250px;
  }

  .fourier-modal {
    width: 95%;
  }
}
</style>
