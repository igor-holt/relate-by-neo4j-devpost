// SPDX-License-Identifier: MIT
/**
 * Relate — a persistent knowledge graph.
 *
 * Nodes: { id: string, type: string, props: Record<string, string | number | boolean> }
 * Edges: { from: string, to: string, type: string, props: Record<string, string | number | boolean> }
 *
 * The graph is the deliverable: "what connects to what" is a first-class query.
 */
export interface Node {
  id: string;
  type: string;
  props: Record<string, string | number | boolean>;
}

export interface Relation {
  from: string;
  to: string;
  type: string;
  props?: Record<string, string | number | boolean>;
}

export interface RelateStore {
  nodes: Node[];
  relations: Relation[];
}

export class RelateStore {
  nodes = new Map<string, Node>();
  relations: Relation[] = [];

  addNode(node: Node): void {
    this.nodes.set(node.id, node);
  }

  addRelation(relation: Relation): boolean {
    if (!this.nodes.has(relation.from) || !this.nodes.has(relation.to)) return false;
    this.relations.push(relation);
    return true;
  }

  neighborsOf(id: string): string[] {
    const out = new Set<string>();
    for (const r of this.relations) {
      if (r.from === id) out.add(r.to);
      if (r.to === id) out.add(r.from);
    }
    return [...out];
  }

  toJSON(): RelateStore {
    return { nodes: [...this.nodes.values()], relations: this.relations };
  }

  static fromJSON(data: RelateStore): RelateStore {
    const store = new RelateStore();
    for (const n of data.nodes) store.addNode(n);
    for (const r of data.relations) store.relations.push(r);
    return store;
  }
}
