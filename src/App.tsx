export function App() {
  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <div className="text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] opacity-60">Kairos</p>
        <h1 className="text-3xl font-semibold tracking-tight">
          What deserves your{' '}
          <em
            className="italic font-normal"
            style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
          >
            attention
          </em>{' '}
          today?
        </h1>
      </div>
    </main>
  );
}
