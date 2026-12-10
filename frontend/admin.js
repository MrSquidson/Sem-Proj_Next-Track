const executeButton = document.getElementById('execute');

executeButton.addEventListener('click', executeOperation);

async function executeOperation() {
    const songName = document.getElementById('songName').value;
    const artist = document.getElementById('artist').value;
    const operation = document.getElementById('operation').value;

    const response = await fetch('/api/songs', {
        method: operation,
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            songName: songName,
            artist: artist
        })
    });

    const message = await response.json();

    document.getElementById('message').textContent = message;
}

async function fetchSongSuggestions() {
    const suggestionsList = document.getElementById('suggestContent');
    const response = await fetch('/api/song-suggestions');
    
    if (!response.ok) {
        console.error('Failed to fetch song suggestions');
        suggestionsList.innerHTML = '';
        suggestionsList.appendChild(document.createElement('li')).textContent = 'Kunne ikke hente sangforslag, Prøv igen senere.';
        return;
    }
    const suggestions = await response.json();
    
    suggestionsList.innerHTML = '';

    console.log(suggestions);

    if (suggestions.length === 0) {
        suggestionsList.appendChild(document.createElement('li')).textContent = 'Ingen sangforslag endnu.';
        return;
    }

    suggestions.forEach(suggestion => {
        const listItem = document.createElement('li');
        listItem.textContent = `${suggestion.song_text}`;
        suggestionsList.appendChild(listItem);
    });
}

fetchSongSuggestions();