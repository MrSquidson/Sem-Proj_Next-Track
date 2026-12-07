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