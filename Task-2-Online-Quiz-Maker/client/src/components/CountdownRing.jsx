import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { playTick } from '../utils/soundFx.js';

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function CountdownRing({
  totalSeconds,
  startedAt,
  paused = false,
  onExpire,
}) {
  const [remaining, setRemaining] = useState(totalSeconds);
  const expiredRef = useRef(false);
  const lastTickRef = useRef(null);

  useEffect(() => {
    expiredRef.current = false;
    lastTickRef.current = null;
    setRemaining(totalSeconds);
  }, [totalSeconds, startedAt]);

  useEffect(() => {
    if (paused || !totalSeconds) return undefined;

    const startMs = startedAt ? new Date(startedAt).getTime() : Date.now();
    const endMs = startMs + totalSeconds * 1000;

    function updateTimer() {
      const secsLeft = Math.max(0, Math.ceil((endMs - Date.now()) / 1000));
      setRemaining(secsLeft);

      if (secsLeft > 0 && secsLeft <= 10 && lastTickRef.current !== secsLeft) {
        lastTickRef.current = secsLeft;
        playTick();
      }

      if (secsLeft <= 0 && !expiredRef.current) {
        expiredRef.current = true;
        if (typeof onExpire === 'function') {
          onExpire();
        }
      }
    }

    updateTimer();
    const interval = setInterval(updateTimer, 250);
    return () => clearInterval(interval);
  }, [totalSeconds, startedAt, paused, onExpire]);

  const progress =
    totalSeconds > 0 ? Math.min(1, Math.max(0, remaining / totalSeconds)) : 0;
  const isCritical = remaining <= 10;
  const isWarning = !isCritical && (progress <= 0.3 || remaining <= 30);

  const strokeColor = isCritical
    ? '#FF5A36'
    : isWarning
      ? '#FFB800'
      : '#00C2A8';

  const textColor = isCritical
    ? 'text-[#FF5A36]'
    : isWarning
      ? 'text-[#B47A00] dark:text-[#FFB800]'
      : 'text-[#0B5B50] dark:text-[#00C2A8]';

  const glowStyle = isCritical
    ? 'shadow-[0_0_16px_rgba(255,90,54,0.45)]'
    : isWarning
      ? 'shadow-[0_0_12px_rgba(255,184,0,0.35)]'
      : '';

  const size = 64;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <motion.div
      animate={
        isCritical && remaining > 0 ? { scale: [1, 1.09, 1] } : { scale: 1 }
      }
      transition={{
        duration: 0.55,
        repeat: isCritical && remaining > 0 ? Infinity : 0,
      }}
      className={`relative inline-flex h-[64px] w-[64px] shrink-0 items-center justify-center rounded-full border-2 border-[#18181B] bg-[#FFFDF7] dark:border-[#32284D] dark:bg-[#0D0A16] ${glowStyle}`}
      aria-label={`Time remaining: ${formatClock(remaining)}`}
      role="timer"
    >
      <svg
        width={size - 4}
        height={size - 4}
        className="-rotate-90"
        viewBox={`0 0 ${size} ${size}`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-zinc-200 dark:text-[#231B38]"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset,stroke] duration-300 ease-linear"
        />
      </svg>
      <span
        className={`absolute font-mono text-[11px] font-bold tabular-nums ${textColor}`}
      >
        {formatClock(remaining)}
      </span>
    </motion.div>
  );
}
