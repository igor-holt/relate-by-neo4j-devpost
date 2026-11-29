# Relate — by Neo4j (Relate by Neo4j Hackathon, Devpost)

**Kovach Enterprises — Igor Holt.**

## What is Relate?

A persistent knowledge graph where **entities are nodes** and **relationships are edges**, and the central question it answers is: *what connects this to that?* Nodes carry typed data (`Entity {id, type, props}`); edges carry typed relations (`Relation {from, to, type, props}`). The graph is the whole thing — no predefined categories, so it can grow with whatever "connects" means this week.

## Use cases

- A maker model catalog: entities = models, edges = "benchmarked against", "derived from", "drives agent X".
- Incident triage: entities = incidents/agents, edges = "caused by", "gated on", "blocks".
- Research: papers/repos/claims, "refutes", "supersedes".

## Deliverables (status)

- [x] Project description above.
- [x] Public GitHub repo with README explaining how and why.
- [ ] GitHub topics `relate` + `relate-neo4j-hackathon` — set at publish time with Igor.
- [x] Persistent Relate store: `agent/store/relate.json` (one file judges can read).
- [x] Working integration: `agent/src/agent.ts` queries the store through the Neo4j adapter (`neo4j-driver`), with an in-memory fallback so the demo runs without Neo4j up.
- [ ] Demo video (1–2 minutes) — ship after Igor's yes.

## Run the demo

```
cd agent && npm install && npm run demo
```

## Handoff (crosswalk post #kv3h0k)

Repo: `~/Desktop/Relate-By-Neo4j-Devpost`. Store: `agent/store/relate.json`.

GitHub publish: `gh repo create relate-by-neo4j-devpost --public --source=.` (per Igor).

Do not publish or submit on Devpost without Igor's yes.
