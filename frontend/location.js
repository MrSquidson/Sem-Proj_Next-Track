async function loadLocationSongs(location) {

    const response = await fetch(`/api/location/${location}`);

    const list = document.getElementById("locationSongs");

    if (!response.ok) {
        list.textContent = "Could not load songs";
        return;
    }

    const songs = await response.json();

    list.innerHTML = "";

    songs.forEach(song => {
        let li = document.createElement("li");

        li.textContent = `${song.title} - ${song.stage_name}`;

        list.appendChild(li);
    });
}

document.getElementById("homeBtn").addEventListener("click", () => {
    loadLocationSongs("home");
});

document.getElementById("gymBtn").addEventListener("click", () => {
    loadLocationSongs("gym");
});

document.getElementById("transportBtn").addEventListener("click", () => {
    loadLocationSongs("transport");
});