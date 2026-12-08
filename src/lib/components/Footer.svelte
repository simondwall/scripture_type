<script lang="ts">
  let { onAbout }: { onAbout: () => void } = $props()

  const licensesHref = `${import.meta.env.BASE_URL}licenses/`
</script>

<footer class="app-footer">
  <span>ELB 1905 · gemeinfrei</span>
  <span class="footer-dot">·</span>
  <span>Alles bleibt in deinem Browser</span>
  <span class="footer-dot">·</span>
  <a href={licensesHref} target="_blank" rel="noreferrer">Lizenzen</a>
  <span class="footer-dot">·</span>
  <button type="button" onclick={onAbout}>Über die App</button>
</footer>
