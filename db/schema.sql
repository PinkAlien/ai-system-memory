-- ==========================================
-- MIRRORED DURABLE ENTITIES (Synced from Git)
-- ==========================================
-- These tables act as a fast index for AI querying.
-- They are read-only mirrors of the canonical file system.

CREATE TABLE IF NOT EXISTS systems (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    source_file TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS repos (
    id TEXT PRIMARY KEY,
    system_id TEXT REFERENCES systems(id),
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    language TEXT,
    source_file TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    source_file TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS document_links (
    document_id TEXT REFERENCES documents(id),
    entity_type TEXT NOT NULL, -- e.g., 'system', 'repo'
    entity_id TEXT NOT NULL,
    PRIMARY KEY (document_id, entity_type, entity_id)
);

-- ==========================================
-- OPERATIONAL ENTITIES (Live State)
-- ==========================================
-- These tables are updated by AI tools, CI/CD, or n8n hooks.

CREATE TABLE IF NOT EXISTS system_state (
    -- Core orientation
    id INTEGER PRIMARY KEY CHECK (id = 1), 
    primary_system_id TEXT REFERENCES systems(id),
    current_goal TEXT,
    current_phase TEXT,
    current_focus_area TEXT,
    -- Operational status
    overall_status TEXT,            -- stable | degraded | unstable | building
    confidence_level TEXT,          -- low | medium | high
    last_verified_live DATETIME,
    -- Risk + blockers
    top_risk TEXT,
    active_blocker_count INTEGER,
    last_blocker_review DATETIME,
    -- Next actions
    next_actions TEXT,              -- short bullet list or JSON
    next_review_date DATETIME,
    -- Recent changes
    recent_changes TEXT,            -- short log summary or JSON
    -- Drift
    known_drift_summary TEXT,
    -- Metadata / provenance
    source_type TEXT,               -- human | ai_agent | automation
    source_ref TEXT,                -- commit, run id, note id, etc
    updated_by TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS actions (
    id TEXT PRIMARY KEY,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    system_id TEXT REFERENCES systems(id),
    source_type TEXT NOT NULL,
    source_ref TEXT,
    created_by TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS blockers (
    id TEXT PRIMARY KEY,
    description TEXT NOT NULL,
    severity TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    system_id TEXT REFERENCES systems(id),
    source_type TEXT NOT NULL,
    source_ref TEXT,
    created_by TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME
);

CREATE TABLE IF NOT EXISTS drift (
    id TEXT PRIMARY KEY,
    system_id TEXT REFERENCES systems(id) NOT NULL,
    expected_state TEXT NOT NULL,
    actual_state TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'detected',
    source_type TEXT NOT NULL,
    source_ref TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME
);

CREATE TABLE IF NOT EXISTS deployments (
    id TEXT PRIMARY KEY,
    system_id TEXT REFERENCES systems(id) NOT NULL,
    environment TEXT NOT NULL,
    version TEXT NOT NULL,
    status TEXT NOT NULL,
    source_type TEXT NOT NULL,
    source_ref TEXT,
    deployed_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS workflows (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    last_run_status TEXT,
    last_run_at DATETIME,
    source_type TEXT NOT NULL,
    source_ref TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
