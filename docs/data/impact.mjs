// Both native Relate and Relate WASM execute these same parameterized queries.
export const impactQuery = `
MATCH path = (dependency:Component {id: $id})<-[:DEPENDS_ON*1..4]-(consumer:Component)
RETURN consumer.id AS id, consumer.name AS name, consumer.kind AS kind,
       length(path) AS hops, [n IN nodes(path) | n.name] AS path,
       [edge IN relationships(path) | edge.source] AS sources,
       [edge IN relationships(path) | edge.note] AS notes
ORDER BY hops, name`.trim();

export const coverageQuery = `
MATCH (workload:Component {kind: 'workload'})
OPTIONAL MATCH (workload)-[:DEPENDS_ON]->(:Component {kind: 'policy'})-[:DEPENDS_ON]->(model:Component {kind: 'model'})
RETURN workload.id AS id, workload.name AS name, model.id AS modelId,
       model.name AS modelName
ORDER BY name, modelName`.trim();

export function seedGraph(run, dataset) {
  for (const node of dataset.nodes) {
    run('MERGE (n:Component {id: $id}) SET n.name = $name, n.kind = $kind', node);
  }
  for (const edge of dataset.edges) {
    run(`MATCH (a:Component {id: $from}), (b:Component {id: $to})
         MERGE (a)-[r:DEPENDS_ON]->(b) SET r.source = $source, r.note = $note`, edge);
  }
}

export function traceImpact(run, id) {
  return run(impactQuery, {id});
}

export function assessLoss(run, id) {
  const workloads = new Map();
  for (const row of run(coverageQuery, {})) {
    if (!workloads.has(row.id)) {
      workloads.set(row.id, {id: row.id, name: row.name, remaining: [], affected: false});
    }
    const workload = workloads.get(row.id);
    if (row.modelId === id) workload.affected = true;
    else if (row.modelId) workload.remaining.push(row.modelName);
  }
  return [...workloads.values()].map(({id, name, remaining, affected}) => {
    let status;
    if (affected) status = remaining.length ? 'Alternative available' : 'No route';
    else status = remaining.length ? 'Unaffected' : 'Already blocked';
    return {id, name, status, remaining};
  });
}
