<template>
  <div class="connection-selector-container">
    <div class="selector-header">
      <span class="selector-label">🔗 Líneas conectoras</span>
      <button
        class="toggle-all-btn"
        @click="toggleAll"
      >
        {{ allEnabled ? 'Desactivar todas' : 'Activar todas' }}
      </button>
    </div>

    <div class="connections-grid">
      <div
        v-for="connection in availableConnections"
        :key="`${connection.from}-${connection.to}`"
        class="connection-item"
      >
        <label class="connection-checkbox">
          <input
            type="checkbox"
            :checked="isConnectionEnabled(connection)"
            @change="toggleConnection(connection)"
            class="checkbox-input"
          />
          <span
            class="connection-line-preview"
            :style="{ backgroundColor: connection.color }"
          ></span>
          <span class="connection-label">
            {{ getPointName(connection.from) }} → {{ getPointName(connection.to) }}
          </span>
          <span class="connection-distance" v-if="currentDistances[`${connection.from}-${connection.to}`]">
            ({{ currentDistances[`${connection.from}-${connection.to}`].toFixed(2) }})
          </span>
        </label>
      </div>
    </div>

    <div class="selector-info" v-if="Object.keys(enabledConnections).length > 0">
      {{ Object.keys(enabledConnections).length }} línea(s) activa(s)
    </div>
  </div>
</template>

<script>
export default {
  name: 'ConnectionSelector',

  props: {
    points: {
      type: Array,
      required: true
    },

    visiblePoints: {
      type: Array,
      required: true
    },

    enabledConnections: {
      type: Object,
      default: () => ({})
    },

    currentDistances: {
      type: Object,
      default: () => ({})
    }
  },

  computed: {

    availableConnections() {

      const connections = [];

      const visibleIds = this.visiblePoints;

      for (let i = 0; i < visibleIds.length - 1; i++) {

        const fromPoint =
          this.points.find(p => p.id === visibleIds[i]);

        const toPoint =
          this.points.find(p => p.id === visibleIds[i + 1]);

        if (fromPoint && toPoint) {

          connections.push({
            from: visibleIds[i],
            to: visibleIds[i + 1],
            color: this.getConnectionColor(i)
          });
        }
      }

      return connections;
    },

    allEnabled() {

      return (
        this.availableConnections.length > 0 &&
        this.availableConnections.every(
          conn =>
            this.enabledConnections[
              `${conn.from}__${conn.to}`
            ]
        )
      );
    }
  },

  methods: {

    getPointName(pointId) {

      const point = this.points.find(
        p => p.id === pointId
      );

      return point ? point.name : '?';
    },

    getConnectionColor(index) {

      const colors = [
        '#6c5ce7',
        '#00cec9',
        '#fd79a8',
        '#e84393',
        '#0984e3',
        '#fdcb6e'
      ];

      return colors[index % colors.length];
    },

    isConnectionEnabled(connection) {

      const key =
        `${connection.from}__${connection.to}`;

      return this.enabledConnections[key] === true;
    },

    toggleConnection(connection) {

      const key =
        `${connection.from}__${connection.to}`;

      const newState =
        !this.enabledConnections[key];

      this.$emit(
        'toggle-connection',
        {
          connection,
          enabled: newState
        }
      );
    },

    toggleAll() {

      const shouldEnable = !this.allEnabled;

      const updates = {};

      this.availableConnections.forEach(conn => {

        const key =
          `${conn.from}__${conn.to}`;

        updates[key] = shouldEnable;
      });

      this.$emit(
        'update-connections',
        updates
      );
    }
  }
};
</script>

<style scoped>
.connection-selector-container {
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
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f3f4f6;
}

.selector-label {
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
}

.toggle-all-btn {
  padding: 6px 12px;
  background: #f3f4f6;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
}

.toggle-all-btn:hover {
  background: #e5e7eb;
  border-color: #9ca3af;
}

.connections-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.connection-item {
  padding: 8px 12px;
  background: #f9fafb;
  border-radius: 4px;
  transition: all 0.2s ease;
}

.connection-item:hover {
  background: #f3f4f6;
}

.connection-checkbox {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  user-select: none;
}

.checkbox-input {
  width: 16px;
  height: 16px;
  cursor: pointer;
  accent-color: #6c5ce7;
}

.connection-line-preview {
  width: 24px;
  height: 3px;
  border-radius: 2px;
}

.connection-label {
  font-size: 13px;
  font-weight: 500;
  color: #374151;
  flex: 1;
}

.connection-distance {
  font-size: 11px;
  color: #9ca3af;
  font-family: monospace;
}

.selector-info {
  font-size: 12px;
  color: #6b7280;
  font-style: italic;
  padding-top: 8px;
  border-top: 1px solid #f3f4f6;
  text-align: center;
}
</style>