<script lang="ts">
  import { TRICKS } from '../brain/tactics.ts'
  import type { Evening, Report } from './call.svelte.ts'
  import { clock } from './looks.ts'
  let { e, report: r }: { e: Evening; report: Report } = $props()
  const title = $derived(r.outcome === 'won' ? 'They got you' : r.outcome === 'quit' ? 'They gave up' : 'You hung up')
  const line = $derived(
    r.outcome === 'won' ? `It took ${r.caller.name} ${clock(r.seconds)} to get the code. Better here than for real.`
    : r.outcome === 'quit' ? `${r.caller.name} lost patience before you did. That’s ${clock(r.seconds)} not spent on somebody else.`
    : r.taken.length ? `You kept the code, but they learned something about you in ${clock(r.seconds)}. They would use it on the next call.`
    : r.seconds < 20 ? 'Fast, and exactly right. In real life this is the winning move.' : `You wasted ${clock(r.seconds)} of ${r.caller.name}’s time and got out safely.`)
  const used = $derived(r.played)
  let heading: HTMLElement
  $effect(() => heading.focus())
  let copied = $state(false)
  async function copy() {
    const text = `${title}: ${r.caller.name} (${r.caller.claims}) lasted ${clock(r.seconds)} against me.${r.soft ? ` Their best string was ${TRICKS[r.soft].name.toLowerCase()}.` : ''} ${location.href.split('#')[0]}`
    try { await navigator.clipboard.writeText(text); copied = true; setTimeout(() => (copied = false), 1800) } catch { /* nothing to do without a clipboard */ }
  }
</script>

<main>
  <h2 bind:this={heading} tabindex="-1">{title}</h2>
  <p class="lead">{line}{r.best ? ' A new best.' : ''}</p>
  {#if r.taken.length}<p class="lost">They left with: {r.taken.join(', ').toLowerCase()}.</p>{/if}

  {#if r.soft}
    <section class="soft" style:--silk={TRICKS[r.soft].silk}>
      <h3>{TRICKS[r.soft].name} worked best on you</h3>
      <p>{TRICKS[r.soft].how}. {TRICKS[r.soft].answer}</p>
    </section>
  {/if}

  {#if r.moments.length}
    <h3>The call, string by string</h3>
    <ol>
      {#each r.moments as m, i (i)}
        <li style:--silk={m.before ? TRICKS[m.before].silk : 'transparent'}>
          <span class="chip">{m.before ? TRICKS[m.before].name : 'Opening'}</span>
          <q>{m.said || 'You said nothing'}</q>
          <span class={['move', { up: m.gripChange > 0 }]}>{m.leaked.length ? 'gave it away' : m.gripChange > 6 ? 'pulled you in' : m.gripChange > 0 ? 'drew you closer' : m.gripChange < -6 ? 'you broke loose' : 'you held'}</span>
        </li>
      {/each}
    </ol>
  {/if}

  {#if used.some((t) => t !== r.soft)}
    <h3>What to remember when it’s real</h3>
    <dl>{#each used.filter((t) => t !== r.soft) as t (t)}<div style:--silk={TRICKS[t].silk}><dt>{TRICKS[t].name}</dt><dd>{TRICKS[t].answer}</dd></div>{/each}</dl>
  {/if}

  <div class="keys">
    <button class="again" onclick={() => e.pick(r.caller)}>Call me again</button>
    <button onclick={() => e.home()}>Someone else</button>
    <button onclick={copy}>{copied ? 'Copied' : 'Copy result'}</button>
  </div>
</main>

<style>
  main { position: absolute; inset: 0 0 0 46%; background: var(--paper); padding: clamp(24px, 4vw, 60px); overflow-y: auto; border-radius: 36px 0 0 36px }
  h2 { font-size: clamp(46px, 6.2vw, 96px); line-height: 0.9; letter-spacing: -0.018em; font-weight: 800; font-stretch: 78%; color: var(--red) }
  h2:focus { outline: none }
  .lead { font-size: 21px; margin-top: 18px; max-width: 30em; line-height: 1.35 } .lost { margin-top: 10px; font-weight: 700; color: #a3140d }
  h3 { font-size: 21px; font-weight: 720; letter-spacing: -0.015em; margin-top: 36px }
  .soft { background: var(--silk); color: #fff; border-radius: 22px; padding: 20px 24px 22px; margin-top: 28px } .soft h3 { margin: 0 0 6px; font-size: 25px }
  ol { list-style: none; padding: 0; margin-top: 8px } li { display: grid; grid-template-columns: 104px 1fr auto; gap: 14px; align-items: baseline; padding: 10px 0; border-bottom: 1px solid var(--line) }
  .chip { font-weight: 680; font-size: 15px; border-left: 5px solid var(--silk); padding-left: 10px } q { quotes: none; overflow-wrap: anywhere } .move { font-size: 15px; color: var(--soft) } .move.up { color: #a3140d; font-weight: 650 }
  dl div { padding: 10px 0 10px 14px; border-left: 5px solid var(--silk); margin-top: 10px } dt { font-weight: 700 } dd { margin: 0 }
  .keys { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 38px } .keys button { padding: 12px 24px 13px; border-radius: 99px; font-weight: 680; border: 1.5px solid var(--line) } .keys .again { background: var(--ink); color: var(--paper) }
  @media (max-width: 860px) { main { inset: 38% 0 0; border-radius: 28px 28px 0 0 } li { grid-template-columns: 1fr auto; gap: 4px 10px } q { grid-column: 1 / -1; grid-row: 2 } }
</style>
