const NODE_COUNT = 16;
const LEVELS = 3;

function average(values, neighbors) {
  return values.map((value, index) => {
    const adjacent = neighbors[index];
    return adjacent.length ? adjacent.reduce((sum, node) => sum + values[node], 0) / adjacent.length : value;
  });
}

export function reconstructGraphDiffusionVectorField(record) {
  if (!record || record.schema !== 'TPS-PIM-001' || record.decomposition?.method !== 'graph-diffusion-pyramid') {
    throw new TypeError('Expected a TPS-PIM-001 graph-diffusion record');
  }
  const ids = record.support?.nodes?.map(node => node.id);
  if (!Array.isArray(ids) || ids.length !== record.support?.node_count || !Number.isInteger(record.decomposition.levels) || record.decomposition.levels < 1) throw new TypeError('Invalid Polywave graph support');
  const indexById = new Map(ids.map((id, index) => [id, index]));
  const neighbors = ids.map(() => []);
  for (const edge of record.relationships || []) {
    const from = indexById.get(edge.from), to = indexById.get(edge.to);
    if (from === undefined || to === undefined || from === to) throw new TypeError('Invalid Polywave graph relationship');
    neighbors[from].push(to);
    neighbors[to].push(from);
  }
  const {details, coarse} = record.coefficients || {};
  if (!Array.isArray(details) || !Array.isArray(coarse) || details.length !== 3 || coarse.length !== 3 ||
      coarse.some(channel => !Array.isArray(channel) || channel.length !== ids.length) ||
      details.some(channel => !Array.isArray(channel) || channel.length !== record.decomposition.levels || channel.some(level => !Array.isArray(level) || level.length !== ids.length))) {
    throw new TypeError('Invalid Polywave vector coefficient dimensions');
  }
  const values = coarse.map(channel => channel.slice());
  for (let level = record.decomposition.levels - 1; level >= 0; level--) {
    for (let component = 0; component < 3; component++) {
      for (let node = 0; node < ids.length; node++) values[component][node] += details[component][level][node];
    }
  }
  return ids.map((_, node) => values.map(channel => channel[node]));
}

export function encodeGraphDiffusionVectorField({recordId, controlPoints, source = 'Atlantist'}) {
  if (typeof recordId !== 'string' || !/^[A-Za-z0-9:_-]{1,96}$/.test(recordId)) throw new TypeError('A stable Polywave record identifier is required');
  if (!Array.isArray(controlPoints) || controlPoints.length !== NODE_COUNT ||
      controlPoints.some(point => !Array.isArray(point) || point.length !== 3 || point.some(value => !Number.isFinite(value)))) {
    throw new TypeError('A freeform control field requires 16 finite 3D points');
  }
  const neighbors = Array.from({length:NODE_COUNT}, () => []), relationships = [];
  for (let row = 0; row < 4; row++) for (let column = 0; column < 4; column++) {
    const index = row * 4 + column;
    for (const next of [column < 3 ? index + 1 : -1, row < 3 ? index + 4 : -1]) {
      if (next < 0) continue;
      neighbors[index].push(next);
      neighbors[next].push(index);
      relationships.push({from:`${recordId}:p${index}`,to:`${recordId}:p${next}`,type:'adjacent'});
    }
  }
  const channels = [0, 1, 2].map(component => controlPoints.map(point => point[component]));
  const details = channels.map(channel => {
    const levels = [];
    let current = channel.slice();
    for (let level = 0; level < LEVELS; level++) {
      const smoothed = average(current, neighbors);
      levels.push(current.map((value, node) => value - smoothed[node]));
      current = smoothed;
    }
    return levels;
  });
  const coarse = channels.map(channel => {
    let current = channel.slice();
    for (let level = 0; level < LEVELS; level++) current = average(current, neighbors);
    return current;
  });
  const record = {
    schema:'TPS-PIM-001',
    record_id:recordId,
    domain:'atlantist.surface.control-point-position',
    value_type:'vector',
    rank:1,
    support:{kind:'rectangular-control-lattice',coordinate_frame:'object-local',node_count:NODE_COUNT,dimensions:[4,4],nodes:Array.from({length:NODE_COUNT},(_,index)=>({id:`${recordId}:p${index}`,index,row:Math.floor(index/4),column:index%4}))},
    decomposition:{method:'graph-diffusion-pyramid',levels:LEVELS,operator:'row-normalized-unweighted-neighbor-average',reconstruction:'sum(details)+coarse'},
    coefficients:{component_order:['x','y','z'],details,coarse},
    relationships,
    quality:{relative_reconstruction_error:0},
    provenance:{application:source,source:'Universal-Model-of-Persistent-Spacetime/research/polywave-information-modeling.md',status:'informational representation; not a physical solver'},
  };
  const recovered = reconstructGraphDiffusionVectorField(record);
  let error = 0, norm = 0;
  for (let node = 0; node < NODE_COUNT; node++) for (let component = 0; component < 3; component++) {
    error += (recovered[node][component] - controlPoints[node][component]) ** 2;
    norm += controlPoints[node][component] ** 2;
  }
  record.quality.relative_reconstruction_error = Math.sqrt(error) / Math.max(Math.sqrt(norm), 1e-12);
  return record;
}
