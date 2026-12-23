<script lang="ts">
  let { label, value = $bindable(), min, max, step = 1, unit = '', required = true }: {
    label: string; value: number | null; min: number; max: number; step?: number; unit?: string; required?: boolean;
  } = $props();
</script>

<label>
  {label}
  <span class="row">
    <input type="number" inputmode="decimal" bind:value {min} {max} {step} {required} />
    {unit}
  </span>
</label>
