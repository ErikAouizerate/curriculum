<script lang="ts">
  import IconArrowLeft from "@tabler/icons-svelte/icons/arrow-left";
  import IconDownload from "@tabler/icons-svelte/icons/download";
  import IconKey from "@tabler/icons-svelte/icons/key";
  import { onMount } from "svelte";

  import type { LetterError } from "#lib/letter/parse.js";

  const TEXT_KEY = "portfolio:letter:v1";
  const TOKEN_KEY = "portfolio:letter:token";

  const FORMAT_HINT = `Entreprise SAS
12 rue de la Paix
31000 Toulouse
À l'attention de Mme Y

Objet : Candidature au poste d'ingénieur logiciel

Madame, Monsieur,

Premier paragraphe.

Second paragraphe.`;

  // Codes returned by `POST /api/lettre`; `no-subject` is the one that needs explaining.
  const MESSAGES: Record<LetterError, string> = {
    empty: "Le texte est vide.",
    "too-long": "Le texte dépasse 8 000 caractères.",
    "no-subject": "Aucune ligne « Objet : … » trouvée : le bloc avant cette ligne est le destinataire.",
    "empty-subject": "La ligne « Objet : » est vide.",
    "no-recipient": "Le destinataire est vide : indiquez l'entreprise avant la ligne « Objet : ».",
    "no-body": "Le corps de la lettre est vide : écrivez-le après la ligne « Objet : ».",
  };

  let text = $state("");
  let token = $state("");
  let busy = $state(false);
  let error = $state("");

  onMount(() => {
    try {
      text = localStorage.getItem(TEXT_KEY) ?? "";
      token = localStorage.getItem(TOKEN_KEY) ?? "";
    } catch {
      // Storage unavailable: the fields simply start empty.
    }
  });

  function persist(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Best effort, as everywhere else on the site.
    }
  }

  function message(status: number, code?: string): string {
    if (status === 401) return "Jeton invalide.";
    if (status === 413) return "Le texte dépasse 8 000 caractères.";
    if (status === 429) return "Trop de demandes, réessayez dans un moment.";
    if (status === 503) return "Service indisponible : jeton non configuré sur le serveur.";
    if (code && code in MESSAGES) return MESSAGES[code as LetterError];
    return `Échec de la génération (erreur ${status}).`;
  }

  function filename(header: string | null): string {
    const match = /filename="([^"]+)"/.exec(header ?? "");
    return match?.[1] ?? "Lettre_de_motivation.pdf";
  }

  async function download(): Promise<void> {
    busy = true;
    error = "";
    persist(TEXT_KEY, text);
    persist(TOKEN_KEY, token);
    try {
      const response = await fetch("/api/lettre", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({ text }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        error = message(response.status, payload?.error);
        return;
      }
      const href = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = href;
      link.download = filename(response.headers.get("content-disposition"));
      link.click();
      URL.revokeObjectURL(href);
    } catch {
      error = "Téléchargement impossible. Vérifiez la connexion et réessayez.";
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head>
  <title>Lettre de motivation — Erik Aouizerate</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-8">
  <a
    href="/"
    data-sveltekit-reload
    class="flex w-fit items-center gap-2 text-sm font-medium text-primary hover:underline"
  >
    <IconArrowLeft size={18} /> Retour au CV
  </a>

  <header class="flex flex-col gap-1">
    <h1 class="text-2xl font-bold text-primary">Lettre de motivation</h1>
    <p class="text-sm text-stone-600">
      Collez le texte de la lettre, puis téléchargez-la en PDF, mise en page comme le CV. A4, une
      page : le corps se réduit légèrement si la lettre est longue (environ 20 Ko).
    </p>
  </header>

  <section class="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
    <label class="flex flex-col gap-2">
      <span class="text-sm font-semibold text-primary">Texte de la lettre</span>
      <textarea
        bind:value={text}
        onchange={() => persist(TEXT_KEY, text)}
        spellcheck="false"
        rows="18"
        placeholder={FORMAT_HINT}
        class="w-full resize-y rounded-lg border border-stone-300 p-3 font-mono text-sm text-stone-800 outline-none placeholder:text-stone-400 focus:border-primary"
      ></textarea>
    </label>

    <details class="text-sm text-stone-600">
      <summary class="cursor-pointer font-medium text-primary">Format attendu</summary>
      <p class="mt-2">
        Le bloc avant la ligne <code class="font-mono">Objet :</code> est le destinataire (entreprise,
        adresse, « À l'attention de … »). Le corps suit ; une ligne vide sépare deux paragraphes. La
        date, la signature et l'en-tête sont ajoutés automatiquement.
      </p>
      <pre
        class="mt-2 overflow-x-auto rounded-lg bg-stone-50 p-3 font-mono text-xs text-stone-600">{FORMAT_HINT}</pre>
    </details>

    <label class="flex flex-col gap-2">
      <span class="flex items-center gap-2 text-sm font-semibold text-primary">
        <IconKey size={16} /> Jeton d'accès
      </span>
      <input
        type="password"
        bind:value={token}
        onchange={() => persist(TOKEN_KEY, token)}
        autocomplete="off"
        class="w-full rounded-lg border border-stone-300 p-2 font-mono text-sm text-stone-800 outline-none focus:border-primary"
      />
      <span class="text-xs text-stone-500">
        Mémorisé dans ce navigateur uniquement (<code class="font-mono">LETTER_TOKEN</code> du
        serveur).
      </span>
    </label>

    <div class="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onclick={download}
        disabled={busy || !text.trim()}
        class="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-white transition hover:bg-primary/90 disabled:cursor-auto disabled:opacity-40"
      >
        <IconDownload size={20} />
        {busy ? "Génération…" : "Télécharger le PDF"}
      </button>
      {#if error}
        <p role="alert" class="text-sm font-medium text-red-700">{error}</p>
      {/if}
    </div>
  </section>
</main>
