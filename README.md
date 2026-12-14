<h1 align="center">SWARA</h1>

<p align="center">Practice Japanese with Akira and Spanish with María, your AI conversation partners.</p>

<p align="center">
  <a href="https://swara-f6cp.onrender.com/"><strong>Try SWARA</strong></a> ·
  <a href="#meet-your-companions">Companions</a> ·
  <a href="#local-development">Run locally</a> ·
  <a href="docs/deployment.md">Deploy</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="https://swara-f6cp.onrender.com/"><picture>
    <source media="(max-width: 600px) and (prefers-reduced-motion: reduce)" srcset=".github/assets/tour-mobile-still.webp">
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/assets/tour-still.webp">
    <source media="(max-width: 600px)" srcset=".github/assets/tour-mobile.webp">
    <img src=".github/assets/tour.webp" width="100%" alt="Open SWARA. The illustrated tour moves from Akira by the river to María with a record, a pop-up storybook, a notebook and lanterns over the city.">
  </picture></a>
</p>

**Try the [interactive tour](https://swara-f6cp.onrender.com/) without signing in.** Scroll to María’s record player and select **Try a reply**. At the pop-up book, tap **光** to reveal its reading and meaning.

<p align="center"><img src=".github/assets/soundwave.svg" width="360" alt=""></p>

## Meet your companions

| [Japanese with Akira](https://swara-f6cp.onrender.com/companion/akira) | [Spanish with María](https://swara-f6cp.onrender.com/companion/maria) |
| :---: | :---: |
| ![Akira greets you by the river in Tokyo at sunset](.github/assets/akira.webp) | ![María greets you in a sunlit Mexico City courtyard](.github/assets/maria.webp) |
| **今日は何をしましたか？**<br>What did you do today? | **¿Qué música te gusta?**<br>What music do you like? |

Ask either question or pick a starter in the room. Type or use the microphone in a supported browser. Turn on voice to hear replies, and sign in to save your conversations.

<details>
<summary><strong>See both rooms on a phone</strong></summary>

<p align="center">
  <a href="https://swara-f6cp.onrender.com/companion/akira"><img src=".github/assets/akira-mobile.webp" width="40%" alt="Open Akira’s room. The phone view shows her Japanese greeting and pronunciation guide."></a>
  <a href="https://swara-f6cp.onrender.com/companion/maria"><img src=".github/assets/maria-mobile.webp" width="40%" alt="Open María’s room. The phone view shows her Spanish greeting and conversation starters."></a>
</p>

</details>

## From a story to a conversation

> 川の向こうに**光**が見える。<br>
> I can see a **light** across the river.

Save **光** (*hikari*, “light”) in your notebook. After the quiz, choose **Discuss with Akira**. SWARA opens a draft with the story title and, when available, the first vocabulary word. Edit it before sending or try a question of your own.

Try the same idea in Spanish with María. *Veo una luz al otro lado del río.* Here, **luz** means “light.”

| Reading Desk | Notebook | Weekly terrace |
| :--- | :--- | :--- |
| ![A riverside town rising from a book](Client/src/assets/first-light-book.webp) | ![An open journal beside a postcard](Client/src/assets/first-light-journal.webp) | ![A view across the city at dusk](Client/src/assets/first-light-terrace.webp) |
| Read at your level, reveal English translations and check your understanding with a quiz. | Save words from a passage, write your own examples and star favorites. Notes save as you type. | Light a lantern for each practice day. Check your streak and revisit completed readings on the dashboard. |

Switch languages across the workspace whenever you like. Akira’s room stays in Japanese and María’s in Spanish.

<p align="center"><img src=".github/assets/soundwave.svg" width="360" alt=""></p>

## Local development

Install [Bun](https://bun.com/docs/installation) (CI uses 1.3.14), [Node.js](https://nodejs.org/) 22 with npm, and MongoDB 7 or a compatible Atlas deployment.

```sh
git clone https://github.com/Shubham-Pote/SWARA.git
cd SWARA
```

**1. Start the API** from the repository root. Copy the environment file only on first setup.

```sh
cd backend
npm ci
node -e "const fs = require('node:fs'); fs.copyFileSync('.env.example', '.env', fs.constants.COPYFILE_EXCL)"
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Put the generated value in `JWT_SECRET` in `backend/.env`. Start MongoDB locally or set `MONGODB_URI` to your development database. Keep provider keys on the server. See the [API environment template](backend/.env.example) for all settings.

| To enable | Set in `backend/.env` |
| --- | --- |
| AI conversations and new readings | `GEMINI_API_KEY` |
| Spoken replies | `ELEVENLABS_API_KEY` and the relevant `ELEVENLABS_AKIRA_VOICE_ID` or `ELEVENLABS_MARIA_VOICE_ID` |

```sh
npm run dev
```

**2. Start the client** in a second terminal from the repository root.

```sh
cd Client
bun install --frozen-lockfile
bun run dev
```

Open <http://localhost:3000>. The Bun server proxies the app’s API requests to <http://127.0.0.1:5000> by default. The [Client environment template](Client/.env.example) shows how to override the proxy origin or port. You only need a Client `.env` to change a default.

Accounts, notes and progress use MongoDB. Browser dictation needs microphone access on HTTPS or localhost.

## Architecture

SWARA uses React and Bun for the workspace, Three.js for the animated companions, and Express with MongoDB for saved practice.

<details>
<summary><strong>How the pieces fit together</strong></summary>

- [`Client/`](Client) is the Bun and React application. It uses TypeScript, Tailwind CSS, Motion, GSAP, and Anime.js. Three.js and the Pixiv VRM library render the companions.
- [`backend/`](backend) is the Node.js and Express API backed by MongoDB and Mongoose. It serves authenticated practice data and streams conversation replies over HTTP using server-sent events. Gemini generates the replies and ElevenLabs supplies optional speech. Provider keys stay on the API server.
- [`Client/Characters/`](Client/Characters) contains the two VRM models served by the Bun server and copied into the static build.
- [`.agents/Specs/`](.agents/Specs) records design decisions and past verification. Browser captures referenced there are kept as local QA artifacts.

</details>

## Checks

[![CI](https://github.com/Shubham-Pote/SWARA/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Shubham-Pote/SWARA/actions/workflows/ci.yml)

| Directory | Commands |
| --- | --- |
| `Client/` | `bun run typecheck` · `bun test` · `bun run build` |
| `backend/` | `npm run typecheck` · `npm run build` · `npm test` |

The tests simulate external providers. MongoDB suites skip unless you set `SWARA_TEST_MONGO_URI`.

<details>
<summary><strong>Run the full backend suite with MongoDB</strong></summary>

Start a **disposable local MongoDB** instance and use its loopback URI in `backend/`. The tests create and remove temporary databases.

```sh
SWARA_TEST_MONGO_URI=mongodb://127.0.0.1:27017 npm test
```

```powershell
$env:SWARA_TEST_MONGO_URI = 'mongodb://127.0.0.1:27017'
npm test
```

</details>

## Project guides

- [Deployment](docs/deployment.md) covers static hosting, the Bun server, and the Express API.
- [Contributing](CONTRIBUTING.md) explains how to prepare and verify a change.
- [Security](SECURITY.md) describes private reporting and credential handling.

The repository currently has no top-level license file. Confirm redistribution terms with the maintainer before reusing code or artwork.

<p align="center"><a href="https://swara-f6cp.onrender.com/"><img src="Client/src/assets/terrace-night-sky.webp" alt="Return to SWARA under the evening sky" width="100%"></a></p>
