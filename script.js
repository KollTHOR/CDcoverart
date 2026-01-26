let currentArtUrl = "";
let allSearchResults = []; // Store all 200 results here
let renderedCount = 0;     // Track how many we've shown
const BATCH_SIZE = 20;     // How many to load per scroll

// JSONP Helper
function jsonp(url) {
    return new Promise((resolve, reject) => {
        const callbackName = 'jsonp_cb_' + Math.round(100000 * Math.random());
        window[callbackName] = (data) => {
            delete window[callbackName];
            document.body.removeChild(script);
            resolve(data);
        };
        const script = document.createElement('script');
        const separator = url.indexOf('?') >= 0 ? '&' : '?';
        script.src = url + separator + 'callback=' + callbackName;
        script.onerror = () => {
            delete window[callbackName];
            document.body.removeChild(script);
            reject(new Error('JSONP Request Failed'));
        };
        document.body.appendChild(script);
    });
}

// Auto-scaler
function scaleToFit() {
    const sheet = document.getElementById('sheet');
    const wrapper = document.getElementById('preview-wrapper');
    const A4_WIDTH_PX = 1123; 
    const screenWidth = wrapper.clientWidth - 40; 
    let scale = screenWidth / A4_WIDTH_PX;
    if(scale > 1) scale = 1; 
    sheet.style.transform = `scale(${scale})`;
    const A4_HEIGHT_PX = 794; 
    wrapper.style.height = (A4_HEIGHT_PX * scale) + 'px';
}
window.addEventListener('load', scaleToFit);
window.addEventListener('resize', scaleToFit);

// --- SEARCH LOGIC ---

// 1. Setup Scroll Listener on the Dropdown
document.addEventListener('DOMContentLoaded', () => {
    const resultsDiv = document.getElementById('search-results');
    resultsDiv.addEventListener('scroll', () => {
        // If scrolled to bottom (within 50px buffer)
        if (resultsDiv.scrollTop + resultsDiv.clientHeight >= resultsDiv.scrollHeight - 50) {
            renderNextBatch();
        }
    });
});

// 2. Click Outside to Close
document.addEventListener('click', (e) => {
    const container = document.querySelector('.search-container');
    const results = document.getElementById('search-results');
    if (!container.contains(e.target)) {
        results.classList.add('hidden');
    }
});

async function searchAlbum() {
    const query = document.getElementById('query').value;
    const status = document.getElementById('status-text');
    const resultsDiv = document.getElementById('search-results');
    
    if(!query) return;
    status.innerText = "SEARCHING...";

    // Reset State
    allSearchResults = [];
    renderedCount = 0;
    resultsDiv.scrollTop = 0;

    try {
        // Fetch MAX (200) results
        const data = await jsonp(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=album&limit=200`);
        
        if(data.resultCount === 0) { 
            alert("No albums found."); 
            status.innerText = "NOT FOUND"; 
            resultsDiv.classList.add('hidden');
            return; 
        }

        // Store data globally and render first batch
        allSearchResults = data.results;
        resultsDiv.innerHTML = ''; // Clear old
        renderNextBatch();         // Render first 20
        
        resultsDiv.classList.remove('hidden');
        status.innerText = `FOUND ${data.resultCount} ALBUMS`;

    } catch(e) { 
        console.error(e); 
        status.innerText = "ERROR"; 
        alert("Error fetching data.");
    }
}

function renderNextBatch() {
    // If we've already rendered everything, stop.
    if (renderedCount >= allSearchResults.length) return;

    const resultsDiv = document.getElementById('search-results');
    const fragment = document.createDocumentFragment(); // Efficient DOM insertion
    
    // Get next slice of albums
    const nextBatch = allSearchResults.slice(renderedCount, renderedCount + BATCH_SIZE);

    nextBatch.forEach(album => {
        const div = document.createElement('div');
        div.className = 'result-item';
        div.onclick = () => selectAlbum(album);

        const art = album.artworkUrl100 || ''; 
        const year = album.releaseDate ? new Date(album.releaseDate).getFullYear() : '';
        
        div.innerHTML = `
            <img class="result-thumb" src="${art}">
            <div class="result-info">
                <span class="result-title">${album.collectionName}</span>
                <span class="result-artist">${album.artistName} (${year})</span>
            </div>
        `;
        fragment.appendChild(div);
    });

    resultsDiv.appendChild(fragment);
    renderedCount += nextBatch.length;
}

// --- SELECTION LOGIC ---

async function selectAlbum(album) {
    document.getElementById('search-results').classList.add('hidden');
    const status = document.getElementById('status-text');
    status.innerText = "LOADING DATA...";

    try {
        currentArtUrl = album.artworkUrl100.replace('100x100bb', '1000x1000bb'); 

        // Update Images
        document.getElementById('bg-img').src = currentArtUrl;
        document.getElementById('front-art').src = currentArtUrl;
        document.getElementById('front-art').style.display = 'block';
        document.getElementById('placeholder').style.display = 'none';
        
        document.getElementById('spine-bg-1').style.backgroundImage = `url(${currentArtUrl})`;
        document.getElementById('spine-bg-2').style.backgroundImage = `url(${currentArtUrl})`;

        // Update Text
        document.getElementById('album-title').innerText = album.collectionName;
        document.getElementById('artist-name').innerText = album.artistName;
        document.getElementById('year').innerText = new Date(album.releaseDate).getFullYear();
        document.getElementById('label').innerText = album.copyright || "Official Release";
        
        const sText = `${album.artistName}  —  ${album.collectionName}`;
        document.getElementById('spine-1').innerText = sText;
        document.getElementById('spine-2').innerText = sText;

        // Fetch Songs
        const tData = await jsonp(`https://itunes.apple.com/lookup?id=${album.collectionId}&entity=song`);
        const songs = tData.results.filter(x => x.wrapperType === 'track');

        const list = document.getElementById('tracklist');
        list.innerHTML = '';
        const twoCol = songs.length > 12;

        songs.forEach(song => {
            const div = document.createElement('div');
            div.className = twoCol ? 'track two-col' : 'track';
            const ms = song.trackTimeMillis;
            const min = Math.floor(ms/60000);
            const sec = ((ms%60000)/1000).toFixed(0);
            div.innerHTML = `<span class="t-id">${song.trackNumber}</span><span class="t-title">${song.trackName}</span><span class="t-time">${min}:${sec.padStart(2, '0')}</span>`;
            list.appendChild(div);
        });
        status.innerText = "LOADED";
        status.style.color = "green";

    } catch(e) { 
        console.error(e); 
        status.innerText = "ERROR"; 
        alert("Error loading details.");
    }
}

// --- DESIGN LOGIC ---

function changeFont() {
    const val = document.getElementById('fontSelect').value;
    const strip = document.getElementById('project-strip');
    
    if(val === 'modern') {
        strip.style.setProperty('--font-head', "'Oswald', sans-serif");
        strip.style.setProperty('--font-body', "'Roboto Condensed', sans-serif");
    } else if (val === 'serif') {
        strip.style.setProperty('--font-head', "'Playfair Display', serif");
        strip.style.setProperty('--font-body', "'Playfair Display', serif");
    } else if (val === 'mono') {
        strip.style.setProperty('--font-head', "'Courier Prime', monospace");
        strip.style.setProperty('--font-body', "'Courier Prime', monospace");
    } else if (val === 'marker') {
        strip.style.setProperty('--font-head', "'Permanent Marker', cursive");
        strip.style.setProperty('--font-body', "'Roboto Condensed', sans-serif");
    }
}

function toggleBg(mode) {
    if(mode === 'blur') {
        document.getElementById('bg-layer').style.display = 'block';
        document.getElementById('solid-layer').style.display = 'none';
        document.getElementById('tray-section').style.color = 'white';
        document.getElementById('back-content').style.textShadow = '0 1px 10px rgba(0,0,0,0.5)';
        const wBorder = 'rgba(255,255,255,0.2)';
        document.querySelectorAll('.spine').forEach(s => { s.style.borderColor = wBorder; });
        document.querySelectorAll('.track').forEach(t => t.style.borderBottomColor = 'rgba(255,255,255,0.1)');
    } else {
        document.getElementById('bg-layer').style.display = 'none';
        document.getElementById('solid-layer').style.display = 'block';
        updateColor(document.getElementById('picker').value);
    }
}

function toggleSpine(mode) {
    const artBgs = document.querySelectorAll('.spine-bg');
    const solidBgs = document.querySelectorAll('.spine-solid');
    if(mode === 'art') {
        artBgs.forEach(el => el.style.display = 'block');
        solidBgs.forEach(el => el.style.display = 'none');
    } else {
        artBgs.forEach(el => el.style.display = 'none');
        solidBgs.forEach(el => el.style.display = 'block');
    }
}

function updateColor(hex) {
    if(!document.getElementById('modeColor').checked) {
        document.getElementById('modeColor').checked = true;
        toggleBg('color');
    }
    document.getElementById('solid-layer').style.backgroundColor = hex;
    document.querySelectorAll('.spine-solid').forEach(el => {
        el.style.backgroundColor = hex;
        el.style.filter = "brightness(0.85)"; 
    });
    
    // Contrast check
    const r = parseInt(hex.substr(1,2),16);
    const g = parseInt(hex.substr(3,2),16);
    const b = parseInt(hex.substr(5,2),16);
    const yiq = ((r*299)+(g*587)+(b*114))/1000;
    const color = (yiq >= 128) ? 'black' : 'white';
    
    document.getElementById('tray-section').style.color = color;
    document.getElementById('back-content').style.textShadow = 'none';
    const border = color === 'black' ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.2)';
    document.querySelectorAll('.spine').forEach(s => s.style.borderColor = border);
    document.querySelectorAll('.track').forEach(t => t.style.borderBottomColor = border);
}