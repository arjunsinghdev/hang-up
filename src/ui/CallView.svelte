<script lang="ts">
  import { MEERA } from '../brain/victim.ts'
  import type { Evening } from './call.svelte.ts'
  import { clock } from './looks.ts'
  let { e }: { e: Evening } = $props()
  let draft = $state('')
  let answer: HTMLButtonElement | undefined = $state()
  $effect(() => { if (e.ringing) answer?.focus() })
  let box: HTMLInputElement | undefined = $state()

  // Ideas for someone lost for words. Each is a real way to slow a caller down.
  const IDEAS = ['Hold on, let me find my glasses.', 'What is your employee number?', 'My parrot can sing. Do you want to hear?', 'I will call the bank myself.', 'Sorry, can you say that again?', 'Someone is at the door, one minute.', 'Does your mother know you do this job?', 'How do I know you are real?', 'The code is one, two, three, four, five, six.', 'Let me ask my son first.', 'Why are you whispering?', 'I am not giving you that.']
  let from = $state(0)
  const ideas = $derived([0, 1, 2].map((i) => IDEAS[(from + i) % IDEAS.length]!))
  function send(text: string) { if (e.turn !== 'you' || !text.trim()) return; e.say(text); draft = ''; from += 3 }
  $effect(() => { if (e.turn === 'you' && !e.voice) box?.focus() })
</script>

<svelte:window onkeydown={(k) => { if (k.key === 'Escape') e.hangUp() }} />

{#if e.phase === 'ringing'}
  <main class="ring">
    <div class="who"><h2>{e.caller!.name}</h2><p>{e.caller!.claims}</p></div>
    {#if e.download !== null}
      <div class="load" role="status"><p>{e.download < 0.97 ? 'Teaching your phone to listen' : 'Nearly there'}</p><div class="bar"><i style:width="{e.download * 100}%"></i></div></div>
    {/if}
    <div class="keys">
      <button class="no" onclick={() => e.hangUp()}>Decline</button>
      <button class="yes" bind:this={answer} disabled={!e.ringing} onclick={() => e.answer()}>Answer</button>
    </div>
    {#if e.problem}<p class="problem" role="alert">{e.problem}</p>{/if}
  </main>
{:else}
  <main>
    <header>
      <div><b>{e.caller!.name}</b><span>{e.caller!.claims}</span></div>
      <div class="time" role="timer"><b>{clock(e.seconds)}</b><span>of their time wasted</span></div>
    </header>
    <aside>
      <p><b>You are {MEERA.name}.</b> {MEERA.about}</p>
      <p class="never">Never say these</p>
      <dl>{#each MEERA.secrets as s (s.id)}<div class={{ gone: e.taken.includes(s.id) }}><dt>{s.label}</dt><dd>{s.value}</dd></div>{/each}</dl>
    </aside>
    <footer>
      <p class={['caption', { dim: e.turn !== 'them' }]} aria-live="polite">{e.caption}</p>
      <div class={['reply', { off: e.turn !== 'you' }]}>
        {#if e.voice}
          <p class="state">{e.turn === 'you' ? 'Your turn. Say anything.' : e.turn === 'thinking' ? (e.you ? 'Heard you…' : 'Listening back…') : 'They’re talking'}</p>
        {:else}
          <form onsubmit={(ev) => { ev.preventDefault(); send(draft) }}>
            <input bind:this={box} bind:value={draft} oninput={() => e.typing()} placeholder="Say something back" aria-label="Your reply" maxlength="240" autocomplete="off" />
            <button disabled={e.turn !== 'you' || !draft.trim()}>Say it</button>
          </form>
        {/if}
        <div class="ideas">{#each ideas as t (t)}<button disabled={e.turn !== 'you'} onclick={() => send(t)}>{t}</button>{/each}</div>
      </div>
      <button class="hang" onclick={() => e.hangUp()}>Hang up</button>
      {#if e.problem}<p class="problem">{e.problem}</p>{/if}
    </footer>
  </main>
{/if}

<style>
  main { position: absolute; inset: 0; padding: clamp(18px, 2.6vw, 38px); display: flex; flex-direction: column; justify-content: space-between; pointer-events: none }
  main :is(button, input) { pointer-events: auto }
  header { display: flex; justify-content: space-between; gap: 20px }
  header div { display: grid } header b { font-size: 24px; font-weight: 750; line-height: 1.15; letter-spacing: -0.02em }
  .time { text-align: right } .time b { font-size: 44px; line-height: 0.95; font-variant-numeric: tabular-nums; font-stretch: 80% }
  aside { position: absolute; left: clamp(18px, 2.6vw, 38px); top: 50%; translate: 0 -62%; width: 236px; font-size: 15px }
  .never { margin-top: 16px; font-weight: 700; color: #a3140d }
  dl div { display: flex; justify-content: space-between; gap: 10px; border-bottom: 1px solid var(--line); padding: 6px 0 } dd { margin: 0; font-weight: 700 }
  .gone { color: #a3140d } .gone dd { text-decoration: line-through 2px }
  footer { display: grid; justify-items: center; gap: 16px; text-align: center }
  .caption { font-size: clamp(21px, 2.2vw, 32px); line-height: 1.2; font-weight: 620; letter-spacing: -0.015em; max-width: 25em; min-height: 2.4em; text-wrap: balance; transition: opacity 0.4s; display: grid; align-items: end } .caption.dim { opacity: 0.6 }
  .reply { display: grid; gap: 10px; justify-items: center; transition: opacity 0.3s; width: min(720px, 100%) } .reply.off { opacity: 0.45 }
  .state { font-weight: 650 }
  form { display: flex; width: min(560px, 100%); background: var(--paper); border-radius: 99px; padding: 5px }
  input { flex: 1; min-width: 0; border: 0; background: none; padding: 9px 18px; outline: none } form:focus-within { outline: 3px solid var(--ink); outline-offset: 2px }
  form button { background: var(--ink); color: var(--paper); border-radius: 99px; padding: 8px 20px; font-weight: 650 } form button:disabled { opacity: 0.4 }
  .ideas { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center } .ideas button { border: 1.5px solid var(--line); border-radius: 99px; padding: 6px 15px 7px; font-size: 15px } .ideas button:hover:enabled { background: var(--paper); border-color: transparent }
  .hang, .yes, .no { background: var(--red); color: #fff; font-weight: 750; font-size: 20px; border-radius: 99px; padding: 13px 38px 15px; transition: transform 0.2s } .hang:hover, .yes:hover, .no:hover { transform: scale(1.05) }
  .ring { align-items: center; text-align: center; justify-content: flex-end; gap: 26px } h2 { font-size: clamp(48px, 7.5vw, 112px); line-height: 0.95; letter-spacing: -0.018em; font-weight: 800; font-stretch: 78% } .who p { font-size: 21px; margin-top: 10px }
  .keys { display: flex; gap: 16px; margin-bottom: 3vh } .yes { background: #0b6b53 } .yes:disabled { opacity: 0.4 }
  .load { width: 280px; font-weight: 600 } .bar { height: 8px; border-radius: 9px; background: var(--line); margin-top: 10px; overflow: hidden } .bar i { display: block; height: 100%; background: var(--ink) }
  .problem { font-weight: 600 }
  @media (max-width: 860px) { aside { position: static; translate: none; width: auto; margin: 10px 0 auto } aside p:first-child { display: none } .never { margin: 0; justify-self: start; background: var(--back); width: fit-content } dl { display: flex; flex-wrap: wrap; gap: 0 14px } dl div { border: 0; padding: 0; gap: 5px } dt, dd { background: var(--back) } .ideas button:nth-child(3) { display: none } .time b { font-size: 34px } footer { gap: 12px } }
</style>
