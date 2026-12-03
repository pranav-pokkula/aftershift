import pg from 'pg';
import fs from 'node:fs/promises';
if(!process.env.DATABASE_URL)throw Error('Set DATABASE_URL to an isolated AFTERSHIFT database.');
const db=new pg.Client({connectionString:process.env.DATABASE_URL});
await db.connect();
try{
 await db.query('BEGIN');
 await db.query("SELECT pg_advisory_xact_lock(902653)");
 await db.query(await fs.readFile(new URL('../migrations/001_workspace.sql',import.meta.url),'utf8'));
 await db.query('COMMIT');
 console.log('AFTERSHIFT schema ready.');
}finally{await db.end()}
