import { connect } from './connect.js';
import upload from 'pg-upload';

const db = await connect();
const startTimestamp = (await db.query('select now() as timestamp')).rows[0]['timestamp'];
console.log(`Recreating database on ${startTimestamp}...`);

await db.query('drop table if exists users');
await db.query('drop table if exists playlist_track');
await db.query('drop table if exists tracks');
await db.query('drop table if exists playlists');
await db.query('drop table if exists genres');
await db.query('drop table if exists albums');
await db.query('drop table if exists artists');


// Insert tables in the remote database
/*

await db.query(`
    insert into actors (actor_id,stage_name,nationality,sex)
    values (1,foobar,DA,M)
`);
console.log(`Inserted table actors`);
*/

await db.query(`
    create table artists (
        artist_id           integer primary key,
        stage_name          text,
        nationality         char(2)
    )
`);


await db.query(`
    create table albums (
        album_id            integer primary key,
        title               Text,
        artist_id           integer,
        release_date        date,
        riaa_certificate    text,
        CONSTRAINT fk_artist
        FOREIGN KEY (artist_id)
        REFERENCES artists(artist_id)
    )
`);

await db.query(`
    create table genres (
        name                text,
        genre_id            integer primary key,
        description         text
    )
`);

await db.query(`
    create table playlists (
        playlist_id         bigint primary key,
        created             timestamp,
        user_id             bigint,
        name                text
    )
`);

await db.query(`
    create table tracks (
        track_id        integer primary key,
        title           text,
        album_id        integer,
        media_type_id   integer,
        genre_id        integer,
        milliseconds    integer,
        bytes           bigint,
        unit_price      numeric(10, 2)
    ) 
`);

await db.query(`
    create table playlist_track (
        playlist_id         bigint,
        track_id            integer
    )
`);

await db.query(`
    create table users (
        username    text,
        email       text,
        user_id     integer
    )    
    `)

//Opret tabel ti sangforslag i databasen 
await db.query(`
    CREATE TABLE IF NOT EXISTS track_suggestions  (
    suggestion_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    song_text VARCHAR(200) NOT NULL,
    playlist VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
    
    );
`);

let createdTables = await db.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema='public'
    AND table_type='BASE TABLE';
`);
console.log(`Created tables: ${createdTables.rows.map(row => row.table_name).join(', ')}`);

// Upload data from CSV files into the tables on remote
/*
await upload(db, 'db/actors.csv', `
copy actors (actor_id, stage_name, nationality, sex)
from stdin
with csv encoding 'UTF-8'
`);
console.log(`Uploaded to table actors`);
*/
await upload(db, 'db/artists.csv', `
copy artists (artist_id, stage_name, nationality)
from stdin
with csv encoding 'UTF-8'
`);
console.log(`Uploaded to table artists`);


await upload(db, 'db/albums.csv', `
copy albums (album_id, title, artist_id, release_date, riaa_certificate)
from stdin
with csv header encoding 'UTF-8'
`);
console.log(`Uploaded to table albums`);


await upload(db, 'db/genres.csv', `
copy genres (name, genre_id, description)
from stdin
with csv encoding 'UTF-8'
`);
console.log(`Uploaded to table genres`);


await upload(db, 'db/playlists.csv', `
copy playlists (playlist_id, created, user_id, name)
from stdin
with csv header encoding 'UTF-8'
`);
console.log(`Uploaded to table playlists`);


await upload(db, 'db/tracks.csv', `
copy tracks (track_id, title, album_id, media_type_id, genre_id, milliseconds, bytes, unit_price)
from stdin
with csv header encoding 'UTF-8'
`);
console.log(`Uploaded to table tracks`);


// ==========================================
// INDEKSERING AF TRACKS-TABELLEN
// ==========================================
// HVORFOR VALGT?: Vi opretter indekset lige efter at 'tracks' er fyldt med data fra CSV-filen.
// Indekset fungerer som et alfabetisk stikordsregister på 'title'-kolonnen, så databasen 
// hurtigt kan finde sange ved søgning uden at skulle læse hele tabellen igennem hver gang.
await db.query(`
    CREATE INDEX idx_tracks_title ON tracks (title);
`);
console.log(`Created index on tracks(title)`);

await upload(db, 'db/playlist_track.csv', `
copy playlist_track (playlist_id, track_id)
from stdin
with csv header encoding 'UTF-8'
`);
console.log(`Uploaded to table playlist_track`);


await upload(db, 'db/playlist_track.csv', `
copy playlist_track (playlist_id, track_id)
from stdin
with csv header encoding 'UTF-8'
`);
console.log(`Uploaded to table playlist_track`);


// Dan et nyt timestamp som vi kan bruge som slut tidspunkt
const endTimestamp = (await db.query('select now() as timestamp')).rows[0]['timestamp'];

await db.end();

// Fjern start tidspunktet fra slut tidspunktet her får vi differencen, altså den tid der er gået
let duration = new Date(endTimestamp) - new Date(startTimestamp);
// Sluttidspunktet kan så logges og vi kan vise hvor meget tid der er brugt på det i sekunder
console.log(`Database successfully recreated on ${endTimestamp}`);
console.log(`Duration: ${duration/1000} s`);