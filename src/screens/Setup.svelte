<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import type { IconName } from '../lib/icons';
  import NumberInput from '../components/NumberInput.svelte';
  import { errMsg, saveProfile, addWeight, latestWeight, type Profile } from '../lib/db';
  import { ACTIVITY, ageOn, birthFromAge, bmi, canLoseWeight } from '../lib/calc';
  import { getTheme, setTheme, type Theme } from '../lib/theme';
  import { LANGS, lang, setLang, t } from '../lib/i18n';
  import { auth, signOut } from '../lib/auth.svelte';

  let { profile, onsaved }: { profile: Profile | null; onsaved: (p: Profile) => void } = $props();
  const p = profile;
  const wizard = !p; // First time: one question per screen. Later: everything on one page.

  let f = $state({
    sex: p?.sex ?? 'male', height_cm: p?.height_cm ?? 170,
    goal: p?.goal ?? 'lean', level: p?.level ?? 'beginner', activity: p?.activity ?? ACTIVITY.moderate,
    gym_days: p?.gym_days ?? 4, equipment: p?.equipment ?? [], injuries: p?.injuries ?? '', diet: p?.diet ?? 'veg',
  });
  let age = $state(p ? ageOn(p.birth_date) : 25);
  let kg = $state<number | null>(null), oldKg: number | null = null;
  let step = $state(0), busy = $state(false), error = $state(''), theme = $state<Theme>(getTheme()), leaving = $state(false);

  if (p) latestWeight().then((w) => (kg = oldKg = w)).catch((e) => (error = errMsg(e)));

  const blocked = $derived(f.goal !== 'bulky' && !!kg && !canLoseWeight(age, bmi(kg, f.height_cm)));
  // Can the user leave each step?
  const ok = $derived([true, age >= 13 && age <= 100, true, !!kg && kg >= 25 && kg <= 350, !blocked, true, true]);

  const steps = [s0, s1, s2, s3, s4, s5, s6];

  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (wizard && step < ok.length - 1) return void (ok[step] && step++);
    busy = true;
    error = '';
    try {
      const birth_date = p && age === ageOn(p.birth_date) ? p.birth_date : birthFromAge(age);
      const saved = await saveProfile({ ...$state.snapshot(f), birth_date });
      if (kg !== oldKg) await addWeight(kg!, 'morning');
      onsaved(saved);
    } catch (err) {
      error = errMsg(err);
    }
    busy = false;
  }
</script>

{#snippet cards(key: 'sex' | 'goal', opts: [string, string, string][])}
  <div class="choices">
    {#each opts as [value, icon, text]}
      <button type="button" class="choice" aria-pressed={f[key] === value} onclick={() => (f[key] = value as never)}>
        <span class="big-icon"><Icon name={icon as IconName} size={44} /></span>{text}
      </button>
    {/each}
  </div>
{/snippet}
{#snippet pills(legend: string, key: 'level' | 'activity' | 'diet', opts: [string | number, string][])}
  <p class="muted">{legend}</p>
  <div class="chips" role="group" aria-label={legend}>
    {#each opts as [value, text]}
      <button type="button" aria-pressed={f[key] === value} onclick={() => (f[key] = value as never)}>{text}</button>
    {/each}
  </div>
{/snippet}

{#snippet s0()}<h2 class="ask">What's your gender?</h2>
  {@render cards('sex', [['male', 'male', 'Male'], ['female', 'female', 'Female']])}
  <p class="muted center">Used for calorie and starting-weight math.</p>{/snippet}
{#snippet s1()}<h2 class="ask">How old are you?</h2>
  <p class="big-value"><span class="num">{age}</span> years</p>
  <input type="range" min="13" max="100" bind:value={age} aria-label="Age in years" />
  {#if age < 18}<p class="muted center">Under 18: weight-loss plans are not offered.</p>{/if}{/snippet}
{#snippet s2()}<h2 class="ask">What's your height?</h2>
  <p class="big-value"><span class="num">{f.height_cm}</span> cm
    <span class="muted">· {Math.floor(f.height_cm / 30.48)} ft {Math.round((f.height_cm / 2.54) % 12)} in</span></p>
  <input type="range" min="120" max="220" bind:value={f.height_cm} aria-label="Height in cm" />{/snippet}
{#snippet s3()}<h2 class="ask">What's your weight?</h2>
  <div class="ex"><NumberInput label="Weight" bind:value={kg} min={25} max={350} step={0.1} unit="kg" /></div>{/snippet}
{#snippet s4()}<h2 class="ask">What's your goal?</h2>
  {@render cards('goal', [['bulky', 'fitness_center', 'Bulky: gain muscle'], ['lean', 'local_fire_department', 'Lean: lose fat, keep muscle'], ['thin', 'sprint', 'Thin: lose weight']])}
  {#if blocked}<p class="error" role="alert"><Icon name="warning" />Weight-loss plans are not offered under 18 or with BMI below 18.5. Choose Bulky.</p>{/if}{/snippet}
{#snippet s5()}<h2 class="ask">How do you train?</h2>
  {@render pills('Level', 'level', [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']])}
  {@render pills('Daily activity (gym included)', 'activity', [[ACTIVITY.none, 'None'], [ACTIVITY.light, 'Light'], [ACTIVITY.moderate, 'Moderate'], [ACTIVITY.high, 'High']])}
  <NumberInput label="Gym days per week" bind:value={f.gym_days} min={1} max={7} unit="days" />{/snippet}
{#snippet s6()}<h2 class="ask">A few more things</h2>
  <p class="muted">Equipment you can use</p>
  <div class="chips">
    {#each ['barbell', 'dumbbells', 'machines', 'cables', 'bench'] as item}
      <label class="pick chip"><input type="checkbox" bind:group={f.equipment} value={item} /> {item}</label>
    {/each}
  </div>
  <label>Injuries (optional) <input bind:value={f.injuries} placeholder="e.g. left knee pain" /></label>
  {@render pills('Diet', 'diet', [['veg', 'Veg'], ['egg', 'Egg'], ['nonveg', 'Non-veg']])}
  <p class="muted">ℹ️ If you are pregnant, or have heart disease, diabetes or an injury, check with a doctor first.
    This app gives estimates, not medical advice.</p>{/snippet}

<form onsubmit={save}>
  {#if wizard}
    <div class="progress" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1}>
      <span style="width: {((step + 1) / steps.length) * 100}%"></span>
    </div>
    <div class="card">{@render steps[step]()}</div>
  {:else}
    <h1>{t('your_profile')}</h1>
    <div class="card">
      <h2 class="ask">{t('theme')}</h2>
      <div class="chips" role="group" aria-label="Theme">
        {#each [['system', 'smartphone', 'System'], ['light', 'light_mode', 'Light'], ['dark', 'dark_mode', 'Dark']] as [value, icon, text]}
          <button type="button" aria-pressed={theme === value} onclick={() => setTheme((theme = value as Theme))}><Icon name={icon as IconName} />{text}</button>
        {/each}
      </div>
    </div>
    <div class="card">
      <label class="ask" for="lang">{t('language')}</label>
      <select id="lang" value={lang} onchange={(e) => setLang(e.currentTarget.value)}>
        {#each LANGS as l}<option value={l.code}>{l.name}</option>{/each}
      </select>
      <p class="muted">Main buttons and AI answers use this language.</p>
    </div>
    {#each steps as s}<div class="card">{@render s()}</div>{/each}
  {/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <button class="primary" disabled={busy || (wizard ? !ok[step] : ok.includes(false))}>
    {busy ? 'Saving…' : wizard && step < steps.length - 1 ? 'NEXT' : 'SAVE'}
  </button>
  {#if wizard && step > 0}<button type="button" class="link" onclick={() => step--}>← Back</button>{/if}
  {#if !wizard}
    <p class="muted">Signed in as {auth.session?.user.email ?? 'your account'}</p>
    <button type="button" disabled={leaving} onclick={() => ((leaving = true), signOut().catch((e) => ((error = errMsg(e)), (leaving = false))))}>
      <Icon name="logout" />{leaving ? 'Signing out…' : 'Sign out'}
    </button>
  {/if}
</form>
