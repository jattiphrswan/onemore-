<script lang="ts">
  import Icon from './Icon.svelte';

  let { label, value = $bindable(''), autocomplete }: {
    label: string; value: string; autocomplete: 'current-password' | 'new-password';
  } = $props();
  let show = $state(false);
</script>

<label>
  {label}
  <span class="row">
    <input type={show ? 'text' : 'password'} bind:value minlength="8" required {autocomplete} />
    <button type="button" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onclick={() => (show = !show)}>
      <Icon name={show ? 'visibility_off' : 'visibility'} />
    </button>
  </span>
</label>
