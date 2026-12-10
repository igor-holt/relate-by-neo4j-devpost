import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { Database } from '@relate/relate';
import { seedGraph, traceImpact, assessLoss } from './impact.mjs';

const { values } = parseArgs({options: {
  model: {type: 'string', default: 'gemini-nano'},
  save: {type: 'string'}, open: {type: 'string'},
  json: {type: 'boolean'}, help: {type: 'boolean'},
}});

function main() {
  if (values.help) {
    console.log('npm run demo -- [--model <id>] [--save <new path> | --open <existing path>] [--json]');
    return;
  }
  if (values.open && values.save) throw Error('Choose either --open or --save.');
  if (values.save) {
    if (values.save.endsWith('.rl')) writeFileSync(values.save, '', {flag: 'wx'});
    else mkdirSync(values.save);
  }
  const db = Database.open(values.open ?? values.save ?? ':memory:', {readOnly: Boolean(values.open)});
  try {
    const connection = db.connect();
    try {
      const run = (query, params) => connection.query(query, params).rows;
      if (!values.open) {
        const data = JSON.parse(readFileSync(new URL('../store/dependencies.json', import.meta.url), 'utf8'));
        connection.begin();
        try {
          seedGraph(run, data);
          connection.commit();
        } catch (error) {
          connection.rollback();
          throw error;
        }
      }
      const models = run("MATCH (m:Component {kind: 'model'}) RETURN m.id AS id, m.name AS name ORDER BY id", {});
      const model = models.find(m => m.id === values.model);
      if (!model) throw Error('Choose a model from this graph: ' + models.map(m => m.id).join(', '));
      const paths = traceImpact(run, model.id);
      const workloads = assessLoss(run, model.id);
      if (values.json) {
        console.log(JSON.stringify({model, paths, workloads}, null, 2));
        return;
      }
      console.log('What if ' + model.name + ' becomes unavailable?');
      console.table(workloads.map(w => ({workload:w.name, outcome:w.status, 'available via policy':w.remaining.join(', ') || '—'})));
      const evidence = paths.find(p => p.id === 'public-short');
      if (evidence) {
        console.log('Follow the dependencies from the model to a workload:\n' + evidence.path.join(' → '));
        evidence.notes.forEach((note, index) => console.log('  ' + note + '\n  ' + evidence.sources[index]));
      }
      console.log('The results describe routes allowed by the pinned policy and default configuration.');
    } finally {
      connection.close();
    }
  } finally {
    db.close();
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
