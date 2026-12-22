# Trivia Universe

A phone-first trivia platform with four independent modules: DC Comics, Marvel, Anime, and Video Games. The app is built with HTML, CSS, and vanilla JavaScript and can be hosted on GitHub Pages.

## Features

- Category homepage with high scores and collection progress
- Shared game engine for scoring, streaks, collections, and results
- DC character reveals preserved from the original game
- Marvel, Anime, and Video Games modules with curated question banks and collectible artwork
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
- Anime character artwork: [AniList](https://anilist.co)
- Video game artwork: Wikimedia Commons and Wikipedia, with local collectible images

No API keys are required. Each module uses a curated local question bank with Easy, Medium, and Hard difficulties.

## Scoring

- Correct answer: 100 points
- 3 / 5 / 10 answer streak: 50 / 100 / 250 bonus points
- Incorrect answers reset the streak
