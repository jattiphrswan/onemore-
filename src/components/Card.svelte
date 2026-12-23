<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import type { IconName } from '../lib/icons';
  let { title, icon, children }: { title: string; icon?: IconName; children: Snippet } = $props();
</script>

<section class="card">
  <h2>{#if icon}<Icon name={icon} />{/if}{title}</h2>
  <p>{@render children()}</p>
</section>
