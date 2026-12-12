<script lang="ts">
  import IconArrowBack from "@tabler/icons-svelte/icons/arrow-back";
  import IconArrowLeft from "@tabler/icons-svelte/icons/arrow-left";
  import IconArrowsVertical from "@tabler/icons-svelte/icons/arrows-vertical";
  import IconFilter from "@tabler/icons-svelte/icons/filter";
  import IconPrinter from "@tabler/icons-svelte/icons/printer";
  import IconShare from "@tabler/icons-svelte/icons/share";
  import { onMount } from "svelte";

  import CvDocument from "#lib/components/CvDocument.svelte";
  import {
    addToolSkill,
    applyJobSkills,
    defaultCvState,
    formatSkillOrder,
    moveSkill,
    parseSkillOrder,
    removeAllSkills,
    removeJob,
    removeSkill,
    resetJobs,
    resetSkills,
    showAll,
    showAllJobs,
    showAllSkills,
    toggleJobSmall,
    toView,
    type CvActions,
    type CvState,
  } from "#lib/cv.js";
  import { decodeCv, encodeCv } from "#lib/cv-codec.js";
  import { readCvFragment, writeCvFragment } from "#lib/cv-hash.js";

  let cv = $state<CvState>(defaultCvState());
  let ready = $state(false);
  let depth = $state(0);

  const view = $derived(toView(cv));

  // Skills the search field can still add: the ones missing from the current selection.
  const missingSkills = $derived(
    [
      ...new Set(
        view.categories
          .flatMap((category) => category.skills)
          .filter((item) => !item.selected)
          .map((item) => item.skill.label),
      ),
    ].sort((a, b) => a.localeCompare(b)),
  );
  let search = $state("");

  function addSearchedSkill(): void {
    const label = search.trim();
    if (!missingSkills.includes(label)) return;
    search = "";
    actions.addToolSkill(label);
  }

  function syncFromHash(): void {
    const { code, order } = readCvFragment();
    const state = (code ? decodeCv(code) : null) ?? defaultCvState();
    cv = { ...state, skillOrder: parseSkillOrder(order) ?? state.skillOrder };
  }

  // One generic event for every edit, so the dashboard shows whether visitors use the editor.
  function track(action: string): void {
    window.umami?.track("studio-edit", { action });
  }

  function commit(next: CvState, action: string): void {
    track(action);
    cv = next;
    depth += 1;
    writeCvFragment(
      { code: encodeCv(next), order: formatSkillOrder(next.skillOrder) },
      true,
      { cvDepth: depth },
    );
  }

  const actions: CvActions = {
    showAllSkills: () => commit(showAllSkills(cv), "showAllSkills"),
    resetSkills: () => commit(resetSkills(cv), "resetSkills"),
    removeAllSkills: () => commit(removeAllSkills(cv), "removeAllSkills"),
    removeSkill: (index) => commit(removeSkill(cv, index), "removeSkill"),
    moveSkill: (from, to) => commit(moveSkill(cv, from, to), "moveSkill"),
    addToolSkill: (label) => commit(addToolSkill(cv, label), "addToolSkill"),
    showAllJobs: () => commit(showAllJobs(cv), "showAllJobs"),
    resetJobs: () => commit(resetJobs(cv), "resetJobs"),
    removeJob: (index) => commit(removeJob(cv, index), "removeJob"),
    toggleSmall: (index) => commit(toggleJobSmall(cv, index), "toggleSmall"),
    addSkills: (jobIndex, keepCurrent) =>
      commit(applyJobSkills(cv, jobIndex, keepCurrent), keepCurrent ? "addSkills" : "replaceSkills"),
  };

  function reset(): void {
    commit(defaultCvState(), "reset");
  }

  function showEverything(): void {
    commit(showAll(cv), "showAll");
  }

  async function share(): Promise<void> {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      window.prompt("Copiez ce lien", window.location.href);
    }
  }

  onMount(() => {
    syncFromHash();
    // Normalise the URL so every visit has a shareable code.
    depth = 0;
    writeCvFragment(
      { code: encodeCv(cv), order: formatSkillOrder(cv.skillOrder) },
      false,
      { cvDepth: 0 },
    );
    ready = true;

    const onPopState = (event: PopStateEvent): void => {
      syncFromHash();
      depth = (event.state as { cvDepth?: number } | null)?.cvDepth ?? 0;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  });

  const topActions =
    "print:hidden fixed z-10 top-0 right-0 flex flex-row gap-1 m-2 px-2 py-1 rounded-2xl bg-white/90 shadow-lg sheet:p-0 sheet:rounded-none sheet:bg-transparent sheet:shadow-none sheet:right-auto sheet:flex-col sheet:gap-2 sheet:m-4 sheet:ml-[calc(calc(calc(100vw-21cm)/2)+21cm)]";
  const bottomActions =
    "print:hidden fixed z-10 bottom-0 left-1/2 -translate-x-1/2 flex flex-row gap-2 mb-2 px-2 py-1 rounded-full bg-white shadow-lg sheet:left-auto sheet:translate-x-0 sheet:flex-col sheet:p-0 sheet:rounded-none sheet:bg-transparent sheet:shadow-none sheet:m-4 sheet:ml-[calc(calc(calc(100vw-21cm)/2)+21cm)]";
  // The editing tools show a discreet caption under their icon; share and print speak for themselves.
  const action =
    "group flex w-16 cursor-pointer flex-col items-center gap-0.5 text-primary disabled:cursor-auto disabled:opacity-30";
  const icon = "rounded-full bg-white/70 p-2 group-hover:bg-stone-200 group-disabled:bg-white/70";
  const caption = "text-center text-[11px]/tight text-stone-500";
</script>

<svelte:head>
  <title>CV interactif — Erik Aouizerate</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<!-- `print:mb-0 print:pb-0`: the screen spacing under the sheet (`sheet:` does not match while
     printing) is enough to spill onto a blank extra page when the composed CV is shorter. -->
<div class="relative mb-6 pb-24 sheet:pb-0 print:mb-0 print:pb-0">
  <!-- How the editor works: a card in the left margin from xl, above the sheet before that (it
       clears the toolbar fixed at the top on phones). -->
  <section
    class="mx-auto px-4 pt-24 pb-4 print:hidden sheet:pt-6 md:w-[21cm] md:max-w-full md:px-0 xl:absolute xl:top-4 xl:right-[calc(50%+10.5cm+1rem)] xl:w-56 xl:p-0"
  >
    <div class="rounded-2xl bg-white p-4 text-sm text-stone-600 shadow-sm ring-1 ring-stone-200">
      <h1 class="font-semibold text-primary">Composez votre CV</h1>
      <p class="mt-1">
        <!-- Mouse or touch wording, from the primary pointer; without one, from the screen size. -->
        <span class="hidden pointer-fine:inline pointer-none:sheet:inline">Survolez</span><span
          class="hidden pointer-coarse:inline pointer-none:max-sheet:inline">Touchez</span> un titre de section, une compétence ou une expérience pour la retirer,
        réduire une expérience ou reprendre ses compétences. Cliquez sur une technologie d'une
        expérience pour l'ajouter aux compétences, tapez son nom dans le champ «&nbsp;Ajouter&nbsp;»
        pour en ajouter une autre, et glissez une compétence sur une autre pour changer leur ordre
        (à la souris). Chaque modification met à jour le lien
        de la page&nbsp;: partagez-le, imprimez le résultat, ou revenez en arrière avec
        «&nbsp;Annuler&nbsp;».
      </p>
    </div>
  </section>

  <!-- Adds a skill the jobs never mention. The field lives in the skills section header rather
       than in a hover toolbar: a text input has to stay put while it is being typed in. -->
  {#snippet skillsTools()}
    <input
      type="text"
      list="studio-skill-search"
      placeholder="Ajouter…"
      aria-label="Ajouter une compétence au CV"
      bind:value={search}
      onchange={addSearchedSkill}
      onkeydown={(event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        addSearchedSkill();
      }}
      class="min-w-0 max-w-48 flex-1 rounded-md border border-stone-300 bg-white px-2 py-0.5 text-sm font-normal"
    />
    <datalist id="studio-skill-search">
      {#each missingSkills as label (label)}
        <option value={label}></option>
      {/each}
    </datalist>
  {/snippet}

  <!-- The header is prerendered (it does not depend on the fragment), so it is painted at once
       and morphs from the assistant page; the content waits for the decoded `#cv=` state. -->
  <CvDocument
    view={view}
    editable
    actions={actions}
    showContent={ready}
    fullPage
    {skillsTools}
  />

  <div class={topActions}>
    <a href="/assistant" data-sveltekit-reload aria-label="Revenir à l'assistant" class={action}>
      <span class="{icon} [view-transition-name:nav-arrow]"><IconArrowLeft size={36} /></span>
      <span class={caption}>Retour</span>
    </a>
    <button type="button" aria-label="Tout afficher" class={action} onclick={showEverything}>
      <span class={icon}><IconArrowsVertical size={36} /></span>
      <span class={caption}>Tout afficher</span>
    </button>
    <button type="button" aria-label="Réinitialiser le CV" class={action} onclick={reset}>
      <span class={icon}><IconFilter size={36} /></span>
      <span class={caption}>Par défaut</span>
    </button>
    <button
      type="button"
      aria-label="Annuler la dernière action"
      class={action}
      disabled={depth === 0}
      onclick={() => {
        track("undo");
        window.history.back();
      }}
    >
      <span class={icon}><IconArrowBack size={36} /></span>
      <span class={caption}>Annuler</span>
    </button>
  </div>

  <div class={bottomActions}>
    <button
      type="button"
      aria-label="Copier le lien"
      data-umami-event="cv-share"
      class={action}
      onclick={share}
    >
      <span class={icon}><IconShare size={36} /></span>
    </button>
    <button
      type="button"
      aria-label="Imprimer le CV"
      data-umami-event="cv-print"
      class={action}
      onclick={() => window.print()}
    >
      <span class={icon}><IconPrinter size={36} /></span>
    </button>
  </div>
</div>
