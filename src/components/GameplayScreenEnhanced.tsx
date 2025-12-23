import React, { useState, useEffect, useCallback, useRef } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { ArrowLeft, Play, RotateCcw, CheckCircle, Sparkles, Zap, TrendingUp, AlertCircle, Target } from 'lucide-react';
import { snapAngleToIncrement } from '../utils/physics';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { SimulationCanvas } from './game/SimulationCanvas';
import { DraggableElement, DraggableElementProps } from './game/DraggableElement';
import { HintSystem } from './game/HintSystem';
import { AngleMeter, RefractiveIndexSlider, FocalLengthSlider, RGBControlPanel, PhaseControl } from './game/LevelControls';
import RefractionControls from './game/RefractionControls';
import { RequirementsChecklist } from './game/RequirementsChecklist';
import { OpticalElement, Point, SimulationResult, calculateScore, getElementLine } from '../utils/physics';
import { getLevelTheme } from '../utils/levelThemes';
import { motion, AnimatePresence } from 'motion/react';
import { placeTarget } from '../game/engine/targetPlacement';
import { Vec2 } from '../game/geometry/vec2';
import { calculateSpotSize } from '../utils/spotSize';
import { computeFocalLength } from '../game/physics/lens';
import { computeImagePoint } from '../game/physics/thinLens';
import type { LensGeometry } from '../game/physics/lens';
import { GameFeedback } from './game/GameFeedback';
import { playMirrorClick, playErrorPop, isSoundMuted } from '../utils/sounds';
import { calcSpeedBonus } from '../core/scoring/speedBonus';
import { LuminaHint, getRandomHintMessage } from './LuminaHint';
import { GameSettings } from './game/GameSettings';
import { getSettings, type GameSettings as GameSettingsType } from '../utils/settings';
import { Settings } from 'lucide-react';
import { Luma } from './Luma';
import { TimeUpModal } from './game/TimeUpModal';
import { 
  updateWorldProgress,
  updateMissionProgress,
  updatePlayerStats,
  saveAttemptResult,
  getWorldIdFromLevelId
} from '../services/gameDataService';
import { getAvailableChallenges, checkCompletedChallenges, calculateChallengeBonusXP } from '../utils/miniChallenges';
import { PrismControls } from './ui/panels/PrismControls';
import { getPrismLevelByIndex } from '../worlds/prismGarden/levels';

interface GameplayScreenEnhancedProps {
  levelId: number;
  onComplete: (result: {
    isCorrect: boolean;
    score: number;
    timeRemaining: number;
    hintsUsed: number;
    stars: number;
    mirrorRotations?: number;
    timeSpent?: number;
    isFirstAttempt?: boolean;
    totalAttempts?: number;
    accuracy?: number;
    simulationResult?: SimulationResult;
  }) => void;
  onBack: () => void;
  timeLimit?: number;
  moveLimit?: number | null;
}

export function GameplayScreenEnhanced({
  levelId,
  onComplete,
  onBack,
  timeLimit = 120,
  moveLimit = null,
}: GameplayScreenEnhancedProps) {
  const [showSettings, setShowSettings] = React.useState(false);
  const [gameSettings, setGameSettings] = React.useState<GameSettingsType>(getSettings());
  const theme = getLevelTheme(levelId);
  const [elements, setElements] = useState<OpticalElement[]>([]);
  const [step, setStep] = useState<'predict' | 'simulate' | 'compare'>('predict');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(theme.timeLimit);
  const [isPaused, setIsPaused] = useState(false);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [simulationSpeed, setSimulationSpeed] = useState(1);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0); // Track failures for visual hints
  const [totalAttempts, setTotalAttempts] = useState(0); // Track total attempts (never resets)
  const [elementHistory, setElementHistory] = useState<OpticalElement[][]>([]); // For undo functionality
  const [mirrorRotations, setMirrorRotations] = useState(0); // Track mirror rotations for challenges
  const [startTime, setStartTime] = useState(Date.now()); // Track start time for speed challenges
  const [isFirstAttempt, setIsFirstAttempt] = useState(true); // Track if this is first attempt
  
  // Story components removed - story screens are now separate routes
  // No story overlays in gameplay screen
  const [feedbackState, setFeedbackState] = useState<boolean | null>(null);
  const [screenShake, setScreenShake] = useState(false);
  const [showLuminaHint, setShowLuminaHint] = useState(false);
  const [luminaHintMessage, setLuminaHintMessage] = useState('');
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [showTimeUpModal, setShowTimeUpModal] = useState(false);
  const [gameMessage, setGameMessage] = useState<string>('');
  const [showGameMessage, setShowGameMessage] = useState(false);
  const [lastElementCount, setLastElementCount] = useState(0);
  const [isRetryAfterSuccess, setIsRetryAfterSuccess] = useState(false); // Track if retrying after successful completion
  
  // Check if level was previously completed successfully (for retry bonus)
  useEffect(() => {
    const completedLevels = JSON.parse(localStorage.getItem('completedLevels') || '[]');
    if (completedLevels.includes(levelId)) {
      setIsRetryAfterSuccess(true);
    }
  }, [levelId]);
  
  // Level-specific control states
  const [currentAngle, setCurrentAngle] = useState(45);
  const [refractiveIndex, setRefractiveIndex] = useState(1.5);
  const [focalLength, setFocalLength] = useState(100);
  const [phase, setPhase] = useState(0);
  const [rgbColor, setRgbColor] = useState({ red: 255, green: 255, blue: 255 });
  

  // Target randomization state - use timestamp for true randomness each load/refresh
  const [targetAttempt, setTargetAttempt] = useState<number>(() => {
    // Always generate a new random attempt on each page load/refresh
    // Use timestamp + random number for true randomness
    return Date.now() + Math.floor(Math.random() * 1000000);
  });
  const [lockTarget, setLockTarget] = useState(false);
  const [dailyMode, setDailyMode] = useState(false);
  const [targetPosition, setTargetPosition] = useState<Point | null>(null);
  const [canvasBounds, setCanvasBounds] = useState({ x: 0, y: 0, w: 800, h: 600 });
  
  // Update canvas bounds based on actual canvas size
  useEffect(() => {
    const updateBounds = () => {
      // Find the simulation canvas element
      const canvasElement = document.querySelector('[data-canvas="simulation"]') as HTMLElement;
      if (canvasElement) {
        const rect = canvasElement.getBoundingClientRect();
        // Use full canvas dimensions - placeTarget will handle padding internally
        setCanvasBounds({
          x: 0,
          y: 0,
          w: Math.max(400, rect.width), // Ensure minimum width
          h: Math.max(300, rect.height), // Ensure minimum height
        });
      }
    };
    
    // Update on mount and resize
    updateBounds();
    window.addEventListener('resize', updateBounds);
    
    // Also update after a short delay to catch dynamic sizing
    const timeout = setTimeout(updateBounds, 100);
    const timeout2 = setTimeout(updateBounds, 500); // Second check for slower renders
    
    return () => {
      window.removeEventListener('resize', updateBounds);
      clearTimeout(timeout);
      clearTimeout(timeout2);
    };
  }, []);

  // Get Prism Garden level data if this is a Prism Garden level
  const prismLevel = theme.category === 'dispersion' ? getPrismLevelByIndex(0) : null; // Level 9 maps to first Prism Garden level
  
  // Level-specific source configurations (target is now randomized)
  const getSourceConfig = (id: number): Point => {
    // Prism Garden level (level 9)
    if (prismLevel) {
      return { x: prismLevel.start.source.x, y: prismLevel.start.source.y };
    }
    
    // Center vertically on the left side (middle of canvas height)
    const centerY = canvasBounds.h / 2;
    
    switch (id) {
      case 1: // First Reflection
      case 2: // Moving Target
      case 4: // Double Bounce
      case 5: // Fixed Strategy
        return { x: 50, y: 300 };
      case 3: // Through the Glass (refraction) - centered vertically
        return { x: 50, y: centerY };
      case 6: // Refractive Puzzle
        return { x: 50, y: 150 };
      default:
        return { x: 50, y: 250 };
    }
  };
  
  const lightSource = getSourceConfig(levelId);

  // Target placement logic
  const recomputeTarget = useCallback(() => {
    if (lockTarget && targetPosition) {
      return; // Don't recompute if locked and already has position
    }
    
    // Debug log to see what's happening
    console.log('Recomputing target:', { 
      levelId, 
      targetAttempt, 
      lockTarget, 
      dailyMode,
      seed: `level_${levelId}:${dailyMode ? new Date().toISOString().split('T')[0].replace(/-/g, '') : targetAttempt}`
    });

    // Only randomize for Mirror Lab (reflection levels)
    if (theme.category === 'reflection') {
      // Convert elements to mirror format
      const mirrors = elements
        .filter(el => el.type === 'mirror')
        .map(el => {
          const line = getElementLine(el);
          return {
            a: new Vec2(line.start.x, line.start.y),
            b: new Vec2(line.end.x, line.end.y),
          };
        });

      const newTargetPos = placeTarget({
        levelId: `level_${levelId}`,
        attempt: targetAttempt,
        bounds: canvasBounds,
        minEdgePad: 120, // Increased to account for bat size (80px + glow effects)
        minFromSource: 120,
        minFromMirrors: 40,
        mirrors,
        source: { p: new Vec2(lightSource.x, lightSource.y) },
        dailyMode,
      });

      setTargetPosition({ x: newTargetPos.x, y: newTargetPos.y });
    } else {
      // Use smart placement for non-reflection levels (refraction, etc.)
      // Ensure target is within visible bounds with proper padding
      const batPadding = 120; // Account for bat size + glow
      const safeWidth = Math.max(400, canvasBounds.w - batPadding * 2);
      const safeHeight = Math.max(300, canvasBounds.h - batPadding * 2);
      
      // Prism Garden level (level 9) - randomize target on RIGHT side
      if (prismLevel && prismLevel.targets.length > 0) {
        // Place target on the right side (last 20% of canvas width)
        const rightSideMinX = canvasBounds.w * 0.8; // Start at 80% across
        const rightSideMaxX = canvasBounds.w - batPadding;
        
        const randomX = rightSideMinX + Math.random() * (rightSideMaxX - rightSideMinX);
        const randomY = batPadding + Math.random() * (canvasBounds.h - 2 * batPadding);
        
        setTargetPosition({ x: randomX, y: randomY });
        return;
      }
      
      // Level 3 (refraction) - Randomize target with smart logic
      if (levelId === 3) {
        // Increase difficulty on retry after success (more challenging positions)
        const minDistanceFromSource = isRetryAfterSuccess ? 300 : 200; // More distance on retry
        const minXFromSource = lightSource.x + minDistanceFromSource; // Don't place too close to source
        const maxAttempts = 50; // Try up to 50 times to find a valid position
        
        let randomX, randomY;
        let attempts = 0;
        let validPosition = false;
        
        // Try to find a valid random position that's far enough from source
        while (!validPosition && attempts < maxAttempts) {
          // Randomize X position - prefer right side (at least 40% across) but allow some left side variation
          const leftSideMax = canvasBounds.w * 0.4; // Max 40% from left
          const rightSideMin = canvasBounds.w * 0.5; // At least 50% from left (prefer right side)
          
          // On retry after success, make placement more challenging
          if (isRetryAfterSuccess) {
            // Prefer corners and edges for more challenging positions
            const cornerChance = Math.random();
            if (cornerChance < 0.4) {
              // Top-right corner
              randomX = canvasBounds.w * 0.75 + Math.random() * (canvasBounds.w - batPadding - canvasBounds.w * 0.75);
              randomY = batPadding + Math.random() * (canvasBounds.h * 0.3 - batPadding);
            } else if (cornerChance < 0.7) {
              // Bottom-right corner
              randomX = canvasBounds.w * 0.75 + Math.random() * (canvasBounds.w - batPadding - canvasBounds.w * 0.75);
              randomY = canvasBounds.h * 0.7 + Math.random() * (canvasBounds.h - batPadding - canvasBounds.h * 0.7);
            } else {
              // Far right edge
              randomX = canvasBounds.w * 0.8 + Math.random() * (canvasBounds.w - batPadding - canvasBounds.w * 0.8);
              randomY = batPadding + Math.random() * (canvasBounds.h - 2 * batPadding);
            }
          } else {
            // Normal placement
            // 70% chance to place on right side, 30% chance anywhere
            const useRightSide = Math.random() > 0.3;
            if (useRightSide) {
              randomX = rightSideMin + Math.random() * (canvasBounds.w - batPadding - rightSideMin);
            } else {
              randomX = minXFromSource + Math.random() * (leftSideMax - minXFromSource);
            }
            
            // Randomize Y position across full height (with padding)
            randomY = batPadding + Math.random() * (canvasBounds.h - 2 * batPadding);
          }
          
          // Check distance from light source
          const distanceFromSource = Math.sqrt(
            Math.pow(randomX - lightSource.x, 2) + Math.pow(randomY - lightSource.y, 2)
          );
          
          // Ensure minimum distance and that target is not too close horizontally
          if (distanceFromSource >= minDistanceFromSource && randomX >= minXFromSource) {
            validPosition = true;
          }
          
          attempts++;
        }
        
        // If we couldn't find a valid position after max attempts, use a safe default
        if (!validPosition) {
          // Place on right side, middle-upper area as fallback
          randomX = canvasBounds.w * 0.7 + Math.random() * (canvasBounds.w - batPadding - canvasBounds.w * 0.7);
          randomY = canvasBounds.h * 0.3 + Math.random() * (canvasBounds.h * 0.5 - canvasBounds.h * 0.3);
        }
        
        setTargetPosition({ x: randomX, y: randomY });
        return;
      }
      
      // Other levels - use fixed or calculated positions
      const targetX = Math.min(
        canvasBounds.w - batPadding,
        Math.max(batPadding, canvasBounds.w * 0.7)
      );
      const targetY = Math.min(
        canvasBounds.h - batPadding,
        Math.max(batPadding, canvasBounds.h * 0.4)
      );
      
      const fixedTargets: Record<number, Point> = {
        6: { x: targetX, y: Math.min(canvasBounds.h - batPadding, targetY + 50) }, // Refractive Puzzle - slightly lower
      };
      setTargetPosition(fixedTargets[levelId] || { x: targetX, y: targetY });
    }
  }, [levelId, targetAttempt, lockTarget, elements, dailyMode, theme.category, lightSource, canvasBounds, prismLevel, isRetryAfterSuccess]);

  // Initialize and recompute target whenever key dependencies change
  useEffect(() => {
    if (levelId === 3) {
      // For level 3 (refraction), always recompute to get new random bottom position
      recomputeTarget();
    } else if (theme.category === 'reflection' && !lockTarget) {
      // Always recompute for reflection levels
      recomputeTarget();
    } else if (theme.category === 'dispersion' && prismLevel) {
      // Initialize target for Prism Garden levels
      recomputeTarget();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelId, targetAttempt, dailyMode, theme.category, prismLevel, canvasBounds]);

  // Fixed mirror initialization removed - no automatic mirrors

  // Get current target (use randomized or fallback)
  const target = targetPosition || { x: 700, y: 250 };

  // Handle new target button
  const handleNewTarget = () => {
    if (lockTarget) return;
    
    // Generate a new random attempt
    const nextAttempt = Date.now() % 1000000 + Math.floor(Math.random() * 1000);
    setTargetAttempt(nextAttempt);
    
    // Mark that user manually rerolled so we use stored value on refresh
    sessionStorage.setItem(`mirror_user_rerolled_${levelId}`, 'true');
    sessionStorage.setItem(`mirror_attempt_${levelId}`, String(nextAttempt));
    
    // Force recomputation by clearing target and calling recompute
    setTargetPosition(null);
    // Use setTimeout to ensure state update happens first
    setTimeout(() => {
      recomputeTarget();
    }, 10);
  };

  // Get placement seed for debug display
  const placementSeed = theme.category === 'reflection' 
    ? `level_${levelId}:${dailyMode ? new Date().toISOString().split('T')[0].replace(/-/g, '') : targetAttempt}`
    : undefined;

  // Controls lock state - prevents rotation unless mouse is over the canvas
  const [controlsLocked, setControlsLocked] = useState(true);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  
  // Also lock controls when mouse leaves the window
  useEffect(() => {
    const handleMouseLeave = () => {
      setControlsLocked(true);
    };
    
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  // Keyboard controls for rotation, movement, and deletion
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (controlsLocked) return; // 🔒 Don't rotate while UI is in focus
      if (!selectedElementId || step !== 'predict') return;
      
      // Delete key to remove element
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleRemoveElement(selectedElementId);
        return;
      }
      
      const element = elements.find(el => el.id === selectedElementId);
      if (!element) return;
      
      // Position movement with Shift + Arrow keys
      if (e.shiftKey) {
        let dx = 0, dy = 0;
        const moveStep = 5; // pixels
        
        if (e.key === 'ArrowLeft') {
          dx = -moveStep;
          e.preventDefault();
        } else if (e.key === 'ArrowRight') {
          dx = moveStep;
          e.preventDefault();
        } else if (e.key === 'ArrowUp') {
          dy = -moveStep;
          e.preventDefault();
        } else if (e.key === 'ArrowDown') {
          dy = moveStep;
          e.preventDefault();
        }
        
        if (dx !== 0 || dy !== 0) {
          const newPosition = {
            x: element.position.x + dx,
            y: element.position.y + dy,
          };
          handleUpdateElement(selectedElementId, { position: newPosition });
        }
        return;
      }
      
      // Rotation with Arrow keys and R key
      let angleChange = 0;
      
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        angleChange = -1; // 1° per keypress for fine control
        e.preventDefault();
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        angleChange = 1;
        e.preventDefault();
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        angleChange = -1;
        e.preventDefault();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        angleChange = 1;
        e.preventDefault();
      } else if (e.key === 'r' || e.key === 'R') {
        // R key: Quick 15° rotation
        angleChange = 15;
        e.preventDefault();
      }
      
      if (angleChange !== 0) {
        // Check if this is a fixed mirror (level 5+)
        const isFixedMirror = levelId >= 5 && theme.category === 'reflection' && 
                              element.type === 'mirror' && 
                              element.id.startsWith('fixed-mirror-');
        
        if (isFixedMirror) {
          // Fixed mirrors cannot be rotated
          return;
        }
        
        // Allow rotation for mirrors, lenses, and prisms
        const currentAngle = element.angle || 0;
        setCurrentAngle((prev) => {
          const rawAngle = (currentAngle + angleChange + 360) % 360;
          // Snap to 15° if Shift not held; otherwise allow fine control (1°)
          const snappedAngle = e.shiftKey ? rawAngle : snapAngleToIncrement(rawAngle, 15);
          
          // Play sound when rotating mirrors or lenses
          if ((element.type === 'mirror' || element.type === 'lens') && !isSoundMuted() && Math.random() > 0.3) {
            playMirrorClick();
          }
          
          handleUpdateElement(selectedElementId, { angle: snappedAngle });
          
          // Track rotations for challenges
          if (element.type === 'mirror') {
            setMirrorRotations(prev => prev + 1);
          }
          
          return snappedAngle;
        });
      }
    };
    
    // Mouse wheel rotation
    const handleWheel = (e: WheelEvent) => {
      if (controlsLocked) return; // 🔒 Don't rotate while UI is in focus
      
      // Double-check: ensure the event target is within the canvas container
      if (!canvasContainerRef.current) return;
      
      const target = e.target as Node;
      if (!canvasContainerRef.current.contains(target)) {
        return; // Event is outside canvas, don't rotate
      }
      
      // Triple-check: verify mouse coordinates are within canvas bounds
      const canvasRect = canvasContainerRef.current.getBoundingClientRect();
      const mouseX = e.clientX;
      const mouseY = e.clientY;
      
      if (
        mouseX < canvasRect.left ||
        mouseX > canvasRect.right ||
        mouseY < canvasRect.top ||
        mouseY > canvasRect.bottom
      ) {
        return; // Mouse is outside canvas bounds, don't rotate
      }
      
      if (!selectedElementId || step !== 'predict') return;
      
      const element = elements.find(el => el.id === selectedElementId);
      if (!element) return;
      
      // Check if this is a fixed mirror
      const isFixedMirror = levelId >= 5 && theme.category === 'reflection' && 
                            element.type === 'mirror' && 
                            element.id.startsWith('fixed-mirror-');
      if (isFixedMirror) return;
      
      e.preventDefault();
      const delta = e.deltaY > 0 ? -5 : 5; // 5° per scroll tick
      const currentAngle = element.angle || 0;
      const newAngle = (currentAngle + delta + 360) % 360;
      
      // Play sound when rotating mirrors or lenses with mouse wheel
      if ((element.type === 'mirror' || element.type === 'lens') && !isSoundMuted() && Math.random() > 0.3) {
        playMirrorClick();
      }
      
      handleUpdateElement(selectedElementId, { angle: newAngle });
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('wheel', handleWheel);
    };
  }, [selectedElementId, step, elements, levelId, theme, controlsLocked]);

  // Update current angle when selected element changes (not on every element update)
  useEffect(() => {
    if (selectedElementId) {
      const element = elements.find(el => el.id === selectedElementId);
      if (element && element.angle !== currentAngle) {
        setCurrentAngle(element.angle);
      }
    }
  }, [selectedElementId]);

  // Level initialization (no event saving - minimal structure)

  // Timer
  useEffect(() => {
    if (!isPaused && step !== 'compare' && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            handleTimeUp();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [isPaused, step, timeRemaining]);

  const handleAddElement = (incoming: OpticalElement) => {
    // Check for existing prism first (before state update)
    if (incoming.type === 'prism') {
      const existing = elements.find(el => el.type === 'prism');
      if (existing) {
        setSelectedElementId(existing.id);
        setCurrentAngle(existing.angle ?? 0);
        return;
      }
    }
    
    // Check move limit
    if (moveLimit !== null && elements.length >= moveLimit) {
      return;
    }
    
    // Prepare new element
    const defaults = incoming.type === 'prism'
      ? (prismLevel?.prismDefaults || { material: 'crown', apexAngleDeg: 60, width: 120 })
      : null;
    
    const normalizedAngle = Number.isFinite(incoming.angle) 
      ? incoming.angle 
      : (defaults?.apexAngleDeg ?? 30);
    
    const newElement: OpticalElement = {
      ...incoming,
      angle: normalizedAngle,
      properties: incoming.type === 'prism'
        ? {
            ...incoming.properties,
            prismMaterial: defaults?.material ?? 'crown',
            apexAngleDeg: defaults?.apexAngleDeg ?? 60,
            prismWidth: defaults?.width ?? 120,
          }
        : incoming.properties,
    };
    
    // Update state
    setElements((prev) => [...prev, newElement]);
    
    // Show message when mirror or lens is placed - stays visible
    if (newElement.type === 'mirror' && elements.length === 0) {
      setGameMessage("Great! Mirror placed! Now rotate it using the Angle Control to aim the beam at the Crystal Bat! ✨");
      setShowGameMessage(true);
      // Don't auto-hide - keep it visible
    } else if (newElement.type === 'lens' && elements.length === 0) {
      setGameMessage("Great! Lens placed! Now adjust the angle and refractive index to bend the beam toward the Crystal Bat! ✨");
      setShowGameMessage(true);
      // Don't auto-hide - keep it visible
    }
    
    // Handle selection and saving
    setSelectedElementId(newElement.id);
    setCurrentAngle(newElement.angle ?? 0);
    
    // Element placed (no event saving - minimal structure)
    
    if (step !== 'predict') {
      setStep('predict');
    }
  };

  const handleSelectElement = (id: string) => {
    // Only allow selection in predict mode
    if (step !== 'predict') return;
    
    if (id === '') {
      // Deselect
      setSelectedElementId(null);
    } else {
      setSelectedElementId(id);
      const element = elements.find(el => el.id === id);
      if (element) {
        setCurrentAngle(element.angle);
      }
    }
  };

  // Throttle updates with requestAnimationFrame for smooth drag performance
  const updateFrameRef = useRef<number | null>(null);
  const pendingUpdatesRef = useRef<Map<string, Partial<OpticalElement>>>(new Map());
  
  const handleUpdateElement = (id: string, updates: Partial<OpticalElement>) => {
    // Prevent rotation of fixed mirrors (level 5+)
    if (updates.angle !== undefined && levelId >= 5 && theme.category === 'reflection') {
      const element = elements.find(el => el.id === id);
      if (element && element.type === 'mirror' && element.id.startsWith('fixed-mirror-')) {
        // Fixed mirrors cannot be rotated - ignore angle updates
        const { angle, ...rest } = updates;
        if (Object.keys(rest).length === 0) return; // Only angle update, ignore it
        updates = rest; // Remove angle from updates
      }
    }
    
    // Track mirror rotations for challenges
    if (updates.angle !== undefined) {
      const element = elements.find(el => el.id === id);
      if (element && element.type === 'mirror' && element.angle !== updates.angle) {
        setMirrorRotations(prev => prev + 1);
      }
    }
    
    // Store pending update
    const current = pendingUpdatesRef.current.get(id) || {};
    pendingUpdatesRef.current.set(id, { ...current, ...updates });
    
    // Schedule update for next frame
    if (updateFrameRef.current === null) {
      updateFrameRef.current = requestAnimationFrame(() => {
        // Apply all pending updates
        setElements(prev => {
          const next = [...prev];
          pendingUpdatesRef.current.forEach((updates, updateId) => {
            const idx = next.findIndex(el => el.id === updateId);
            if (idx >= 0) {
              next[idx] = { ...next[idx], ...updates };
            }
          });
          pendingUpdatesRef.current.clear();
          return next;
        });
        
        // Reset to predict mode when updating elements
        if (step !== 'predict') {
          setStep('predict');
        }
        
        updateFrameRef.current = null;
      });
    }
  };

  const handleRemoveElement = (id: string) => {
    const updatedElements = elements.filter((el) => el.id !== id);
    setElements(updatedElements);
    if (selectedElementId === id) {
      setSelectedElementId(null);
    }
    setStep('predict');
    setSimulationResult(null);
    
    // Clear "Great! Mirror placed!" or "Great! Lens placed!" message if no mirrors/lenses remain
    if (!updatedElements.some(el => el.type === 'mirror') && gameMessage.includes('Great! Mirror placed')) {
      setGameMessage('');
      setShowGameMessage(false);
    } else if (!updatedElements.some(el => el.type === 'lens') && gameMessage.includes('Great! Lens placed')) {
      setGameMessage('');
      setShowGameMessage(false);
    }
    
    // Element removed (no event saving - minimal structure)
  };

  // Handle angle change from slider (with snapping to 15° increments)
  const handleAngleChange = (newAngle: number) => {
    const snappedAngle = snapAngleToIncrement(newAngle, 15);
    setCurrentAngle(snappedAngle);
    if (selectedElementId) {
      handleUpdateElement(selectedElementId, { angle: snappedAngle });
      // Play sound effect
      if (!isSoundMuted()) {
        playMirrorClick();
      }
    }
  };

  const handlePredictPath = () => {
    if (elements.length === 0) {
      alert('Please place at least one optical element!');
      return;
    }
    if (timeRemaining <= 0 || showTimeUpModal) {
      return; // Don't allow simulation when time is up
    }
    setSelectedElementId(null); // Deselect when starting simulation
    setStep('simulate');
  };

  const handleSimulationComplete = useCallback((result: SimulationResult) => {
    setSimulationResult(result);
    
    // Simulation run (no event saving - minimal structure)
    
    // Dispatch gameplay events for guide
    if (result.hitTarget) {
      window.dispatchEvent(new CustomEvent('beam_hit'));
    } else {
      window.dispatchEvent(new CustomEvent('beam_miss'));
    }
    
    // Show feedback animations (UI only, no physics changes)
    // Don't set feedbackState here - let useEffect handle it based on requirements
    if (step === 'compare' && !result.hitTarget) {
      setFeedbackState(false);
      // Screen shake on failure
      setScreenShake(true);
      setTimeout(() => setScreenShake(false), 500);
    } else {
      // Reset feedback state, will be set in useEffect if requirements met
      setFeedbackState(null);
    }
    
    // Track failed attempts for visual hints
    if (step === 'compare' && result && !result.hitTarget) {
      setFailedAttempts(prev => prev + 1);
    } else if (result && result.hitTarget) {
      setFailedAttempts(0); // Reset on success
    }
    
    // Automatically move to compare after simulation (fast for instant feedback)
    setTimeout(() => {
      setStep('compare');
    }, Math.min(800, (result.segments.length * 200) / simulationSpeed + 300)); // Max 800ms delay
  }, [simulationSpeed, step]);
  
  // Show success/failure messages and feedback when simulation result changes
  useEffect(() => {
    if (!simulationResult || step !== 'compare') {
      setFeedbackState(null);
      return;
    }
    
    const isCorrect = canCompleteLevel();
    if (isCorrect) {
      // Requirements met - show success feedback
      setFeedbackState(true);
      setGameMessage("🎉 Perfect! The beam hit the target! Well done! ✨");
      setShowGameMessage(true);
      setTimeout(() => setShowGameMessage(false), 4000);
    } else if (simulationResult.hitTarget) {
      // Target hit but requirements not met - don't show success feedback
      setFeedbackState(null);
      const hint = getRequirementHint();
      if (hint) {
        setGameMessage(`⚠️ ${hint}`);
        setShowGameMessage(true);
        setTimeout(() => setShowGameMessage(false), 5000);
      }
    } else {
      // Target missed - show failure feedback
      setFeedbackState(false);
      const missMessage = theme.category === 'refraction' 
        ? "❌ The beam missed the target. Try adjusting the lens angle and refractive index! 💡"
        : "❌ The beam missed the target. Try adjusting the mirror angle! 💡";
      setGameMessage(missMessage);
      setShowGameMessage(true);
      setTimeout(() => setShowGameMessage(false), 5000);
    }
  }, [simulationResult, step]);

  // Check if level requirements are met for completion
  const canCompleteLevel = (): boolean => {
    if (!simulationResult) return false;
    
    // Prism Garden levels: Check if any refracted color band hits the target
    if (theme.category === 'dispersion' && prismLevel) {
      if (!simulationResult.rayPaths || simulationResult.rayPaths.length === 0) {
        return false; // No dispersion occurred
      }
      
      // Check which bands hit the target
      const bandsThatHit = simulationResult.rayPaths
        .filter(path => path.hitTarget)
        .map(path => path.band);
      
      // Any color hitting the target is acceptable
      const hitBands = new Set<string>(bandsThatHit);
      const colorRequirementMet = hitBands.size > 0; // any band is fine
      
      if (!colorRequirementMet) {
        return false; // No refracted ray hit the target
      }
      
      // Must have at least one prism placed
      const prismsUsed = elements.filter(el => el.type === 'prism').length;
      if (prismsUsed < 1) {
        return false;
      }
      
      return true;
    }
    
    // Standard levels: Target hit check
    if (!simulationResult.hitTarget) return false;
    
    // Level 1: Must have at least 1 reflection
    if (levelId === 1 && simulationResult.reflectionCount < 1) return false;
    
    // Level 4 (Mirror Lab): Must have exactly 2 reflections
    if (levelId === 4 && theme.category === 'reflection' && simulationResult.reflectionCount !== 2) return false;
    
    // Level 2+ refraction levels: Must have at least 1 refraction AND lens must be intersected
    // (Note: A single lens passing through should give 2 refractions, but we accept 1+ as valid usage)
    if (levelId >= 2 && theme.category === 'refraction') {
      // Check if any lens is actually being intersected (element usage)
      const lenses = elements.filter(el => el.type === 'lens');
      if (lenses.length > 0) {
        // Check if at least one lens has an event (was intersected)
        const lensIds = new Set(lenses.map(l => l.id));
        const lensEvents = simulationResult.events.filter(e => e.elementId && lensIds.has(e.elementId));
        
        // If there are lenses but none were intersected, fail
        if (lensEvents.length === 0) return false;
        
        // Also check that we have at least 1 refraction (entry or exit counts as using the lens)
        if (simulationResult.refractionCount < 1) return false;
      } else {
        // No lenses placed - require 2 refractions from boundaries
        if (simulationResult.refractionCount < 2) return false;
      }
    }
    
    return true;
  };

  // Get helpful requirement message when target hit but requirements not met
  const getRequirementHint = (): string | null => {
    if (!simulationResult || canCompleteLevel()) return null;
    
    // Prism Garden levels: Check if any refracted ray hits the target
    if (theme.category === 'dispersion' && prismLevel) {
      if (!simulationResult.rayPaths || simulationResult.rayPaths.length === 0) {
        return `Place a prism in the beam path to split white light into colors!`;
      }
      
      const bandsThatHit = simulationResult.rayPaths
        .filter(path => path.hitTarget)
        .map(path => path.band);
      
      const hitBands = new Set<string>(bandsThatHit);
      const colorRequirementMet = hitBands.size > 0;
      
      if (!colorRequirementMet) {
        return `Rotate or move the prism so a refracted ray hits the Crystal Bat!`;
      }
      
      const prismsUsed = elements.filter(el => el.type === 'prism').length;
      if (prismsUsed < 1) {
        return `Place a prism in the beam path to split the light!`;
      }
      
      return null; // All requirements met
    }
    
    // Level 4: Must have exactly 2 reflections
    if (levelId === 4 && theme.category === 'reflection') {
      if (simulationResult.reflectionCount < 2) {
        return `You need exactly 2 reflections! Currently: ${simulationResult.reflectionCount} reflection${simulationResult.reflectionCount !== 1 ? 's' : ''}.`;
      } else if (simulationResult.reflectionCount > 2) {
        return `You need exactly 2 reflections! Currently: ${simulationResult.reflectionCount} reflections (too many).`;
      }
    }
    
    
    if (!simulationResult.hitTarget) return null;
    
    const isRefraction = theme.category === 'refraction';
    
    if (levelId === 1 && simulationResult.reflectionCount < 1) {
      // Check if mirror is placed but not intersecting
      const mirrors = elements.filter(el => el.type === 'mirror');
      if (mirrors.length > 0) {
        const mirrorIds = new Set(mirrors.map(m => m.id));
        const mirrorEvents = simulationResult.events.filter(e => e.elementId && mirrorIds.has(e.elementId));
        
        if (mirrorEvents.length === 0) {
          return `🎯 Target hit! But you need to use the mirror — drag it so the beam bounces off it. The beam must reflect at least once to complete this level.`;
        }
      }
      return `🎯 Target hit! But this level requires at least 1 reflection. Currently: ${simulationResult.reflectionCount} reflection${simulationResult.reflectionCount !== 1 ? 's' : ''}. Place a mirror and make the beam bounce off it!`;
    }
    
    if (isRefraction) {
      // Check if lens is placed but not intersected (most common issue)
      const lenses = elements.filter(el => el.type === 'lens');
      if (lenses.length > 0) {
        const lensIds = new Set(lenses.map(l => l.id));
        const lensEvents = simulationResult.events.filter(e => e.elementId && lensIds.has(e.elementId));
        
        if (lensEvents.length === 0) {
          // Lens not intersecting - this is the main issue
          const warnings = simulationResult.warnings || [];
          const lensWarning = warnings.find(w => w.includes('Lens') && (w.includes('almost aligned') || w.includes('not intersecting')));
          
          if (lensWarning) {
            if (lensWarning.includes('almost aligned')) {
              return `Great shot! The lens is almost aligned — drag it slightly so the beam passes through it.`;
            } else {
              return `Great shot! To complete the lesson, the beam must pass through the lens. Nudge the lens onto the beam path.`;
            }
          }
          return `Great shot! To complete the lesson, the beam must pass through the lens. Move the lens so the yellow beam passes through it.`;
        }
        
        // Lens is intersected - check if we have at least 1 refraction
        if (simulationResult.refractionCount < 1) {
          return `The lens is intersected, but no refraction was detected. This might be a physics calculation issue.`;
        }
        
        // If we get here, lens is intersected and refraction happened - requirements should be met!
        return null;
      } else {
        // No lenses placed - require 2 refractions from boundaries
        if (simulationResult.refractionCount < 2) {
          return `You reached the target, but this refraction level requires at least 2 refractions. Currently: ${simulationResult.refractionCount} refraction${simulationResult.refractionCount !== 1 ? 's' : ''}.`;
        }
      }
    }
    
    return null;
  };

  const handleSubmit = async () => {
    if (!simulationResult) return;
    
    // Calculate new total attempts value (before state update, since state updates are async)
    const newTotalAttempts = totalAttempts + 1;
    // Increment total attempts counter (tracks all attempts, never resets)
    setTotalAttempts(newTotalAttempts);
    
    // If bat is not hit, reset everything and start from beginning
    if (!simulationResult.hitTarget) {
      handleReset();
      return;
    }
    
    if (!canCompleteLevel()) {
      // Don't allow completion if requirements not met
      if (!isSoundMuted()) {
        playErrorPop();
      }
      setFailedAttempts(prev => prev + 1);
      setIsFirstAttempt(false);
      return;
    }
    
    // Determine if this is a refraction level
    const isRefractionLevel = theme.category === 'refraction' || theme.world === 'Refraction Bay';
    const optimalRefractions = isRefractionLevel ? 2 : undefined; // Entry + exit = 2 refractions for a lens
    
    const scoreResult = calculateScore(
      simulationResult.hitTarget,
      timeRemaining,
      hintsUsed,
      elements.length,
      theme.optimalElements,
      isRefractionLevel ? timeLimit : undefined,
      simulationResult.refractionCount,
      optimalRefractions,
      undefined, // spotRMSPx
      false, // isLensFactory
      mirrorRotations // Pass mirror rotations for star calculation
    );

    // Calculate time spent and accuracy
    const timeSpent = theme.timeLimit - timeRemaining;
    // Max possible score is ~500 (300 base + 100 accuracy + 50 efficiency + 50 fast completion)
    // Use 400 as reasonable max for accuracy calculation
    const maxPossibleScore = 400;
    const accuracy = Math.min(100, Math.round((scoreResult.totalScore / maxPossibleScore) * 100));
    
    // Calculate efficiency
    const efficiency = theme.optimalElements > 0 
      ? Math.min(100, (theme.optimalElements / Math.max(1, elements.length)) * 100)
      : 100;
    
    // Calculate speed bonus
    const speedBonusData = calcSpeedBonus({
      timeRemaining,
      timeLimit: theme.timeLimit,
      hintsUsed,
      firstTry: newTotalAttempts === 1, // First try only if this is the first total attempt
    });
    const totalScoreWithBonus = scoreResult.totalScore + speedBonusData.total;
    
    // Calculate XP and challenges
    const availableChallenges = getAvailableChallenges(levelId);
    const elementsUsed = simulationResult.reflectionCount + simulationResult.refractionCount;
    const completedChallenges = checkCompletedChallenges(availableChallenges, {
      elementsUsed,
      hintsUsed,
      timeSpent,
      timeLimit: theme.timeLimit,
      mirrorRotations,
      firstTry: newTotalAttempts === 1, // First try only if this is the first total attempt
      accuracy,
    });
    const challengeBonusXP = calculateChallengeBonusXP(completedChallenges);
    
    // Calculate XP components
    const baseXP = 100;
    const timeBonusXP = Math.floor(timeRemaining * 0.5);
    const hintsPenaltyXP = hintsUsed * 10;
    const accuracyBonusXP = Math.floor((accuracy / 100) * 50);
    const starsBonusXP = scoreResult.stars * 25;
    const totalXP = baseXP + timeBonusXP + accuracyBonusXP + starsBonusXP - hintsPenaltyXP + challengeBonusXP;
    
    const isCompleted = simulationResult.hitTarget && canCompleteLevel();
    
    // Check if this is first completion (for missionsCompleted increment)
    const completedLevels = JSON.parse(localStorage.getItem('completedLevels') || '[]');
    const isFirstCompletion = isCompleted && !completedLevels.includes(levelId);
    
    if (isFirstCompletion) {
      completedLevels.push(levelId);
      localStorage.setItem('completedLevels', JSON.stringify(completedLevels));
    }
    
    // NEW: Atomic save using batch write (ensures consistency)
    try {
      const worldId = getWorldIdFromLevelId(levelId);
      const timeMs = timeSpent * 1000; // Convert to milliseconds
      
      console.log('💾 Saving attempt result atomically:', {
        levelId,
        worldId,
        success: isCompleted,
        xpEarned: totalXP,
        scoreEarned: totalScoreWithBonus,
        timeMs,
        stars: scoreResult.stars,
        isFirstCompletion,
      });
      
      // Save atomically: user totals + world progress + attempt log
      await saveAttemptResult({
        levelId,
        worldId,
        success: isCompleted,
        xpEarned: totalXP,
        scoreEarned: totalScoreWithBonus,
        timeMs,
        stars: scoreResult.stars,
        isFirstCompletion, // Only increment missionsCompleted if first time
      });
      
      console.log('✅ Atomic save completed successfully!');
    } catch (err) {
      console.error('❌ Failed to save attempt result:', err);
      // Fallback to old method if atomic save fails
      try {
        if (isCompleted) {
          await Promise.all([
            updateWorldProgress(levelId, {
              completed: true,
              starsEarned: scoreResult.stars,
              timeSpent,
              score: totalScoreWithBonus,
            }),
            updateMissionProgress(levelId, {
              status: 'completed',
              starsEarned: scoreResult.stars,
              score: totalScoreWithBonus,
              timeSpent,
            }),
            updatePlayerStats({
              xpGained: totalXP,
              starsEarned: scoreResult.stars,
              worldCompleted: true,
            }),
          ]);
        }
      } catch (fallbackErr) {
        console.error('❌ Fallback save also failed:', fallbackErr);
      }
    }

    // Complete level immediately (no story overlays)
    onComplete({
      isCorrect: simulationResult.hitTarget,
      score: scoreResult.totalScore,
      timeRemaining,
      hintsUsed,
      stars: scoreResult.stars,
      mirrorRotations,
      timeSpent,
      isFirstAttempt: newTotalAttempts === 1, // First attempt only if this is the first total attempt
      totalAttempts: newTotalAttempts, // Pass total attempts count
      accuracy,
      xpEarned: totalXP, // Pass the actual XP earned
      baseXP,
      timeBonusXP,
      accuracyBonusXP,
      starsBonusXP,
      hintsPenaltyXP,
      challengeBonusXP,
      ...(simulationResult && { simulationResult }), // Pass simulation result for path replay if available
    });
  };

  const handleReset = () => {
    setElements([]);
    setStep('predict');
    setSimulationResult(null);
    setSelectedElementId(null);
    setFailedAttempts(0);
    setElementHistory([]);
    // Clear game message when resetting
    setGameMessage('');
    setShowGameMessage(false);
    setShowLuminaHint(false);
    setMirrorRotations(0);
    setHintsUsed(0);
    // Don't reset timeRemaining - timer should continue running
    setIsFirstAttempt(true);
    // Clear target position and increment attempt to get a new unique bat position
    // For level 3, this will randomize the target position at bottom
    setTargetPosition(null);
    setTargetAttempt(prev => prev + 1);
    // Force recompute target immediately for level 3 to get new random position
    if (levelId === 3) {
      setTimeout(() => {
        recomputeTarget();
      }, 10);
    }
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
  };

  // Inactivity timer for Lumina hints
  useEffect(() => {
    if (step !== 'predict' || isPaused) {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
        inactivityTimerRef.current = null;
      }
      setShowLuminaHint(false);
      return;
    }

    // Reset timer on any interaction
    const resetTimer = () => {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
      setShowLuminaHint(false);
      
      // Only show hints if enabled in settings
      if (gameSettings.showHints) {
        inactivityTimerRef.current = setTimeout(() => {
          setLuminaHintMessage(getRandomHintMessage());
          setShowLuminaHint(true);
        }, 5000); // 5 seconds of inactivity
      }
    };

    resetTimer();

    // Listen for user interactions
    const handleInteraction = () => {
      resetTimer();
    };

    window.addEventListener('mousedown', handleInteraction);
    window.addEventListener('keydown', handleInteraction);
    window.addEventListener('touchstart', handleInteraction);

    return () => {
      window.removeEventListener('mousedown', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
      window.removeEventListener('touchstart', handleInteraction);
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
    };
  }, [step, isPaused, elements, selectedElementId]);

  const handleUndo = () => {
    if (elementHistory.length > 0) {
      const previousState = elementHistory[elementHistory.length - 1];
      setElements([...previousState]);
      setElementHistory(prev => prev.slice(0, -1));
      setStep('predict');
      setSimulationResult(null);
    }
  };

  // Save state before modifications
  useEffect(() => {
    if (elements.length > 0 && step === 'predict') {
      setElementHistory(prev => [...prev.slice(-9), [...elements]]); // Keep last 10 states
    }
  }, [elements, step]);

  // Tiered hints for Prism Garden
  const getPrismGardenHint = (hintCount: number): string => {
    const hints = [
      "💡 Hint: Place a prism in the beam path to split white light into a rainbow of colors!",
      "💡 Hint: Rotate the prism to change which direction the colors spread. Any refracted color can hit the Crystal Bat!",
      "💡 Hint: Use the prism to split white light into colors, then aim any refracted ray at the Crystal Bat!"
    ];
    return hints[Math.min(hintCount, hints.length - 1)];
  };

  const handleUseHint = () => {
    const newHintsUsed = hintsUsed + 1;
    setHintsUsed(newHintsUsed);
    
    // For Prism Garden, show tiered hints
    if (theme.category === 'dispersion') {
      const hintMessage = getPrismGardenHint(newHintsUsed - 1);
      alert(hintMessage);
    }
    
    // Hint used (no event saving - minimal structure)
  };

  const handleTimeUp = () => {
    setIsPaused(true);
    // Calculate score even if simulation hasn't run
    let calculatedScore = 0;
    const targetHit = simulationResult?.hitTarget || false;
    
    if (simulationResult) {
      const isRefractionLevel = theme.category === 'refraction' || theme.world === 'Refraction Bay';
      const optimalRefractions = isRefractionLevel ? 2 : undefined;
      
      const scoreResult = calculateScore(
        simulationResult.hitTarget,
        0, // timeRemaining is 0
        hintsUsed,
        elements.length,
        theme.optimalElements,
        isRefractionLevel ? timeLimit : undefined,
        simulationResult.refractionCount,
        optimalRefractions,
        undefined,
        false,
        mirrorRotations
      );
      calculatedScore = scoreResult.totalScore;
    } else {
      // No simulation run - calculate base score (likely 0 or minimal)
      const isRefractionLevel = theme.category === 'refraction' || theme.world === 'Refraction Bay';
      const optimalRefractions = isRefractionLevel ? 2 : undefined;
      
      const scoreResult = calculateScore(
        false, // target not hit
        0, // timeRemaining is 0
        hintsUsed,
        elements.length,
        theme.optimalElements,
        isRefractionLevel ? timeLimit : undefined,
        0, // no refractions
        optimalRefractions,
        undefined,
        false,
        mirrorRotations
      );
      calculatedScore = scoreResult.totalScore;
    }
    
    // Show the time up modal instead of immediately submitting
    setShowTimeUpModal(true);
  };

  const handleTimeUpRetry = () => {
    // Retry (no event saving - minimal structure)
    
    setShowTimeUpModal(false);
    setIsPaused(false);
    setTimeRemaining(theme.timeLimit);
    handleReset();
    setStartTime(Date.now());
    setIsFirstAttempt(false);
  };

  const handleTimeUpBackToMenu = () => {
    setShowTimeUpModal(false);
    onBack();
  };

  const availableTools = [
    { type: 'mirror' as const, available: theme.category === 'reflection' },
    { type: 'lens' as const, available: theme.category === 'refraction' },
    { type: 'prism' as const, available: theme.category === 'dispersion' },
    { type: 'block' as const, available: false }, // Optional obstacle
  ];

  // Mission intro removed - now handled by separate story screen routes
  // Story screens appear before navigation to level

  // Listen for settings changes
  React.useEffect(() => {
    const handleStorageChange = () => {
      setGameSettings(getSettings());
    };
    window.addEventListener('storage', handleStorageChange);
    // Also listen for custom events from GameSettings component
    window.addEventListener('settingsChanged', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('settingsChanged', handleStorageChange);
    };
  }, []);

  return (
    <DndProvider backend={HTML5Backend}>
      <motion.div 
        className="min-h-screen p-4 md:p-8 relative overflow-hidden"
        style={{
          background: theme.category === 'reflection' 
            ? 'linear-gradient(to bottom, rgba(15, 23, 42, 0.98) 0%, rgba(30, 58, 138, 0.92) 30%, rgba(59, 130, 246, 0.85) 60%, rgba(96, 165, 250, 0.78) 100%)'
            : theme.category === 'refraction'
            ? 'linear-gradient(to bottom, rgba(30, 27, 75, 0.98) 0%, rgba(49, 46, 129, 0.92) 30%, rgba(99, 102, 241, 0.85) 60%, rgba(139, 92, 246, 0.78) 100%)'
            : theme.category === 'dispersion'
            ? 'linear-gradient(to bottom, rgba(75, 29, 52, 0.98) 0%, rgba(124, 58, 237, 0.92) 30%, rgba(236, 72, 153, 0.85) 60%, rgba(251, 146, 60, 0.78) 100%)'
            : `linear-gradient(135deg, ${theme.backgroundColor})`,
        }}
        animate={screenShake ? {
          x: [-3, 3, -3, 3, -2, 2, 0],
          y: [3, -3, 3, -3, 2, -2, 0],
        } : {}}
        transition={{
          duration: 0.5,
          ease: 'easeInOut',
        }}
      >
        {/* Soft Sci-Fi Nebula Background - Reflection Theme */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Soft Nebula Clouds */}
          {theme.category === 'reflection' && (
            <>
              {/* Cyan/Blue Nebula Clouds */}
              {Array.from({ length: 4 }).map((_, i) => (
                <motion.div
                  key={`nebula-${i}`}
                  className="absolute rounded-full blur-[100px]"
                  style={{
                    width: `${350 + i * 120}px`,
                    height: `${350 + i * 120}px`,
                    background: `radial-gradient(circle, ${theme.accentColor}35, ${theme.accentColor}20, transparent 70%)`,
                    left: `${10 + i * 25}%`,
                    top: `${20 + (i % 2) * 35}%`,
                  }}
                  animate={{
                    x: [0, 50, 0],
                    y: [0, 35, 0],
                    scale: [1, 1.25, 1],
                    opacity: [0.2, 0.4, 0.2],
                  }}
                  transition={{
                    duration: 18 + i * 3,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              ))}

              {/* Subtle Starfield */}
              {Array.from({ length: 60 }).map((_, i) => (
                <motion.div
                  key={`star-${i}`}
                  className="absolute rounded-full bg-white"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                    width: `${Math.random() * 2 + 0.5}px`,
                    height: `${Math.random() * 2 + 0.5}px`,
                    opacity: Math.random() * 0.5 + 0.2,
                    boxShadow: `0 0 ${Math.random() * 4 + 2}px rgba(77, 243, 255, 0.6)`,
                  }}
                  animate={{
                    opacity: [0.2, 0.5, 0.2],
                    scale: [1, 1.3, 1],
                  }}
                  transition={{
                    duration: 3 + Math.random() * 2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: Math.random() * 2,
                  }}
                />
              ))}

              {/* Gentle Light Rays */}
              {Array.from({ length: 6 }).map((_, i) => (
                <motion.div
                  key={`ray-${i}`}
                  className="absolute w-px h-full opacity-15"
                  style={{
                    background: `linear-gradient(to bottom, transparent, ${theme.accentColor}50, transparent)`,
                    left: `${12 + i * 15}%`,
                    transformOrigin: 'top',
                  }}
                  animate={{
                    opacity: [0.08, 0.2, 0.08],
                    scaleY: [0.9, 1.1, 0.9],
                  }}
                  transition={{
                    duration: 5 + i * 0.5,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: i * 0.4,
                  }}
                />
              ))}

              {/* Floating Glowing Particles (Photons) */}
              {Array.from({ length: 20 }).map((_, i) => (
                <motion.div
                  key={`particle-${i}`}
                  className="absolute rounded-full"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                    width: `${4 + Math.random() * 5}px`,
                    height: `${4 + Math.random() * 5}px`,
                    backgroundColor: theme.accentColor,
                    opacity: 0.35,
                    boxShadow: `0 0 ${8 + Math.random() * 10}px ${theme.accentColor}70`,
                  }}
                  animate={{
                    y: [0, -50, 0],
                    x: [0, Math.random() * 25 - 12.5, 0],
                    opacity: [0.2, 0.5, 0.2],
                    scale: [1, 1.6, 1],
                  }}
                  transition={{
                    duration: 7 + Math.random() * 4,
                    repeat: Infinity,
                    delay: i * 0.5,
                    ease: 'easeInOut',
                  }}
                />
              ))}

              {/* Floating Shapes - Reflection Theme */}
              {/* Triangles (representing light paths) */}
              {Array.from({ length: 5 }).map((_, i) => (
                <motion.div
                  key={`triangle-${i}`}
                  className="absolute"
                  style={{
                    left: `${15 + (i % 3) * 30}%`,
                    top: `${25 + Math.floor(i / 3) * 40}%`,
                    width: '0',
                    height: '0',
                    borderLeft: '12px solid transparent',
                    borderRight: '12px solid transparent',
                    borderBottom: `20px solid ${theme.accentColor}30`,
                    filter: `drop-shadow(0 0 8px ${theme.accentColor}50)`,
                  }}
                  animate={{
                    y: [0, -25, 0],
                    rotate: [0, 180, 360],
                    opacity: [0.15, 0.3, 0.15],
                  }}
                  transition={{
                    duration: 14 + i * 2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: i * 2,
                  }}
                />
              ))}

              {/* Rings (representing light waves) */}
              {Array.from({ length: 4 }).map((_, i) => (
                <motion.div
                  key={`ring-${i}`}
                  className="absolute rounded-full border-2"
                  style={{
                    left: `${20 + (i % 2) * 30}%`,
                    top: `${30 + Math.floor(i / 2) * 35}%`,
                    width: `${25 + i * 8}px`,
                    height: `${25 + i * 8}px`,
                    borderColor: `${theme.accentColor}40`,
                    boxShadow: `0 0 ${12 + i * 4}px ${theme.accentColor}35`,
                  }}
                  animate={{
                    y: [0, -20, 0],
                    scale: [1, 1.3, 1],
                    opacity: [0.15, 0.35, 0.15],
                    rotate: [0, 360],
                  }}
                  transition={{
                    duration: 12 + i * 2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: i * 1.5,
                  }}
                />
              ))}

              {/* Educational: Subtle Mirror Reflection Effect */}
              <svg className="absolute inset-0" style={{ opacity: 0.2, pointerEvents: 'none' }}>
                <defs>
                  <linearGradient id="reflectionBeamBg" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={theme.accentColor} stopOpacity="0" />
                    <stop offset="40%" stopColor={theme.accentColor} stopOpacity="0.3" />
                    <stop offset="60%" stopColor={theme.accentColor} stopOpacity="0.3" />
                    <stop offset="100%" stopColor={theme.accentColor} stopOpacity="0" />
                  </linearGradient>
                  <filter id="beamGlowBg">
                    <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
                    <feMerge>
                      <feMergeNode in="coloredBlur"/>
                      <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                  </filter>
                </defs>
                
                {/* Subtle reflection beam example */}
                <motion.line
                  x1="100"
                  y1="150"
                  x2="300"
                  y2="200"
                  stroke="url(#reflectionBeamBg)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  filter="url(#beamGlowBg)"
                  animate={{
                    opacity: [0.1, 0.25, 0.1],
                  }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
                
                <motion.line
                  x1="300"
                  y1="200"
                  x2="500"
                  y2="250"
                  stroke="url(#reflectionBeamBg)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  filter="url(#beamGlowBg)"
                  animate={{
                    opacity: [0.1, 0.25, 0.1],
                  }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: 0.3,
                  }}
                />
              </svg>
            </>
          )}

          {/* Refraction Theme Background */}
          {theme.category === 'refraction' && (
            <>
              {/* Blue/Purple Nebula Clouds */}
              {Array.from({ length: 4 }).map((_, i) => (
                <motion.div
                  key={`nebula-refraction-${i}`}
                  className="absolute rounded-full blur-[100px]"
                  style={{
                    width: `${350 + i * 120}px`,
                    height: `${350 + i * 120}px`,
                    background: `radial-gradient(circle, #6366f150, #6366f130, transparent 70%)`,
                    left: `${10 + i * 25}%`,
                    top: `${20 + (i % 2) * 35}%`,
                  }}
                  animate={{
                    x: [0, 50, 0],
                    y: [0, 35, 0],
                    scale: [1, 1.25, 1],
                    opacity: [0.2, 0.4, 0.2],
                  }}
                  transition={{
                    duration: 18 + i * 3,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              ))}
            </>
          )}

          {/* Dispersion Theme Background */}
          {theme.category === 'dispersion' && (
            <>
              {/* Pink/Purple/Orange Nebula Clouds */}
              {Array.from({ length: 4 }).map((_, i) => {
                const colors = ['#ec489950', '#f9731650', '#a855f750'];
                return (
                  <motion.div
                    key={`nebula-dispersion-${i}`}
                    className="absolute rounded-full blur-[100px]"
                    style={{
                      width: `${350 + i * 120}px`,
                      height: `${350 + i * 120}px`,
                      background: `radial-gradient(circle, ${colors[i % colors.length]}, ${colors[i % colors.length]}30, transparent 70%)`,
                      left: `${10 + i * 25}%`,
                      top: `${20 + (i % 2) * 35}%`,
                    }}
                    animate={{
                      x: [0, 50, 0],
                      y: [0, 35, 0],
                      scale: [1, 1.25, 1],
                      opacity: [0.2, 0.4, 0.2],
                    }}
                    transition={{
                      duration: 18 + i * 3,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  />
                );
              })}
            </>
          )}
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
          {/* Compact Header */}
          <div className="flex items-center mb-4 gap-6">
            {/* Back button */}
            <div className="flex items-center gap-2">
              <Button
                onClick={onBack}
                variant="outline"
                className="bg-slate-800/50 hover:bg-slate-700/50"
                style={{ 
                  borderColor: `${theme.accentColor}50`,
                  color: theme.accentColor,
                  boxShadow: `0 0 15px ${theme.glowColor}50`
                }}
              >
                <ArrowLeft className="mr-2 h-5 w-5" />
                Back
              </Button>
            </div>

            {/* Level info */}
            <div className="flex flex-col gap-1">
              <Badge 
                className="text-white border-2 shadow-lg px-3 py-1 w-fit"
                style={{
                  backgroundColor: `${theme.accentColor}80`,
                  borderColor: theme.accentColor,
                  boxShadow: `0 0 20px ${theme.glowColor}`,
                }}
              >
                {theme.name}
              </Badge>
              <p className="text-slate-400 text-xs">{theme.world}</p>
            </div>

            {/* Phase Indicator */}
            <div className="flex items-center gap-3 ml-4">
              {['predict', 'simulate', 'compare'].map((phase, idx) => (
                <div key={phase} className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                      step === phase
                        ? 'scale-110'
                        : idx < ['predict', 'simulate', 'compare'].indexOf(step)
                        ? 'opacity-50'
                        : 'opacity-30'
                    }`}
                    style={{
                      backgroundColor: step === phase ? `${theme.accentColor}40` : 'transparent',
                      borderColor: step === phase ? theme.accentColor : '#64748b',
                      boxShadow: step === phase ? `0 0 20px ${theme.glowColor}` : 'none',
                    }}
                  >
                    {idx < ['predict', 'simulate', 'compare'].indexOf(step) ? (
                      <CheckCircle className="w-4 h-4 text-green-400" />
                    ) : (
                      <span className="text-white text-sm">{idx + 1}</span>
                    )}
                  </div>
                  <span
                    className={`capitalize text-sm ${
                      step === phase ? 'text-white' : 'text-slate-500'
                    }`}
                    style={{ color: step === phase ? theme.accentColor : undefined }}
                  >
                    {phase}
                  </span>
                  {idx < 2 && <div className="w-6 h-0.5 bg-slate-600" />}
                </div>
              ))}
            </div>
          </div>

          {/* Main content grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Toolbar */}
            <div className="lg:col-span-2 space-y-4">
              <Card className="bg-slate-900/50 backdrop-blur-sm border-2 rounded-2xl p-4" style={{ borderColor: `${theme.accentColor}40`, boxShadow: `0 0 20px ${theme.glowColor}25` }}>
                <h3 className="text-white mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5" style={{ color: theme.accentColor }} />
                  Tools
                </h3>
                <div className="space-y-3">
                  {availableTools.filter(tool => tool.available).map((tool) => (
                    <DraggableElement
                      key={tool.type}
                      id={`toolbar-${tool.type}`}
                      type={tool.type}
                      position={{ x: 0, y: 0 }}
                      angle={45}
                      isPlaced={false}
                    />
                  ))}
                </div>

                {moveLimit && (
                  <div className="mt-4 p-3 bg-orange-900/30 border border-orange-500/50 rounded">
                    <p className="text-orange-300 text-sm">
                      Elements: {elements.length}/{moveLimit}
                    </p>
                  </div>
                )}
              </Card>

              {/* Angle Control - moved to left sidebar */}
              {theme.specialControl === 'angle-meter' && (
                <Card className="bg-slate-900/80 backdrop-blur-sm border-2 p-4" style={{ borderColor: `${theme.accentColor}40` }}>
                  <AngleMeter
                    angle={currentAngle}
                    onChange={handleAngleChange}
                    color={theme.accentColor}
                    selectedElement={selectedElementId}
                  />
                </Card>
              )}
            </div>

            {/* Center Simulation Area */}
            <div className="lg:col-span-7">
              <Card className="bg-transparent border-0 p-0">
                <div
                  ref={canvasContainerRef}
                  data-canvas="simulation"
                  className="relative"
                  onMouseEnter={(e) => {
                    // Only unlock if we're entering from outside (not from a child element)
                    if (e.relatedTarget && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) {
                      setControlsLocked(false);
                    } else if (!e.relatedTarget) {
                      // If relatedTarget is null, we're entering from outside
                      setControlsLocked(false);
                    }
                  }}
                  onMouseLeave={(e) => {
                    // Only lock if we're leaving to outside (not to a child element)
                    if (e.relatedTarget && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) {
                      setControlsLocked(true);
                    } else if (!e.relatedTarget) {
                      // If relatedTarget is null, we're leaving to outside
                      setControlsLocked(true);
                    }
                  }}
                >
                  {/* Initial Message - Before placing any elements */}
                  {step === 'predict' && elements.length === 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="absolute top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none w-full max-w-2xl px-4"
                    >
                      <div className="bg-gradient-to-r from-cyan-900/98 via-blue-900/98 to-purple-900/98 backdrop-blur-md border-[3px] border-cyan-400 rounded-xl px-6 py-4 shadow-[0_0_40px_rgba(34,211,238,0.8),0_0_80px_rgba(34,211,238,0.4)]">
                        <p className="text-white text-base md:text-lg font-bold text-center leading-relaxed" style={{
                          textShadow: '0 3px 12px rgba(0,0,0,1), 0 0 30px rgba(34,211,238,0.8), 0 0 50px rgba(34,211,238,0.4)',
                          letterSpacing: '0.02em',
                          color: '#FFFFFF',
                          fontWeight: '700',
                        }}>
                          💡 <span className="text-cyan-300 font-extrabold" style={{ textShadow: '0 3px 12px rgba(0,0,0,1), 0 0 30px rgba(34,211,238,0.9), 0 0 50px rgba(34,211,238,0.5)' }}>
                            {theme.category === 'refraction' ? 'Place a lens' : 'Place a mirror'}
                          </span> from the Tools panel onto the grid to {theme.category === 'refraction' ? 'bend' : 'redirect'} the beam to the Crystal Bat!
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* Game Message Banner - Shows feedback messages */}
                  {showGameMessage && gameMessage && (
                    // Only show "Great! Mirror placed!" or "Great! Lens placed!" message when element is actually placed
                    ((!gameMessage.includes('Great! Mirror placed') && !gameMessage.includes('Great! Lens placed')) || 
                     elements.some(el => el.type === 'mirror') || 
                     elements.some(el => el.type === 'lens')) && (
                      <motion.div
                        initial={{ opacity: 0, y: -20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.95 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                        className={`absolute left-1/2 -translate-x-1/2 z-50 pointer-events-none w-full max-w-2xl px-4 ${
                          // Position success message below "Target Reached" banner
                          gameMessage.includes('🎉') || gameMessage.includes('Perfect')
                            ? 'top-20'
                            : 'top-4'
                        }`}
                      >
                        <div className={`backdrop-blur-md border-[3px] rounded-xl px-6 py-4 ${
                          gameMessage.includes('🎉') || gameMessage.includes('Perfect')
                            ? 'bg-gradient-to-r from-green-900/98 via-emerald-900/98 to-green-900/98 border-green-400 shadow-[0_0_40px_rgba(34,197,94,0.8),0_0_80px_rgba(34,197,94,0.4)]'
                            : gameMessage.includes('❌') || gameMessage.includes('missed')
                            ? 'bg-gradient-to-r from-red-900/98 via-rose-900/98 to-red-900/98 border-red-400 shadow-[0_0_40px_rgba(239,68,68,0.8),0_0_80px_rgba(239,68,68,0.4)]'
                            : 'bg-gradient-to-r from-cyan-900/98 via-blue-900/98 to-purple-900/98 border-cyan-400 shadow-[0_0_40px_rgba(34,211,238,0.8),0_0_80px_rgba(34,211,238,0.4)]'
                        }`}>
                          <p className={`text-base md:text-lg font-bold text-center leading-relaxed ${
                            gameMessage.includes('🎉') || gameMessage.includes('Perfect')
                              ? 'text-white'
                              : gameMessage.includes('❌') || gameMessage.includes('missed')
                              ? 'text-white'
                              : 'text-white'
                          }`} style={{
                            textShadow: gameMessage.includes('🎉') || gameMessage.includes('Perfect')
                              ? '0 3px 12px rgba(0,0,0,1), 0 0 30px rgba(34,197,94,0.8), 0 0 50px rgba(34,197,94,0.4)'
                              : gameMessage.includes('❌') || gameMessage.includes('missed')
                              ? '0 3px 12px rgba(0,0,0,1), 0 0 30px rgba(239,68,68,0.8), 0 0 50px rgba(239,68,68,0.4)'
                              : '0 3px 12px rgba(0,0,0,1), 0 0 30px rgba(34,211,238,0.8), 0 0 50px rgba(34,211,238,0.4)',
                            letterSpacing: '0.02em',
                            color: '#FFFFFF',
                            fontWeight: '700',
                          }}>
                            {gameMessage}
                          </p>
                        </div>
                      </motion.div>
                    )
                  )}

                  {/* Luma Mascot Character - Only show if no game message and after failed attempts */}
                  {step === 'predict' && elements.length > 0 && !showGameMessage && failedAttempts >= 2 && (
                    <Luma
                      message="💡 Try rotating the mirror! Remember: angle in = angle out. The Crystal Bat won't stand a chance! 🎯"
                      position="top-left"
                      autoHide={false}
                    />
                  )}

                  {/* Requirements Hint Banner - shows when target hit but requirements not met */}
                  {step === 'compare' && getRequirementHint() && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9, y: -20 }}
                      animate={{ 
                        opacity: 1, 
                        scale: 1, 
                        y: 0,
                      }}
                      transition={{
                        type: 'spring',
                        stiffness: 300,
                        damping: 20,
                      }}
                      className="absolute top-16 left-1/2 -translate-x-1/2 z-40 max-w-lg w-full px-4 pointer-events-none"
                    >
                      <motion.div
                        animate={{
                          boxShadow: [
                            '0 0 30px rgba(249,115,22,0.5)',
                            '0 0 40px rgba(249,115,22,0.8)',
                            '0 0 30px rgba(249,115,22,0.5)',
                          ],
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="bg-gradient-to-r from-orange-900/95 via-orange-800/95 to-orange-900/95 backdrop-blur-md border-[3px] border-orange-400 rounded-xl px-6 py-5 shadow-2xl"
                      >
                        <div className="flex items-start gap-4">
                          <motion.div
                            animate={{ rotate: [0, 10, -10, 0] }}
                            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                            className="flex-shrink-0 mt-1"
                          >
                            <Sparkles className="w-6 h-6 text-orange-300" />
                          </motion.div>
                          <div className="flex-1">
                            <h4 className="text-orange-100 font-bold mb-2 text-lg flex items-center gap-2">
                              ⚠️ Requirements Not Met
                            </h4>
                            <p className="text-orange-50 text-base leading-relaxed font-medium">
                              {getRequirementHint()}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                  
                  {/* Requirements Checklist - REMOVED FROM CANVAS (moved to sidebar below) */}
                  
                  <SimulationCanvas
                    elements={elements}
                    onAddElement={handleAddElement}
                    onUpdateElement={handleUpdateElement}
                    onRemoveElement={handleRemoveElement}
                    onSelectElement={handleSelectElement}
                    selectedElementId={selectedElementId}
                    lightSource={lightSource}
                    target={target}
                    isSimulating={step === 'simulate' || step === 'compare'}
                    step={step}
                    beamColor={theme.beamColor}
                    simulationSpeed={simulationSpeed}
                    onSimulationComplete={handleSimulationComplete}
                    failedAttempts={failedAttempts}
                    levelId={levelId}
                    requiredColorBands={[]} // Prism Garden accepts any color
                    hideFailureMessage={true} // GameplayScreenEnhanced handles messaging
                    requirementsMet={canCompleteLevel()} // Hide "Target Reached" if requirements not met
                  />

                  {/* Game Feedback (Success/Failure animations) - Hidden for reflection levels (Target Reached banner shown instead) */}
                  {theme.category !== 'reflection' && (
                    <GameFeedback
                      success={feedbackState}
                      targetPosition={targetPosition || undefined}
                      onComplete={() => setFeedbackState(null)}
                    />
                  )}
                </div>

                {/* Control buttons */}
                <div className="flex items-center justify-center gap-4 mt-4">
                  <Button
                    onClick={handleReset}
                    variant="outline"
                    className="bg-slate-800/50 border-slate-500/50 hover:bg-slate-700/50 rounded-xl"
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Clear All
                  </Button>

                  {step === 'predict' && (
                    <Button
                      onClick={handlePredictPath}
                      disabled={elements.length === 0 || timeRemaining <= 0 || showTimeUpModal}
                      className="text-white border-2 rounded-xl font-semibold"
                      style={{
                        background: `linear-gradient(135deg, ${theme.colorGradient})`,
                        borderColor: theme.accentColor,
                        boxShadow: `0 0 25px ${theme.glowColor}, 0 0 50px ${theme.glowColor}40`,
                      }}
                    >
                      <Play className="mr-2 h-4 w-4" />
                      Launch Beam
                    </Button>
                  )}

                  {step === 'compare' && (
                    <Button
                      onClick={handleSubmit}
                      disabled={!simulationResult || (!canCompleteLevel() && simulationResult?.hitTarget)}
                      className={`text-white border-2 rounded-xl font-semibold ${
                        canCompleteLevel()
                          ? 'bg-green-600 border-green-400'
                          : simulationResult?.hitTarget
                            ? 'bg-orange-600 border-orange-400 opacity-60'
                            : 'bg-orange-600 border-orange-400'
                      }`}
                      style={{
                        boxShadow: canCompleteLevel()
                          ? '0 0 25px rgba(74,222,128,0.6), 0 0 50px rgba(74,222,128,0.3)'
                          : '0 0 25px rgba(249,115,22,0.6), 0 0 50px rgba(249,115,22,0.3)',
                      }}
                      title={!canCompleteLevel() && simulationResult?.hitTarget 
                        ? (levelId === 1 ? 'Need ≥1 reflection to complete' :
                           theme.category === 'refraction' ? 'Need ≥2 refractions to complete' : 'Requirements not met')
                        : ''
                      }
                    >
                      {canCompleteLevel() ? (
                        <>
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Complete Level
                        </>
                      ) : (
                        <>
                          {simulationResult?.hitTarget ? 'Requirements Not Met' : 'Try Again'}
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </Card>
            </div>

            {/* Right Sidebar */}
            <aside className="lg:col-span-3 h-full overflow-y-auto">
              <div className="flex flex-col space-y-3 text-xs leading-tight">
              {/* Prominent Timer Display */}
              <Card className={`bg-slate-900/80 backdrop-blur-sm border-2 p-3 md:p-4 ${
                timeRemaining < 15 ? 'border-red-500/80 animate-pulse' :
                timeRemaining < 30 ? 'border-yellow-500/80' :
                ''
              }`}
              style={{
                borderColor: timeRemaining < 15 ? undefined : timeRemaining < 30 ? undefined : `${theme.accentColor}50`,
              }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <motion.div
                      animate={timeRemaining < 15 ? { scale: [1, 1.2, 1] } : {}}
                      transition={{ duration: 1, repeat: timeRemaining < 15 ? Infinity : 0 }}
                      className={`text-2xl font-bold ${
                        timeRemaining < 15 ? 'text-red-400' :
                        timeRemaining < 30 ? 'text-yellow-400' :
                        ''
                      }`}
                      style={{
                        color: timeRemaining < 15 ? undefined : timeRemaining < 30 ? undefined : theme.accentColor,
                      }}
                    >
                      {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
                    </motion.div>
                  </div>
                  <div className="text-xs text-slate-400">
                    {timeRemaining < 15 ? '⏰ Hurry!' : timeRemaining < 30 ? '⏱️ Time ticking' : '⏲️ Time remaining'}
                  </div>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full ${
                      timeRemaining < 15 ? 'bg-red-500' :
                      timeRemaining < 30 ? 'bg-yellow-500' :
                      ''
                    }`}
                    style={{
                      backgroundColor: timeRemaining < 15 ? undefined : timeRemaining < 30 ? undefined : theme.accentColor,
                    }}
                    initial={{ width: '100%' }}
                    animate={{ width: `${(timeRemaining / theme.timeLimit) * 100}%` }}
                    transition={{ duration: 1, ease: 'linear' }}
                  />
                </div>
                {timeRemaining < 15 && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="text-xs text-red-400 mt-2 text-center"
                  >
                    Score decreasing! ⚡
                  </motion.p>
                )}
              </Card>

              {/* Learning Objective */}
              <Card
                className="bg-slate-900/50 backdrop-blur-sm border-2 rounded-2xl p-3 md:p-4 max-h-[260px] overflow-y-auto"
                style={{ borderColor: `${theme.accentColor}40`, boxShadow: `0 0 20px ${theme.glowColor}25` }}
              >
                <h4 className="text-xs font-semibold mb-2" style={{ color: theme.accentColor }}>
                  Learning Focus
                </h4>
                <p className="text-xs leading-tight text-slate-300">{theme.learningFocus}</p>
                {/* Prism Garden specific learning focus */}
                {theme.category === 'dispersion' && (
                  <div className="mt-3 pt-2 border-t border-slate-700 space-y-2 text-xs">
                    <p className="text-slate-300">
                      • Different wavelengths have different refractive indices: <span className="font-mono" style={{ color: theme.accentColor }}>n = f(λ)</span>
                    </p>
                    <p className="text-slate-300">
                      • Shorter wavelengths (V/B) bend more than longer (R)
                    </p>
                    <p className="text-slate-300">
                      • This separation is called <span className="text-orange-300 font-semibold">dispersion</span>
                    </p>
                  </div>
                )}
                {/* Mode label: Refraction or Reflection or Dispersion */}
                {simulationResult && (
                  <div className="mt-2 pt-2 border-t border-slate-700">
                    <span className="text-xs text-slate-400">Mode: </span>
                    <Badge className={
                      theme.category === 'dispersion'
                        ? 'bg-orange-500/20 border-orange-400/50 text-orange-300 text-xs'
                        : simulationResult.refractionCount > 0
                        ? 'bg-[#46F0C2]/20 border-[#46F0C2]/50 text-[#46F0C2] text-xs'
                        : 'text-xs'
                    }
                    style={{
                      backgroundColor: theme.category === 'dispersion' ? undefined : simulationResult.refractionCount > 0 ? undefined : `${theme.accentColor}20`,
                      borderColor: theme.category === 'dispersion' ? undefined : simulationResult.refractionCount > 0 ? undefined : `${theme.accentColor}50`,
                      color: theme.category === 'dispersion' ? undefined : simulationResult.refractionCount > 0 ? undefined : theme.accentColor,
                    }}>
                      {theme.category === 'dispersion'
                        ? '🌈 Dispersion (n = f(λ))'
                        : simulationResult.refractionCount > 0
                        ? '💧 Refraction (Snell\'s Law)'
                        : '↩️ Reflection (θᵢ = θᵣ)'}
                    </Badge>
                  </div>
                )}
                {/* Mini legend for beam colors */}
                {simulationResult && theme.category !== 'dispersion' && (
                  <div className="mt-3 pt-2 border-t border-slate-700 space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-[#46F0C2]" style={{ boxShadow: '0 0 6px #46F0C2' }} />
                      <span className="text-slate-400">Refraction (gradient)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-[#3BE0FF]" style={{ boxShadow: '0 0 6px #3BE0FF' }} />
                      <span className="text-slate-400">Reflection (solid)</span>
                    </div>
                  </div>
                )}
                {/* "Suggested" text - hidden for Prism Garden to save space */}
                {theme.category !== 'dispersion' && (
                  <div className="mt-3 text-xs text-slate-400">
                    Suggested: {theme.optimalElements} elements
                  </div>
                )}
                {/* Additional hint for refraction */}
                {simulationResult && (simulationResult.refractionCount ?? 0) > 0 && theme.category !== 'dispersion' && (
                  <div className="mt-2 text-xs text-slate-400 italic">
                    💡 Light bends more when entering higher refractive index media.
                  </div>
                )}
              </Card>

              {/* Prism Controls (Prism Garden) - Moved up for better visibility */}
              {theme.category === 'dispersion' && (() => {
                const selectedElement = selectedElementId 
                  ? elements.find(el => el.id === selectedElementId) 
                  : null;
                
                if (!selectedElement || selectedElement.type !== 'prism') {
                  return null;
                }
                
                const prismMaterial = selectedElement.properties?.prismMaterial || 'crown';
                const apexAngleDeg = selectedElement.properties?.apexAngleDeg || 60;
                const width = selectedElement.properties?.prismWidth || 120;
                
                return (
                  <Card
                    className="bg-slate-900/50 backdrop-blur-sm border-2 p-3 md:p-4"
                    style={{ borderColor: `${theme.accentColor}40`, boxShadow: `0 0 18px ${theme.glowColor}25` }}
                  >
                    <PrismControls
                      material={prismMaterial}
                      apexAngleDeg={apexAngleDeg}
                      width={width}
                      onChange={(updates: any) => {
                        if (selectedElementId) {
                          handleUpdateElement(selectedElementId, {
                            properties: {
                              ...selectedElement.properties,
                              ...updates,
                            },
                          });
                        }
                      }}
                    />
                  </Card>
                );
              })()}

              {/* Requirements Checklist - Moved to sidebar for better visibility */}
              {step === 'compare' && simulationResult && (
                <RequirementsChecklist
                  targetHit={simulationResult.hitTarget}
                  refractionCount={simulationResult.refractionCount ?? 0}
                  lensesUsed={elements.filter(el => el.type === 'lens').length}
                  prismsUsed={elements.filter(el => el.type === 'prism').length}
                  minLenses={theme.optimalElements || 1}
                  minRefractions={theme.category === 'dispersion' ? 2 : 1}
                  spotRMSPx={(() => {
                    if (theme.category === 'lenses') {
                      const spotResult = calculateSpotSize(
                        lightSource,
                        10,
                        { x: 1, y: 0 },
                        simulationResult,
                        target.x,
                        15
                      );
                      return spotResult.isValid ? spotResult.spotRMSPx : undefined;
                    }
                    return undefined;
                  })()}
                  maxRMS={22}
                  levelCategory={theme.category}
                />
              )}




              {/* Controls Help - Removed */}

              {/* Debug/Stats Panel */}
              <AnimatePresence>
                {simulationResult && step === 'compare' && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                  >
                    <Card className="bg-slate-900/50 backdrop-blur-sm border-2 p-3 md:p-4" style={{ borderColor: `${theme.accentColor}40` }}>
                      <h4 className="text-xs font-semibold mb-2 flex items-center gap-2" style={{ color: theme.accentColor }}>
                        <TrendingUp className="w-3 h-3" />
                        Simulation Stats
                      </h4>
                      <div className="space-y-1.5 text-xs">
                        {/* Lens Factory UI removed */}
                        
                        <div className="flex justify-between">
                          <span className="text-slate-400">Reflections:</span>
                          <span style={{ color: theme.accentColor }}>{simulationResult.reflectionCount}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Refractions:</span>
                          <span className="text-purple-300">{simulationResult.refractionCount}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Path Length:</span>
                          <span className="text-yellow-300">{simulationResult.totalPathLength}px</span>
                        </div>
                        {(() => {
                          // Find the last reflection event to get angles
                          const lastReflection = simulationResult.events
                            .filter(e => e.type === 'reflection')
                            .pop();
                          
                          // Check for refraction first (priority for Refraction Bay)
                          // Find the first (entry) refraction event, not the last (exit) one
                          const refractionEvents = simulationResult.events.filter(e => e.type === 'refraction' || e.type === 'TIR');
                          const entryRefraction = refractionEvents.find(e => {
                            // Prefer events with non-air refractiveIndex (entry events)
                            return e.refractiveIndex && e.refractiveIndex > 1.01;
                          }) || refractionEvents[0]; // Fallback to first if all are air
                          const lastRefraction = refractionEvents[refractionEvents.length - 1]; // Use last for angle display
                          
                          if ((entryRefraction || lastRefraction) && (entryRefraction?.incidentAngle !== undefined || lastRefraction?.incidentAngle !== undefined)) {
                            const activeEvent = entryRefraction || lastRefraction;
                            const thetaIn = activeEvent.incidentAngle || lastRefraction?.incidentAngle || 0;
                            const thetaOut = activeEvent.exitAngle || activeEvent.refractedAngle || lastRefraction?.refractedAngle || thetaIn;
                            const isTIR = activeEvent.type === 'TIR';
                            // Use entry event's refractiveIndex (lens material), fallback to lastRefraction
                            const n2 = (entryRefraction?.refractiveIndex && entryRefraction.refractiveIndex > 1.01) 
                              ? entryRefraction.refractiveIndex 
                              : (lastRefraction?.refractiveIndex || 1.50);
                            
                            return (
                              <>
                                <div className="flex justify-between items-center">
                                  <span className="text-slate-400 flex items-center gap-2">
                                    <motion.span
                                      animate={{ 
                                        x: [0, 3, 0],
                                        opacity: [0.7, 1, 0.7]
                                      }}
                                      transition={{ 
                                        duration: 2,
                                        repeat: Infinity,
                                        ease: "easeInOut"
                                      }}
                                    >
                                      →
                                    </motion.span>
                                    θ₁ (Incident):
                                  </span>
                                  <span className="text-green-300 font-semibold">{Math.round(thetaIn * 10) / 10}°</span>
                                </div>
                                <div className="flex justify-between items-center mt-2">
                                  <span className="text-slate-400 flex items-center gap-2">
                                    <motion.span
                                      animate={{ 
                                        x: [0, 3, 0],
                                        opacity: [0.7, 1, 0.7]
                                      }}
                                      transition={{ 
                                        duration: 2,
                                        repeat: Infinity,
                                        ease: "easeInOut",
                                        delay: 0.3
                                      }}
                                    >
                                      →
                                    </motion.span>
                                    θ₂ (Refracted):
                                  </span>
                                  <span className="text-purple-300 font-semibold">
                                    {isTIR ? 'TIR' : `${Math.round(thetaOut * 10) / 10}°`}
                                  </span>
                                </div>
                                <div className="flex justify-between mt-2 pt-2 border-t border-slate-700">
                                  <span className="text-slate-400 text-xs">Medium:</span>
                                  <span className="text-purple-300 text-xs font-mono">
                                    n₁=1.0 
                                    <motion.span
                                      animate={{ opacity: [0.5, 1, 0.5] }}
                                      transition={{ duration: 1.5, repeat: Infinity }}
                                    >
                                      {' → '}
                                    </motion.span>
                                    n₂={n2?.toFixed(2) || '1.50'}
                                  </span>
                                </div>
                                {isTIR && (
                                  <div className="mt-2 pt-2 border-t border-slate-700">
                                    <Badge className="bg-orange-600/80 border-orange-400/50 text-xs w-full justify-center">
                                      TIR - Total Internal Reflection
                                    </Badge>
                                  </div>
                                )}
                              </>
                            );
                          }
                          
                          // Fallback to reflection display (Mirror Lab)
                          if (lastReflection && lastReflection.incidentAngle !== undefined) {
                            const thetaIn = lastReflection.incidentAngle;
                            const thetaOut = lastReflection.reflectedAngle || lastReflection.exitAngle || thetaIn;
                            const lawOK = Math.abs(thetaIn - thetaOut) <= 1.0; // Allow 1° tolerance
                            
                            return (
                              <>
                                <div className="flex justify-between">
                                  <span className="text-slate-400">θᵢ (Incident):</span>
                                  <span className="text-green-300">{Math.round(thetaIn * 10) / 10}°</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400">θᵣ (Reflected):</span>
                                  <span className="text-green-300">{Math.round(thetaOut * 10) / 10}°</span>
                                </div>
                                <div className="flex justify-between items-center mt-1 pt-2 border-t border-slate-700">
                                  <span className="text-slate-400 text-xs">Law of Reflection:</span>
                                  <span className={`text-xs font-semibold ${lawOK ? 'text-green-400' : 'text-orange-400'}`}>
                                    {lawOK ? '✓ OK' : '✗ Off'}
                                  </span>
                                </div>
                              </>
                            );
                          }
                          
                          return null;
                        })()}
                      </div>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>


              <RefractionControls
                  selected={selectedElementId ? elements.find(el => el.id === selectedElementId) || null : null}
                  onChange={(updates) => {
                    if (selectedElementId) {
                      handleUpdateElement(selectedElementId, updates);
                      // Force re-simulation when material changes
                      if (updates.properties?.refractiveIndex !== undefined) {
                        setStep('predict'); // This will trigger re-simulation on next predict
                      }
                    }
                  }}
                />

              {/* Level-specific controls - AngleMeter moved to top of sidebar */}

              {/* Hide RefractiveIndexSlider if RefractionControls is showing (when lens is selected) */}
              {theme.specialControl === 'refractive-index' && !selectedElementId && (
                <RefractiveIndexSlider
                  value={refractiveIndex}
                  onChange={setRefractiveIndex}
                  color={theme.accentColor}
                />
              )}

              {theme.specialControl === 'focal-length' && (
                <FocalLengthSlider
                  value={focalLength}
                  onChange={setFocalLength}
                  color={theme.accentColor}
                />
              )}

              {theme.specialControl === 'rgb-control' && (
                <RGBControlPanel
                  red={rgbColor.red}
                  green={rgbColor.green}
                  blue={rgbColor.blue}
                  onChange={(r, g, b) => setRgbColor({ red: r, green: g, blue: b })}
                  color={theme.accentColor}
                />
              )}

              {theme.specialControl === 'phase-control' && (
                <PhaseControl
                  phase={phase}
                  onChange={setPhase}
                  color={theme.accentColor}
                />
              )}

              {/* Keyboard Controls Hint - Removed */}
              </div>
            </aside>
          </div>
        </div>

      {/* Story components removed - story screens are separate routes */}
      </motion.div>

      {/* Lumina Hint Popup - only show if hints are enabled */}
      {showLuminaHint && gameSettings.showHints && (
        <LuminaHint
          message={luminaHintMessage}
          onDismiss={() => setShowLuminaHint(false)}
          autoDismiss={true}
          autoDismissDelay={6000}
        />
      )}

      {/* Settings Modal */}
      <GameSettings
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        onSettingsChange={(newSettings) => {
          setGameSettings(newSettings);
          window.dispatchEvent(new Event('settingsChanged'));
        }}
      />

      {/* Time Up Modal */}
      <TimeUpModal
        isOpen={showTimeUpModal}
        elementsUsed={elements.length}
        optimalElements={theme.optimalElements || 0}
        currentScore={(() => {
          // Calculate current score
          const targetHit = simulationResult?.hitTarget || false;
          const isRefractionLevel = theme.category === 'refraction' || theme.world === 'Refraction Bay';
          const optimalRefractions = isRefractionLevel ? 2 : undefined;
          
          const scoreResult = calculateScore(
            targetHit,
            0, // timeRemaining is 0
            hintsUsed,
            elements.length,
            theme.optimalElements,
            isRefractionLevel ? timeLimit : undefined,
            simulationResult?.refractionCount || 0,
            optimalRefractions,
            undefined,
            false,
            mirrorRotations
          );
          return scoreResult.totalScore;
        })()}
        targetHit={simulationResult?.hitTarget || false}
        levelId={levelId}
        levelName={theme.name}
        hintsUsed={hintsUsed}
        reflections={simulationResult?.reflectionCount}
        refractions={simulationResult?.refractionCount}
        pathLength={simulationResult?.totalPathLength}
        onRetry={handleTimeUpRetry}
        onBackToMenu={handleTimeUpBackToMenu}
      />

    </DndProvider>
  );
}

