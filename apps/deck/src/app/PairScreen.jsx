import './pair.css';

export function PairScreen({ error }) {
  return (
    <main className="pair rise">
      <img src="/icon.svg" width="64" height="64" alt="" />
      <h1>Pair with your laptop</h1>
      <p>
        On the laptop, in the CodeDeck folder, run <code>npm run pair</code> and scan the QR code with this
        device's camera.
      </p>
      {error && <p className="pair-error">{error}</p>}
    </main>
  );
}
