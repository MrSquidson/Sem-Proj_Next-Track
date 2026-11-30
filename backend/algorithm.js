// Historik over valgte sange i afspilningsrunden
export let playedSongs = [];

// Funktion til at vælge næste sang
export function nextTrack(playlist, playedSongs) {

    const filteredSongs = [];
    for (let songId of playlist) {
        if (playedSongs.includes(songId)) {
            console.log(`Excluded songId: ${songId}`)
            continue
        }
        filteredSongs.push(songId);
    }
    // Filtrerer allerede valgte sange fra

    /* Redundant Code (filteredSongs will always include songs.)
    // Stopper, hvis der ikke er flere sange tilbage
    if (filteredSongs.length === 0) {
        return null;
    }
    */

    // Genererer et tilfældigt indeks
    const maxIndexLength = Math.floor(Math.random() * filteredSongs.length);

    // Vælger en sang fra puljen
    const nextSong = filteredSongs[maxIndexLength];

    // Gemmer sangens ID i historikken
    playedSongs.push(nextSong.track_id);

    // Begrænser historikken til de sidste 10 sange fjerner sangen på index 0 
    if (playedSongs.length > 10) {
        playedSongs.shift();
    }


    console.log(`nextSong is: ${nextSong.track_id}`);
    console.log(`Following is played songs: ${playedSongs}`);
    // Returnerer den næste sang
    return nextSong.track_id;
}