<script lang="ts">
  import IconArrowsVertical from "@tabler/icons-svelte/icons/arrows-vertical";
  import IconFilter from "@tabler/icons-svelte/icons/filter";
  import IconFold from "@tabler/icons-svelte/icons/fold";
  import IconTextPlus from "@tabler/icons-svelte/icons/text-plus";
  import IconTrash from "@tabler/icons-svelte/icons/trash";

  import {
    formatMonth,
    formatYear,
    groupJobTools,
    jobDuration,
    toolBorder,
    type JobMode,
  } from "#lib/cv.js";
  import ProjectDialog from "#lib/components/ProjectDialog.svelte";
  import type { Project } from "#lib/content/projects.js";
  import type { Job } from "#lib/content/types.js";

  interface Props {
    job: Job;
    mode: JobMode;
    /** Thumbnails shown in the empty margin left of the CV sheet (wide screens, never printed). */
    projects?: Project[];
    editable?: boolean;
    onRemove?: () => void;
    onToggleSmall?: () => void;
    onAddSkills?: (keepCurrent: boolean) => void;
    /** Tool labels that would add at least one skill: those chips are clickable. */
    addableToolLabels?: ReadonlySet<string>;
    onAddTool?: (label: string) => void;
  }

  let {
    job,
    mode,
    projects = [],
    editable = false,
    onRemove,
    onToggleSmall,
    onAddSkills,
    addableToolLabels = new Set<string>(),
    onAddTool,
  }: Props = $props();

  const duration = $derived(jobDuration(job));
  // Touch screens have no hover: a short tap on the title toggles the job actions instead.
  let menuOpen = $state(false);

  function toggleMenu(event: MouseEvent) {
    if ((event as PointerEvent).pointerType === "touch") menuOpen = !menuOpen;
  }
  const groupedTools = $derived(groupJobTools(job.tools));
</script>

<!-- `static/cv.js` opens the project dialog; without JavaScript the link opens the presentation
     in a new tab. Never printed. -->
{#snippet thumbnail(project: Project, placement: string)}
  <a
    href={project.screenshot ?? project.image}
    target="_blank"
    rel="noreferrer"
    data-cv-action="open-dialog"
    data-dialog="project-{project.id}"
    aria-label="Voir le visuel du projet {project.title}"
    class="shine-border print:hidden overflow-hidden rounded-xl bg-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg {placement}"
  >
    <img
      src={project.image}
      alt=""
      width="640"
      height="320"
      loading="lazy"
      class="aspect-2/1 w-full object-cover"
    />
    <span class="block px-3 py-2 text-sm font-semibold">{project.title}</span>
  </a>
{/snippet}

<!-- Never split a job across pages, so the printed page and the generated PDF break alike. A
     `max-md:print:break-inside-auto` escape hatch for narrow print layouts (Chrome Android scales
     the page with its zoom) cannot be kept: printing lays the page out narrower than the paper on
     desktop too, so `max-md` always matched and the deployed PDF paginated differently. -->
<div class="group/job pt-5 last-of-type:mb-0 break-inside-avoid-page">
  {#if projects.length}
    <!-- No positioned ancestor up to #cv-page: `right` places it outside the sheet while the
         static position keeps it level with this job. -->
    <div
      class="hidden min-[1400px]:flex flex-col gap-4 absolute right-[calc(100%+2.5rem)] mt-6 w-60"
    >
      {#each projects as project (project.id)}
        {@render thumbnail(project, "block")}
      {/each}
    </div>
    {#each projects as project (project.id)}
      <ProjectDialog id="project-{project.id}" {project} />
    {/each}
  {/if}
  <div
    class="flex gap-1 items-center mt-1 print:float-left md:float-left md:flex-col print:flex-col print:gap-0 md:gap-0 print:-ml-14 md:-ml-14"
  >
    {#if mode !== 2 && job.end}
      <div>{formatMonth(job.end)}</div>
    {/if}
    {#if mode !== 2 && job.end}
      <div class="tracking-tight print:text-vertical md:text-vertical">
        ·····
      </div>
    {/if}
    <div>{mode === 2 ? formatYear(job.start) : formatMonth(job.start)}</div>
  </div>

  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (touch-only shortcut; keyboard and mouse users reach the buttons directly) -->
  <h3 class="text-lg font-bold relative break-after-avoid" onclick={editable ? toggleMenu : undefined}>
    {job.title}{duration}
    {#if editable}
      <div
        class="flex absolute right-0 top-0 group-hover/job:visible bg-white {menuOpen
          ? 'visible'
          : 'invisible'}"
      >
        {#if onToggleSmall}
          <button
            type="button"
            aria-label={mode === 2 ? "Déplier cette expérience" : "Réduire cette expérience"}
            data-tip={mode === 2 ? "Déplier" : "Réduire"}
            class="tip relative rounded-full hover:bg-stone-200 cursor-pointer p-1"
            onclick={onToggleSmall}
          >
            {#if mode === 2}
              <IconArrowsVertical size={28} />
            {:else}
              <IconFold size={28} />
            {/if}
          </button>
        {/if}
        {#if onAddSkills}
          <button
            type="button"
            aria-label="Ajouter les compétences de cette expérience"
            data-tip="Ajouter ses compétences"
            class="tip relative rounded-full hover:bg-stone-200 cursor-pointer p-1"
            onclick={() => onAddSkills?.(true)}
          >
            <IconTextPlus size={28} />
          </button>
          <button
            type="button"
            aria-label="Remplacer les compétences par celles de cette expérience"
            data-tip="Garder seulement ses compétences"
            class="tip relative rounded-full hover:bg-stone-200 cursor-pointer p-1"
            onclick={() => onAddSkills?.(false)}
          >
            <IconFilter size={28} />
          </button>
        {/if}
        {#if onRemove}
          <button
            type="button"
            aria-label="Retirer cette expérience"
            data-tip="Retirer"
            class="tip relative rounded-full hover:bg-stone-200 cursor-pointer p-1"
            onclick={onRemove}
          >
            <IconTrash size={28} />
          </button>
        {/if}
      </div>
    {/if}
  </h3>

  {#if mode !== 2}
    <p class="font-medium">{job.description}</p>
    {#if job.tasks?.length}
      <ul class="list-disc ml-6 my-3 print:text-sm">
        {#each job.tasks as task, index (index)}
          <li class="font-light break-inside-avoid">{task}</li>
        {/each}
      </ul>
    {/if}
  {/if}

  <div class="print:text-xs flex flex-wrap items-center">
    {#each groupedTools as group, groupIndex (groupIndex)}
      <div class="flex flex-wrap">
        {#each group as tool (tool.label)}
          {#if onAddTool && addableToolLabels.has(tool.label)}
            <button
              type="button"
              aria-label={`Ajouter ${tool.label} aux compétences`}
              class="m-1 px-2 py-1 rounded-md text-xs border cursor-pointer hover:bg-stone-200 {toolBorder[
                tool.group
              ]}"
              onclick={() => onAddTool?.(tool.label)}
            >
              {tool.label}
            </button>
          {:else}
            <div
              class="flex flex-wrap sm:flex-nowrap m-1 px-2 py-1 rounded-md text-xs border {toolBorder[
                tool.group
              ]}"
            >
              {tool.label}
            </div>
          {/if}
        {/each}
      </div>
    {/each}
  </div>

  {#if projects.length}
    <!-- Below 1400px the margin is too narrow: the thumbnails close the job instead. -->
    <div class="mt-3 flex flex-wrap justify-center gap-4 print:hidden min-[1400px]:hidden">
      {#each projects as project (project.id)}
        {@render thumbnail(project, "relative block w-full max-w-sm")}
      {/each}
    </div>
  {/if}
</div>
