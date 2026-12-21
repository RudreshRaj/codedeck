// The page a new device opens from the pairing QR code: install the certificate, then open the deck over HTTPS
export function setupPage(deckUrl) {
  const health = new URL('/health', deckUrl).href;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Set up CodeDeck</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0b0b0f; color: #ececf1;
    font: 16px/1.55 system-ui, -apple-system, Roboto, sans-serif; }
  main { max-width: 440px; padding: 32px 24px; }
  h1 { font-size: 26px; font-weight: 600; letter-spacing: -0.02em; margin: 0 0 8px; }
  p, li { color: #9a9aa6; }
  ol { padding-left: 20px; }
  li { margin: 6px 0; }
  b { color: #ececf1; font-weight: 600; }
  .step { background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.08); border-radius: 20px;
    padding: 20px; margin: 20px 0; }
  .btn { display: block; text-align: center; padding: 14px; border-radius: 14px; background: #c8b6ff; color: #0b0b0f;
    font-weight: 600; text-decoration: none; margin-top: 14px; }
  .btn.off { background: rgba(255,255,255,.08); color: #5f5f6b; pointer-events: none; }
  .ok { color: #6ee7a8; }
</style></head>
<body><main>
  <h1>Set up CodeDeck</h1>
  <p>A one-time step so this device can talk to your laptop securely.</p>
  <div class="step" id="cert">
    <b>1. Install the certificate</b>
    <a class="btn" href="/codedeck-ca.crt">Download certificate</a>
    <ol>
      <li>Open <b>Settings</b> and search for <b>CA certificate</b> (under Security › Encryption &amp; credentials › Install a certificate).</li>
      <li>Choose <b>CA certificate</b> (or <b>Security certificate</b>), tap <b>Install anyway</b>, and pick <b>codedeck-ca.crt</b> from Downloads.</li>
      <li>If asked for a name, type <b>CodeDeck</b> and choose <b>VPN and apps</b>.</li>
      <li>Close Chrome completely (swipe it away in recent apps), open it again and come back to this page.</li>
    </ol>
  </div>
  <div class="step">
    <b>2. Open the deck</b>
    <p id="state">Checking the certificate…</p>
    <a class="btn off" id="open" href="${deckUrl}">Open CodeDeck</a>
  </div>
</main>
<script>
  const state = document.getElementById('state'), open = document.getElementById('open');
  async function check() {
    try {
      await fetch(${JSON.stringify(health)}, { cache: 'no-store' });
      state.innerHTML = '<span class="ok">Certificate installed.</span>';
      document.getElementById('cert').style.opacity = .5;
      open.classList.remove('off');
    } catch {
      state.textContent = 'Not installed yet. This checks again when you come back.';
    }
  }
  check();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
</script>
</body></html>`;
}
