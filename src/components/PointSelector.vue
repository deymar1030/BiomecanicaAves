<template>
  <div class="selector-container">
    <div class="selector-header">
      <span class="selector-label">Puntos visibles:</span>
      <div class="selector-actions">
        <button
          class="selector-action-btn"
          @click="selectAll"
          title="Mostrar todos los puntos"
        >
          Mostrar todos
        </button>
        <button
          class="selector-action-btn"
          @click="deselectAll"
          title="Ocultar todos los puntos"
        >
          Ocultar todos
        </button>
      </div>
    </div>

    <div class="points-grid">
      <label
        v-for="point in points"
        :key="point.id"
        class="point-checkbox"
      >
        <input
          type="checkbox"
          :checked="isVisible(point.id)"
          @change="togglePoint(point.id)"
          class="checkbox-input"
        />
        <span
          class="checkbox-dot"
          :style="{ backgroundColor: getColorForPoint(point.id) }"
        ></span>
        <span class="checkbox-label">{{ point.name }}</span>
      </label>
    </div>

    <div class="selector-info">
      {{ visibleCount }} de {{ points.length }} punto(s) visible(s)
    </div>
  </div>
</template>

<script>
export default {
  name: 'PointSelector',
  props: {
    points: {
      type: Array,
      required: true
    },
    visiblePoints: {
      type: Array,
      required: true
    }
  },
  computed: {
    visibleCount() {
      return this.visiblePoints.length;
    }
  },
  methods: {
    isVisible(pointId) {
      return this.visiblePoints.includes(pointId);
    },
    togglePoint(pointId) {
      this.$emit('toggle-point', pointId);
    },
    selectAll() {
      this.$emit('select-all');
    },
    deselectAll() {
      this.$emit('deselect-all');
    },
    getColorForPoint(pointId) {
      const colors = [
        '#2563eb',
        '#dc2626',
        '#16a34a',
        '#ea580c',
        '#7c3aed',
        '#0891b2',
        '#db2777',
        '#854d0e'
      ];
      const index = this.points.findIndex((p) => p.id === pointId);
      return colors[index % colors.length];
    }
  }
};
</script>

<style scoped>
.selector-container {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  padding: 16px;
  margin: 24px 0;
}

.selector-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  gap: 12px;
  flex-wrap: wrap;
}

.selector-label {
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
}

.selector-actions {
  display: flex;
  gap: 8px;
}

.selector-action-btn {
  padding: 6px 12px;
  background: #f3f4f6;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
}

.selector-action-btn:hover {
  background: #e5e7eb;
  border-color: #9ca3af;
}

.selector-action-btn:active {
  background: #d1d5db;
}

.points-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px;
  margin-bottom: 12px;
}

.point-checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s ease;
  user-select: none;
}

.point-checkbox:hover {
  background: #f9fafb;
}

.checkbox-input {
  width: 16px;
  height: 16px;
  cursor: pointer;
  accent-color: #3b82f6;
}

.checkbox-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.checkbox-label {
  font-size: 13px;
  font-weight: 500;
  color: #374151;
  flex: 1;
}

.selector-info {
  font-size: 12px;
  color: #6b7280;
  font-style: italic;
}
</style>
