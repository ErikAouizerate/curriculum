import { describe, expect, it } from "vitest";

import { jobs } from "#lib/content/jobs.js";
import {
  JOB_FULL,
  JOB_HIDDEN,
  JOB_SMALL,
  SKILL_COUNT,
  addToolSkill,
  applyJobSkills,
  defaultCvState,
  defaultSkillOrder,
  formatSkillOrder,
  groupJobTools,
  moveSkill,
  parseSkillOrder,
  removeJob,
  showAll,
  toggleJobSmall,
  toView,
} from "#lib/cv.js";

describe("CV view model", () => {
  it("renders only visible jobs", () => {
    const view = toView(defaultCvState());
    expect(view.jobs.length).toBe(jobs.filter((job) => job.default || job.small).length);
    expect(view.jobs.every((item) => item.mode !== JOB_HIDDEN)).toBe(true);
  });

  it("exposes four categories and the full skill catalog", () => {
    const view = toView(defaultCvState());
    expect(view.categories.map((category) => category.key)).toEqual([
      "dev",
      "ia",
      "devops",
      "cloud",
    ]);
    expect(view.categories.flatMap((category) => category.skills)).toHaveLength(SKILL_COUNT);
  });

  it("hides a removed job and can collapse a visible one", () => {
    const state = defaultCvState();
    const visibleIndex = state.jobs.findIndex((mode) => mode === JOB_FULL);
    expect(removeJob(state, visibleIndex).jobs[visibleIndex]).toBe(JOB_HIDDEN);
    expect(toggleJobSmall(state, visibleIndex).jobs[visibleIndex]).toBe(JOB_SMALL);
  });

  it("shows everything on demand", () => {
    const state = showAll(defaultCvState());
    expect(state.jobs.every((mode) => mode === JOB_FULL)).toBe(true);
    expect(state.skills.every(Boolean)).toBe(true);
  });

  it("derives skills from a job's tools", () => {
    const state = applyJobSkills(defaultCvState(), 1, false);
    const view = toView(state);
    expect(view.categories.flatMap((category) => category.skills).some((item) => item.selected)).toBe(
      true,
    );
    expect(jobs[1].tools.length).toBeGreaterThan(0);
  });
});

describe("adding a skill from a job tool", () => {
  it("selects every skill matched by the tool label", () => {
    const state = { ...defaultCvState(), skills: defaultCvState().skills.map(() => false) };
    const next = addToolSkill(state, "Python");
    const selected = toView(next)
      .categories.flatMap((category) => category.skills)
      .filter((item) => item.selected);
    expect(selected.length).toBeGreaterThan(0);
    expect(
      selected.every((item) =>
        (item.skill.match?.length ? item.skill.match : [item.skill.label]).includes("Python"),
      ),
    ).toBe(true);
  });

  it("leaves the state untouched for an unknown label", () => {
    const state = { ...defaultCvState(), skills: defaultCvState().skills.map(() => false) };
    expect(addToolSkill(state, "Not a technology").skills).toEqual(state.skills);
  });

  it("keeps the skills already selected", () => {
    const state = defaultCvState();
    expect(addToolSkill(state, "Python").skills).toEqual(state.skills);
  });
});

describe("skill order", () => {
  it("moves a skill into the slot of another one, without touching the input state", () => {
    const state = defaultCvState();
    const next = moveSkill(state, 0, 2);
    expect(next.skillOrder.slice(0, 3)).toEqual([1, 2, 0]);
    expect(next.skillOrder).toHaveLength(SKILL_COUNT);
    expect(state.skillOrder).toEqual(defaultSkillOrder());
    expect(moveSkill(state, 3, 3)).toBe(state);
  });

  it("renders a category in the stored order", () => {
    const dev = toView(moveSkill(defaultCvState(), 0, 2)).categories[0].skills;
    expect(dev.slice(0, 3).map((item) => item.index)).toEqual([1, 2, 0]);
  });
});

describe("skill order in the fragment", () => {
  it("omits the catalog order so the link stays short", () => {
    expect(formatSkillOrder(defaultSkillOrder())).toBeNull();
  });

  it("round-trips a custom order", () => {
    const order = moveSkill(defaultCvState(), 0, 2).skillOrder;
    expect(parseSkillOrder(formatSkillOrder(order))).toEqual(order);
  });

  it("rejects an absent, partial, duplicated or out-of-range order", () => {
    expect(parseSkillOrder(null)).toBeNull();
    expect(parseSkillOrder("")).toBeNull();
    expect(parseSkillOrder("1,2")).toBeNull();
    expect(parseSkillOrder(defaultSkillOrder().map(() => 0).join("."))).toBeNull();
    expect(parseSkillOrder([...defaultSkillOrder().slice(0, -1), SKILL_COUNT].join("."))).toBeNull();
    expect(parseSkillOrder(defaultSkillOrder().map((index) => `${index}x`).join("."))).toBeNull();
  });
});

describe("job tool grouping", () => {
  it("keeps the category order and groups known tools", () => {
    const groups = groupJobTools(["TypeScript", "Python", "Docker", "Git"]);
    expect(groups).toHaveLength(6);
    expect(groups.flat().map((tool) => tool.label)).toEqual(
      expect.arrayContaining(["TypeScript", "Python", "Docker", "Git"]),
    );
    expect(groups.flat().find((tool) => tool.label === "TypeScript")?.group).toBe("frontend");
  });
});
