<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import { askAI, last14Days } from '../lib/ai';
  import { errMsg, type Profile } from '../lib/db';

  let { profile }: { profile: Profile } = $props();
  type Msg = { role: 'user' | 'assistant'; text: string };
  // Chat stays on the phone (last 30 messages).
  let chat = $state<Msg[]>(JSON.parse(localStorage.getItem('chat') ?? '[]'));
  let text = $state(''), busy = $state(false), error = $state('');

  function keep(m: Msg) {
    chat = [...chat, m].slice(-30);
    localStorage.setItem('chat', JSON.stringify(chat));
  }

  async function send(e: SubmitEvent) {
    e.preventDefault();
    const message = text.trim();
    if (!message) return;
    busy = true;
    error = '';
    const earlier = chat.slice(-6);
    keep({ role: 'user', text: message });
    text = '';
    try {
      const { birth_date: _b, user_id: _u, ...p } = profile;
      const r = await askAI<{ reply: string }>('coach', { message, earlier, profile: p, logs: await last14Days() });
      keep({ role: 'assistant', text: r.reply });
    } catch (err) {
      error = errMsg(err);
    }
    busy = false;
  }

  function clear() {
    if (!confirm('Delete the whole chat?')) return;
    chat = [];
    localStorage.removeItem('chat');
  }
</script>

<h1>Coach</h1>
<p class="muted">Ask about your training, food or progress. The coach gives tips, not medical advice.</p>
{#each chat as m}
  <div class="card" class:mine={m.role === 'user'}>
    <span class="muted">{m.role === 'user' ? 'You' : 'Coach'}</span>
    <p>{m.text}</p>
  </div>
{:else}
  <p class="muted">No messages yet. Try “How was my week?”</p>
{/each}
{#if busy}<p role="status">⏳ Coach is typing…</p>{/if}
{#if error}<p class="error" role="alert">{error}</p>{/if}
<form onsubmit={send}>
  <label>Message <textarea bind:value={text} maxlength="500" rows="3" required></textarea></label>
  <button class="primary" disabled={busy}>Send</button>
</form>
{#if chat.length}<button onclick={clear}><Icon name="delete" />Clear chat</button>{/if}
