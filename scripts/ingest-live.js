const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "../db/memory.sqlite"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

const input = JSON.parse(process.argv[2]);

function insertDeployment(data) {
  const stmt = db.prepare(`
    INSERT INTO deployments (
      id, system_id, environment, version, status,
      source_type, source_ref, deployed_at
    ) VALUES (
      @id, @system_id, @environment, @version, @status,
      @source_type, @source_ref, CURRENT_TIMESTAMP
    )
  `);

  stmt.run(data);
}

function updateWorkflow(data) {
  const stmt = db.prepare(`
    INSERT INTO workflows (
      id, name, last_run_status, last_run_at,
      source_type, source_ref
    ) VALUES (
      @id, @name, @status, CURRENT_TIMESTAMP,
      @source_type, @source_ref
    )
    ON CONFLICT(id) DO UPDATE SET
      last_run_status = excluded.last_run_status,
      last_run_at = CURRENT_TIMESTAMP,
      source_ref = excluded.source_ref,
      updated_at = CURRENT_TIMESTAMP
  `);

  stmt.run({
    id: data.id,
    name: data.name,
    status: data.status,
    source_type: data.source_type,
    source_ref: data.source_ref
  });
}

if (input.type === "deployment") insertDeployment(input);
if (input.type === "workflow") updateWorkflow(input);

console.log("Ingestion complete");
db.close();
