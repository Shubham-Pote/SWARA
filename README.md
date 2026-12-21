<h1 align="center">SWARA</h1>

<p align="center">Practice Japanese with Akira and Spanish with María, your AI conversation partners.</p>

<p align="center">
  <a href="https://swara-f6cp.onrender.com/"><picture>
    <source media="(max-width: 600px) and (prefers-reduced-motion: reduce)" srcset=".github/assets/tour-mobile-still.webp">
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/assets/tour-still.webp">
    <source media="(max-width: 600px)" srcset=".github/assets/tour-mobile.webp">
    <img src=".github/assets/tour.webp" width="100%" alt="Open SWARA. The illustrated tour moves from Akira by the river to María with a record, a pop-up storybook, a notebook and lanterns over the city.">
  </picture></a>
</p>

**Try the [interactive tour](https://swara-f6cp.onrender.com/) without signing in.** Scroll to María’s record player and select **Try a reply**. At the pop-up book, tap **光** to reveal its reading and meaning.

<p align="center">
  <a href="https://swara-f6cp.onrender.com/"><img src=".github/assets/button-try.webp" width="156" alt="Try SWARA"></a>
  <a href="#local-development"><img src=".github/assets/button-local.webp" width="156" alt="Run locally"></a>
  <a href="CONTRIBUTING.md"><img src=".github/assets/button-contribute.webp" width="156" alt="Contribute"></a>
</p>

<p align="center"><a href="#meet-your-companions">Companions</a> · <a href="#from-a-story-to-a-conversation">Learning journey</a> · <a href="docs/deployment.md">Deploy</a></p>

<p align="center"><img src=".github/assets/divider-sakura.webp" width="400" alt=""></p>

## Meet your companions

<p align="center">
  <a href="https://swara-f6cp.onrender.com/companion/akira"><img src=".github/assets/companion-akira.webp" width="360" alt="Practice Japanese with Akira by the river in Tokyo. How was your day?"></a>
  <a href="https://swara-f6cp.onrender.com/companion/maria"><img src=".github/assets/companion-maria.webp" width="360" alt="Practice Spanish with María in a Mexico City courtyard. What’s on your playlist?"></a>
</p>

<p align="center">
  <a href="https://swara-f6cp.onrender.com/companion/akira"><img src=".github/assets/button-akira.webp" width="156" alt="Talk to Akira"></a>
  <a href="https://swara-f6cp.onrender.com/companion/maria"><img src=".github/assets/button-maria.webp" width="156" alt="Talk to María"></a>
</p>

Ask Akira **今日は何をしましたか？** (What did you do today?) or María **¿Qué música te gusta?** (What music do you like?)

Type a message or use the microphone in a supported browser. Turn on voice to hear replies and sign in to save your conversations.

<details>
<summary><strong>See the rooms on desktop and mobile</strong></summary>

<p align="center">
  <a href="https://swara-f6cp.onrender.com/companion/akira"><img src=".github/assets/akira.webp" width="48%" alt="Akira’s riverside room in Tokyo on desktop"></a>
  <a href="https://swara-f6cp.onrender.com/companion/maria"><img src=".github/assets/maria.webp" width="48%" alt="María’s courtyard in Mexico City on desktop"></a>
</p>
<p align="center">
  <a href="https://swara-f6cp.onrender.com/companion/akira"><img src=".github/assets/akira-mobile.webp" width="39%" alt="Akira’s riverside room in Tokyo on mobile"></a>
  <a href="https://swara-f6cp.onrender.com/companion/maria"><img src=".github/assets/maria-mobile.webp" width="39%" alt="María’s courtyard in Mexico City on mobile"></a>
</p>

</details>

<p align="center"><img src=".github/assets/divider-book.webp" width="400" alt=""></p>

## From a story to a conversation

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset=".github/assets/learning-journey-mobile.webp">
    <img src=".github/assets/learning-journey.webp" width="100%" alt="Reading Desk — Read a story at your level and tap a highlighted word for its meaning. Notebook — Save the word and use it in your own sentence. Weekly Terrace — Light a lantern each day you practice.">
  </picture>
</p>

> 川の向こうに**光**が見える。<br>
> I can see a **light** across the river.

Save **光** (*hikari*, “light”) in your notebook. After the quiz, choose **Discuss with Akira**. SWARA opens a draft with the story title and, when available, the first vocabulary word. Edit it before sending or try a question of your own.

Try the same idea with María. *Veo una **luz** al otro lado del río.* In Spanish, **luz** means “light.”

Switch languages across the workspace whenever you like. Akira’s room stays in Japanese and María’s in Spanish.

<p align="center"><img src=".github/assets/divider-lantern.webp" width="400" alt=""></p>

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

<p align="center"><img src=".github/assets/divider-vinyl.webp" width="400" alt=""></p>

## Project guides

- [Deployment](docs/deployment.md) covers static hosting, the Bun server, and the Express API.
- [Contributing](CONTRIBUTING.md) explains how to prepare and verify a change.
- [Security](SECURITY.md) describes private reporting and credential handling.
- [Code of Conduct](CODE_OF_CONDUCT.md) sets expectations for learners and contributors.
- [Share feedback](https://github.com/Shubham-Pote/SWARA/issues/new/choose) using the bug report or learner-focused feature request template.

The repository currently has no top-level license file. Confirm redistribution terms with the maintainer before reusing code or artwork.

<p align="center"><a href="https://swara-f6cp.onrender.com/"><img src=".github/assets/footer.webp" alt="Every conversation begins with a single word. Return to SWARA" width="100%"></a></p>
