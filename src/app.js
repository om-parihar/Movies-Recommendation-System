import { genrePalette, movies } from "./movies.js";

const stopWords = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "has",
  "he",
  "her",
  "his",
  "in",
  "into",
  "is",
  "it",
  "its",
  "of",
  "on",
  "or",
  "that",
  "the",
  "their",
  "them",
  "through",
  "to",
  "under",
  "while",
  "who",
  "with",
  "within",
  "young"
]);

const defaultState = {
  selectedMovieId: "inception",
  query: "",
  genres: new Set(),
  minYear: 1970,
  minRating: 0,
  topN: 8,
  weights: {
    genre: 4,
    keyword: 4,
    overview: 3,
    people: 2
  }
};

const state = structuredCloneState(defaultState);
let model = buildModel(movies, state.weights);

const els = {
  movieCountBadge: document.querySelector("#movieCountBadge"),
  searchInput: document.querySelector("#searchInput"),
  movieSelect: document.querySelector("#movieSelect"),
  genreChips: document.querySelector("#genreChips"),
  yearRange: document.querySelector("#yearRange"),
  ratingRange: document.querySelector("#ratingRange"),
  topNSelect: document.querySelector("#topNSelect"),
  genreWeight: document.querySelector("#genreWeight"),
  keywordWeight: document.querySelector("#keywordWeight"),
  overviewWeight: document.querySelector("#overviewWeight"),
  peopleWeight: document.querySelector("#peopleWeight"),
  genreWeightValue: document.querySelector("#genreWeightValue"),
  keywordWeightValue: document.querySelector("#keywordWeightValue"),
  overviewWeightValue: document.querySelector("#overviewWeightValue"),
  peopleWeightValue: document.querySelector("#peopleWeightValue"),
  resetButton: document.querySelector("#resetButton"),
  yearValue: document.querySelector("#yearValue"),
  ratingValue: document.querySelector("#ratingValue"),
  selectedPoster: document.querySelector("#selectedPoster"),
  selectedTitle: document.querySelector("#selectedTitle"),
  selectedOverview: document.querySelector("#selectedOverview"),
  selectedMeta: document.querySelector("#selectedMeta"),
  selectedGenres: document.querySelector("#selectedGenres"),
  precisionMetric: document.querySelector("#precisionMetric"),
  similarityMetric: document.querySelector("#similarityMetric"),
  vocabMetric: document.querySelector("#vocabMetric"),
  recommendationList: document.querySelector("#recommendationList"),
  movieGrid: document.querySelector("#movieGrid")
};

const moviesById = new Map(movies.map((movie) => [movie.id, movie]));

init();

function init() {
  els.movieCountBadge.textContent = `${movies.length} Movies`;
  renderMovieSelect();
  renderGenreChips();
  bindEvents();
  render();
}

function structuredCloneState(source) {
  return {
    ...source,
    genres: new Set(source.genres),
    weights: { ...source.weights }
  };
}

function bindEvents() {
  els.searchInput.addEventListener("input", (event) => {
    state.query = event.target.value.trim().toLowerCase();
    renderMovieGrid();
  });

  els.movieSelect.addEventListener("change", (event) => {
    state.selectedMovieId = event.target.value;
    render();
    focusSelectedCard();
  });

  els.yearRange.addEventListener("input", (event) => {
    state.minYear = Number(event.target.value);
    renderRecommendations();
  });

  els.ratingRange.addEventListener("input", (event) => {
    state.minRating = Number(event.target.value);
    renderRecommendations();
  });

  els.topNSelect.addEventListener("change", (event) => {
    state.topN = Number(event.target.value);
    renderRecommendations();
  });

  const weightControls = [
    ["genre", els.genreWeight],
    ["keyword", els.keywordWeight],
    ["overview", els.overviewWeight],
    ["people", els.peopleWeight]
  ];

  weightControls.forEach(([key, input]) => {
    input.addEventListener("input", (event) => {
      state.weights[key] = Number(event.target.value);
      model = buildModel(movies, state.weights);
      renderWeightLabels();
      renderRecommendations();
    });
  });

  els.resetButton.addEventListener("click", () => {
    const next = structuredCloneState(defaultState);
    state.selectedMovieId = next.selectedMovieId;
    state.query = next.query;
    state.genres = next.genres;
    state.minYear = next.minYear;
    state.minRating = next.minRating;
    state.topN = next.topN;
    state.weights = next.weights;
    model = buildModel(movies, state.weights);
    syncControls();
    render();
  });
}

function render() {
  syncControls();
  renderSelectedMovie();
  renderRecommendations();
  renderMovieGrid();
}

function syncControls() {
  els.searchInput.value = state.query;
  els.movieSelect.value = state.selectedMovieId;
  els.yearRange.value = state.minYear;
  els.ratingRange.value = state.minRating;
  els.topNSelect.value = String(state.topN);
  els.genreWeight.value = state.weights.genre;
  els.keywordWeight.value = state.weights.keyword;
  els.overviewWeight.value = state.weights.overview;
  els.peopleWeight.value = state.weights.people;
  renderWeightLabels();
  els.yearValue.textContent = state.minYear;
  els.ratingValue.textContent = state.minRating.toFixed(1);
  updateGenreChipState();
}

function renderMovieSelect() {
  els.movieSelect.innerHTML = movies
    .slice()
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((movie) => `<option value="${movie.id}">${escapeHtml(movie.title)} (${movie.year})</option>`)
    .join("");
}

function renderGenreChips() {
  const genres = [...new Set(movies.flatMap((movie) => movie.genres))].sort();
  els.genreChips.innerHTML = genres
    .map(
      (genre) =>
        `<button class="chip" type="button" data-genre="${escapeHtml(genre)}" aria-pressed="false">${escapeHtml(
          genre
        )}</button>`
    )
    .join("");

  els.genreChips.querySelectorAll(".chip").forEach((button) => {
    button.addEventListener("click", () => {
      const genre = button.dataset.genre;
      if (state.genres.has(genre)) {
        state.genres.delete(genre);
      } else {
        state.genres.add(genre);
      }
      updateGenreChipState();
      renderRecommendations();
      renderMovieGrid();
    });
  });
}

function updateGenreChipState() {
  els.genreChips.querySelectorAll(".chip").forEach((button) => {
    const active = state.genres.has(button.dataset.genre);
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function renderWeightLabels() {
  els.genreWeightValue.textContent = state.weights.genre;
  els.keywordWeightValue.textContent = state.weights.keyword;
  els.overviewWeightValue.textContent = state.weights.overview;
  els.peopleWeightValue.textContent = state.weights.people;
}

function renderSelectedMovie() {
  const movie = getSelectedMovie();
  paintPoster(els.selectedPoster, movie);
  els.selectedTitle.textContent = `${movie.title} (${movie.year})`;
  els.selectedOverview.textContent = movie.overview;
  els.selectedMeta.innerHTML = [
    `Rating ${movie.rating.toFixed(1)}`,
    `Popularity ${movie.popularity}`,
    movie.director
  ]
    .map((item) => `<span>${escapeHtml(item)}</span>`)
    .join("");
  els.selectedGenres.innerHTML = movie.genres.map((genre) => `<span>${escapeHtml(genre)}</span>`).join("");
}

function renderRecommendations() {
  els.yearValue.textContent = state.minYear;
  els.ratingValue.textContent = state.minRating.toFixed(1);

  const selectedMovie = getSelectedMovie();
  const recommendations = recommend(selectedMovie.id);
  updateMetrics(selectedMovie, recommendations);

  if (!recommendations.length) {
    els.recommendationList.innerHTML =
      '<div class="empty-state">No recommendations match the active filters.</div>';
    return;
  }

  els.recommendationList.innerHTML = recommendations
    .map(({ movie, score, reasons }, index) => {
      const percent = Math.round(score * 100);
      const tags = reasons.length ? reasons : sharedGenres(selectedMovie, movie);
      return `
        <article class="recommendation-card" style="--score:${Math.max(percent, 6)}">
          <div class="rank">${index + 1}</div>
          <div class="poster poster-small" data-poster-id="${movie.id}" aria-hidden="true"></div>
          <div class="recommendation-body">
            <div class="recommendation-title-row">
              <h3>${escapeHtml(movie.title)}</h3>
              <span>${movie.year}</span>
            </div>
            <p>${escapeHtml(movie.overview)}</p>
            <div class="reason-row">
              ${tags.map((reason) => `<span>${escapeHtml(formatReason(reason))}</span>`).join("")}
            </div>
          </div>
          <div class="score-box">
            <strong>${percent}%</strong>
            <span>similar</span>
            <div class="score-bar" aria-hidden="true"><i></i></div>
          </div>
        </article>
      `;
    })
    .join("");

  els.recommendationList.querySelectorAll("[data-poster-id]").forEach((poster) => {
    paintPoster(poster, moviesById.get(poster.dataset.posterId));
  });
}

function renderMovieGrid() {
  const filtered = movies
    .filter((movie) => matchesSearch(movie, state.query))
    .filter((movie) => !state.genres.size || movie.genres.some((genre) => state.genres.has(genre)))
    .sort((a, b) => b.popularity - a.popularity);

  els.movieGrid.innerHTML = filtered
    .map(
      (movie) => `
        <button class="movie-card ${movie.id === state.selectedMovieId ? "is-selected" : ""}" type="button" data-id="${
        movie.id
      }">
          <span class="poster movie-card-poster" data-card-poster="${movie.id}" aria-hidden="true"></span>
          <span class="movie-card-copy">
            <strong>${escapeHtml(movie.title)}</strong>
            <small>${movie.year} / ${escapeHtml(movie.genres.slice(0, 2).join(", "))}</small>
          </span>
        </button>
      `
    )
    .join("");

  els.movieGrid.querySelectorAll(".movie-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.selectedMovieId = card.dataset.id;
      render();
      focusSelectedCard();
    });
  });

  els.movieGrid.querySelectorAll("[data-card-poster]").forEach((poster) => {
    paintPoster(poster, moviesById.get(poster.dataset.cardPoster));
  });
}

function updateMetrics(selectedMovie, recommendations) {
  const relevant = recommendations.filter((item) => sharedGenres(selectedMovie, item.movie).length).length;
  const precision = recommendations.length ? Math.round((relevant / recommendations.length) * 100) : 0;
  const avgSimilarity = recommendations.length
    ? recommendations.reduce((sum, item) => sum + item.score, 0) / recommendations.length
    : 0;

  els.precisionMetric.textContent = `${precision}%`;
  els.similarityMetric.textContent = avgSimilarity.toFixed(2);
  els.vocabMetric.textContent = String(model.vocabSize);
}

function recommend(movieId) {
  const selectedIndex = model.indexById.get(movieId);
  const targetVector = model.vectors[selectedIndex];

  return movies
    .map((movie, index) => {
      if (movie.id === movieId) {
        return null;
      }
      if (movie.year < state.minYear || movie.rating < state.minRating) {
        return null;
      }
      if (state.genres.size && !movie.genres.some((genre) => state.genres.has(genre))) {
        return null;
      }

      const score = cosine(targetVector, model.vectors[index]);
      return {
        movie,
        score,
        reasons: explainSimilarity(selectedIndex, index)
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || b.movie.rating - a.movie.rating)
    .slice(0, state.topN);
}

function buildModel(movieList, weights) {
  const documents = movieList.map((movie) => buildDocument(movie, weights));
  const tokenizedDocs = documents.map(tokenize);
  const documentFrequency = new Map();

  tokenizedDocs.forEach((tokens) => {
    new Set(tokens).forEach((token) => {
      documentFrequency.set(token, (documentFrequency.get(token) || 0) + 1);
    });
  });

  const totalDocs = movieList.length;
  const idf = new Map();
  documentFrequency.forEach((count, token) => {
    idf.set(token, Math.log((1 + totalDocs) / (1 + count)) + 1);
  });

  const vectors = tokenizedDocs.map((tokens) => vectorize(tokens, idf));
  const indexById = new Map(movieList.map((movie, index) => [movie.id, index]));

  return {
    vectors,
    idf,
    indexById,
    vocabSize: idf.size
  };
}

function buildDocument(movie, weights) {
  const parts = [
    repeatText(movie.genres.join(" "), weights.genre),
    repeatText(movie.keywords.join(" "), weights.keyword),
    repeatText(movie.overview, weights.overview),
    repeatText([movie.director, ...movie.cast].join(" "), weights.people),
    repeatText(movie.title, 2)
  ];
  return parts.join(" ");
}

function repeatText(text, weight) {
  return Array.from({ length: Number(weight) }, () => text).join(" ");
}

function tokenize(text) {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/-/g, " ")
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 1 && !stopWords.has(word));

  const bigrams = [];
  for (let index = 0; index < words.length - 1; index += 1) {
    bigrams.push(`${words[index]}_${words[index + 1]}`);
  }
  return [...words, ...bigrams];
}

function vectorize(tokens, idf) {
  const counts = new Map();
  tokens.forEach((token) => counts.set(token, (counts.get(token) || 0) + 1));

  const vector = new Map();
  counts.forEach((count, token) => {
    const tf = count / tokens.length;
    vector.set(token, tf * (idf.get(token) || 0));
  });

  const magnitude = Math.sqrt([...vector.values()].reduce((sum, value) => sum + value * value, 0)) || 1;
  vector.forEach((value, token) => vector.set(token, value / magnitude));
  return vector;
}

function cosine(vectorA, vectorB) {
  let score = 0;
  const [small, large] = vectorA.size < vectorB.size ? [vectorA, vectorB] : [vectorB, vectorA];
  small.forEach((value, token) => {
    score += value * (large.get(token) || 0);
  });
  return score;
}

function explainSimilarity(indexA, indexB) {
  const vectorA = model.vectors[indexA];
  const vectorB = model.vectors[indexB];
  const contributions = [];

  vectorA.forEach((value, token) => {
    const other = vectorB.get(token);
    if (other) {
      contributions.push([token, value * other]);
    }
  });

  return contributions
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([token]) => token);
}

function paintPoster(element, movie) {
  if (!movie || !element) {
    return;
  }

  const [primary, secondary] = genrePalette[movie.genres[0]] || ["#c44536", "#2a9d8f"];
  const tertiary = genrePalette[movie.genres[1]]?.[0] || "#f2c14e";
  element.style.setProperty("--poster-primary", primary);
  element.style.setProperty("--poster-secondary", secondary);
  element.style.setProperty("--poster-tertiary", tertiary);
  element.innerHTML = `
    <span class="poster-year">${movie.year}</span>
    <strong>${escapeHtml(initials(movie.title))}</strong>
    <small>${escapeHtml(movie.genres[0])}</small>
  `;
}

function initials(title) {
  return title
    .replace(/[:.-]/g, " ")
    .split(/\s+/)
    .filter((word) => !["the", "a", "and", "of"].includes(word.toLowerCase()))
    .slice(0, 3)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function matchesSearch(movie, query) {
  if (!query) {
    return true;
  }

  const haystack = [movie.title, movie.year, movie.director, movie.genres.join(" "), movie.keywords.join(" ")]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function sharedGenres(movieA, movieB) {
  return movieB.genres.filter((genre) => movieA.genres.includes(genre));
}

function formatReason(reason) {
  return reason.replace(/_/g, " ");
}

function getSelectedMovie() {
  return moviesById.get(state.selectedMovieId) || movies[0];
}

function focusSelectedCard() {
  requestAnimationFrame(() => {
    const selectedCard = els.movieGrid.querySelector(".movie-card.is-selected");
    selectedCard?.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
