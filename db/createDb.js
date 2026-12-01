import { connect } from './connect.js';
import upload from 'pg-upload';

const db = await connect();
const startTimestamp = (await db.query('select now() as timestamp')).rows[0]['timestamp'];
console.log(`Recreating database on ${startTimestamp}...`);

await db.query('drop table if exists user_perms');
console.log('dropped table user_perms');

await db.query('drop table if exists playlists');
console.log('dropped table playlists'); 

await db.query('drop table if exists users');
console.log('dropped table users'); 

await db.query('drop table if exists playlist_track');
console.log('dropped table playlist_track'); 

await db.query('drop table if exists tracks');
console.log('dropped table tracks'); 

await db.query('drop table if exists genres');
console.log('dropped table genres'); 

await db.query('drop table if exists albums');
console.log('dropped table albums'); 

await db.query('drop table if exists artists');
console.log('dropped table artists'); 


// Insert tables in the remote database
/*

await db.query(`
    insert into actors (actor_id,stage_name,nationality,sex)
    values (1,foobar,DA,M)
`);
console.log(`Inserted table actors`);
*/

await db.query(`
    CREATE TABLE artists (
        artist_id           integer primary key,
        stage_name          text,
        nationality         char(2)
    )
`);


await db.query(`
    CREATE TABLE albums (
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
    CREATE TABLE genres (
    name                text,
    genre_id            integer primary key,
    description         text
    )
`);

await db.query(`
    CREATE TABLE users (
    username    text,
    email       text,
    user_id     integer primary key,
    unique (email)
    )    
`);
        
await db.query(`
    CREATE TABLE playlists (
        playlist_id         bigint primary key,
        created             timestamp,
        user_id             bigint,
        name                text,
        CONSTRAINT fk_userid
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
    )
`);

await db.query(`
    CREATE TABLE tracks (
        track_id        integer primary key,
        title           text,
        album_id        integer,
        media_type_id   integer,
        genre_id        integer,
        milliseconds    integer,
        bytes           bigint,
        unit_price      numeric(10, 2),
        CONSTRAINT fk_album
        FOREIGN KEY (album_id)
        REFERENCES albums(album_id)
    ) 
`);

await db.query(`
    CREATE TABLE playlist_track (
        playlist_id         bigint,
        track_id            integer
    )
`);

await db.query(`
    CREATE TABLE user_perms (
        user_id     integer primary key,
        permissions text,
        CONSTRAINT fk_userid
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
    )    
`);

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

await upload(db, 'db/users.csv', `
copy users (username, email, user_id)
from stdin
with csv header encoding 'UTF-8'
`);
console.log(`Uploaded to table users`);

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

await upload(db, 'db/playlist_track.csv', `
copy playlist_track (playlist_id, track_id)
from stdin
with csv header encoding 'UTF-8'
`);
console.log(`Uploaded to table playlist_track`);

await db.query(`
    INSERT INTO user_perms(user_id, permissions)
    VALUES (7, 'admin')
    `)
console.log('inserted user perms to table');


// Dan et nyt timestamp som vi kan bruge som slut tidspunkt
const endTimestamp = (await db.query('select now() as timestamp')).rows[0]['timestamp'];

await db.end();

// Fjern start tidspunktet fra slut tidspunktet her får vi differencen, altså den tid der er gået
let duration = new Date(endTimestamp) - new Date(startTimestamp);
// \n er en escape character som der danner en newline som vi så i codelabby :) 
console.log(`\nDatabase successfully recreated on ${endTimestamp}`);
console.log(`Duration: ${duration/1000} s`);