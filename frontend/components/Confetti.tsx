const PIECES = Array.from({ length: 60 }, (_, index) => index);
const COLORS = ['#f59e0b', '#ef4444', '#3b82f6', '#22c55e', '#a855f7'];

export function Confetti() {
  return (
    <div
      className='confetti'
      aria-hidden='true'
    >
      {PIECES.map(piece => (
        <span
          key={piece}
          style={{
            left: `${(piece * 37) % 100}%`,
            backgroundColor: COLORS[piece % COLORS.length],
            animationDelay: `${(piece % 20) * 0.15}s`,
            animationDuration: `${2.5 + (piece % 10) * 0.2}s`,
          }}
        />
      ))}
    </div>
  );
}
