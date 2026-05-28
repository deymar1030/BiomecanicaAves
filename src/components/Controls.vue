<template>
  <div class="controls-container">
    <button
      class="control-btn play-btn"
      @click="$emit('play')"
      :disabled="isPlaying"
      title="Reproducir animación"
    >
      <span class="icon">▶</span>
      <span class="label">Reproducir</span>
    </button>

    <button
      class="control-btn pause-btn"
      @click="$emit('pause')"
      :disabled="!isPlaying"
      title="Pausar animación"
    >
      <span class="icon">⏸</span>
      <span class="label">Pausar</span>
    </button>

    <button
      class="control-btn reset-btn"
      @click="$emit('reset')"
      title="Reiniciar desde el inicio"
    >
      <span class="icon">⟲</span>
      <span class="label">Reiniciar</span>
    </button>

    <div class="progress-container">
      <div class="progress-info">
        <span class="progress-time">{{ formattedTime }}</span>
        <span class="progress-separator">/</span>
        <span class="progress-max">{{ formattedMaxTime }}</span>
      </div>
      <input
        type="range"
        class="progress-slider"
        :value="progress"
        min="0"
        max="100"
        step="0.1"
        @input="$emit('seek', parseFloat($event.target.value))"
      />
    </div>
  </div>
</template>

<script>
export default {
  name: 'Controls',
  props: {
    isPlaying: {
      type: Boolean,
      default: false
    },
    progress: {
      type: Number,
      default: 0
    },
    currentTime: {
      type: Number,
      default: 0
    },
    maxTime: {
      type: Number,
      default: 1
    }
  },
  computed: {
    formattedTime() {
      return this.formatTime(this.currentTime);
    },
    formattedMaxTime() {
      return this.formatTime(this.maxTime);
    }
  },
  methods: {
    formatTime(seconds) {
      const mins = Math.floor(seconds / 60);
      const secs = (seconds % 60).toFixed(2);
      return `${mins}:${secs.padStart(5, '0')}`;
    }
  }
};
</script>

<style scoped>
.controls-container {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: #f9fafb;
  border-radius: 4px;
  margin: 24px 0;
  flex-wrap: wrap;
}

.control-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: white;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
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
  font-size: 16px;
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
  background: #fef2f2;
}

.progress-container {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 300px;
}

.progress-info {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 500;
  color: #6b7280;
  font-family: 'Monaco', 'Menlo', monospace;
  white-space: nowrap;
}

.progress-slider {
  flex: 1;
  height: 4px;
  border: none;
  border-radius: 2px;
  background: linear-gradient(
    to right,
    #e5e7eb 0%,
    #e5e7eb calc(var(--value, 0) * 1%),
    #d1d5db calc(var(--value, 0) * 1%),
    #d1d5db 100%
  );
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
}

.progress-slider::-webkit-slider-thumb {
  appearance: none;
  -webkit-appearance: none;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #3b82f6;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
  transition: all 0.2s ease;
}

.progress-slider::-webkit-slider-thumb:hover {
  width: 14px;
  height: 14px;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.5);
}

.progress-slider::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #3b82f6;
  border: none;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
  transition: all 0.2s ease;
}

.progress-slider::-moz-range-thumb:hover {
  width: 14px;
  height: 14px;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.5);
}
</style>
