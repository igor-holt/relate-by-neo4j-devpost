// SPDX-License-Identifier: MIT
/**
 * Relate agent: the thing judges ask. "What connects to X?" — through the Neo4j
 * adapter when the database is up, else through the persistent store.
 */
import { Neo4jRelateAdapter } from './relate-adapter.js';
import { RelateStore } from './relate-store.js';

export async function whatConnectsTo(store: RelateStore, id: string): Promise<string[]> {
  const adapter = new Neo4jRelateAdapter(store);
  const found = await adapter.check();
  if (found) await adapter.close().catch(() => undefined);
  return adapter.neighborsOf(id);
}
