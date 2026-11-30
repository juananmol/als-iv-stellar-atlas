self.onmessage = event => {
  const input = new Float32Array(event.data), starCount = input.length / 5, cellSize = .18, bins = new Map();
  const median = values => {
    values.sort((a, b) => a - b);
    const middle = Math.floor(values.length / 2);
    return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
  };
  for (let index = 0; index < starCount; index++) {
    const offset = index * 5, pmra = input[offset + 2], pmdec = input[offset + 3];
    if (!Number.isFinite(pmra) || !Number.isFinite(pmdec)) continue;
    const x = Math.floor(input[offset] / cellSize), y = Math.floor(input[offset + 1] / cellSize), population = input[offset + 4], key = `${population}:${x}:${y}`, bin = bins.get(key);
    if (bin) bin.indices.push(index); else bins.set(key, { population, x, y, indices: [index] });
  }
  const localField = new Map();
  for (const [key, bin] of bins) {
    let neighbours = [];
    for (let radius = 1; radius <= 5; radius++) {
      neighbours = [];
      for (let y = bin.y - radius; y <= bin.y + radius; y++) for (let x = bin.x - radius; x <= bin.x + radius; x++) neighbours.push(...(bins.get(`${bin.population}:${x}:${y}`)?.indices ?? []));
      if (neighbours.length >= 32) break;
    }
    if (neighbours.length < 8) continue;
    localField.set(key, {
      pmra: median(neighbours.map(index => input[index * 5 + 2])),
      pmdec: median(neighbours.map(index => input[index * 5 + 3]))
    });
  }
  const residuals = new Float32Array(starCount * 2); residuals.fill(Number.NaN);
  for (let index = 0; index < starCount; index++) {
    const offset = index * 5, pmra = input[offset + 2], pmdec = input[offset + 3];
    if (!Number.isFinite(pmra) || !Number.isFinite(pmdec)) continue;
    const x = Math.floor(input[offset] / cellSize), y = Math.floor(input[offset + 1] / cellSize), field = localField.get(`${input[offset + 4]}:${x}:${y}`);
    if (!field) continue;
    residuals[index * 2] = pmra - field.pmra; residuals[index * 2 + 1] = pmdec - field.pmdec;
  }
  self.postMessage(residuals.buffer, [residuals.buffer]);
};
