# Trivia Universe

A phone-first trivia platform with four independent modules: DC Comics, Marvel, Anime, and Video Games. The app is built with HTML, CSS, and vanilla JavaScript and can be hosted on GitHub Pages.

## Features

- Category homepage with high scores and collection progress
- Shared game engine for scoring, streaks, collections, and results
- DC character reveals preserved from the original game
- Marvel, Anime, and Video Games modules with live data and local fallback banks
- Independent scores, statistics, and collections for each category
- Installable Progressive Web App with offline fallback
- Existing DC progress is migrated automatically

## Run locally

This project uses ES modules, so serve it over HTTP:

```bash
python3 -m http.server 8080
```

Then open [http://localhost:8080](http://localhost:8080).

## Deploy to GitHub Pages

1. Push the project to the `main` branch.
2. Open **Settings → Pages**.
3. Deploy from the `main` branch and `/ (root)` folder.

All asset paths are relative, so the app works from a project URL such as `https://username.github.io/repository-name/`.

## Data sources

- DC and Marvel character data: [Superhero API](https://akabab.github.io/superhero-api/api/all.json)
- Anime metadata: [Jikan API](https://api.jikan.moe/v4/top/anime)
- Video game questions: [Open Trivia Database](https://opentdb.com/api.php?amount=20&category=15&type=multiple)

No API keys are required. IGDB is not enabled in this release and would need a serverless proxy later.

Each new module includes a local fallback bank of more than 20 verified questions so a full round can still be played if an API is unavailable.

## Scoring

- Correct answer: 100 points
- 3 / 5 / 10 answer streak: 50 / 100 / 250 bonus points
- Incorrect answers reset the streak
