# Claude Code Skills

Personal [Claude Code](https://claude.com/claude-code) plugin marketplace hosting reusable skills,
organised as themed plugins.

## Install

Add the marketplace once, then install the plugins you need:

```
/plugin marketplace add FournyP/claude-code-skills
/plugin install go-hexagonal@claude-code-skills
/plugin install web3-frontend@claude-code-skills
/plugin install observability@claude-code-skills
```

Installed skills are namespaced as `<plugin>:<skill>`, e.g. `go-hexagonal:koanf-settings`.

## Plugins

### `go-hexagonal`

Go hexagonal patterns: koanf settings, OTEL metrics, telemetry orchestration, blockchain listeners, and test conventions.

### `web3-frontend`

Scaffold a React + Vite + Tailwind + ethers + Reown AppKit dApp frontend.

### `observability`

Scaffold a local Grafana + Alloy + Loki + Mimir observability stack.

## Layout

```
.claude-plugin/marketplace.json
plugins/
  <plugin-name>/
    .claude-plugin/plugin.json
    skills/
      <skill-name>/SKILL.md
```
