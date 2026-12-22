# DC Trivia Challenge

A responsive, comic-book-inspired trivia game built with HTML, CSS, and vanilla JavaScript. Questions are generated from live Superhero API data, and every correct answer unlocks a collectible character card.

## Features

- Difficulty levels: Easy, Medium, and Hard
- Round lengths: 5, 10, or 20 questions
- Dynamic multiple-choice questions generated from DC character data
- Character card reveal with artwork, classification, and animated power stats
- Streak bonuses, personal high score, and end-of-round summary
- Persistent character collection with search, filters, and profile views
- Local storage for scores, settings, and unlocks
- Mobile-first layout for phones and desktop

## Run locally

This project uses ES modules, so it should be served over HTTP rather than opened as a `file://` page.

```bash
python3 -m http.server 8080
```

Then open [http://localhost:8080](http://localhost:8080).

Any static server works, including:

```bash
npx serve .
```

## Deploy to GitHub Pages

1. Create a GitHub repository and push this project to the `main` branch.
2. In the repository, open **Settings → Pages**.
3. Set **Source** to **Deploy from a branch**.
4. Choose the `main` branch and the `/ (root)` folder.
5. Save, then wait for GitHub Pages to publish the site.

The app uses relative file paths (`css/styles.css`, `js/app.js`, `assets/favicon.svg`), so it works from a project Pages URL such as `https://username.github.io/repository-name/`.

## Data source

Character data comes from the open-source Superhero API:

- Dataset: [https://akabab.github.io/superhero-api/api/all.json](https://akabab.github.io/superhero-api/api/all.json)
- Docs: [https://akabab.github.io/superhero-api/api/](https://akabab.github.io/superhero-api/api/)

No API key is required. The app fetches the dataset once, caches it in `localStorage`, and reuses that cache on later visits.

The roster starts with characters whose `biography.publisher` is `DC Comics`. After inspecting the live API, a small number of well-known DC characters with corrupted publisher fields (including Superman, The Flash / Barry Allen, Nightwing, and Batgirl) are also included. A few non-DC records incorrectly tagged as DC Comics are excluded.

## Project structure

```text
index.html
css/styles.css
js/app.js
js/api.js
js/questions.js
js/game.js
js/collection.js
js/storage.js
assets/
README.md
```

## Scoring

- Correct answer: 100 points
- Incorrect answer: 0 points
- 3 correct answers in a row: 50 bonus points
- 5 correct answers in a row: 100 bonus points
- 10 correct answers in a row: 250 bonus points
- An incorrect answer resets the streak
