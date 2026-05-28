/**
 * Servicio de interpolación lineal para puntos sin splines
 */

export function interpolateLinear(dataPoints, currentTime) {
  if (!dataPoints || dataPoints.length === 0) {
    return { x: 0, y: 0 };
  }

  // Encontrar los dos puntos más cercanos
  let idx1 = 0;
  let idx2 = 0;

  for (let i = 0; i < dataPoints.length - 1; i++) {
    if (currentTime >= dataPoints[i].t && currentTime <= dataPoints[i + 1].t) {
      idx1 = i;
      idx2 = i + 1;
      break;
    }
  }

  const p1 = dataPoints[idx1];
  const p2 = dataPoints[idx2];

  // Si estamos fuera del rango, retornar el punto más cercano
  if (idx1 === idx2) {
    return { x: p1.x, y: p1.y };
  }

  // Interpolación lineal
  const t = (currentTime - p1.t) / (p2.t - p1.t);
  const x = p1.x + (p2.x - p1.x) * t;
  const y = p1.y + (p2.y - p1.y) * t;

  return { x, y };
}

export function getMaxTimeFromDataPoints(dataPoints) {
  if (!dataPoints || dataPoints.length === 0) {
    return 1;
  }
  return dataPoints[dataPoints.length - 1].t;
}

export function getDataPointsBounds(dataPoints) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  dataPoints.forEach((point) => {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minY = Math.min(minY, point.y);
    maxY = Math.max(maxY, point.y);
  });

  return { minX, maxX, minY, maxY };
}
