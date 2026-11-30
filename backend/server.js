
import express from 'express';
import { pool } from '../db/connect.js';
import { nextTrack, playedSongs } from '../frontend/algorithm.js';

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
