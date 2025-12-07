import React, { useEffect, useState } from 'react';

interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  rotation: number;
  scale: number;
  velocityX: number;
  velocityY: number;
  shape: 'circle' | 'square' | 'star';
}

interface ConfettiProps {
  isActive: boolean;
  duration?: number;
  particleCount?: number;
}

const COLORS = ['#D4AF37', '#FFD700', '#FF6B6B', '#4ECDC4', '#A855F7', '#EC4899', '#3B82F6', '#10B981'];

const Confetti: React.FC<ConfettiProps> = ({ isActive, duration = 4000, particleCount = 100 }) => {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (!isActive) { setParticles([]); return; }

    const newParticles: Particle[] = Array.from({ length: particleCount }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: -10 - Math.random() * 20,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      rotation: Math.random() * 360,
      scale: 0.5 + Math.random() * 0.5,
      velocityX: (Math.random() - 0.5) * 3,
      velocityY: 2 + Math.random() * 3,
      shape: ['circle', 'square', 'star'][Math.floor(Math.random() * 3)] as Particle['shape']
    }));
    setParticles(newParticles);

    const timer = setTimeout(() => setParticles([]), duration);
    return () => clearTimeout(timer);
  }, [isActive, duration, particleCount]);

  if (!particles.length) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
      {particles.map(p => (
        <div
          key={p.id}
          className="absolute animate-confetti-fall"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            transform: `rotate(${p.rotation}deg) scale(${p.scale})`,
            animationDuration: `${2 + Math.random() * 2}s`,
            animationDelay: `${Math.random() * 0.5}s`,
            '--drift': `${p.velocityX * 30}px`
          } as React.CSSProperties}
        >
          {p.shape === 'circle' && <div className="w-3 h-3 rounded-full" style={{ backgroundColor: p.color }} />}
          {p.shape === 'square' && <div className="w-3 h-3" style={{ backgroundColor: p.color }} />}
          {p.shape === 'star' && (
            <svg width="12" height="12" viewBox="0 0 24 24" fill={p.color}>
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          )}
        </div>
      ))}
      <style>{`
        @keyframes confetti-fall {
          0% { transform: translateY(0) translateX(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) translateX(var(--drift, 0)) rotate(720deg); opacity: 0; }
        }
        .animate-confetti-fall { animation: confetti-fall linear forwards; }
      `}</style>
    </div>
  );
};

export default Confetti;
