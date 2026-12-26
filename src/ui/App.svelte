<script lang="ts">
  import { onMount } from 'svelte'
  import { TRICKS } from '../brain/tactics.ts'
  import { TACTICS } from '../brain/types.ts'
  import { Stage } from '../stage/stage.ts'
  import CallView from './CallView.svelte'
  import { Evening } from './call.svelte.ts'
  import Home from './Home.svelte'
  import { LOOKS } from './looks.ts'
  import ReportView from './ReportView.svelte'

  const e = new Evening()
  let canvas: HTMLCanvasElement
  let tags: Record<string, HTMLElement> = $state({})
  let noPicture = $state(false)

  onMount(() => {
    let stage: Stage
    try { stage = new Stage(canvas) } catch { noPicture = true; return }
    stage.onframe = () => {
      stage.look = {
        active: e.tactic, grip: e.phase === 'home' ? 46 : e.phase === 'ringing' ? 74 : e.grip, side: e.phase === 'home' ? 1 : 0, ringing: e.ringing, lift: e.phase === 'call' || e.phase === 'ringing', voice: e.turn === 'them' ? (e.line?.level ?? 0) : 0,
        you: Math.min(1, e.mic.level * 8), back: e.caller ? LOOKS[e.caller.id]!.back : '#efe4d2', hung: e.phase === 'report' && e.report?.outcome !== 'won',
      }
      for (const [t, at] of Object.entries(stage.labels)) if (tags[t]) tags[t].style.transform = `translate(${at.x}px, ${at.y}px)`
    }
    stage.start().catch(() => { noPicture = true })
    // Lets a look at any moment of a call be set up while developing.
    if (import.meta.env.DEV) Object.assign(window, { evening: e })
  })
</script>

<div class={['room', { split: e.phase === 'report', home: e.phase === 'home' }]} style:--back={e.caller ? LOOKS[e.caller.id]!.back : '#efe4d2'}>
  <div class={['stage', { none: noPicture }]}>
    <canvas bind:this={canvas} aria-hidden="true"></canvas>
    {#each TACTICS as t (t)}
      <span aria-hidden="true" class={['tag', { on: e.tactic === t && e.phase === 'call' }]} bind:this={tags[t]} style:--silk={TRICKS[t].silk}><b>{TRICKS[t].name}</b></span>
    {/each}
  </div>
  <p class="unseen" aria-live="polite">{e.phase === 'call' && e.tactic ? `Trick: ${TRICKS[e.tactic].name}. ${TRICKS[e.tactic].how}.` : ''}</p>
  {#if e.phase === 'home'}<Home {e} />
  {:else if e.phase === 'report' && e.report}<ReportView {e} report={e.report} />
  {:else}<CallView {e} />{/if}
</div>

<style>
  .room { position: relative; height: 100dvh; background: var(--back); transition: background 0.8s; overflow: hidden }
  .stage { position: absolute; inset: 0 }
  .stage.none { visibility: hidden }
  .unseen { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%) }
  canvas { width: 100%; height: 100%; display: block }
  .split .stage { right: 54% }
  .tag { position: absolute; left: 0; top: 0; pointer-events: none }
  .tag b { position: absolute; transform: translate(-50%, -50%) scale(0.6); opacity: 0; background: var(--silk); color: #fff; padding: 5px 14px 6px; border-radius: 99px; font-weight: 650; white-space: nowrap; transition: opacity 0.25s, transform 0.35s cubic-bezier(0.3, 1.7, 0.5, 1) }
  .tag.on b { opacity: 1; transform: translate(-50%, -50%) }
  @media (max-width: 860px) { .split .stage { right: 0; bottom: 60% } .home .stage { top: 24vh; bottom: 46vh; mask: linear-gradient(transparent, #000 25%) } }
</style>
