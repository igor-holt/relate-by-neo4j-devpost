#!/usr/bin/env tsx
/**
 * Demo: build a small graph, run the "what connects to what?" question through
 * the Relate adapter, print the answer and save the persistent store.
 *
 * No metrics are invented — the graph is built from the script itself.
 */
import { RelateStore } from './relate-store.js';
import { whatConnectsTo } from './agent.js';
import { writeFileSync } from 'node:fs';

const store = new RelateStore();
store.addNode({ id: 'gpt5', type: 'model', props: { maker: 'anthropic', tier: 'top' } });
store.addNode({ id: 'omni-route', type: 'route', props: { gateway: 'reactive' } });
store.addNode({ id: 'omni-app', type: 'app', props: { region: 'sepolia' } });
store.addRelation({ from: 'gpt5', to: 'omni-route', type: 'benchmarked against' });
store.addRelation({ from: 'omni-route', to: 'omni-app', type: 'serves' });
store.addRelation({ from: 'omni-app', to: 'omni-route', type: 'depends on' });

const connected = await whatConnectsTo(store, 'gpt5');
console.log(`what connects to 'gpt5': ${connected.join(', ')}`);

writeFileSync(new URL('./store/relate.json', import.meta.url), JSON.stringify(store.toJSON(), null, 2));
console.log('persistent store written to agent/store/relate.json');
