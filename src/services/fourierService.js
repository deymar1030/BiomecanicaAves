/**
 * Servicio para análisis de Fourier
 */

/**
 * Calcula la FFT usando el algoritmo de Cooley-Tukey
 */
export function fft(real, imag) {
  const N = real.length;
  
  if (N <= 1) return { real, imag };
  
  if (N % 2 !== 0) {
    return dft(real, imag);
  }
  
  const even_r = [];
  const even_i = [];
  const odd_r = [];
  const odd_i = [];
  
  for (let i = 0; i < N / 2; i++) {
    even_r.push(real[2 * i]);
    even_i.push(imag[2 * i]);
    odd_r.push(real[2 * i + 1]);
    odd_i.push(imag[2 * i + 1]);
  }
  
  const even_fft = fft(even_r, even_i);
  const odd_fft = fft(odd_r, odd_i);
  
  const result_r = new Array(N);
  const result_i = new Array(N);
  
  for (let k = 0; k < N / 2; k++) {
    const angle = (-2 * Math.PI * k) / N;
    const wr = Math.cos(angle);
    const wi = Math.sin(angle);
    
    const tr = wr * odd_fft.real[k] - wi * odd_fft.imag[k];
    const ti = wr * odd_fft.imag[k] + wi * odd_fft.real[k];
    
    result_r[k] = even_fft.real[k] + tr;
    result_i[k] = even_fft.imag[k] + ti;
    result_r[k + N / 2] = even_fft.real[k] - tr;
    result_i[k + N / 2] = even_fft.imag[k] - ti;
  }
  
  return { real: result_r, imag: result_i };
}

/**
 * DFT simple para casos no potencia de 2
 */
function dft(real, imag) {
  const N = real.length;
  const result_r = new Array(N);
  const result_i = new Array(N);
  
  for (let k = 0; k < N; k++) {
    result_r[k] = 0;
    result_i[k] = 0;
    
    for (let n = 0; n < N; n++) {
      const angle = (-2 * Math.PI * k * n) / N;
      const wr = Math.cos(angle);
      const wi = Math.sin(angle);
      
      result_r[k] += real[n] * wr - imag[n] * wi;
      result_i[k] += real[n] * wi + imag[n] * wr;
    }
  }
  
  return { real: result_r, imag: result_i };
}

/**
 * Calcula la magnitud del espectro
 */
export function getMagnitude(fft_result) {
  const magnitude = [];
  for (let i = 0; i < fft_result.real.length; i++) {
    const r = fft_result.real[i];
    const i_part = fft_result.imag[i];
    magnitude.push(Math.sqrt(r * r + i_part * i_part));
  }
  return magnitude;
}

/**
 * Calcula la fase del espectro
 */
export function getPhase(fft_result) {
  const phase = [];
  for (let i = 0; i < fft_result.real.length; i++) {
    phase.push(Math.atan2(fft_result.imag[i], fft_result.real[i]));
  }
  return phase;
}

/**
 * Extrae datos X de los splines para análisis
 */
export function extractXDataFromSplines(splines, maxTime, samplingRate = 100) {
  const data = [];
  const step = 1 / samplingRate;
  
  for (let t = 0; t <= maxTime; t += step) {
    let x = 0;
    
    // Encontrar el spline correspondiente al tiempo t
    for (let i = 0; i < splines.length; i++) {
      const s = splines[i];
      if (t >= s.t_inicio && t <= s.t_fin) {
        const dt = t - s.t_inicio;
        x = s.a_x + s.b_x * dt + s.c_x * dt * dt + s.d_x * dt * dt * dt;
        break;
      }
    }
    
    data.push(x);
  }
  
  return data;
}

/**
 * Extrae datos Y de los splines para análisis
 */
export function extractYDataFromSplines(splines, maxTime, samplingRate = 100) {
  const data = [];
  const step = 1 / samplingRate;
  
  for (let t = 0; t <= maxTime; t += step) {
    let y = 0;
    
    for (let i = 0; i < splines.length; i++) {
      const s = splines[i];
      if (t >= s.t_inicio && t <= s.t_fin) {
        const dt = t - s.t_inicio;
        y = s.a_y + s.b_y * dt + s.c_y * dt * dt + s.d_y * dt * dt * dt;
        break;
      }
    }
    
    data.push(y);
  }
  
  return data;
}

/**
 * Encuentra las frecuencias dominantes
 */
export function findDominantFrequencies(magnitude, samplingRate, topN = 5) {
  const N = magnitude.length;
  const frequencies = [];
  
  for (let i = 0; i < N / 2; i++) {
    frequencies.push({
      frequency: (i * samplingRate) / N,
      magnitude: magnitude[i],
      index: i
    });
  }
  
  frequencies.sort((a, b) => b.magnitude - a.magnitude);
  
  return frequencies.slice(0, topN);
}
