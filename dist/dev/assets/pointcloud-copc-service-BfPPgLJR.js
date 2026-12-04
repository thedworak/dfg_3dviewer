import { copcReader, openCopc, decodeCopcNode } from './pointcloud-copc-DrEeHfdi.js';
import { createLazPerfModule, setLazPerfWasm } from './pointcloud-las-decode-AwJlFdVH.js';
import './_node-resolve_empty-BPaRBzhC.js';
import './_commonjsHelpers-1n8l_yFW.js';

// The decoding side of a streamed COPC cloud (pointcloud-copc-stream.js):
// runs in its worker (pointcloud-copc-worker.js) or, where a module worker
// cannot start, on the main thread. No three.js and no DOM here.
//
// Requests and answers (handle(message) -> [answer, transfer]):
//   { type: "open", url, blob, offset, lazPerfWasm }
//     -> { type: "opened", header, info, center, nodes: Int32/Float64 rows }
//        center: where the positions are measured from (the header's
//        bounds' centre, double precision); nodes: every node with points,
//        [depth, x, y, z, offset, byteSize, pointCount] each.
//   { type: "node", id, offset, byteSize, pointCount }
//     -> { type: "node", id, count, positions (Float32, from the centre,
//        Z up as in the file), colors (Uint8 rgb, or null), intensity,
//        classification, intensityMax }
// A failure answers { type: "error", id, message }.

function createCopcService() {
  let read = null;
  let header = null;
  let center = null;
  // Raw colours are 16-bit by the spec, but many writers store 8-bit
  // values: decided by the first node with any colour (the root, as the
  // coarsest comes first), the same for every node after it.
  let colorShift = null;

  const open = async ({ url = null, blob = null, offset = 0, lazPerfWasm = null }) => {
    setLazPerfWasm(lazPerfWasm);
    read = copcReader({ url, blob, offset });
    const opened = await openCopc(read);
    header = opened.header;
    const { min, max } = header.bounds;
    center = min.map((value, axis) => (value + max[axis]) / 2);
    const nodes = new Float64Array(opened.nodes.length * 7);
    opened.nodes.forEach((entry, index) => {
      nodes.set([...entry.key, entry.offset, entry.byteSize, entry.pointCount], index * 7);
    });
    return [{
      type: "opened",
      header: { pointCount: header.pointCount, pointFormat: header.pointFormat, bounds: header.bounds },
      info: opened.info,
      center,
      hasColor: [7, 8, 10].includes(header.pointFormat),
      nodes,
    }, [nodes.buffer]];
  };

  const node = async ({ id, offset, byteSize, pointCount }) => {
    if (!read) throw new Error("The COPC file is not open");
    const [lazPerf, chunk] = await Promise.all([createLazPerfModule(), read(offset, byteSize)]);
    const points = decodeCopcNode(lazPerf, header, chunk, pointCount);
    const positions = new Float32Array(pointCount * 3);
    for (let i = 0; i < pointCount; i += 1) {
      positions[i * 3] = points.x[i] - center[0];
      positions[i * 3 + 1] = points.y[i] - center[1];
      positions[i * 3 + 2] = points.z[i] - center[2];
    }
    let colors = null;
    if (points.rgb) {
      if (colorShift === null) {
        let maxColor = 0;
        for (let i = 0; i < points.rgb.length; i += 1) if (points.rgb[i] > maxColor) maxColor = points.rgb[i];
        if (maxColor > 0) colorShift = maxColor > 255 ? 8 : 0;
      }
      const shift = colorShift ?? 0;
      colors = new Uint8Array(pointCount * 3);
      for (let i = 0; i < colors.length; i += 1) colors[i] = Math.min(255, points.rgb[i] >> shift);
    }
    let intensityMax = 0;
    for (let i = 0; i < pointCount; i += 1) if (points.intensity[i] > intensityMax) intensityMax = points.intensity[i];
    const transfer = [positions.buffer, points.intensity.buffer, points.classification.buffer];
    if (colors) transfer.push(colors.buffer);
    return [{
      type: "node", id, count: pointCount, positions, colors,
      intensity: points.intensity, classification: points.classification, intensityMax,
    }, transfer];
  };

  return {
    async handle(message) {
      try {
        if (message?.type === "open") return await open(message);
        if (message?.type === "node") return await node(message);
        throw new Error(`Unknown request: ${message?.type}`);
      } catch (error) {
        return [{ type: "error", id: message?.id ?? null, message: error?.message || String(error) }, []];
      }
    },
  };
}

export { createCopcService };
//# sourceMappingURL=pointcloud-copc-service-CTEPXTQM.js.map
