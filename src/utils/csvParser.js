/**
 * Utilidad para parsear archivos CSV de splines
 */

export function parseSplineCSV(csvContent) {
  const lines = csvContent.trim().split('\n');
  const splines = [];

  // Saltar la cabecera si existe
  let startIndex = 0;
  if (lines[0].includes('intervalo') || lines[0].includes('t_inicio')) {
    startIndex = 1;
  }

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = line.split(',').map((v) => parseFloat(v.trim()));

    // Esperamos: intervalo, t_inicio, t_fin, a_x, b_x, c_x, d_x, a_y, b_y, c_y, d_y
    if (values.length >= 11) {
      splines.push({
        intervalo: Math.floor(values[0]),
        t_inicio: values[1],
        t_fin: values[2],
        a_x: values[3],
        b_x: values[4],
        c_x: values[5],
        d_x: values[6],
        a_y: values[7],
        b_y: values[8],
        c_y: values[9],
        d_y: values[10]
      });
    }
  }

  return splines;
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

export function parseDataPointsCSV(csvContent) {
  const lines = csvContent.trim().split('\n');
  const dataPoints = [];

  // Saltar la cabecera si existe
  let startIndex = 0;
  if (lines[0].includes('t') || lines[0].includes('x') || lines[0].includes('y')) {
    startIndex = 1;
  }

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Soportar tanto comas como punto y comas como separadores
    let values;
    if (line.includes(';')) {
      values = line.split(';').map((v) => {
        // Convertir notación europea (comas como decimales) a notación US (puntos)
        const normalized = v.trim().replace(/,/g, '.');
        return parseFloat(normalized);
      });
    } else {
      values = line.split(',').map((v) => parseFloat(v.trim()));
    }

    // Esperamos: t, x, y (o formato científico)
    if (values.length >= 3 && !isNaN(values[0]) && !isNaN(values[1]) && !isNaN(values[2])) {
      dataPoints.push({
        t: values[0],
        x: values[1],
        y: values[2]
      });
    }
  }

  return dataPoints;
}

export function detectCSVType(csvContent) {
  const lines = csvContent.trim().split('\n');
  if (lines.length === 0) return 'unknown';

  const header = lines[0].toLowerCase();

  // Detectar splines por headers
  if (header.includes('intervalo') && header.includes('t_inicio') && header.includes('t_fin')) {
    return 'splines';
  }

  // Detectar datos puntuales por headers
  if ((header.includes('t;x;y') || header.includes('t,x,y')) ||
      (header.includes('t') && header.includes('x') && header.includes('y'))) {
    return 'datapoints';
  }

  // Si no hay header, intentar detectar por contenido
  const secondLine = lines[1];
  if (!secondLine) return 'unknown';

  const values = secondLine.split(secondLine.includes(';') ? ';' : ',');
  
  // Si tiene muchos valores, probablemente sea splines
  if (values.length > 10) {
    return 'splines';
  }
  
  // Si tiene 3 valores, probablemente sea datapoints
  if (values.length === 3) {
    return 'datapoints';
  }

  return 'unknown';
}

export function generateSplineCSV(splines, pointName) {
  let csv =
    'intervalo,t_inicio,t_fin,a_x,b_x,c_x,d_x,a_y,b_y,c_y,d_y\n';

  splines.forEach((s) => {
    csv += `${s.intervalo},${s.t_inicio},${s.t_fin},${s.a_x},${s.b_x},${s.c_x},${s.d_x},${s.a_y},${s.b_y},${s.c_y},${s.d_y}\n`;
  });

  return csv;
}
