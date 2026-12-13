/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useCallback, useEffect, useRef, useState, type PointerEvent} from 'react';

interface Point {
  x: number;
  y: number;
}

const START_X = 5;
const START_Y = 316;
const MAX_X = 397;
const MIN_Y = 2;
const MAX_Y = 318;

const HOLD_THRESHOLD_MS = 150;
const HOLD_HORIZONTAL_PX_PER_SEC = 180;
const TAP_HORIZONTAL_PX_PER_SEC = 420;
const SHORT_HORIZONTAL_STEP_PX = 40;
const HOLD_VERTICAL_PX_PER_SEC = 160;
const TAP_VERTICAL_PX_PER_SEC = 280;
const SHORT_VERTICAL_STEP_PX = 24;
const DESCEND_VERTICAL_PX_PER_SEC = 160;
const RESTART_KEY_COOLDOWN_MS = 350;
const MAX_ROUND = 10;
const ROUND_1_TIMER_MS = 10000;
const ROUND_2_TIMER_MS = 15000;
const ROUND_3_TIMER_MS = 20000;
const ROUND_4_TIMER_MS = 20000;
const ROUND_5_TIMER_MS = 22000;
const ROUND_6_TIMER_MS = 30000;
const ROUND_7_TIMER_MS = 30000;
const ROUND_8_TIMER_MS = 35000;
const ROUND_9_TIMER_MS = 35000;
const ROUND_10_TIMER_MS = 50000;
const IDLE_LOSS_MS = 1000;
const ROUND_1_LINE_COLOR = '#FF7A18';
const ROUND_2_LINE_COLOR = '#FFD60A';
const ROUND_3_LINE_COLOR = '#EF4444';
const ROUND_4_LINE_COLOR = '#22C55E';
const ROUND_5_LINE_COLOR = '#3B82F6';
const ROUND_6_LINE_COLOR = '#FFFFFF';
const ROUND_7_LINE_COLOR = '#8B5CF6';
const ROUND_8_LINE_COLOR = '#A855F7';
const ROUND_9_LINE_COLOR = '#39FF14';
const ROUND_10_LINE_COLOR = '#B91C1C';

const getRoundDurationMs = (roundNumber: number) => {
  if (roundNumber === 1) return ROUND_1_TIMER_MS;
  if (roundNumber === 2) return ROUND_2_TIMER_MS;
  if (roundNumber === 3) return ROUND_3_TIMER_MS;
  if (roundNumber === 4) return ROUND_4_TIMER_MS;
  if (roundNumber === 5) return ROUND_5_TIMER_MS;
  if (roundNumber === 6) return ROUND_6_TIMER_MS;
  if (roundNumber === 7) return ROUND_7_TIMER_MS;
  if (roundNumber === 8) return ROUND_8_TIMER_MS;
  if (roundNumber === 9) return ROUND_9_TIMER_MS;
  return ROUND_10_TIMER_MS;
};

const getRoundLineColor = (roundNumber: number) => {
  if (roundNumber === 1) return ROUND_1_LINE_COLOR;
  if (roundNumber === 2) return ROUND_2_LINE_COLOR;
  if (roundNumber === 3) return ROUND_3_LINE_COLOR;
  if (roundNumber === 4) return ROUND_4_LINE_COLOR;
  if (roundNumber === 5) return ROUND_5_LINE_COLOR;
  if (roundNumber === 6) return ROUND_6_LINE_COLOR;
  if (roundNumber === 7) return ROUND_7_LINE_COLOR;
  if (roundNumber === 8) return ROUND_8_LINE_COLOR;
  if (roundNumber === 9) return ROUND_9_LINE_COLOR;
  return ROUND_10_LINE_COLOR;
};

const getRoundNoticeTextClass = (roundNumber: number) => {
  if (roundNumber === 1) return 'text-[#FF7A18]';
  if (roundNumber === 2) return 'text-[#FFD60A]';
  if (roundNumber === 3) return 'text-[#EF4444]';
  if (roundNumber === 4) return 'text-[#22C55E]';
  if (roundNumber === 5) return 'text-[#3B82F6]';
  if (roundNumber === 6) return 'text-white';
  if (roundNumber === 7) return 'text-[#8B5CF6]';
  if (roundNumber === 8) return 'text-[#A855F7]';
  if (roundNumber === 9) return 'text-[#39FF14]';
  return 'text-[#B91C1C]';
};

const INITIAL_POINTS: Point[] = [{x: START_X, y: START_Y}];

const CELEBRATION_SPARKS = [
  'top-8 left-10 bg-[#FF7A18] animate-bounce',
  'top-10 right-12 bg-[#FFD60A] animate-pulse',
  'top-20 left-20 bg-[#39FF14] animate-ping',
  'top-16 right-24 bg-[#3B82F6] animate-bounce',
  'bottom-14 left-12 bg-[#A855F7] animate-pulse',
  'bottom-12 right-14 bg-[#EF4444] animate-bounce',
  'bottom-20 left-24 bg-white animate-ping',
  'bottom-20 right-20 bg-[#22C55E] animate-pulse',
  'top-12 left-1/2 -translate-x-10 bg-[#FFD60A] animate-bounce',
  'bottom-10 left-1/2 translate-x-8 bg-[#FF7A18] animate-ping',
];

export default function App() {
  const [points, setPoints] = useState<Point[]>(INITIAL_POINTS);
  const [round, setRound] = useState(1);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isGameWon, setIsGameWon] = useState(false);
  const [gameOverReason, setGameOverReason] = useState<string | null>(null);
  const [roundNotice, setRoundNotice] = useState<number | null>(null);
  const [remainingTenths, setRemainingTenths] = useState(
    getRoundDurationMs(1) / 100,
  );

  const pointsRef = useRef<Point[]>(INITIAL_POINTS);
  const roundRef = useRef(1);
  const gameOverRef = useRef(false);
  const victoryRef = useRef(false);
  const endStateAtRef = useRef(0);
  const roundNoticeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const timerRafRef = useRef<number | null>(null);
  const timerEndAtRef = useRef<number | null>(null);
  const timerStartedRef = useRef(false);
  const pauseStartedAtRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // First part pointer state
  const pointerPressStartRef = useRef<number | null>(null);
  const pointerWasAtCornerRef = useRef(false);
  const pointerDescentTargetXRef = useRef<number | null>(null);
  const isPointerPressingRef = useRef(false);
  const isPointerHoldingRef = useRef(false);

  // Space bar state
  const spacePressStartRef = useRef<number | null>(null);
  const spaceWasAtCornerRef = useRef(false);
  const spaceDescentTargetXRef = useRef<number | null>(null);
  const isSpacePressingRef = useRef(false);
  const isSpaceHoldingRef = useRef(false);

  // Third part pointer & Shift key state
  const thirdTargetYRef = useRef<number | null>(null);
  const isThirdPressingRef = useRef(false);
  const isShiftPressingRef = useRef(false);
  const isDescendingRef = useRef(false);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext})
        .webkitAudioContext;
    if (!AudioContextCtor) return null;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContextCtor();
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const playGameOverSound = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.24);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.28);
    } catch {
      // Ignore audio errors if playback is blocked
    }
  }, [ensureAudioContext]);

  const playRoundWinSound = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.08;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.12, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        osc.stop(start + 0.24);
      });
    } catch {
      // Ignore audio errors if playback is blocked
    }
  }, [ensureAudioContext]);

  const playVictoryFanfare = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.09;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        osc.stop(start + 0.38);
      });
    } catch {
      // Ignore audio errors if playback is blocked
    }
  }, [ensureAudioContext]);

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastTimeRef.current = null;
    isDescendingRef.current = false;
  }, []);

  const clearAllInputs = useCallback(() => {
    isPointerPressingRef.current = false;
    isPointerHoldingRef.current = false;
    pointerPressStartRef.current = null;
    pointerDescentTargetXRef.current = null;
    isSpacePressingRef.current = false;
    isSpaceHoldingRef.current = false;
    spacePressStartRef.current = null;
    spaceDescentTargetXRef.current = null;
    thirdTargetYRef.current = null;
    isThirdPressingRef.current = false;
    isShiftPressingRef.current = false;
  }, []);

  const commitPoints = useCallback((next: Point[]) => {
    pointsRef.current = next;
    setPoints(next);
  }, []);

  const isAnyControlPressed = useCallback(() => {
    return (
      isPointerPressingRef.current ||
      isSpacePressingRef.current ||
      isThirdPressingRef.current ||
      isShiftPressingRef.current
    );
  }, []);

  const stopCountdownTimer = useCallback(() => {
    if (timerRafRef.current !== null) {
      cancelAnimationFrame(timerRafRef.current);
      timerRafRef.current = null;
    }
    timerEndAtRef.current = null;
    pauseStartedAtRef.current = null;
  }, []);

  const clearRoundNotice = useCallback(() => {
    if (roundNoticeTimerRef.current !== null) {
      window.clearTimeout(roundNoticeTimerRef.current);
      roundNoticeTimerRef.current = null;
    }
    setRoundNotice(null);
  }, []);

  const triggerGameOver = useCallback(
    (reason?: string) => {
      if (gameOverRef.current || victoryRef.current) return;
      stopAnimation();
      stopCountdownTimer();
      clearAllInputs();
      clearRoundNotice();
      gameOverRef.current = true;
      endStateAtRef.current = performance.now();
      setGameOverReason(reason ?? null);
      setIsGameOver(true);
      playGameOverSound();
    },
    [
      clearAllInputs,
      clearRoundNotice,
      playGameOverSound,
      stopAnimation,
      stopCountdownTimer,
    ],
  );

  const triggerGrandVictory = useCallback(() => {
    if (gameOverRef.current || victoryRef.current) return;
    stopAnimation();
    stopCountdownTimer();
    clearAllInputs();
    clearRoundNotice();
    victoryRef.current = true;
    endStateAtRef.current = performance.now();
    setIsGameWon(true);
    playVictoryFanfare();
  }, [
    clearAllInputs,
    clearRoundNotice,
    playVictoryFanfare,
    stopAnimation,
    stopCountdownTimer,
  ]);

  const resetRoundBoard = useCallback(
    (targetRound: number) => {
      stopAnimation();
      stopCountdownTimer();
      clearAllInputs();
      timerStartedRef.current = false;
      pauseStartedAtRef.current = null;
      setRemainingTenths(getRoundDurationMs(targetRound) / 100);
      gameOverRef.current = false;
      victoryRef.current = false;
      setGameOverReason(null);
      setIsGameOver(false);
      setIsGameWon(false);
      commitPoints(INITIAL_POINTS);
    },
    [clearAllInputs, commitPoints, stopAnimation, stopCountdownTimer],
  );

  const advanceToNextRound = useCallback(() => {
    if (gameOverRef.current || victoryRef.current) return;
    const nextRound = roundRef.current + 1;
    roundRef.current = nextRound;
    setRound(nextRound);
    resetRoundBoard(nextRound);
    clearRoundNotice();
    setRoundNotice(nextRound);
    roundNoticeTimerRef.current = window.setTimeout(() => {
      roundNoticeTimerRef.current = null;
      setRoundNotice(null);
    }, 1100);
    playRoundWinSound();
  }, [clearRoundNotice, playRoundWinSound, resetRoundBoard]);

  const startCountdownTimer = useCallback(() => {
    if (timerStartedRef.current || gameOverRef.current || victoryRef.current) {
      return;
    }
    clearRoundNotice();
    const startNow = performance.now();
    const durationMs = getRoundDurationMs(roundRef.current);
    timerStartedRef.current = true;
    timerEndAtRef.current = startNow + durationMs;
    pauseStartedAtRef.current = isAnyControlPressed() ? null : startNow;
    setRemainingTenths(durationMs / 100);

    const tick = (now: number) => {
      if (
        gameOverRef.current ||
        victoryRef.current ||
        timerEndAtRef.current === null
      ) {
        stopCountdownTimer();
        return;
      }

      if (isAnyControlPressed() || isDescendingRef.current) {
        pauseStartedAtRef.current = null;
      } else {
        if (pauseStartedAtRef.current === null) {
          pauseStartedAtRef.current = now;
        }
        if (now - pauseStartedAtRef.current >= IDLE_LOSS_MS) {
          triggerGameOver('Paused Too Long');
          return;
        }
      }

      const leftMs = Math.max(0, timerEndAtRef.current - now);
      const nextTenths = Math.ceil(leftMs / 100);
      setRemainingTenths((prev) => (prev === nextTenths ? prev : nextTenths));

      if (leftMs <= 0) {
        if (roundRef.current >= MAX_ROUND) {
          triggerGrandVictory();
        } else {
          advanceToNextRound();
        }
        return;
      }

      timerRafRef.current = requestAnimationFrame(tick);
    };

    timerRafRef.current = requestAnimationFrame(tick);
  }, [
    advanceToNextRound,
    clearRoundNotice,
    isAnyControlPressed,
    stopCountdownTimer,
    triggerGameOver,
    triggerGrandVictory,
  ]);

  const handleRestart = useCallback(() => {
    clearRoundNotice();
    roundRef.current = 1;
    setRound(1);
    resetRoundBoard(1);
  }, [clearRoundNotice, resetRoundBoard]);

  const hasHorizontalLine = useCallback(() => {
    const pts = pointsRef.current;
    return pts.length >= 2 && pts[1].x > START_X;
  }, []);

  const isAtResetCorner = useCallback(() => {
    const pts = pointsRef.current;
    const tip = pts[pts.length - 1];
    if (tip.x < MAX_X - 0.5) return false;
    return tip.y <= MIN_Y + 0.5 || (pts.length > 2 && tip.y >= START_Y - 0.5);
  }, []);

  const advanceHorizontalBy = useCallback(
    (deltaPx: number) => {
      const pts = pointsRef.current;
      const tip = pts[pts.length - 1];
      const nextX = Math.min(MAX_X, tip.x + deltaPx);

      if (!timerStartedRef.current && nextX > START_X) {
        startCountdownTimer();
      }

      if (pts.length === 1) {
        commitPoints([pts[0], {x: nextX, y: tip.y}]);
      } else {
        const prev = pts[pts.length - 2];
        const isLastHorizontal = prev.y === tip.y;
        if (isLastHorizontal) {
          commitPoints([...pts.slice(0, -1), {x: nextX, y: tip.y}]);
        } else {
          commitPoints([...pts, {x: nextX, y: tip.y}]);
        }
      }

      return nextX;
    },
    [commitPoints, startCountdownTimer],
  );

  const advanceVerticalBy = useCallback(
    (deltaPx: number) => {
      const pts = pointsRef.current;
      const tip = pts[pts.length - 1];
      const nextY = Math.max(MIN_Y, tip.y - deltaPx);

      if (pts.length === 1) {
        return tip.y;
      }

      const prev = pts[pts.length - 2];
      const isLastVertical = prev.x === tip.x;
      if (isLastVertical) {
        commitPoints([...pts.slice(0, -1), {x: tip.x, y: nextY}]);
      } else {
        commitPoints([...pts, {x: tip.x, y: nextY}]);
      }

      return nextY;
    },
    [commitPoints],
  );

  const descendVerticalBy = useCallback(
    (deltaPx: number) => {
      const pts = pointsRef.current;
      const tip = pts[pts.length - 1];
      const nextY = Math.min(MAX_Y, tip.y + deltaPx);

      if (pts.length === 1) {
        return tip.y;
      }

      const prev = pts[pts.length - 2];
      const isLastVertical = prev.x === tip.x;
      if (isLastVertical) {
        commitPoints([...pts.slice(0, -1), {x: tip.x, y: nextY}]);
      } else {
        commitPoints([...pts, {x: tip.x, y: nextY}]);
      }

      return nextY;
    },
    [commitPoints],
  );

  const animateVerticalDescend = useCallback(() => {
    if (gameOverRef.current || victoryRef.current) return;
    const pts = pointsRef.current;
    const tip = pts[pts.length - 1];
    if (tip.y >= START_Y) return;

    stopAnimation();
    isDescendingRef.current = true;
    pauseStartedAtRef.current = null;
    const step = (now: number) => {
      if (gameOverRef.current || victoryRef.current) {
        stopAnimation();
        return;
      }
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      const nextY = descendVerticalBy(DESCEND_VERTICAL_PX_PER_SEC * dt);
      if (nextY >= MAX_Y) {
        triggerGameOver('Touched Bottom');
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, [descendVerticalBy, stopAnimation, triggerGameOver]);

  const animateHorizontalShortStep = useCallback(
    (targetX: number) => {
      if (gameOverRef.current || victoryRef.current) return;
      stopAnimation();
      const clampedTargetX = Math.min(MAX_X, targetX);
      const step = (now: number) => {
        if (gameOverRef.current || victoryRef.current) {
          stopAnimation();
          return;
        }
        if (lastTimeRef.current === null) {
          lastTimeRef.current = now;
        }
        const dt = (now - lastTimeRef.current) / 1000;
        lastTimeRef.current = now;

        const pts = pointsRef.current;
        const currentX = pts[pts.length - 1].x;
        const remaining = Math.max(0, clampedTargetX - currentX);
        if (remaining <= 0) {
          stopAnimation();
          return;
        }

        const delta = Math.min(TAP_HORIZONTAL_PX_PER_SEC * dt, remaining);
        const nextX = advanceHorizontalBy(delta);
        if (nextX >= MAX_X) {
          triggerGameOver('Touched Right');
          return;
        }
        if (nextX >= clampedTargetX) {
          stopAnimation();
          return;
        }

        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [advanceHorizontalBy, stopAnimation, triggerGameOver],
  );

  const animateVerticalShortStep = useCallback(
    (targetY: number) => {
      if (gameOverRef.current || victoryRef.current) return;
      stopAnimation();
      const clampedTargetY = Math.max(MIN_Y, targetY);
      const step = (now: number) => {
        if (gameOverRef.current || victoryRef.current) {
          stopAnimation();
          return;
        }
        if (lastTimeRef.current === null) {
          lastTimeRef.current = now;
        }
        const dt = (now - lastTimeRef.current) / 1000;
        lastTimeRef.current = now;

        const pts = pointsRef.current;
        const currentY = pts[pts.length - 1].y;
        const remaining = Math.max(0, currentY - clampedTargetY);
        if (remaining <= 0) {
          stopAnimation();
          return;
        }

        const delta = Math.min(TAP_VERTICAL_PX_PER_SEC * dt, remaining);
        const nextY = advanceVerticalBy(delta);
        if (nextY <= MIN_Y) {
          triggerGameOver('Touched Top');
          return;
        }
        if (nextY <= clampedTargetY) {
          stopAnimation();
          return;
        }

        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [advanceVerticalBy, stopAnimation, triggerGameOver],
  );

  const startFirstHoldLoop = useCallback(() => {
    stopAnimation();
    const step = (now: number) => {
      if (
        !isPointerPressingRef.current ||
        gameOverRef.current ||
        victoryRef.current
      ) {
        stopAnimation();
        return;
      }

      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      const elapsed =
        pointerPressStartRef.current !== null
          ? now - pointerPressStartRef.current
          : 0;
      const interruptedDescent = pointerDescentTargetXRef.current !== null;

      if (interruptedDescent || elapsed >= HOLD_THRESHOLD_MS) {
        if (!isPointerHoldingRef.current) {
          isPointerHoldingRef.current = true;
          if (!interruptedDescent && pointerWasAtCornerRef.current) {
            commitPoints(INITIAL_POINTS);
          }
        }
        const nextX = advanceHorizontalBy(HOLD_HORIZONTAL_PX_PER_SEC * dt);
        if (nextX >= MAX_X) {
          triggerGameOver('Touched Right');
          return;
        }
      }

      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, [advanceHorizontalBy, commitPoints, stopAnimation, triggerGameOver]);

  const startSpaceHoldLoop = useCallback(() => {
    stopAnimation();
    lastTimeRef.current = performance.now();
    const step = (now: number) => {
      if (
        !isSpacePressingRef.current ||
        gameOverRef.current ||
        victoryRef.current
      ) {
        stopAnimation();
        return;
      }

      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      const interruptedDescent = spaceDescentTargetXRef.current !== null;

      if (!isSpaceHoldingRef.current) {
        isSpaceHoldingRef.current = true;
        if (!interruptedDescent && spaceWasAtCornerRef.current) {
          commitPoints(INITIAL_POINTS);
        }
      }

      const nextX = advanceHorizontalBy(HOLD_HORIZONTAL_PX_PER_SEC * dt);
      if (nextX >= MAX_X) {
        triggerGameOver('Touched Right');
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, [advanceHorizontalBy, commitPoints, stopAnimation, triggerGameOver]);

  const startThirdHoldLoop = useCallback(() => {
    stopAnimation();
    const step = (now: number) => {
      if (
        !isThirdPressingRef.current ||
        gameOverRef.current ||
        victoryRef.current
      ) {
        stopAnimation();
        return;
      }

      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      const nextY = advanceVerticalBy(HOLD_VERTICAL_PX_PER_SEC * dt);
      if (nextY <= MIN_Y) {
        triggerGameOver('Touched Top');
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, [advanceVerticalBy, stopAnimation, triggerGameOver]);

  // First part handlers (press-and-hold when idle; while descending, pressing immediately extends a short horizontal distance)
  const handleFirstPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (gameOverRef.current || victoryRef.current) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    ensureAudioContext();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable for synthetic events
    }

    const wasDescending = isDescendingRef.current;
    const tip = pointsRef.current[pointsRef.current.length - 1];

    isPointerPressingRef.current = true;
    pauseStartedAtRef.current = null;
    isPointerHoldingRef.current = false;
    pointerPressStartRef.current = performance.now();
    pointerWasAtCornerRef.current = !wasDescending && isAtResetCorner();
    pointerDescentTargetXRef.current = wasDescending
      ? Math.min(MAX_X, tip.x + SHORT_HORIZONTAL_STEP_PX)
      : null;
    startFirstHoldLoop();
  };

  const handleFirstPointerEnd = () => {
    if (!isPointerPressingRef.current) return;
    const wasHolding = isPointerHoldingRef.current;
    const descentTargetX = pointerDescentTargetXRef.current;

    isPointerPressingRef.current = false;
    isPointerHoldingRef.current = false;
    pointerPressStartRef.current = null;
    pointerDescentTargetXRef.current = null;
    stopAnimation();

    if (gameOverRef.current || victoryRef.current) return;

    if (timerStartedRef.current && !isAnyControlPressed()) {
      pauseStartedAtRef.current = performance.now();
    }

    if (descentTargetX !== null) {
      const currentX = pointsRef.current[pointsRef.current.length - 1].x;
      if (currentX < descentTargetX) {
        animateHorizontalShortStep(descentTargetX);
      }
      return;
    }

    if (wasHolding) {
      animateVerticalDescend();
    }
  };

  // Third part handlers (moves upward in proportion to press duration with a small minimum step; ignored while descending)
  const handleThirdPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (gameOverRef.current || victoryRef.current || isDescendingRef.current) {
      return;
    }
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (!hasHorizontalLine()) return;

    ensureAudioContext();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable for synthetic events
    }

    const currentY = pointsRef.current[pointsRef.current.length - 1].y;
    thirdTargetYRef.current = Math.max(MIN_Y, currentY - SHORT_VERTICAL_STEP_PX);
    isThirdPressingRef.current = true;
    pauseStartedAtRef.current = null;
    startThirdHoldLoop();
  };

  const handleThirdPointerEnd = () => {
    if (!isThirdPressingRef.current) return;
    const targetY = thirdTargetYRef.current;
    thirdTargetYRef.current = null;
    isThirdPressingRef.current = false;
    stopAnimation();

    if (gameOverRef.current || victoryRef.current || targetY === null) return;

    if (timerStartedRef.current && !isAnyControlPressed()) {
      pauseStartedAtRef.current = performance.now();
    }

    const currentY = pointsRef.current[pointsRef.current.length - 1].y;
    if (currentY > targetY) {
      animateVerticalShortStep(targetY);
    }
  };

  const handleThirdKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (gameOverRef.current || victoryRef.current || isDescendingRef.current) {
      return;
    }
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault();
      if (!hasHorizontalLine()) return;
      ensureAudioContext();
      const currentY = pointsRef.current[pointsRef.current.length - 1].y;
      thirdTargetYRef.current = Math.max(MIN_Y, currentY - SHORT_VERTICAL_STEP_PX);
      isThirdPressingRef.current = true;
      pauseStartedAtRef.current = null;
      startThirdHoldLoop();
    }
  };

  const handleThirdKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const targetY = thirdTargetYRef.current;
      thirdTargetYRef.current = null;
      isThirdPressingRef.current = false;
      stopAnimation();

      if (gameOverRef.current || victoryRef.current || targetY === null) return;

      if (timerStartedRef.current && !isAnyControlPressed()) {
        pauseStartedAtRef.current = performance.now();
      }

      const currentY = pointsRef.current[pointsRef.current.length - 1].y;
      if (currentY > targetY) {
        animateVerticalShortStep(targetY);
      }
    }
  };

  useEffect(() => {
    const isShiftKey = (e: KeyboardEvent) =>
      e.key === 'Shift' || e.code === 'ShiftLeft' || e.code === 'ShiftRight';

    const onKeyDown = (e: KeyboardEvent) => {
      if (gameOverRef.current || victoryRef.current) {
        if (
          (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') &&
          !e.repeat &&
          performance.now() - endStateAtRef.current >= RESTART_KEY_COOLDOWN_MS
        ) {
          e.preventDefault();
          handleRestart();
        }
        return;
      }

      if (isShiftKey(e)) {
        if (e.repeat || isShiftPressingRef.current || isDescendingRef.current) {
          return;
        }
        if (!hasHorizontalLine()) return;

        ensureAudioContext();

        const currentY = pointsRef.current[pointsRef.current.length - 1].y;
        thirdTargetYRef.current = Math.max(
          MIN_Y,
          currentY - SHORT_VERTICAL_STEP_PX,
        );
        isShiftPressingRef.current = true;
        isThirdPressingRef.current = true;
        pauseStartedAtRef.current = null;
        startThirdHoldLoop();
        return;
      }

      if (e.code !== 'Space' && e.key !== ' ') return;
      e.preventDefault();
      if (e.repeat || isSpacePressingRef.current) return;

      ensureAudioContext();

      const wasDescending = isDescendingRef.current;
      const tip = pointsRef.current[pointsRef.current.length - 1];

      isSpacePressingRef.current = true;
      pauseStartedAtRef.current = null;
      isSpaceHoldingRef.current = false;
      spacePressStartRef.current = performance.now();
      spaceWasAtCornerRef.current = !wasDescending && isAtResetCorner();
      spaceDescentTargetXRef.current = wasDescending
        ? Math.min(MAX_X, tip.x + SHORT_HORIZONTAL_STEP_PX)
        : null;
      startSpaceHoldLoop();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (isShiftKey(e)) {
        if (!isShiftPressingRef.current) return;

        const targetY = thirdTargetYRef.current;
        thirdTargetYRef.current = null;
        isShiftPressingRef.current = false;
        isThirdPressingRef.current = false;
        if (!isSpacePressingRef.current && !isPointerPressingRef.current) {
          stopAnimation();
          if (!gameOverRef.current && !victoryRef.current && targetY !== null) {
            if (timerStartedRef.current && !isAnyControlPressed()) {
              pauseStartedAtRef.current = performance.now();
            }
            const currentY = pointsRef.current[pointsRef.current.length - 1].y;
            if (currentY > targetY) {
              animateVerticalShortStep(targetY);
            }
          }
        }
        return;
      }

      if (e.code !== 'Space' && e.key !== ' ') return;
      e.preventDefault();
      if (!isSpacePressingRef.current) return;

      isSpacePressingRef.current = false;
      const descentTargetX = spaceDescentTargetXRef.current;
      const lastAppliedAt = lastTimeRef.current ?? spacePressStartRef.current;

      isSpaceHoldingRef.current = false;
      spacePressStartRef.current = null;
      spaceDescentTargetXRef.current = null;
      stopAnimation();

      if (gameOverRef.current || victoryRef.current) return;

      if (timerStartedRef.current && !isAnyControlPressed()) {
        pauseStartedAtRef.current = performance.now();
      }

      if (lastAppliedAt !== null) {
        const remainingDt = Math.max(
          0,
          (performance.now() - lastAppliedAt) / 1000,
        );
        if (remainingDt > 0) {
          const nextX = advanceHorizontalBy(
            HOLD_HORIZONTAL_PX_PER_SEC * remainingDt,
          );
          if (nextX >= MAX_X) {
            triggerGameOver('Touched Right');
            return;
          }
        }
      }

      if (descentTargetX !== null) {
        const currentX = pointsRef.current[pointsRef.current.length - 1].x;
        if (currentX < descentTargetX) {
          animateHorizontalShortStep(descentTargetX);
        }
        return;
      }

      animateVerticalDescend();
    };

    const onWindowBlur = () => {
      clearAllInputs();
      stopAnimation();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      stopAnimation();
    };
  }, [
    advanceHorizontalBy,
    animateHorizontalShortStep,
    animateVerticalDescend,
    animateVerticalShortStep,
    clearAllInputs,
    ensureAudioContext,
    handleRestart,
    hasHorizontalLine,
    isAnyControlPressed,
    isAtResetCorner,
    startSpaceHoldLoop,
    startThirdHoldLoop,
    stopAnimation,
    triggerGameOver,
  ]);

  useEffect(() => {
    return () => {
      stopCountdownTimer();
      clearRoundNotice();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [clearRoundNotice, stopCountdownTimer]);

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const formattedTime = (remainingTenths / 10).toFixed(1);

  return (
    <main
      className="flex min-h-screen w-full items-center justify-center bg-white"
      aria-label="White screen with centered panel"
    >
      <div
        className="flex h-80 w-136 gap-1.5"
        aria-label="Centered shape divided into three parts"
      >
        <button
          type="button"
          onPointerDown={handleFirstPointerDown}
          onPointerUp={handleFirstPointerEnd}
          onPointerCancel={handleFirstPointerEnd}
          className="h-full flex-1 cursor-pointer appearance-none border-0 bg-[#E85D04] p-0 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D04]"
          aria-label="First part (Plyneer Ember Orange) — press and hold, or press Space bar, to continue line horizontally"
        />
        <div
          className="relative h-full flex-[6] overflow-hidden bg-[#1C1C1E]"
          aria-label="Second part (Dark charcoal)"
        >
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 399 320"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <circle cx={4} cy={316} r={2} fill={getRoundLineColor(round)} />
            {points.length >= 2 && (
              <polyline
                points={polylinePoints}
                fill="none"
                stroke={getRoundLineColor(round)}
                strokeWidth={4}
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            )}
          </svg>
          <div
            className="pointer-events-none absolute top-2.5 left-3 select-none"
            aria-label={`Round ${round}`}
          >
            <span className="font-mono text-xs font-medium tracking-wider text-white/60 uppercase">
              Round {round}
            </span>
          </div>
          <div
            className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 select-none"
            aria-label={`Timer: ${formattedTime} seconds remaining`}
          >
            <span className="font-mono text-sm font-semibold tracking-wider text-[#FF7A18] tabular-nums">
              {formattedTime}s
            </span>
          </div>
          {roundNotice !== null && !isGameOver && !isGameWon && (
            <div
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 select-none"
              aria-live="polite"
            >
              <p className="text-xs font-semibold tracking-[0.2em] text-white/70 uppercase">
                Round {roundNotice - 1} Won
              </p>
              <p
                className={`text-xl font-bold tracking-[0.22em] uppercase ${getRoundNoticeTextClass(roundNotice)}`}
              >
                Round {roundNotice}
              </p>
            </div>
          )}
          {isGameWon && (
            <div
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 overflow-hidden bg-[#1C1C1E]/90 backdrop-blur-[1px]"
              role="dialog"
              aria-label="Victory — all 10 rounds complete"
            >
              {CELEBRATION_SPARKS.map((sparkClass, idx) => (
                <span
                  key={idx}
                  aria-hidden="true"
                  className={`pointer-events-none absolute h-2 w-2 rounded-full opacity-85 ${sparkClass}`}
                />
              ))}
              <div className="relative flex flex-col items-center gap-1 text-center">
                <p className="text-xs font-semibold tracking-[0.22em] text-[#FFD60A] uppercase">
                  All {MAX_ROUND} Rounds Complete
                </p>
                <p className="text-2xl font-bold tracking-[0.22em] text-white uppercase">
                  You Win!
                </p>
              </div>
              <button
                type="button"
                onClick={handleRestart}
                className="relative cursor-pointer border border-[#FF7A18]/50 bg-[#E85D04] px-5 py-2 text-xs font-semibold tracking-[0.16em] text-white uppercase transition-colors hover:bg-[#FF7A18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7A18]"
              >
                Play Again
              </button>
            </div>
          )}
          {isGameOver && (
            <div
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[#1C1C1E]/85 backdrop-blur-[1px]"
              role="dialog"
              aria-label="Game over"
            >
              <div className="flex flex-col items-center gap-1">
                {gameOverReason && (
                  <p className="text-xs font-semibold tracking-[0.2em] text-white/70 uppercase">
                    {gameOverReason}
                  </p>
                )}
                <p className="text-2xl font-bold tracking-[0.22em] text-[#FF7A18] uppercase">
                  Game Over
                </p>
              </div>
              <button
                type="button"
                onClick={handleRestart}
                className="cursor-pointer border border-[#FF7A18]/50 bg-[#E85D04] px-5 py-2 text-xs font-semibold tracking-[0.16em] text-white uppercase transition-colors hover:bg-[#FF7A18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7A18]"
              >
                {round > 1 ? 'Back to Round 1' : 'Play Again'}
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          onPointerDown={handleThirdPointerDown}
          onPointerUp={handleThirdPointerEnd}
          onPointerCancel={handleThirdPointerEnd}
          onKeyDown={handleThirdKeyDown}
          onKeyUp={handleThirdKeyUp}
          className="h-full flex-1 cursor-pointer appearance-none border-0 bg-[#E85D04] p-0 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D04]"
          aria-label="Third part (Plyneer Ember Orange) — press and hold, or hold Shift key, to extend line upward in proportion to press duration"
        />
      </div>
    </main>
  );
}
