import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {Database} from '@relate/relate';
import {seedGraph, traceImpact, assessLoss} from './impact.mjs';

test('model loss, fallback, and blocked workloads follow the source-linked graph', () => {
  const data = JSON.parse(readFileSync(new URL('../store/dependencies.json', import.meta.url), 'utf8'));
  const database = Database.open(':memory:');
  const connection = database.connect();
  const run = (query, params) => connection.query(query, params).rows;
  try {
    seedGraph(run, data);
    seedGraph(run, data);
    assert.equal(run('MATCH ()-[r:DEPENDS_ON]->() RETURN count(r) AS n')[0].n, data.edges.length);

    const paths = traceImpact(run, 'gemini-nano');
    const privatePath = paths.find(row => row.id === 'private-short');
    assert.deepEqual(privatePath.path, ['Gemini Nano', 'On-device only', 'Private short text']);
    assert.equal(privatePath.sources.length, 2);
    assert(privatePath.sources.every(url => /\/blob\/[0-9a-f]{40}\/.+#L\d+/.test(url)));
    assert(!paths.some(row => row.id === 'restricted-image'));

    const statuses = model => Object.fromEntries(assessLoss(run, model).map(row => [row.id, row.status]));
    assert.deepEqual(statuses('gemini-nano'), {
      'private-short':'No route', 'offline-short':'No route', 'battery-short':'No route',
      'public-short':'Alternative available', 'public-long':'Unaffected',
      'public-image':'Unaffected', 'restricted-image':'Already blocked',
    });
    const cloud = statuses('gemini-flash-lite');
    assert.equal(cloud['public-long'], 'No route');
    assert.equal(cloud['private-short'], 'Unaffected');
    assert.equal(cloud['restricted-image'], 'Already blocked');

    // A policy edit changes the hypothetical outcome without changing the assessor.
    run("MATCH (:Component {id:'prefer-local'})-[e:DEPENDS_ON]->(:Component {id:'gemini-flash-lite'}) DELETE e");
    assert.equal(statuses('gemini-nano')['public-short'], 'No route');
  } finally {
    connection.close();
    database.close();
  }
});
