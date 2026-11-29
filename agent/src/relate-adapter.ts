// SPDX-License-Identifier: MIT
/**
 * Neo4j adapter: Relate over a real Neo4j database via the official `neo4j-driver`.
 *
 * Falls back to the in-memory RelateStore when NEO4J_URI is not set, so the demo
 * runs without a Neo4j up. "Working integration" = Cypher queries here when the URI
 * is set; the adapter validates against the real database on start (`check()`).
 */
import { RelateStore, type Node } from './relate-store.js';

export interface GraphQuery {
  nodes: Node[];
  relations: Array<{ from: string; to: string; type: string; props: Record<string, string | number | boolean> }>;
}

export class Neo4jRelateAdapter {
  private driver: import('neo4j-driver').Driver | null = null;

  constructor(private store: RelateStore) {}

  async check(): Promise<boolean> {
    if (!process.env.NEO4J_URI) return false;
    try {
      const { driver } = await import('neo4j-driver');
      this.driver = driver(process.env.NEO4J_URI, {
        auth: { user: process.env.NEO4J_USER ?? 'neo4j', password: process.env.NEO4J_PASSWORD ?? '' },
      });
      const session = this.driver.session();
      const result = await session.run('RETURN 1 AS ok');
      await session.close();
      return result.records.length > 0;
    } catch {
      return false;
    }
  }

  /** The "what connects to what" question, as Cypher when Neo4j is up, else in-memory. */
  async neighborsOf(id: string): Promise<string[]> {
    if (this.driver) {
      const session = this.driver.session();
      try {
        const result = await session.run(
          'MATCH (n {id: $id})-[r]-(m) RETURN DISTINCT m.id AS neighbor ORDER BY neighbor',
          { id },
        );
        return result.records.map((r) => String(r.get('neighbor')));
      } finally {
        await session.close();
      }
    }
    return this.store.neighborsOf(id);
  }

  async close(): Promise<void> {
    await this.driver?.close();
  }
}
