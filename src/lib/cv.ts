import dayjs from "dayjs";

import { jobs } from "#lib/content/jobs.js";
import { projects, type Project } from "#lib/content/projects.js";
import { schools } from "#lib/content/schools.js";
import { cloudSkills } from "#lib/content/skills/cloud.js";
import { devSkills } from "#lib/content/skills/dev.js";
import { devopsSkills } from "#lib/content/skills/devops.js";
import { iaSkills } from "#lib/content/skills/ia.js";
import { tools } from "#lib/content/tools.js";
import type { Job, School, Skill } from "#lib/content/types.js";

export type CategoryKey = "dev" | "ia" | "devops" | "cloud";

export interface SkillCategory {
  key: CategoryKey;
  title: string;
  skills: Skill[];
}

export const skillCategories: SkillCategory[] = [
  { key: "dev", title: "Développement", skills: devSkills },
  { key: "ia", title: "Ingénierie IA", skills: iaSkills },
  { key: "devops", title: "DevOps", skills: devopsSkills },
  { key: "cloud", title: "Cloud", skills: cloudSkills },
];

export const skillCatalog: Skill[] = skillCategories.flatMap((category) => category.skills);
export const JOB_COUNT = jobs.length;
export const SKILL_COUNT = skillCatalog.length;

export type JobMode = 0 | 1 | 2;
export const JOB_HIDDEN: JobMode = 0;
export const JOB_FULL: JobMode = 1;
export const JOB_SMALL: JobMode = 2;

export interface CvState {
  jobs: JobMode[];
  skills: boolean[];
  /** Display order of the skills section, as catalog indices (`#ord=` in the fragment). */
  skillOrder: number[];
}

export interface CvJobView {
  index: number;
  job: Job;
  mode: JobMode;
  /** Projects illustrating the job that have a thumbnail. */
  projects: Project[];
}

export interface CvSkillView {
  index: number;
  skill: Skill;
  selected: boolean;
}

export interface CvCategoryView {
  key: CategoryKey;
  title: string;
  skills: CvSkillView[];
}

export interface CvView {
  jobs: CvJobView[];
  categories: CvCategoryView[];
  schools: School[];
}

export interface CvActions {
  showAllSkills: () => void;
  resetSkills: () => void;
  removeAllSkills: () => void;
  removeSkill: (index: number) => void;
  moveSkill: (from: number, to: number) => void;
  addToolSkill: (label: string) => void;
  showAllJobs: () => void;
  resetJobs: () => void;
  removeJob: (index: number) => void;
  toggleSmall: (index: number) => void;
  addSkills: (jobIndex: number, keepCurrent: boolean) => void;
}

export function defaultJobModes(): JobMode[] {
  return jobs.map((job) => (job.default ? JOB_FULL : job.small ? JOB_SMALL : JOB_HIDDEN));
}

/** Catalog order, the display order until the visitor drags a skill somewhere else. */
export function defaultSkillOrder(): number[] {
  return skillCatalog.map((_, index) => index);
}

export function defaultCvState(): CvState {
  return {
    jobs: defaultJobModes(),
    skills: skillCatalog.map((skill) => Boolean(skill.default)),
    skillOrder: defaultSkillOrder(),
  };
}

export function toView(state: CvState): CvView {
  const rank = new Map(state.skillOrder.map((index, position) => [index, position]));
  let offset = 0;
  const categories = skillCategories.map((category) => {
    const skills = category.skills.map((skill, index) => ({
      index: offset + index,
      skill,
      selected: state.skills[offset + index] ?? false,
    }));
    offset += category.skills.length;
    skills.sort((a, b) => (rank.get(a.index) ?? a.index) - (rank.get(b.index) ?? b.index));
    return { key: category.key, title: category.title, skills };
  });

  return {
    jobs: jobs
      .map((job, index) => ({
        index,
        job,
        mode: state.jobs[index] ?? JOB_HIDDEN,
        projects: projects.filter((project) => job.projects?.includes(project.id) && project.image),
      }))
      .filter(({ mode }) => mode !== JOB_HIDDEN),
    categories,
    schools,
  };
}

export function skillMatches(skill: Skill, labels: readonly string[]): boolean {
  const candidates = skill.match && skill.match.length ? skill.match : [skill.label];
  return candidates.some((label) => labels.includes(label));
}

function withJobMode(state: CvState, index: number, mode: JobMode): CvState {
  return {
    ...state,
    jobs: state.jobs.map((current, i) => (i === index ? mode : current)),
  };
}

export function removeJob(state: CvState, index: number): CvState {
  return withJobMode(state, index, JOB_HIDDEN);
}

export function toggleJobSmall(state: CvState, index: number): CvState {
  const mode = state.jobs[index];
  if (mode === JOB_HIDDEN) return state;
  return withJobMode(state, index, mode === JOB_SMALL ? JOB_FULL : JOB_SMALL);
}

export function showAllJobs(state: CvState): CvState {
  return { ...state, jobs: jobs.map(() => JOB_FULL) };
}

export function resetJobs(state: CvState): CvState {
  return { ...state, jobs: defaultJobModes() };
}

function withSkills(state: CvState, skills: boolean[]): CvState {
  return { ...state, skills };
}

export function removeSkill(state: CvState, index: number): CvState {
  return withSkills(
    state,
    state.skills.map((selected, i) => (i === index ? false : selected)),
  );
}

export function addToolSkill(state: CvState, label: string): CvState {
  return withSkills(
    state,
    skillCatalog.map(
      (skill, index) => skillMatches(skill, [label]) || (state.skills[index] ?? false),
    ),
  );
}

export function showAllSkills(state: CvState): CvState {
  return withSkills(
    state,
    skillCatalog.map(() => true),
  );
}

export function removeAllSkills(state: CvState): CvState {
  return withSkills(
    state,
    skillCatalog.map(() => false),
  );
}

export function resetSkills(state: CvState): CvState {
  return withSkills(
    state,
    skillCatalog.map((skill) => Boolean(skill.default)),
  );
}

/** Moves a skill to the slot of another one; both are catalog indices of the same category. */
export function moveSkill(state: CvState, from: number, to: number): CvState {
  const order = [...state.skillOrder];
  const fromAt = order.indexOf(from);
  const toAt = order.indexOf(to);
  if (fromAt < 0 || toAt < 0 || fromAt === toAt) return state;
  order.splice(fromAt, 1);
  order.splice(toAt, 0, from);
  return { ...state, skillOrder: order };
}

/** `#ord=` value, or null when the skills are in catalog order (the fragment stays shorter). */
export function formatSkillOrder(order: readonly number[]): string | null {
  return order.every((index, position) => index === position) ? null : order.join(".");
}

/** Accepts only a complete permutation of the catalog, so a corrupted link falls back to it. */
export function parseSkillOrder(value: string | null): number[] | null {
  if (!value) return null;
  const order = value.split(".").map(Number);
  const valid = order.every(
    (index) => Number.isInteger(index) && index >= 0 && index < SKILL_COUNT,
  );
  if (!valid || order.length !== SKILL_COUNT || new Set(order).size !== SKILL_COUNT) return null;
  return order;
}

export function applyJobSkills(
  state: CvState,
  jobIndex: number,
  keepCurrent: boolean,
): CvState {
  const jobTools = jobs[jobIndex]?.tools ?? [];
  return withSkills(
    state,
    skillCatalog.map(
      (skill, index) => skillMatches(skill, jobTools) || (keepCurrent && state.skills[index]),
    ),
  );
}

export function showAll(state: CvState): CvState {
  return {
    ...state,
    jobs: jobs.map(() => JOB_FULL),
    skills: skillCatalog.map(() => true),
  };
}

export function jobDuration(job: Job): string {
  const end = job.end ? dayjs(job.end) : dayjs();
  const months = end.diff(dayjs(job.start), "month") + 1;
  return months > 16 ? `${Math.round(months / 12)} ans` : `${months} mois`;
}

export function formatMonth(value: string): string {
  return dayjs(value).format("MM/YY");
}

export function formatYear(value: string): string {
  return dayjs(value).format("YYYY");
}

export type ToolGroup = "frontend" | "backend" | "ia" | "cloud" | "devops" | "tool";

export interface GroupedTool {
  label: string;
  group: ToolGroup;
}

const toolsOrder = [...devSkills, ...iaSkills, ...cloudSkills, ...devopsSkills, ...tools].reduce<
  Record<string, number>
>((acc, item, index) => {
  const labels = item.match && item.match.length ? item.match : [item.label];
  for (const label of labels) {
    if (!(label in acc)) acc[label] = index;
  }
  return acc;
}, {});

const frontendLabels = new Set(
  devSkills.filter((skill) => skill.type === "frontend").map((skill) => skill.label),
);
const backendLabels = new Set(
  devSkills.filter((skill) => skill.type === "backend").map((skill) => skill.label),
);
const cloudLabels = new Set(cloudSkills.map((skill) => skill.label));
const toolLabels = new Set(tools.map((skill) => skill.label));

function groupOf(label: string): ToolGroup {
  if (frontendLabels.has(label)) return "frontend";
  if (backendLabels.has(label)) return "backend";
  if (skillMatchesIn(iaSkills, label)) return "ia";
  if (cloudLabels.has(label)) return "cloud";
  if (skillMatchesIn(devopsSkills, label)) return "devops";
  if (toolLabels.has(label)) return "tool";
  return "tool";
}

function skillMatchesIn(skills: Skill[], label: string): boolean {
  return skills.some((skill) => skillMatches(skill, [label]));
}

export function groupJobTools(jobTools: readonly string[]): GroupedTool[][] {
  const groups: GroupedTool[][] = [[], [], [], [], [], []];
  const indexOf: Record<ToolGroup, number> = {
    frontend: 0,
    backend: 1,
    ia: 2,
    cloud: 3,
    devops: 4,
    tool: 5,
  };

  for (const label of [...jobTools].sort(
    (a, b) =>
      (toolsOrder[a] ?? Number.MAX_SAFE_INTEGER) - (toolsOrder[b] ?? Number.MAX_SAFE_INTEGER),
  )) {
    const group = groupOf(label);
    groups[indexOf[group]].push({ label, group });
  }

  return groups;
}

export const toolBorder: Record<ToolGroup, string> = {
  frontend: "border-secondary",
  backend: "border-[#2a9d8f]",
  ia: "border-[#d64550]",
  cloud: "border-[#6C5CE7]",
  devops: "border-[#6C5CE7]",
  tool: "border-[#1a1a1a]",
};
