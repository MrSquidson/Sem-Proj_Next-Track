
import { connect } from './connect.js';

// Forbind til databasen
const db = await connect();

try {
    // Opret tabellen til sangforslag
    await db.query(`
        CREATE TABLE IF NOT EXISTS track_suggestions (
            suggestion_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            song_text VARCHAR(200) NOT NULL,
            playlist VARCHAR(20) NOT NULL,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );
    `);

    console.log("Tabellen er oprettet!");

} catch (error) {
    console.error("Fejl:", error);
} finally {
    await db.end();
}
