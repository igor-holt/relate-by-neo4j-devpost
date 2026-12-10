# Dependency Atlas

**Can we retire the on-device model without breaking private requests?** Dependency Atlas answers that question for engineers maintaining a hybrid AI router. Pick a model, trace the workloads that depend on it, and inspect the exact policy lines that allow or forbid fallback.

[Open the interactive demo](https://dependency-atlas.genesisconductor.io/) · [Watch the 79-second walkthrough](https://dependency-atlas.genesisconductor.io/walkthrough.mp4)

## A one-minute review

1. [Simulate losing Gemini Nano](https://dependency-atlas.genesisconductor.io/?model=gemini-nano). Private short text, offline short text and on-battery short text each lose their only route. A release that removes Nano needs a replacement on-device model to preserve those capabilities under the current policy.
2. Inspect **Public short text**. Its preferred on-device route also permits a cloud model. Follow the evidence for each edge to the pinned router source.
3. Check **Private image prompt**. The router blocks it before inference even with both models available. Counting it as a new outage would inflate the impact.
4. [Simulate losing the cloud model](https://dependency-atlas.genesisconductor.io/?model=gemini-flash-lite). Public images and long public text now lose their routes. Private short text still has its on-device route. Expand the Cypher panel to inspect the traversal and its parameter.

These conclusions concern seven representative workload classes under the router's default configuration. They describe what the policy permits. Actual device readiness, cloud availability and request volumes require runtime observations.

## Run the browser demo locally

From a checkout, run the following and visit <http://localhost:8080>. The browser loads the bundled Relate WebAssembly engine, graph data and queries from the local server. No model calls, credentials or database service are required.

```sh
python3 -m http.server 8080 --directory docs
```

## Reproduce the result from the persistent store

The [reference Relate database](agent/store/reference.rl) is a self-contained 44 KiB native Relate file. Open it read-only to inspect the exact graph used for the entry. The browser seeds its in-memory database from the [same source-linked dataset](agent/store/dependencies.json).

With Node.js 24 and npm installed:

```sh
cd agent
npm ci
npm test
npm run demo -- --open ./store/reference.rl
npm run demo -- --open ./store/reference.rl --model gemini-flash-lite --json
```

To build a separate single-file store and reopen it:

```sh
npm run demo -- --save ./policy.rl
npm run demo -- --open ./policy.rl --json
```

## How the graph works

The graph contains seven workloads, four policies and two models. Eleven directed `DEPENDS_ON` edges connect workloads to policies and policies to models. Each edge carries a human-readable justification and a commit-pinned source URL. The impact query traverses incoming edges from the selected component. A second query enumerates each workload's allowed model paths. Comparing these paths before and after a model loss distinguishes newly stranded workloads, workloads with an alternative, unaffected workloads and requests already blocked by policy.

## Sources and development

The policy analyzed here comes from the pre-existing [Hybrid Thermo Router](https://github.com/Genesis-Conductor-Engine/hybrid-thermo-router/tree/d833e952c110ce92c0145bb14a4d03b539cd51cf). The policy and its tests are source material for the graph. This contest project began November 29, 2026. Its dependency model, graph queries and explorer were developed for this entry. Crosswalk helped locate the public source and coordinate the demo. Codex and collaborating AI coding agents assisted with implementation, review, testing and documentation.

The database engine is [Relate by Neo4j](https://github.com/relatedb/relate). Its browser distribution and third-party notices are bundled under [docs/vendor/relate](docs/vendor/relate).
