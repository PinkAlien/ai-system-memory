# AI System Memory

Shared memory layer for architecture, status, workflows, deployments, and system truth across AI tools.

## Current Limitations

- **Mirrored deletes:** Deleting a file in `/data` or `/docs` does not currently remove the record from the SQLite mirror.
- **Schema validation:** Data integrity currently relies on manual file accuracy; explicit JSON Schema validation is not yet implemented.
- **Document links:** The `document_links` table exists in the schema but is not yet populated by the sync script.
