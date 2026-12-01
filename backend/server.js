
import express from 'express';
import { pool } from '../db/connect.js';
import { nextTrack, playedSongs } from './algorithm.js';

const db = pool();

const port = 3002;
const server = express();

// Gør frontend-filer tilgængelige og modtager JSON-data fra brugeren
server.use(express.static('frontend'));
server.use(express.json());
server.use(onEachRequest);
// server.get('/api/artists', onGetArtists);
server.get('/api/genre/:genre/playlist/:amount', onGetPlaylistByGenre);
server.get('/api/songs', onGetAllSongs);
server.get('/api/nextTrack', onGetNextTrack)
server.get('/api/search', onSearchSongs); // <-- Addet route for search functionality

async function onGetPlaylistByGenre(request, response) {
    // genre får let variable da vi gerne vil rette den hvis genren indeholder en / 
    let genre = request.params.genre;
    const amount = request.params.amount;
    
    if (genre == "Rap") {
        genre = "Hip Hop/Rap";
    }

    const songs = await db.query(`
        SELECT t.title, art.stage_name
        FROM tracks t
        JOIN albums alb on t.album_id = alb.album_id
        JOIN artists art on alb.artist_id = art.artist_id
        JOIN genres g on t.genre_id = g.genre_id
        WHERE g.name = '${genre}'
        LIMIT ${amount}
        `);
        response.json(songs)
}

async function onGetAllSongs(request, response) {
    const songs = await db.query(`
        SELECT t.title, art.stage_name
        FROM tracks t
        JOIN albums alb on t.album_id = alb.album_id
        JOIN artists art on alb.artist_id = art.artist_id
        `);
    response.json(songs.rows);
}

async function onGetNextTrack(request, response) {
    const allSongs = await db.query(`
        SELECT t.track_id
        FROM tracks t
        `);

    const nextTrackId = nextTrack(allSongs.rows, playedSongs);

    const nextTrackNameQuery = await db.query(`
        SELECT t.title, art.stage_name as artist
        FROM tracks t
        JOIN albums alb on t.album_id = alb.album_id
        JOIN artists art on alb.artist_id = art.artist_id
        WHERE t.track_id = $1`, [nextTrackId])
    
    const nextTrackResult = `${nextTrackNameQuery.rows[0].title} - ${nextTrackNameQuery.rows[0].artist}`
    response.json(nextTrackResult)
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
