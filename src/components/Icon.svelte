<script lang="ts">
  import { ICONS, type IconName } from '../lib/icons';

  let { name, size = 22 }: { name: IconName; size?: number } = $props();
</script>

<svg class="icon" viewBox="0 -960 960 960" width={size} height={size} fill="currentColor" aria-hidden="true">
  <path d={ICONS[name]} />
</svg>
