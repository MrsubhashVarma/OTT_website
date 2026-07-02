// ==========================================
// 1. TMDB POSTER AUTOMATION
// ==========================================
const TMDB_API_KEY = '5e7116118caddaf453b962d76aa2a259'; 

async function getRealPoster(movie) {
    try {
        const query = movie.searchTitle ? movie.searchTitle : movie.title;
        const endpoint = movie.type === 'series' ? 'tv' : 'movie';
        
        let apiUrl = `https://api.themoviedb.org/3/search/${endpoint}?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}`;
        
        if (movie.year) {
            apiUrl += movie.type === 'series' ? `&first_air_date_year=${movie.year}` : `&primary_release_year=${movie.year}`;
        }

        const response = await fetch(apiUrl);
        const data = await response.json();
        
        if (data.results && data.results.length > 0 && data.results[0].poster_path) {
            return `https://image.tmdb.org/t/p/w500${data.results[0].poster_path}`;
        }
    } catch (error) {
        console.error("Couldn't find poster for:", movie.title);
    }
    return "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=400&q=80"; 
}

// ==========================================
// 2. DYNAMIC ROW GENERATION & CLICK TRIGGERS
// ==========================================
const availableGenres = ["Action", "Drama", "Thriller", "Comedy", "Crime", "Classic", "Sci-Fi"];

function createCategoryRow(title, moviesArray) {
    if (moviesArray.length === 0) return; 

    const mainContent = document.getElementById('main-content');
    if (!mainContent) return;
    
    const rowSection = document.createElement('section');
    rowSection.classList.add('category-row');
    
    const rowTitle = document.createElement('h2');
    rowTitle.textContent = title;
    
    const rowWrapper = document.createElement('div');
    rowWrapper.classList.add('row-wrapper');

    const leftBtn = document.createElement('button');
    leftBtn.classList.add('scroll-btn', 'left');
    leftBtn.innerHTML = '&#10094;';

    const cardContainer = document.createElement('div');
    cardContainer.classList.add('card-container');
    
    moviesArray.forEach(async (movie) => {
        const card = document.createElement('div');
        card.classList.add('movie-card');
        
        // Trigger Detail View on click
        card.addEventListener('click', () => showMovieDetails(movie));

       let finalPoster = movie.posterUrl ? movie.posterUrl : await getRealPoster(movie);
        
        card.innerHTML = `
            <img src="${finalPoster}" alt="${movie.title}">
            <div class="card-info">
                <h3>${movie.title}</h3>
                <p>${movie.genre.join(' • ')}</p>
            </div>
        `;
        cardContainer.appendChild(card);
    });
    
    const rightBtn = document.createElement('button');
    rightBtn.classList.add('scroll-btn', 'right');
    rightBtn.innerHTML = '&#10095;';

    leftBtn.addEventListener('click', () => {
        const scrollAmount = window.innerWidth * 0.6;
        cardContainer.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
    });

    rightBtn.addEventListener('click', () => {
        const scrollAmount = window.innerWidth * 0.6;
        cardContainer.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    });

    rowWrapper.appendChild(leftBtn);
    rowWrapper.appendChild(cardContainer);
    rowWrapper.appendChild(rightBtn);
    
    rowSection.appendChild(rowTitle);
    rowSection.appendChild(rowWrapper);
    mainContent.appendChild(rowSection);
}

// ==========================================
// 3. MOVIE DETAIL VIEW (The "Opening Play")
// ==========================================
async function showMovieDetails(movie) {
    const mainContent = document.getElementById('main-content');
    const heroContainer = document.getElementById('hero-container');
    
    mainContent.style.display = 'none';
    
    const query = movie.searchTitle ? movie.searchTitle : movie.title;
    const endpoint = movie.type === 'series' ? 'tv' : 'movie';
    const apiUrl = `https://api.themoviedb.org/3/search/${endpoint}?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}`;
    
    const response = await fetch(apiUrl);
    const data = await response.json();
    const tmdbItem = data.results[0];

    const backdropUrl = tmdbItem && tmdbItem.backdrop_path ? `https://image.tmdb.org/t/p/original${tmdbItem.backdrop_path}` : "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1920&q=80";
    
    heroContainer.innerHTML = `
        <div class="hero" style="background-image: url('${backdropUrl}');">
            <div class="hero-overlay"></div>
            <div class="hero-content">
                <h1 class="hero-title">${movie.title}</h1>
                <div class="hero-genres">${movie.genre.join(' • ')}</div>
                <p class="hero-description">${tmdbItem ? tmdbItem.overview : "No description available."}</p>
                <div class="hero-buttons">
                    <button class="btn play-btn">▶ Play</button>
                    <button class="btn info-btn" onclick="closeDetails()">← Back</button>
                </div>
            </div>
        </div>
    `;

    heroContainer.style.display = 'block';
}

function closeDetails() {
    const mainContent = document.getElementById('main-content');
    const heroContainer = document.getElementById('hero-container');
    mainContent.style.display = 'block';
    heroContainer.style.display = 'none';
}

// ==========================================
// 4. SEARCH & SIDEBAR
// ==========================================
function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    const mainContent = document.getElementById('main-content');
    if (!searchInput || !mainContent) return;

    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase().trim();
        mainContent.innerHTML = '';
        
        // Hide Hero if searching
        const heroContainer = document.getElementById('hero-container');
        if (heroContainer) heroContainer.style.display = 'none';

        if (searchTerm === '') {
            renderDefaultRows();
            mainContent.style.display = 'block';
            return;
        }

        const isShowsPage = document.body.dataset.page === 'shows';
        const isMoviesPage = document.body.dataset.page === 'movies';
        let activeData = contentData;
        if (isShowsPage) activeData = contentData.filter(item => item.type === 'series');
        if (isMoviesPage) activeData = contentData.filter(item => item.type === 'movie');

        const searchResults = activeData.filter(movie => movie.title.toLowerCase().includes(searchTerm));

        if (searchResults.length > 0) {
            createCategoryRow(`Search Results for "${searchTerm}"`, searchResults);
        } else {
            mainContent.innerHTML = `<div style="text-align:center; margin-top:100px;"><h2>No results found</h2></div>`;
        }
    });
}

function setupSidebar() {
    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.querySelector('.hamburger-btn');
    if (!toggleBtn || !sidebar) return; 

    toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation(); 
        sidebar.classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
        if (!sidebar.contains(e.target) && !toggleBtn.contains(e.target) && sidebar.classList.contains('open')) {
            sidebar.classList.remove('open');
        }
    });
}

// ==========================================
// 5. RENDERING & INITIALIZATION
// ==========================================
function renderDefaultRows() {
    const mainContent = document.getElementById('main-content');
    if (!mainContent) return;
    mainContent.innerHTML = ''; 

    const isShowsPage = document.body.dataset.page === 'shows';
    const isMoviesPage = document.body.dataset.page === 'movies';

    let activeData = contentData;
    if (isShowsPage) activeData = contentData.filter(item => item.type === 'series');
    else if (isMoviesPage) activeData = contentData.filter(item => item.type === 'movie');

    let trendingContent = activeData.filter(item => item.trending === true);
    if (trendingContent.length < 5) trendingContent = activeData.slice(0, 10);

    const actionContent = activeData.filter(item => item.genre.includes("Action"));
    const dramaContent = activeData.filter(item => item.genre.includes("Drama"));
    const thrillerContent = activeData.filter(item => item.genre.includes("Thriller"));
    const comedyContent = activeData.filter(item => item.genre.includes("Comedy"));
    
    createCategoryRow("Trending", trendingContent);
    
    if (isShowsPage) {
        createCategoryRow("Binge-Worthy Dramas", dramaContent);
        createCategoryRow("Sci-Fi & Thrillers", thrillerContent);
        createCategoryRow("Sitcoms & Comedy", comedyContent);
    } else if (isMoviesPage) {
        createCategoryRow("Action Blockbusters", actionContent);
        createCategoryRow("Intense Dramas", dramaContent);
        createCategoryRow("Nail-Biting Thrillers", thrillerContent);
        createCategoryRow("Laugh Out Loud Comedies", comedyContent);
    } else {
        const popularShows = contentData.filter(item => item.type === 'series').slice(0, 15);
        createCategoryRow("Popular TV Shows", popularShows); 
        createCategoryRow("Top Action & Adventure", actionContent);
        createCategoryRow("Critically Acclaimed Dramas", dramaContent);
        createCategoryRow("Laugh Out Loud Comedies", comedyContent);
    }
}

function init() {
    setupSidebar(); 
    contentData.forEach(movie => {
        if (!movie.genre || movie.genre.length === 0) {
            const randomGenre1 = availableGenres[Math.floor(Math.random() * availableGenres.length)];
            let randomGenre2 = availableGenres[Math.floor(Math.random() * availableGenres.length)];
            while (randomGenre1 === randomGenre2) randomGenre2 = availableGenres[Math.floor(Math.random() * availableGenres.length)];
            movie.genre = [randomGenre1, randomGenre2];
        }
        movie.trending = Math.random() < 0.15;
    });

    renderDefaultRows();
    setupSearch(); 
}

document.addEventListener('DOMContentLoaded', init);