<script lang="ts">
  import IconX from "@tabler/icons-svelte/icons/x";

  import type { CvSkillView } from "#lib/cv.js";

  interface Props {
    title: string;
    skills: CvSkillView[];
    editable?: boolean;
    onRemove?: (index: number) => void;
    /** Called with two catalog indices of this category: drag `from` into the slot of `to`. */
    onMove?: (from: number, to: number) => void;
  }

  let { title, skills, editable = false, onRemove, onMove }: Props = $props();

  const visible = $derived(skills.filter((item) => item.selected));
  // Native drag and drop only reorders inside a category: the category of a skill is editorial
  // data, not part of the state, so both ends of the drag live in this component.
  const draggable = $derived(editable && onMove !== undefined);
  let dragging = $state<number | null>(null);
  let target = $state<number | null>(null);

  function startDragging(event: DragEvent, index: number): void {
    dragging = index;
    // Without a payload Firefox never starts the drag.
    event.dataTransfer?.setData("text/plain", String(index));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
  }

  function dragOver(event: DragEvent, index: number): void {
    if (dragging === null || dragging === index) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    target = index;
  }

  function stopDragging(): void {
    dragging = null;
    target = null;
  }

  function dragLeave(index: number): void {
    if (target === index) target = null;
  }

  function drop(event: DragEvent, index: number): void {
    event.preventDefault();
    const from = dragging;
    stopDragging();
    if (from === null || from === index) return;
    onMove?.(from, index);
  }
</script>

<div class="flex flex-col items-center">
  <h3
    class="text-lg font-bold self-start md:self-center print:self-center m-2 mt-0"
  >
    {title}
  </h3>
  <div class="flex flex-col gap-2 h-full justify-start" role="list">
    {#each visible as item (item.index)}
      <!-- The row is the drag handle; `draggable` stays false outside the editor, so the static CV
           and the print layout never see a draggable node. -->
      <div
        class="group/skill flex justify-between"
        role="listitem"
        class:cursor-grab={draggable}
        class:opacity-40={dragging === item.index}
        class:outline-2={target === item.index}
        class:outline-secondary={target === item.index}
        draggable={draggable}
        ondragstart={draggable ? (event) => startDragging(event, item.index) : undefined}
        ondragover={draggable ? (event) => dragOver(event, item.index) : undefined}
        ondragleave={draggable ? () => dragLeave(item.index) : undefined}
        ondrop={draggable ? (event) => drop(event, item.index) : undefined}
        ondragend={draggable ? stopDragging : undefined}
      >
        <div class="flex">
          <div class="relative flex items-center">
            {#if editable && onRemove}
              <button
                type="button"
                aria-label={`Retirer ${item.skill.label}`}
                data-tip="Retirer"
                class="tip absolute inset-y-0 -left-1 z-10 invisible group-hover/skill:visible rounded-full cursor-pointer hover:bg-stone-200 p-1"
                onclick={() => onRemove(item.index)}
              >
                <IconX size={20} />
              </button>
            {/if}
            <img
              class="size-[25px] object-contain {editable ? 'group-hover/skill:invisible' : ''}"
              src={item.skill.icon}
              alt={item.skill.label}
              width="25"
              height="25"
              loading="lazy"
              draggable="false"
            />
          </div>
          <div class="ml-2 text-sm self-center print:text-xs">
            {#if item.skill.link}
              <a href={item.skill.link} target="_blank" rel="noreferrer">{item.skill.label}</a>
            {:else}
              {item.skill.label}
            {/if}
          </div>
        </div>
      </div>
    {/each}
  </div>
</div>
