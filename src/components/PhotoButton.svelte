<script lang="ts">
  import Icon from './Icon.svelte';
  import { photoBase64 } from '../lib/ai';

  let { label, onphoto }: { label: string; onphoto: (b64: string) => void } = $props();
  let error = $state('');

  async function picked(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    error = '';
    try {
      onphoto(await photoBase64(file));
    } catch {
      error = 'Could not open this photo. Please try another one.';
    }
  }
</script>

<label class="photo"><Icon name="photo_camera" />{label}<input type="file" accept="image/*" capture="environment" onchange={picked} hidden /></label>
{#if error}<p class="error" role="alert">{error}</p>{/if}
