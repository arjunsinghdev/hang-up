# Hang Up

Three con artists have your number. You talk to them out loud, waste as much of their time as you can, and give them nothing. When the call ends, you see which of seven tricks they used and which one worked best on you.

**[Play it: arjunsinghdev.github.io/hang-up](https://arjunsinghdev.github.io/hang-up/)**

[![The start screen: a red phone hanging from seven coloured strings, above three callers to choose from](preview.png)](https://arjunsinghdev.github.io/hang-up/)

Your phone hangs from seven silk strings, one for each trick: authority, fear, rush, secrecy, kindness, proof and guilt. A caller pulling a trick pulls its string. The more they have you, the higher the phone hangs. Hang up and every string is cut.

## How it works

Everything runs in the browser. There is no server and nothing you say leaves your device. The page's security policy, which the listening worker inherits, allows connections only to this site and to Hugging Face, where the models come from.

| Part | What it does | Built with |
| --- | --- | --- |
| Ears | Finds where your reply ends, then turns it into words | AudioWorklet, Moonshine tiny |
| Understanding | Matches what you meant to one of twelve reactions | MiniLM embeddings, plus clear-cut phrases |
| Mind | Chooses the next trick, and learns which ones work on you | Thompson sampling over seven tactics |
| Voices | 183 lines, recorded ahead of time | Kokoro 82M |
| Picture | The phone, and strings that really swing, tighten and fall | three.js on WebGPU, Verlet ropes |
| Screens | | Svelte 5, TypeScript, Vite |

The callers' words are written by hand, not generated during play. A caller can't say anything that isn't in `src/callers/`.

The first spoken game downloads about 65 MB, which the browser keeps. Typing your replies needs no download.

## Run it

```
npm install
npm run dev
```

`npm test` checks the caller's mind and the turn-taking. `npm run e2e` plays the built game in Chrome, including one call with a real spoken reply. `npm run check` checks types.

To change what a caller says, edit their file in `src/callers/`, then run `npm install` once in `tools/voice` and `npm run voices`. Only new or changed lines are recorded.

## Good to know

- Everyone in the game is invented: the callers, the bank, the police unit, and Meera, the person you play. Never use your own details.
- It understands English only.
- If a real scammer calls you in India, ring 1930 or go to cybercrime.gov.in.

## Licence

The code is under the [MIT licence](LICENSE). The models and libraries it uses keep their own licences.
