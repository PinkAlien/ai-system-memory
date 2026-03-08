const fs = require('fs');
const path = require('path');
const yaml = require('yaml');
const matter = require('gray-matter');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, '../db/memory.sqlite');
const DATA_DIR = path.join(__dirname, '../data');
const DOCS_DIR = path.join(__dirname, '../docs');

// Initialize database
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Read and execute schema to ensure tables exist
const schemaSql = fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8');
db.exec(schemaSql);

console.log('Database initialized.');

// Prepared statements
const upsertSystem = db.prepare(`
    INSERT INTO systems (id, name, description, source_file, updated_at)
    VALUES (@id, @name, @description, @source_file, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        description = excluded.description,
        source_file = excluded.source_file,
        updated_at = CURRENT_TIMESTAMP
`);

const upsertRepo = db.prepare(`
    INSERT INTO repos (id, system_id, name, url, language, source_file, updated_at)
    VALUES (@id, @system_id, @name, @url, @language, @source_file, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
        system_id = excluded.system_id,
        name = excluded.name,
        url = excluded.url,
        language = excluded.language,
        source_file = excluded.source_file,
        updated_at = CURRENT_TIMESTAMP
`);

const upsertDocument = db.prepare(`
    INSERT INTO documents (id, type, title, source_file, updated_at)
    VALUES (@id, @type, @title, @source_file, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
        type = excluded.type,
        title = excluded.title,
        source_file = excluded.source_file,
        updated_at = CURRENT_TIMESTAMP
`);

function walkDir(dir, callback) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const filepath = path.join(dir, file);
        const stat = fs.statSync(filepath);
        if (stat.isDirectory()) {
            walkDir(filepath, callback);
        } else {
            callback(filepath);
        }
    }
}

function processSystems() {
    console.log('Syncing systems...');
    const systemsDir = path.join(DATA_DIR, 'systems');
    walkDir(systemsDir, (filepath) => {
        if (!filepath.endsWith('.yaml')) return;
        try {
            const content = fs.readFileSync(filepath, 'utf8');
            const data = yaml.parse(content);
            const relativePath = path.relative(path.join(__dirname, '..'), filepath);
            upsertSystem.run({
                id: data.id,
                name: data.name,
                description: data.description || null,
                source_file: relativePath
            });
            console.log(`  upserted system: ${data.id}`);
        } catch (err) {
            console.error(`  error processing ${filepath}:`, err.message);
        }
    });
}

function processRepos() {
    console.log('Syncing repos...');
    const reposDir = path.join(DATA_DIR, 'repos');
    walkDir(reposDir, (filepath) => {
        if (!filepath.endsWith('.yaml')) return;
        try {
            const content = fs.readFileSync(filepath, 'utf8');
            const data = yaml.parse(content);
            const relativePath = path.relative(path.join(__dirname, '..'), filepath);
            upsertRepo.run({
                id: data.id,
                system_id: data.system_id || null,
                name: data.name,
                url: data.url,
                language: data.language || null,
                source_file: relativePath
            });
            console.log(`  upserted repo: ${data.id}`);
        } catch (err) {
            console.error(`  error processing ${filepath}:`, err.message);
        }
    });
}

function processDocuments() {
    console.log('Syncing documents...');
    walkDir(DOCS_DIR, (filepath) => {
        if (!filepath.endsWith('.md')) return;
        try {
            const content = fs.readFileSync(filepath, 'utf8');
            const { data } = matter(content);
            if (!data.id || !data.type || !data.title) {
                console.warn(`  skipping ${filepath}: missing required frontmatter (id, type, title)`);
                return;
            }
            const relativePath = path.relative(path.join(__dirname, '..'), filepath);
            upsertDocument.run({
                id: data.id,
                type: data.type,
                title: data.title,
                source_file: relativePath
            });
            console.log(`  upserted document: ${data.id}`);
        } catch (err) {
            console.error(`  error processing ${filepath}:`, err.message);
        }
    });
}

// Run sync
db.transaction(() => {
    processSystems();
    processRepos();
    processDocuments();
})();

console.log('Sync complete.');
db.close();
