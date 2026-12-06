<script lang="ts">
  let { onAbout }: { onAbout: () => void } = $props()
</script>

<footer class="app-footer">
  <span>ELB 1905 · gemeinfrei</span>
  <span class="footer-dot">·</span>
  <span>Alles bleibt in deinem Browser</span>
  <span class="footer-dot">·</span>
  <button type="button" onclick={onAbout}>Über die App</button>
</footer>
