// ==========================================
// 1. ARRAYS (Lister med sange/albums)
// ==========================================
let userSelectedGenres = [];

const rockSongs = [];
const popSongs = [];
const rapSongs = [];

async function loadPlaylists() {
    const rockSongsResponse = await fetch('/api/genre/Rock/playlist/10');
    const rapSongsResponse = await fetch('/api/genre/Rap/playlist/10');
    const popSongsResponse = await fetch('/api/genre/Pop/playlist/10');

    if (!rockSongsResponse.ok || !rapSongsResponse.ok || !popSongsResponse.ok){
        throw new Error(`One or more API requests failed! with status(s) Rock: ${rockSongsResponse.status}, Rap: ${rapSongsResponse.status}, Pop: ${popSongsResponse.status}`)
    }

    const rockSongsJson = await rockSongsResponse.json();
    const rapSongsJson = await rapSongsResponse.json();
    const popSongsJson = await popSongsResponse.json();

    rockSongsJson.rows.forEach(Element => {
        let songString = `${Element.title} - ${Element.stage_name}`;
        rockSongs.push(songString);
    });

    rapSongsJson.rows.forEach(Element => {
        let songString = `${Element.title} - ${Element.stage_name}`;
        rapSongs.push(songString);
    });

    popSongsJson.rows.forEach(Element => {
        let songString = `${Element.title} - ${Element.stage_name}`;
        popSongs.push(songString);
    });

    const rapplay123 = document.getElementById('rapListDisplay');

    rapSongs.forEach(Element => {
        let li = document.createElement('li');
        li.textContent = Element;
        rapplay123.appendChild(li);
        // console.log(Element);
    });

    const rockplay123 = document.getElementById('rockListDisplay');

    rockSongs.forEach(Element => {
        let li = document.createElement('li');
        li.textContent = Element;
        rockplay123.appendChild(li);
        // console.log(Element);
    });

    const popplay123 = document.getElementById('popListDisplay');

    popSongs.forEach(Element => {
        let li = document.createElement('li');
        li.textContent = Element;
        popplay123.appendChild(li);
        // console.log(Element);
    });

    
}




// ==========================================
// 2. VIS SANGENE MED DET SAMME NÅR SIDEN ÅBNER
// ==========================================
window.onload = async function() {
    await loadPlaylists();
    await updateCurrentSongDisplay();
    await cycle(); 
};


// ==========================================
// 3. GENRE-AFSTEMNING
// ==========================================
function toggleGenre(button, genreName) {
    let isChecked = button.classList.toggle('checked');

    if (isChecked) {
        userSelectedGenres.push(genreName);
    } else {
        let index = userSelectedGenres.indexOf(genreName);
        if (index > -1) {
            userSelectedGenres.splice(index, 1);
        }
    }
}


// ==========================================
// 4. TILFØJ SELV SANGE
// ==========================================
async function addSong() {
    // Hent brugerens input
    const songInput = document.getElementById("songInput");
    const listSelect = document.getElementById("listSelect");

    const songText = songInput.value.trim();
    const playlist = listSelect.value;

    // Kontrollér at der er skrevet en sang
    if (songText === "" || songText.length > 200) {
        alert("Skriv en sang på maks. 200 tegn!");
        return;
    }

    try {
        // Send sangforslaget til databasen via serveren
        const response = await fetch("/api/song-suggestions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ songText, playlist })
        });

        if (!response.ok) {
            throw new Error("Kunne ikke gemme sangforslaget");
        }

        alert("Sangforslaget er gemt!");
        songInput.value = "";

    } catch (error) {
        console.error(error);
        alert("Der opstod en fejl. Prøv igen.");
    }
}

// ==========================================
// 5. HJÆLPEFUNKTION: TEGN LISTERNE PÅ SKÆRMEN
// ==========================================
/*
function showSongsOnScreen(htmlElementId, songArray) {
    let listElement = document.getElementById(htmlElementId);
    listElement.innerHTML = "";

    for (let i = 0; i < songArray.length; i++) {
        listElement.innerHTML += "<li>" + songArray[i].title + songArray[i].stage_name + "</li>";
    }
}
*/

// ==========================================
// 6. SØGEMASKINE
// ==========================================

// HVORFOR ASYNC?: Fordi vi skal bruge 'await fetch(...)' til at hente data 
// fra vores backend-server og vente på svar fra PostgreSQL-databasen.
async function searchSongs() {
    let searchText = document.getElementById('searchInput').value.trim();
    let resultsList = document.getElementById('searchResultsDisplay');

    // Rydder listen, hvis søgefeltet er tomt
    if (searchText === "") {
        resultsList.innerHTML = "";
        return;
    }

    // HVORFOR encodeURIComponent?: Sikrer at specialtegn som '&', '/' eller mellemrum 
    // ikke ødelægger URL'en, når vi sender søgeordet til serveren.
    const response = await fetch(`/api/search?q=${encodeURIComponent(searchText)}`);
    
    if (!response.ok) {
        resultsList.innerHTML = "<li>Fejl ved søgning i databasen...</li>";
        return;
    }

    const dbSongs = await response.json();

    // Tømmer gamle søgeresultater før vi viser de nye
    resultsList.innerHTML = "";

    // Hvis hverken databasen eller egen liste har et match
    if (dbSongs.length === 0) {
        resultsList.innerHTML = "<li>Ingen sange fundet...</li>";
        return;
    }

    // Viser sange fundet i databasen
    dbSongs.forEach(song => {
        let li = document.createElement('li');
        li.textContent = `${song.title} - ${song.stage_name} (${song.genre})`;
        resultsList.appendChild(li);
    });
}

// ==========================================
// 7. CURRENTLY PLAYING DISPLAY
// ==========================================

let selectedLocation = "undefined";

async function updateCurrentSongDisplay() {

    let url = "/api/nextTrack";

    if (selectedLocation !== "undefined") {
        url += `?location=${selectedLocation}`;
    }

    const song = await fetch(url);

    const currentSongTitle =
        document.getElementById("currentSongTitle");

    if (!song.ok) {
        currentSongTitle.textContent = "Could not load song";
        return;
    }

    const songName = await song.json();

    currentSongTitle.textContent = songName;
}

// ==========================================
// 8. LOCATION BASED MUSIC
// ==========================================

document.getElementById("homeBtn").addEventListener("click", () => {
    selectedLocation = "home";
    updateCurrentSongDisplay();
});

document.getElementById("gymBtn").addEventListener("click", () => {
    selectedLocation = "gym";
    updateCurrentSongDisplay();
});

document.getElementById("transportBtn").addEventListener("click", () => {
    selectedLocation = "transport";
    updateCurrentSongDisplay();
});

document.getElementById("undefinedBtn").addEventListener("click", () => {
    selectedLocation = "undefined";
    updateCurrentSongDisplay();
});

// ==========================================
// 8. CYCLE SONGS
// ==========================================

// Hjælper funktion til at pause koden i et givent antal millisekunder
function sleep(time) {
    // Returnerer et promise, promises kan enten "resolve" eller "reject". 
    // Her bruger vi resolve, fordi vi ikke har nogen fejl at håndtere, vi vil bare vente.
    // Yderligere fordi at vi har et promise skal koden afvente vores svar når vi bruger await keyword'et 
  return new Promise((resolve) => setTimeout(resolve, time));
}

// Her kører vi vores cycles.
async function cycle() {
    while (true) {
        let songLength = Math.floor(Math.random() * 30001) + 10000; // Random song length between 30 and 60 seconds
        await sleep(songLength); // Wait for the song length
        await updateCurrentSongDisplay();
    }   
}