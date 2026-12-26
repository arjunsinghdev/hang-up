<script lang="ts">
  import { CALLERS } from '../callers/index.ts'
  import type { Evening } from './call.svelte.ts'
  import { clock, LOOKS } from './looks.ts'
  let { e }: { e: Evening } = $props()
  let voice = $state(true)
</script>

<main>
  <header>
    <h1>Hang Up</h1>
    <p>Three con artists have your number. Talk to them out loud. Waste their time, give them nothing, and see which string they pull.</p>
  </header>
  <section>
    <div class="how" role="radiogroup" aria-label="How you reply">
      <button role="radio" aria-checked={voice} onclick={() => (voice = true)}>Speak</button>
      <button role="radio" aria-checked={!voice} onclick={() => (voice = false)}>Type</button>
      <small>{voice ? 'Downloads about 65 MB once. Your voice never leaves this device.' : 'No microphone, no download.'}</small>
    </div>
    <ul>
      {#each CALLERS as c (c.id)}
        <li><button class="caller" style:--c={LOOKS[c.id]!.back} onclick={() => e.pick(c, voice)}>
          <b>{c.name}</b><span>{c.claims}</span><i>{LOOKS[c.id]!.way}</i>
          <em>{e.bests[c.id] ? `Best ${clock(e.bests[c.id]!)}` : 'Take the call'}</em>
        </button></li>
      {/each}
    </ul>
    <p class="note">Everyone here is invented, including you. If a real one calls you in India, dial 1930.</p>
  </section>
</main>

<style>
  main { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; padding: clamp(20px, 3.4vw, 48px); pointer-events: none; overflow-y: auto }
  main :is(button, p, ul) { pointer-events: auto }
  h1 { font-size: clamp(64px, 11vw, 168px); line-height: 0.86; letter-spacing: -0.02em; font-weight: 800; font-stretch: 75%; color: var(--red) }
  header p { max-width: 21em; margin-top: 22px; font-size: clamp(17px, 1.35vw, 20px) }
  .how { display: flex; align-items: center; gap: 6px; margin-bottom: 14px; flex-wrap: wrap }
  .how button { padding: 7px 18px 8px; border-radius: 99px; font-weight: 600; pointer-events: auto }
  .how button[aria-checked='true'] { background: var(--ink); color: var(--paper) }
  small { font-size: 15px; margin-left: 8px }
  ul { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px }
  .caller { width: 100%; height: 100%; background: var(--c); border-radius: 22px; padding: 18px 22px 20px; display: grid; grid-template-columns: 1fr auto; transition: transform 0.25s cubic-bezier(0.3, 1.6, 0.5, 1) }
  .caller:hover { transform: translateY(-6px) rotate(-0.6deg) }
  .caller b { font-size: 27px; font-weight: 750; letter-spacing: -0.02em; line-height: 1.15 }
  .caller span, .caller i { grid-column: 1 / -1; font-style: normal }
  .caller i { margin-top: 10px; font-weight: 600 }
  .caller em { grid-area: 1 / 2; font-style: normal; font-weight: 600; font-size: 15px; align-self: center }
  .note { margin-top: 16px; font-size: 15px }
  @media (max-width: 860px) { ul { grid-template-columns: 1fr; gap: 8px } .caller { padding: 12px 18px 13px } .caller i { display: none } .caller b { font-size: 22px } h1 { font-size: 23vw } header p { margin-top: 14px } small { margin-left: 0; flex-basis: 100% } section { margin-top: 32vh } }
</style>
