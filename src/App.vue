<template>
  <div class="app-container">
    <header class="app-header">
      <div class="header-content">
        <h1 class="app-title">Comparador de Trayectorias</h1>
        <p class="app-subtitle">Animación dual: Sin Splines vs Con Splines</p>
      </div>
    </header>

    <main class="app-main">
      <DualViewContainer />
    </main>

    <footer class="app-footer">
      <p class="footer-text">
        <span class="footer-highlight">Proyecto de Métodos Numéricos</span> •
        Visualización comparativa de splines y puntos lineales
      </p>
    </footer>
  </div>
</template>

<script setup>
import DualViewContainer from './components/DualViewContainer.vue';
</script>

<style scoped>
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #ffffff;
}

.app-header {
  background: linear-gradient(135deg, #f5f7fa 0%, #f9fafb 100%);
  border-bottom: 1px solid #e5e7eb;
  padding: 32px 20px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.02);
}

.header-content {
  max-width: 100%;
  margin: 0 auto;
}

.app-title {
  margin: 0 0 8px 0;
  font-size: 28px;
  font-weight: 700;
  color: #1f2937;
  letter-spacing: -0.5px;
}

.app-subtitle {
  margin: 0;
  font-size: 14px;
  color: #6b7280;
  font-weight: 400;
}

.app-main {
  flex: 1;
  padding: 20px;
  background: #f3f4f6;
}

.app-footer {
  background: #f9fafb;
  border-top: 1px solid #e5e7eb;
  padding: 20px;
  text-align: center;
  margin-top: 20px;
}

.footer-text {
  margin: 0;
  font-size: 12px;
  color: #6b7280;
}

.footer-highlight {
  font-weight: 600;
  color: #374151;
}

@media (max-width: 768px) {
  .app-header {
    padding: 20px 16px;
  }

  .app-title {
    font-size: 20px;
  }

  .app-main {
    padding: 12px;
  }
}
</style>