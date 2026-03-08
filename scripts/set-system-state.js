const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const args = process.argv.slice(2);
const fileArgIndex = args.indexOf('--file');

if (fileArgIndex === -1 || !args[fileArgIndex + 1]) {
    console.error('Usage: node scripts/set-system-state.js --file <path-to-json>');
    process.exit(1);
}

const filePath = path.resolve(process.cwd(), args[fileArgIndex + 1]);

if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    process.exit(1);
}

const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

const DB_PATH = path.join(__dirname, '../db/memory.sqlite');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Upsert statement
const stmt = db.prepare(`
    INSERT INTO system_state (
        id,
        primary_system_id,
        current_goal,
        current_phase,
        current_focus_area,
        overall_status,
        confidence_level,
        last_verified_live,
        top_risk,
        active_blocker_count,
        last_blocker_review,
        next_actions,
        next_review_date,
        recent_changes,
        known_drift_summary,
        source_type,
        source_ref,
        updated_by,
        updated_at
    ) VALUES (
        1,
        @primary_system_id,
        @current_goal,
        @current_phase,
        @current_focus_area,
        @overall_status,
        @confidence_level,
        @last_verified_live,
        @top_risk,
        @active_blocker_count,
        @last_blocker_review,
        @next_actions,
        @next_review_date,
        @recent_changes,
        @known_drift_summary,
        @source_type,
        @source_ref,
        @updated_by,
        CURRENT_TIMESTAMP
    )
    ON CONFLICT(id) DO UPDATE SET
        primary_system_id = excluded.primary_system_id,
        current_goal = excluded.current_goal,
        current_phase = excluded.current_phase,
        current_focus_area = excluded.current_focus_area,
        overall_status = excluded.overall_status,
        confidence_level = excluded.confidence_level,
        last_verified_live = excluded.last_verified_live,
        top_risk = excluded.top_risk,
        active_blocker_count = excluded.active_blocker_count,
        last_blocker_review = excluded.last_blocker_review,
        next_actions = excluded.next_actions,
        next_review_date = excluded.next_review_date,
        recent_changes = excluded.recent_changes,
        known_drift_summary = excluded.known_drift_summary,
        source_type = excluded.source_type,
        source_ref = excluded.source_ref,
        updated_by = excluded.updated_by,
        updated_at = CURRENT_TIMESTAMP
`);

const payload = {
    primary_system_id: data.primary_system_id || null,
    current_goal: data.current_goal || null,
    current_phase: data.current_phase || null,
    current_focus_area: data.current_focus_area || null,
    overall_status: data.overall_status || null,
    confidence_level: data.confidence_level || null,
    last_verified_live: data.last_verified_live || null,
    top_risk: data.top_risk || null,
    active_blocker_count: typeof data.active_blocker_count === 'number' ? data.active_blocker_count : 0,
    last_blocker_review: data.last_blocker_review || null,
    next_actions: typeof data.next_actions === 'object' && data.next_actions !== null ? JSON.stringify(data.next_actions) : (data.next_actions || null),
    next_review_date: data.next_review_date || null,
    recent_changes: typeof data.recent_changes === 'object' && data.recent_changes !== null ? JSON.stringify(data.recent_changes) : (data.recent_changes || null),
    known_drift_summary: data.known_drift_summary || null,
    source_type: data.source_type || 'ai_agent',
    source_ref: data.source_ref || null,
    updated_by: data.updated_by || 'gemini_cli'
};

try {
    const info = stmt.run(payload);
    console.log('system_state updated successfully.');
    console.log(\`Rows affected: \${info.changes}\`);
} catch (err) {
    console.error('Error updating system_state:', err.message);
} finally {
    db.close();
}
