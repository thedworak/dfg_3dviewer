import { createCopcService } from './pointcloud-copc-service-BfPPgLJR.js';
import './pointcloud-copc-DrEeHfdi.js';
import './pointcloud-las-decode-AwJlFdVH.js';
import './_node-resolve_empty-BPaRBzhC.js';
import './_commonjsHelpers-1n8l_yFW.js';

// Web Worker of a streamed COPC cloud (pointcloud-copc-stream.js): reads
// and decodes the nodes the page asks for, by range, and sends their points
// back (transferred). Requests: see pointcloud-copc-service.js.

const service = createCopcService();

self.onmessage = async (event) => {
  const [answer, transfer] = await service.handle(event.data);
  self.postMessage(answer, transfer);
};

// The module (and laz-perf's glue) loaded: a worker that fails to start
// leaves the page to decode on the main thread.
self.postMessage({ type: "ready" });
//# sourceMappingURL=pointcloud-copc-worker-B5xySC0e.js.map
