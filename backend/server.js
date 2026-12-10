
import express from 'express';
import { pool } from '../db/connect.js';
import { nextTrack, playedSongs } from './algorithm.js';

const db = pool();

const port = 3002;
const server = express();

// Gør frontend-filer tilgængelige og modtager JSON-data
server.use(express.static('frontend'));
server.use(express.json());
server.use(onEachRequest);

server.get('/api/genre/:genre/playlist/:amount', onGetPlaylistByGenre);

server.post('/api/song-suggestions', async (request, response) => {

    // Hent oplysninger fra hjemmesiden
    const { songText, playlist } = request.body;

    // Kontroller oplysningerne
    if (
        typeof songText !== 'string' ||
        songText.trim().length === 0 ||
        songText.trim().length > 200 ||
        !['rock', 'rap', 'pop', 'custom'].includes(playlist)
    ) {
        return response.status(400).json({
            error: 'Ugyldigt sangforslag'
        });
    }

    try {
        // Gem sangforslaget i databasen
        const result = await db.query(
            `INSERT INTO track_suggestions (song_text, playlist)
             VALUES ($1, $2)
             RETURNING *`,
            [songText.trim(), playlist]
        );

        // Send svar tilbage
        response.status(201).json(result.rows[0]);

    } catch (error) {
        console.error(error);

        response.status(500).json({
            error: 'Kunne ikke gemme sangen'
        });
    }
});

server.get('/api/songs', onGetAllSongs);
server.get('/api/nextTrack', onGetNextTrack)
server.get('/api/song-suggestions', onGetSongSuggestions);

server.get('/api/search', onSearchSongs); // <-- Addet route for search functionality

// Tilføje og slette sange i databasen med en admin side
server.post('/api/songs', onPostSong);
server.delete('/api/songs', onDeleteSong);


async function onGetPlaylistByGenre(request, response) {
    let genre = request.params.genre;
    const amount = request.params.amount;

    if (genre == "Rap") {
        genre = "Hip Hop/Rap";
    }

    const songs = await db.query(`
        SELECT t.title, art.stage_name
        FROM tracks t
        JOIN albums alb ON t.album_id = alb.album_id
        JOIN artists art ON alb.artist_id = art.artist_id
        JOIN genres g ON t.genre_id = g.genre_id
        WHERE g.name = $1
        ORDER BY RANDOM()
        LIMIT $2
    `, [genre, amount]);

    response.json(songs);
}

async function onGetAllSongs(request, response) {
    const songs = await db.query(`
        SELECT t.title, art.stage_name
        FROM tracks t
        JOIN albums alb ON t.album_id = alb.album_id
        JOIN artists art ON alb.artist_id = art.artist_id
    `);

    response.json(songs.rows);
}


async function onGetNextTrack(request, response) {

    const location = request.query.location;
    let genre = null;

    // Vælger genre ud fra lokation
    if (location === "home") {
        genre = "Pop";
    }
    else if (location === "gym") {
        genre = "Rock";
    }
    else if (location === "transport") {
        genre = "Hip Hop/Rap";
    }

    console.log(`Genre is: ${genre}`);

    // Henter sange fra den valgte genre
    const allSongs = await db.query(`
        SELECT t.track_id
        FROM tracks t
        LEFT JOIN genres g ON t.genre_id = g.genre_id
        WHERE ($1::text IS NULL OR g.name = $1)
    `, [genre]);

    if (allSongs.rows.length === 0) {
        return response.status(404).json("No songs found");
    }

    // Bruger vores "algoritme" i algorithm.js til at vælge næste sang
    const nextTrackId = nextTrack(allSongs.rows, playedSongs);

    const nextTrackNameQuery = await db.query(`
        SELECT t.title, art.stage_name AS artist
        FROM tracks t
        JOIN albums alb ON t.album_id = alb.album_id
        JOIN artists art ON alb.artist_id = art.artist_id
        WHERE t.track_id = $1
        LIMIT 1
    `, [nextTrackId]);

    const nextTrackResult =
        `${nextTrackNameQuery.rows[0].title} - ${nextTrackNameQuery.rows[0].artist}`;

    response.json(nextTrackResult);
}
// ==========================================
// SØGEFUNKTION MOD DATABASEN
// ==========================================
// HVORFOR VALGT?: Vi bruger req.query.q (f.eks. /api/search?q=love) i stedet for URL-parametre,
// fordi brugeren kan skrive mellemrum og specialtegn i søgefeltet.
async function onSearchSongs(request, response) {
    // Henter søgeteksten fra URL'en (?q=...)
    const searchTerm = request.query.q;

    // Hvis søgefeltet er tomt, returnerer vi bare et tomt array med det samme
    if (!searchTerm) {
        return response.json([]);
    }

    // HVORFOR ILIKE OG $1?: 
    // 'ILIKE' gør søgningen ligeglad med store og små bogstaver (case-insensitive).
    // '$1' beskytter mod SQL-injection, og '%' betyder at søgeordet må stå hvor som helst i teksten.
    const result = await db.query(`
        SELECT t.title, art.stage_name, g.name AS genre
        FROM tracks t
        JOIN albums alb ON t.album_id = alb.album_id
        JOIN artists art ON alb.artist_id = art.artist_id
        JOIN genres g ON t.genre_id = g.genre_id
        WHERE t.title ILIKE $1 OR art.stage_name ILIKE $1
        LIMIT 20
    `, [`%${searchTerm}%`]);

    // Sender de fundne rækker tilbage til frontend som JSON
    response.json(result.rows);
}




// Tilføjer en sang til databasen
async function onPostSong(request, response) {
    const songName = request.body.songName;
    const artist = request.body.artist;

    if (!songName || !artist) {
        return response.status(400).json("Fill in both fields");
    }

    // Finder artistens album
    const album = await db.query(`
        SELECT alb.album_id
        FROM albums alb
        JOIN artists art ON alb.artist_id = art.artist_id
        WHERE art.stage_name = $1
        ORDER BY alb.album_id
        LIMIT 1
    `, [artist]);

    if (album.rows.length == 0) {
        return response.status(404).json("Artist not found");
    }

    // Finder det højeste track_id
    const result = await db.query(`
        SELECT MAX(track_id) AS max_id
        FROM tracks
    `);

    const newId = result.rows[0].max_id + 1;

    // Tilføjer sangen
    await db.query(`
        INSERT INTO tracks (track_id, title, album_id)
        VALUES ($1, $2, $3)
    `, [newId, songName, album.rows[0].album_id]);

    response.status(201).json("Song added");
}


// Sletter en sang fra databasen
async function onDeleteSong(request, response) {
    const songName = request.body.songName;
    const artist = request.body.artist;

    if (!songName || !artist) {
        return response.status(400).json("Fill in both fields");
    }

    // Finder sangens ID
    const song = await db.query(`
        SELECT t.track_id
        FROM tracks t
        JOIN albums alb ON t.album_id = alb.album_id
        JOIN artists art ON alb.artist_id = art.artist_id
        WHERE t.title = $1
        AND art.stage_name = $2
    `, [songName, artist]);

    if (song.rows.length == 0) {
        return response.status(404).json("Song not found");
    }

    const trackId = song.rows[0].track_id;

   // Fjerner sangen fra playlister
    await db.query(`
        DELETE FROM playlist_track
        WHERE track_id = $1
    `, [trackId]);

    // Sletter sangen fra databasen
    await db.query(`
        DELETE FROM tracks
        WHERE track_id = $1
    `, [trackId]);

    response.json("Song deleted");
}

async function onGetSongSuggestions(request, response) {
    const suggestions = await db.query(`
        SELECT *
        FROM track_suggestions
        ORDER BY created_at ASC
    `); // Bruger ASC da vi vil have den ældste først.

    response.json(suggestions.rows);
}


// Logger når serveren er startet
function onServerReady() {
    console.log('Webserver running on port', port);
}


// Logger alle HTTP-forespørgsler til serveren
function onEachRequest(request, response, next) {
    console.log(new Date(), request.method, request.url);
    next();
}


// Starter Express-serveren
server.listen(port, onServerReady);