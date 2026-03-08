# AI System Memory Project

Goal:
Build a shared memory system that AI assistants can query to understand
the architecture and status of a complex automation ecosystem.

The system tracks:
- systems and subsystems
- repos
- deployments
- n8n workflows
- schemas
- API contracts
- SSOT documents
- current blockers
- decisions
- architecture drift

Rules:
- Always plan before coding
- Never refactor large sections without approval
- Keep schema and contracts explicit
- Preserve provenance and timestamps
- Never write directly to SQLite tables. Always modify canonical YAML or Markdown files and run the sync script to update the mirror.

Working style:
1. plan
2. identify assumptions
3. propose minimal implementation
4. implement only after approval
