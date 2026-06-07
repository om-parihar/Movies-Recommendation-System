# Movie Recommendation System

A deploy-ready content-based movie recommendation app inspired by the first project on the resume. It runs entirely in the browser, so it can be hosted on Vercel as a static project without API keys or a backend.

Live Link- https://movies-recommendation-system-green.vercel.app/

## Features

- TF-IDF vectorization over movie genres, keywords, overview, title, cast, and director
- Cosine similarity ranking for real-time movie recommendations
- Adjustable feature weights for model experimentation
- Search, genre, year, rating, and result-count controls
- Recommendation explanations with shared high-value terms
- Responsive UI for desktop and mobile

## Local Run

From this folder:

```bash
python -m http.server 3000
```

Open:

```text
http://localhost:3000
```

The app is static and uses `vercel.json` to route all app paths back to `index.html`.

## Dataset Note

The bundled dataset is a compact, curated movie catalog so the project works immediately after deployment. To use the full MovieLens 100K dataset, replace the movie objects in `src/movies.js` with parsed MovieLens titles, genres, and tags while keeping the same object shape.
