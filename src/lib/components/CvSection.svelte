<script lang="ts">
  import IconAerialLift from "@tabler/icons-svelte/icons/aerial-lift";
  import IconArrowsVertical from "@tabler/icons-svelte/icons/arrows-vertical";
  import IconColorSwatch from "@tabler/icons-svelte/icons/color-swatch";
  import IconFilter from "@tabler/icons-svelte/icons/filter";
  import IconSchool from "@tabler/icons-svelte/icons/school";
  import IconTrash from "@tabler/icons-svelte/icons/trash";
  import type { Snippet } from "svelte";

  interface Props {
    icon: "skills" | "jobs" | "schools";
    title: string;
    editable?: boolean;
    onShowAll?: () => void;
    onReset?: () => void;
    onRemoveAll?: () => void;
    /** Extra editor controls (e.g. the skill search field), left of the section actions. */
    tools?: Snippet;
    children: Snippet;
  }

  let {
    icon,
    title,
    editable = false,
    onShowAll,
    onReset,
    onRemoveAll,
    tools,
    children,
  }: Props = $props();
</script>

<section class="items-center p-4 pt-0">
  <div class="flex ml-2 break-after-avoid">
    {#if icon === "skills"}
      <IconColorSwatch size={40} class="text-secondary" />
    {:else if icon === "jobs"}
      <IconAerialLift size={40} class="text-secondary" />
    {:else}
      <IconSchool size={40} class="text-secondary" />
    {/if}
    <div
      class="group/title flex flex-wrap min-w-0 items-center justify-between pl-4 border-b-2 border-black w-full ml-4 mr-6"
    >
      <h2 class="min-w-0 text-2xl font-bold print:text-lg">{title}</h2>
      <!-- One right-aligned group: the search field keeps its place when the actions fade in. -->
      <div class="flex min-w-0 items-center gap-1 max-sm:basis-full max-sm:justify-end">
        {#if tools}
          <div class="min-w-0 print:hidden">
            {@render tools()}
          </div>
        {/if}
        {#if editable}
          <div class="invisible group-hover/title:visible flex gap-1">
            {#if onShowAll}
              <button
                type="button"
                aria-label="Tout afficher"
                data-tip="Tout afficher"
                class="tip relative rounded-full hover:bg-stone-200 cursor-pointer p-1"
                onclick={onShowAll}
              >
                <IconArrowsVertical size={32} />
              </button>
            {/if}
            {#if onReset}
              <button
                type="button"
                aria-label="Réinitialiser la section"
                data-tip="Sélection par défaut"
                class="tip relative rounded-full hover:bg-stone-200 cursor-pointer p-1"
                onclick={onReset}
              >
                <IconFilter size={32} />
              </button>
            {/if}
            {#if onRemoveAll}
              <button
                type="button"
                aria-label="Vider la section"
                data-tip="Tout retirer"
                class="tip relative rounded-full hover:bg-stone-200 cursor-pointer p-1"
                onclick={onRemoveAll}
              >
                <IconTrash size={32} />
              </button>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  </div>
  <div class="px-6 print:pl-16 md:pl-[4.8rem]">
    {@render children()}
  </div>
</section>
