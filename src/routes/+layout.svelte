<script lang="ts">
  import "../app.css";
  import { PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN, PUBLIC_UMAMI_WEBSITE_ID } from "$app/env/public";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();
  const cloudflareToken = PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN;
  const umamiWebsiteId = PUBLIC_UMAMI_WEBSITE_ID;
</script>

<svelte:head>
  <title>CV Érik Aouizerate</title>
  <meta
    name="description"
    content="Site personnel d'Erik Aouizerate. Curriculum interactif. Contact pour mission freelance."
  />
  <link rel="describedby" type="text/markdown" href="/llms.txt" />
  <link rel="alternate" type="text/markdown" href="/llms-full.txt" title="CV in Markdown" />
  {#if cloudflareToken}
    <script
      type="module"
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token: cloudflareToken })}
    ></script>
  {/if}
  {#if umamiWebsiteId}
    <!-- Umami Cloud analytics; `data-domains` keeps dev, preview and Vercel preview hosts out. -->
    <script
      defer
      src="https://cloud.umami.is/script.js"
      data-website-id={umamiWebsiteId}
      data-domains="www.erik-aouizerate.me,erik-aouizerate.me"
    ></script>
  {/if}
</svelte:head>

{@render children()}
