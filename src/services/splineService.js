/**
 * Servicio de evaluación de splines cúbicos
 * Los coeficientes están parametrizados con Δt = t - t_inicio (NO normalizado)
 */

export function evaluateSpline(splines, t) {
  if (!splines || splines.length === 0) {
    return { x: 0, y: 0 };
  }

  // Limitar t al rango válido
  const firstSpline = splines[0];
  const lastSpline = splines[splines.length - 1];
  
  if (t < firstSpline.t_inicio) t = firstSpline.t_inicio;
  if (t > lastSpline.t_fin) t = lastSpline.t_fin;

  // Encontrar el spline correspondiente al tiempo t
  let spline = null;
  for (let s of splines) {
    if (t >= s.t_inicio && t <= s.t_fin) {
      spline = s;
      break;
    }
  }

  if (!spline) {
    // Si no se encuentra, usar extrapolación con el último spline
    spline = lastSpline;
  }

  // IMPORTANTE: Δt = t - t_inicio (NO normalizado)
  const dt = t - spline.t_inicio;
  const dt2 = dt * dt;
  const dt3 = dt2 * dt;

  // Evaluar el polinomio cúbico con Δt directamente
  const x = spline.a_x + spline.b_x * dt + spline.c_x * dt2 + spline.d_x * dt3;
  const y = spline.a_y + spline.b_y * dt + spline.c_y * dt2 + spline.d_y * dt3;

  // Validar resultados
  if (!isFinite(x) || !isFinite(y)) {
    console.warn('❌ SPLINE EVAL - Valor inválido:', { t, x, y, spline });
    return { x: spline.a_x, y: spline.a_y };
  }

  return { x, y };
}

export function getSplineBounds(splines) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  if (!splines || splines.length === 0) {
    return { minX: 0, maxX: 1, minY: 0, maxY: 1 };
  }

  const maxTime = splines[splines.length - 1].t_fin;

  // Muestrear la trayectoria para encontrar límites
  for (let t = 0; t <= maxTime; t += 0.01) {
    const { x, y } = evaluateSpline(splines, t);
    
    if (isFinite(x)) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
    }
    if (isFinite(y)) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }

  // Valores por defecto si no se encontraron
  if (!isFinite(minX) || !isFinite(maxX)) {
    minX = 0;
    maxX = 1;
  }
  if (!isFinite(minY) || !isFinite(maxY)) {
    minY = 0;
    maxY = 1;
  }

  // Evitar rango cero
  if (Math.abs(maxX - minX) < 0.001) {
    const midX = (minX + maxX) / 2;
    minX = midX - 0.5;
    maxX = midX + 0.5;
  }
  if (Math.abs(maxY - minY) < 0.001) {
    const midY = (minY + maxY) / 2;
    minY = midY - 0.5;
    maxY = midY + 0.5;
  }

  // Agregar margen del 10%
  const marginX = (maxX - minX) * 0.1;
  const marginY = (maxY - minY) * 0.1;

  return {
    minX: minX - marginX,
    maxX: maxX + marginX,
    minY: minY - marginY,
    maxY: maxY + marginY
  };
}

export function getMaxTime(splines) {
  if (!splines || splines.length === 0) return 1;
  return splines[splines.length - 1].t_fin;
}