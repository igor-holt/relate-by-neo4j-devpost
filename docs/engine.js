// Only the worker owns the in-memory database. Reloading restores the published fixture.
import init, { RelateDb } from './vendor/relate/relate.js';
import { seedGraph, traceImpact, assessLoss } from './data/impact.mjs';

let db;
let executed = [];
function run(statement, params = {}) {
  const envelope = JSON.parse(db.execute(statement, JSON.stringify(params)));
  if (envelope.error) throw new Error(envelope.error.message || JSON.stringify(envelope.error));
  executed.push({ statement, params });
  return envelope.rows;
}

self.onmessage = async ({ data }) => {
  try {
    if (data.action === 'init') {
      await init();
      db = new RelateDb();
      const response = await fetch('./data/dependencies.json');
      if (!response.ok) throw new Error('Could not load the public routing graph.');
      const dataset = await response.json();
      seedGraph(run, dataset);
      const version = run("CALL dbms.components() YIELD name, versions WHERE name = 'Relate' RETURN versions[0] AS version")[0].version;
      self.postMessage({ action: 'ready', nodes: dataset.nodes, edges: dataset.edges, version });
      return;
    }
    executed = [];
    const rows = traceImpact(run, data.id);
    const outcomes = assessLoss(run, data.id);
    self.postMessage({ action: 'result', id: data.id, rows, outcomes, executed });
  } catch (error) {
    self.postMessage({ action: 'error', message: error.message });
  }
};
