<script lang="ts">
  import IconArrowRight from "@tabler/icons-svelte/icons/arrow-right";
  import IconDownload from "@tabler/icons-svelte/icons/download";
  import IconPrinter from "@tabler/icons-svelte/icons/printer";
  import IconShare from "@tabler/icons-svelte/icons/share";
  import IconSparkles from "@tabler/icons-svelte/icons/sparkles";

  import CvDocument from "#lib/components/CvDocument.svelte";
  import { profile } from "#lib/content/profile.js";
  import { schools } from "#lib/content/schools.js";
  import { defaultCvState, skillCategories, toView } from "#lib/cv.js";
  import type { CategoryKey } from "#lib/cv.js";

  const view = toView(defaultCvState());

  const SITE = "https://www.erik-aouizerate.me";

  function contactHref(kind: "linkedin" | "github"): string {
    return profile.contacts.find((contact) => contact.kind === kind)?.href ?? "";
  }

  function defaultSkillLabels(key: CategoryKey): string[] {
    return (
      skillCategories
        .find((category) => category.key === key)
        ?.skills.filter((skill) => skill.default)
        .map((skill) => skill.label) ?? []
    );
  }

  // Balanced selection from the default skills, capped at 15 for `knowsAbout`.
  const knowsAbout = [
    ...defaultSkillLabels("dev").slice(0, 4),
    ...defaultSkillLabels("ia").slice(0, 4),
    ...defaultSkillLabels("devops").slice(0, 3),
    ...defaultSkillLabels("cloud").slice(0, 4),
  ];

  const alumniOf = [...new Set(schools.map((school) => school.school))].map((name) => ({
    "@type": "EducationalOrganization",
    name,
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${SITE}/#person`,
    name: profile.name,
    jobTitle: profile.title,
    description: profile.summary,
    url: `${SITE}/`,
    image: `${SITE}/avatar.webp`,
    email:
      profile.contacts
        .find((contact) => contact.kind === "mail")
        ?.href.replace(/^mailto:/, "") ?? "",
    sameAs: [contactHref("linkedin"), contactHref("github")].filter(Boolean),
    knowsAbout,
    alumniOf,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Toulouse",
      addressCountry: "FR",
    },
    mainEntityOfPage: `${SITE}/`,
  };

  const jsonLdScript =
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</` +
    "script>";

  // Desktop only: on narrow screens the assistant link lives in the bottom bar.
  const topAction =
    "print:hidden max-sheet:hidden fixed z-10 top-4 left-[calc(50%+10.5cm+1rem)]";
  const arrowBadge = "grid shrink-0 place-items-center rounded-full bg-secondary text-primary";
  const bottomActions =
    "print:hidden fixed z-10 bottom-0 left-1/2 -translate-x-1/2 flex flex-row gap-2 mb-4 sheet:m-4 rounded-full bg-white shadow-lg sheet:left-auto sheet:translate-x-0 sheet:flex-col sheet:rounded-none sheet:bg-transparent sheet:shadow-none sheet:ml-[calc(calc(calc(100vw-21cm)/2)+21cm)]";
  const action = "tip sheet:tip-left relative rounded-full cursor-pointer hover:bg-stone-200 p-2 text-primary";
</script>

<svelte:head>
  <title>CV Érik Aouizerate</title>
  <link rel="canonical" href="https://www.erik-aouizerate.me/" />
  <meta property="og:type" content="profile" />
  <meta property="og:title" content="CV Érik Aouizerate" />
  <meta
    property="og:description"
    content="Ingénieur logiciel senior — AI, Fullstack & DevOps. CV statique et version interactive."
  />
  <!-- Machine-readable Person data; the serialized JSON escapes `<` to stay inert. -->
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html jsonLdScript}
</svelte:head>

<div class="relative mb-6 pb-20 sheet:pb-0 print:mb-0 print:pb-0">
  <CvDocument {view} fullPage />

  <!-- Editorial card in the right margin (collapses to its badge below xl). data-sveltekit-reload
       keeps a full page load in dev too, so the view transition runs. -->
  <a
    href="/assistant"
    data-sveltekit-reload
    aria-label="Tester mon profil sur votre offre"
    data-umami-event="cv-open-assistant"
    data-umami-event-from="card"
    class="{topAction} cta-shine cta-nudge flex w-fit flex-col gap-3 rounded-full bg-primary bg-[radial-gradient(circle_at_100%_0%,rgb(252_163_17/0.28),transparent_55%)] p-1.5 text-white shadow-xl ring-1 ring-white/10 transition hover:-translate-y-1 hover:shadow-2xl xl:w-60 xl:rounded-2xl xl:p-5"
  >
    <span
      class="hidden items-center gap-1.5 text-[0.7rem] font-semibold tracking-[0.18em] text-secondary uppercase xl:flex"
    >
      <IconSparkles size={14} /> Assistant IA
    </span>
    <span class="hidden text-lg/snug font-semibold xl:block">
      Mon profil est-il fait pour votre poste&nbsp;?
    </span>
    <span class="flex items-center justify-between gap-3">
      <span class="hidden text-sm text-white/70 xl:block">Comparer à votre offre</span>
      <span class="{arrowBadge} size-11">
        <IconArrowRight size={26} stroke={2.5} />
      </span>
    </span>
  </a>

  <div class={bottomActions}>
    <!-- Narrow screens: the assistant link joins the always-visible bottom bar. -->
    <a
      href="/assistant"
      data-sveltekit-reload
      aria-label="Tester mon profil sur votre offre"
      data-umami-event="cv-open-assistant"
      data-umami-event-from="bottom-bar"
      class="sheet:hidden cta-shine cta-nudge relative my-1.5 ml-1.5 flex items-center gap-2 rounded-full bg-primary py-1 pr-1 pl-4 font-semibold whitespace-nowrap text-white"
    >
      Assistant IA
      <span class="{arrowBadge} size-9">
        <IconArrowRight size={22} stroke={2.5} />
      </span>
    </a>
    <button type="button" data-cv-action="share" data-umami-event="cv-share" aria-label="Copier le lien" data-tip="Copier le lien" class={action}>
      <IconShare size={40} />
    </button>
    <button type="button" data-cv-action="print" data-umami-event="cv-print" aria-label="Imprimer le CV" data-tip="Imprimer" class={action}>
      <IconPrinter size={40} />
    </button>
    <a
      href="/Erik_Aouizerate_CV.pdf"
      download="Erik_Aouizerate_CV.pdf"
      aria-label="Télécharger le CV en PDF"
      data-umami-event="cv-download"
      data-tip="Télécharger en PDF"
      class={action}
    >
      <IconDownload size={40} />
    </a>
  </div>
</div>
