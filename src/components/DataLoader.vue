<template>
  <div class="data-loader-container">
    <div class="loader-header">
      <h2 class="loader-title">Gestor de Puntos</h2>
    </div>

    <div class="loader-sections">
      <!-- Sección de agregar punto -->
      <div class="loader-section">
        <h3 class="section-title">Agregar nuevo punto</h3>
        <div class="form-group">
          <label class="form-label">Nombre del punto:</label>
          <input
            v-model="newPointName"
            type="text"
            class="form-input"
            placeholder="ej: Punto A, Masa 1"
            @keyup.enter="triggerFileUpload"
          />
        </div>
        <div class="form-group">
          <label class="form-label">Archivo CSV:</label>
          <div class="file-input-wrapper">
            <input
              ref="fileInput"
              type="file"
              accept=".csv"
              class="file-input"
              @change="handleFileSelected"
            />
            <button
              class="file-button"
              @click="triggerFileUpload"
              :disabled="!newPointName"
              title="Seleccionar archivo CSV (splines o puntos)"
            >
              Seleccionar archivo
            </button>
            <span v-if="selectedFileName" class="file-name">
              {{ selectedFileName }}
            </span>
          </div>
        </div>
        <button
          class="btn-primary"
          @click="addPoint"
          :disabled="!canAddPoint"
          title="Agregar nuevo punto con sus splines"
        >
          Agregar punto
        </button>
      </div>

      <!-- Sección de puntos existentes -->
      <div class="loader-section" v-if="hasPoints">
        <h3 class="section-title">Puntos cargados</h3>
        <div class="points-list">
          <div
            v-for="point in displayedPoints"
            :key="point.id"
            class="point-item"
          >
            <div class="point-info">
              <div
                class="point-color"
                :style="{ backgroundColor: getColorForPoint(point.id) }"
              ></div>
              <div class="point-details">
                <div class="point-name">{{ point.name }}</div>
                <div class="point-meta">
                  {{ point.splines ? point.splines.length : 0 }} splines
                  <span v-if="point.splines">
                    • t: [{{ point.splines[0]?.t_inicio.toFixed(2) }},
                    {{ point.splines[point.splines.length - 1]?.t_fin.toFixed(2) }}]
                  </span>
                </div>
              </div>
            </div>
            <button
              class="btn-delete"
              @click="removePoint(point.id)"
              title="Eliminar este punto"
            >
              Eliminar
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { parseSplineCSV, parseDataPointsCSV, detectCSVType, readFileAsText } from '../utils/csvParser';

export default {
  name: 'DataLoader',
  props: {
    points: {
      type: Array,
      required: true
    }
  },
  data() {
    return {
      newPointName: '',
      selectedFile: null,
      selectedFileName: ''
    };
  },
  computed: {
    canAddPoint() {
      return this.newPointName.trim() && this.selectedFile;
    },
    hasPoints() {
      return this.points.length > 0;
    },
    displayedPoints() {
      return this.points;
    }
  },
  methods: {
    triggerFileUpload() {
      this.$refs.fileInput.click();
    },
    handleFileSelected(event) {
      const file = event.target.files[0];
      if (file) {
        this.selectedFile = file;
        this.selectedFileName = file.name;
      }
    },
    async addPoint() {
      if (!this.canAddPoint) return;

      try {
        const csvContent = await readFileAsText(this.selectedFile);
        const csvType = detectCSVType(csvContent);

        if (csvType === 'splines') {
          const splines = parseSplineCSV(csvContent);

          if (splines.length === 0) {
            alert('El archivo CSV no contiene datos válidos de splines');
            return;
          }

          this.$emit('add-point', {
            name: this.newPointName,
            splines: splines
          });
        } else if (csvType === 'datapoints') {
          const dataPoints = parseDataPointsCSV(csvContent);

          if (dataPoints.length === 0) {
            alert('El archivo CSV no contiene datos válidos de puntos');
            return;
          }

          this.$emit('add-point', {
            name: this.newPointName,
            dataPoints: dataPoints
          });
        } else {
          alert('No se pudo detectar el tipo de archivo CSV. Asegúrate de que sea splines o puntos.');
          return;
        }

        // Limpiar formulario
        this.newPointName = '';
        this.selectedFile = null;
        this.selectedFileName = '';
        this.$refs.fileInput.value = '';
      } catch (error) {
        console.error('Error al procesar archivo:', error);
        alert('Error al procesar el archivo: ' + error.message);
      }
    },
    removePoint(pointId) {
      if (confirm('¿Eliminar este punto y sus datos?')) {
        this.$emit('remove-point', pointId);
      }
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
.data-loader-container {
  background: white;
  padding: 16px 0;
}

.loader-header {
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 2px solid #e5e7eb;
}

.loader-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #1f2937;
}

.loader-sections {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.loader-section {
  padding: 0;
  background: transparent;
  border-radius: 0;
}

.section-title {
  margin: 0 0 12px 0;
  font-size: 13px;
  font-weight: 600;
  color: #4b5563;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* Sección de agregar punto - Layout compacto */
.loader-section:first-child {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr auto;
  gap: 10px;
  align-items: flex-end;
}

.loader-section:first-child .section-title {
  grid-column: 1 / -1;
}

.form-group {
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.4px;
}

.form-input {
  padding: 8px 10px;
  font-size: 12px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-family: inherit;
  transition: all 0.2s ease;
}

.form-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);
}

.file-input-wrapper {
  display: flex;
  gap: 6px;
  align-items: center;
}

.file-input {
  display: none;
}

.file-button {
  padding: 8px 12px;
  background: #f3f4f6;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
  white-space: nowrap;
}

.file-button:hover:not(:disabled) {
  background: #e5e7eb;
  border-color: #9ca3af;
}

.file-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.file-name {
  font-size: 11px;
  color: #6b7280;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}

.btn-primary {
  padding: 8px 16px;
  background: #3b82f6;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  color: white;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
  white-space: nowrap;
}

.btn-primary:hover:not(:disabled) {
  background: #2563eb;
  box-shadow: 0 2px 6px rgba(59, 130, 246, 0.3);
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Sección de puntos cargados */
.loader-section:last-child {
  padding: 0;
}

.points-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.point-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  gap: 12px;
  transition: all 0.2s ease;
}

.point-item:hover {
  background: #f3f4f6;
  border-color: #d1d5db;
}

.point-info {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.point-color {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.point-details {
  min-width: 0;
  flex: 1;
}

.point-name {
  font-size: 13px;
  font-weight: 600;
  color: #1f2937;
}

.point-meta {
  font-size: 11px;
  color: #9ca3af;
  margin-top: 2px;
}

.btn-delete {
  padding: 5px 10px;
  background: #fee2e2;
  border: 1px solid #fecaca;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  color: #dc2626;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
  white-space: nowrap;
}

.btn-delete:hover {
  background: #fecaca;
  border-color: #f87171;
}

.btn-delete:active {
  transform: scale(0.98);
}
</style>
