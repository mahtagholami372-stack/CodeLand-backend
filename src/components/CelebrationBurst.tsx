import React from 'react';
import { motion } from 'motion/react';

interface CelebrationBurstProps {
  active: boolean;
}

const PARTICLES = [
  { x: -110, y: -60, color: '#10B981', delay: 0 },
  { x: -75, y: -95, color: '#0EA5E9', delay: 0.04 },
  { x: -35, y: -110, color: '#F59E0B', delay: 0.08 },
  { x: 15, y: -105, color: '#10B981', delay: 0.03 },
  { x: 60, y: -90, color: '#6366F1', delay: 0.06 },
  { x: 105, y: -65, color: '#F59E0B', delay: 0.09 },
  { x: -90, y: -25, color: '#0EA5E9', delay: 0.05 },
  { x: 90, y: -30, color: '#10B981', delay: 0.07 },
];

export const CelebrationBurst: React.FC<CelebrationBurstProps> = ({ active }) => {
  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative flex items-center justify-center h-0 overflow-visible"
    >
      {PARTICLES.map((p, idx) => (
        <motion.span
          key={idx}
          initial={{ opacity: 1, x: 0, y: 0, scale: 0.5 }}
          animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.1, rotate: idx % 2 === 0 ? 90 : -90 }}
          transition={{ duration: 0.9, delay: p.delay, ease: 'easeOut' }}
          className="absolute w-2.5 h-2.5 rounded-sm"
          style={{ backgroundColor: p.color }}
        />
      ))}
    </div>
  );
};
