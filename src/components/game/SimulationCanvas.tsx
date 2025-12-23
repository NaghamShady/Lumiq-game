import React, { useEffect, useRef, useState } from 'react';
import { useDrop } from 'react-dnd';
import { motion, AnimatePresence } from 'motion/react';
import { DraggableElement } from './DraggableElement';
import { PrismRenderer } from './PrismRenderer';
import { OpticalElement, Point, simulateLightPath, SimulationResult, getElementLine, normalize, computeNormalToHit } from '../../utils/physics';
import { findLensAngleToHitTarget, computeLensRefraction } from '../../utils/refractionHelpers';
import { getMaterialFromN, getBeamIntensity, getBeamSharpness } from '../../utils/materialStyles';
import { Target, Sparkles, AlertTriangle, Droplet, RotateCw, ZoomIn, MoveDiagonal } from 'lucide-react';
import { playMirrorClick, playChime, playSparkle, playDing, playSuccessMelody, isSoundMuted, resumeAudioContext } from '../../utils/sounds';
import { Button } from '../ui/button';
import { Vec2 } from '../../game/geometry/vec2';
import { distancePointToSegment } from '../../game/geometry/tolerance';
import { reflect as reflectPhysics } from '../../game/physics/reflection';
import { getLevelTheme } from '../../utils/levelThemes';
import { getFocusPoint, get2FPoints } from '../../game/physics/thinLens';
import { computeFocalLength } from '../../game/physics/lens';
import { calculateSpotSize } from '../../utils/spotSize';
import { simulatePrismGardenPath } from '../../utils/prismIntegration';
import { BeamMultiRenderer } from './BeamMultiRenderer';
import { elementToPrism } from '../../utils/prismIntegration';
import { VisualEffects } from './VisualEffects';
import { AngleFeedbackHUD } from './AngleFeedbackHUD';
import { GridCanvas } from './GridCanvas';
import { AngleHUD } from './AngleHUD';
import { ReflectionEngagement } from './ReflectionEngagement';
import { getSettings } from '../../utils/settings';
import { reflect } from '../../game/physics/reflection';
import { CrystalBat } from './CrystalBat';

interface SimulationCanvasProps {
  elements: OpticalElement[];
  onAddElement: (element: OpticalElement) => void;
  onUpdateElement: (id: string, updates: Partial<OpticalElement>) => void;
  onRemoveElement: (id: string) => void;
  onSelectElement?: (id: string) => void;
  selectedElementId?: string | null;
  lightSource: Point;
  target: Point;
  isSimulating: boolean;
  step: 'predict' | 'simulate' | 'compare';
  beamColor: string;
  simulationSpeed?: number;
  onSimulationComplete?: (result: SimulationResult) => void;
  failedAttempts?: number; // For showing visual hints after failures
  levelId?: number; // For lens factory curved lens detection
  // Lens Factory specific props
  thinLensMode?: boolean; // Use thin-lens mode (direct image calc) vs physical (two-surface)
  selectedLensType?: 'biconvex' | 'biconcave' | 'planoconvex' | 'planoconcave'; // For new lens creation
  nOutside?: number; // Outside medium refractive index
  // Prism Garden specific props
  requiredColorBands?: string[]; // Which color bands are required to hit the target (e.g., ['G'] for green)
  hideHints?: boolean; // Hide hint text overlays (for tutorials)
  targetHit?: boolean; // External control of target hit state (for tutorials)
  hideFailureMessage?: boolean; // Hide failure message overlay (when parent component handles messaging)
  requirementsMet?: boolean; // Whether level requirements are met (to hide "Target Reached" if requirements not met)
}

export function SimulationCanvas({
  elements,
  onAddElement,
  onUpdateElement,
  onRemoveElement,
  onSelectElement,
  selectedElementId = null,
  lightSource,
  target,
  isSimulating,
  step,
  beamColor,
  simulationSpeed = 1,
  onSimulationComplete,
  failedAttempts = 0,
  levelId,
  requiredColorBands = [],
  hideHints = false,
  targetHit: externalTargetHit,
  hideFailureMessage = false,
  requirementsMet = true, // Default to true to maintain backward compatibility
}: SimulationCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [animatingSegmentIndex, setAnimatingSegmentIndex] = useState(0);
  const [targetHit, setTargetHit] = useState(false);
  // Use external targetHit if provided, otherwise use internal state
  const effectiveTargetHit = externalTargetHit !== undefined ? externalTargetHit : targetHit;
  const lastSimulationStep = useRef<string>('');
  const hasNotifiedParent = useRef(false);
  const [hitElements, setHitElements] = useState<Set<string>>(new Set());
  const [missedElements, setMissedElements] = useState<Set<string>>(new Set());
  const [showSnapGuide, setShowSnapGuide] = useState(false);
  const [snapGuideY, setSnapGuideY] = useState(0);
  const [ghostPath, setGhostPath] = useState<{ 
    start: Point; 
    end: Point; 
    suggestedAngle?: number;
    hint?: string;
  } | null>(null);
  const [mousePos, setMousePos] = useState<Point | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [angleFeedback, setAngleFeedback] = useState<{
    incidentAngle: number;
    reflectedAngle: number;
    position: Point;
    isCorrect: boolean;
  } | null>(null);
  const [showGhostRay, setShowGhostRay] = useState(false);
  const [hintPulse, setHintPulse] = useState(false);
  const [settings, setSettings] = useState(getSettings());
  const [spacePressed, setSpacePressed] = useState(false);

  // Track last drop to prevent duplicates
  const lastDropRef = useRef<{ type: string; time: number } | null>(null);

  const [{ isOver }, drop] = useDrop(() => ({
    accept: 'optical-element',
    canDrop: (item: any) => {
      // Only accept NEW elements from toolbar (not already-placed elements)
      const existingElement = elements.find(el => el.id === item.id);
      
      // Check if we just dropped this type of element (within 100ms)
      const now = Date.now();
      if (lastDropRef.current && 
          lastDropRef.current.type === item.type && 
          now - lastDropRef.current.time < 100) {
        console.log('🚫 BLOCKED DUPLICATE DROP');
        return false;
      }
      
      return !existingElement;
    },
    drop: (item: any, monitor) => {
      const offset = monitor.getClientOffset();
      const canvasRect = canvasRef.current?.getBoundingClientRect();
      
      if (offset && canvasRect) {
        // Record this drop to prevent duplicates
        lastDropRef.current = { type: item.type, time: Date.now() };
        
        const x = offset.x - canvasRect.left;
        const y = offset.y - canvasRect.top;
        
        // Add new element from toolbar
        const defaultRefractiveIndex = item.properties?.refractiveIndex ?? (item.type === 'lens' ? 1.5 : item.type === 'prism' ? 1.5 : undefined);
        const newElement: OpticalElement = {
          id: `${item.type}-${Date.now()}`,
          type: item.type,
          position: { x, y },
          angle: item.type === 'prism' ? 30 : 45,
          properties: {
            refractiveIndex: defaultRefractiveIndex,
            width: item.type === 'lens' ? 140 : item.type === 'mirror' ? undefined : 80,
            height: item.type === 'lens' ? 28 : undefined,
            ...(item.type === 'prism' ? {
              prismMaterial: 'flint',
              apexAngleDeg: 65,
              prismWidth: 120,
            } : {}),
          },
        };
        
        onAddElement(newElement);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  }), [elements]); // Add elements as dependency

  // Detect if this is Prism Garden mode
  const theme = getLevelTheme(levelId || 1);
  const isPrismGarden = theme.category === 'dispersion';
  const [multiWavelengthPaths, setMultiWavelengthPaths] = useState<any[]>([]);

  // Run simulation when entering simulate mode
  useEffect(() => {
    if (step === 'simulate' && lastSimulationStep.current === 'predict') {
      // Transition from predict to simulate - run the simulation
      lastSimulationStep.current = 'simulate';
      hasNotifiedParent.current = false;
      
      const initialDirection = { x: 1, y: 0 };
      
      let result: SimulationResult;
      let rayPaths: any[] = [];
      
      if (isPrismGarden && elements.some(el => el.type === 'prism')) {
        // Use Prism Garden multi-wavelength tracer
        const prismResult = simulatePrismGardenPath(
          lightSource,
          initialDirection,
          elements,
          target,
          canvasRef.current?.clientWidth || 800,
          canvasRef.current?.clientHeight || 600
        );
        result = prismResult.result;
        rayPaths = prismResult.rayPaths;
        setMultiWavelengthPaths(rayPaths);
        
        // Debug logging for "C" band bug
        console.log('🔍 PRISM GARDEN DEBUG:', { 
          rayPaths: rayPaths.map(p => ({ band: p.band, hitTarget: p.hitTarget }))
        });
      } else {
        // Use standard simulation
        result = simulateLightPath(
          lightSource,
          initialDirection,
          elements,
          target,
          15,
          canvasRef.current?.clientWidth || 800,
          canvasRef.current?.clientHeight || 600,
          levelId
        );
        setMultiWavelengthPaths([]);
      }
      
      setSimulationResult(result);
      setAnimatingSegmentIndex(0);
      setTargetHit(result.hitTarget);
      
      // Calculate angle feedback for mirrors
      const reflectionEvent = result.events.find(e => e.type === 'reflection');
      if (reflectionEvent && reflectionEvent.incidentAngle !== undefined && reflectionEvent.reflectedAngle !== undefined) {
        const angleDiff = Math.abs(reflectionEvent.incidentAngle - reflectionEvent.reflectedAngle);
        const isCorrect = angleDiff < 0.5; // Angles match within 0.5°
        setAngleFeedback({
          incidentAngle: reflectionEvent.incidentAngle,
          reflectedAngle: reflectionEvent.reflectedAngle,
          position: (reflectionEvent as any).point || reflectionEvent.position,
          isCorrect,
        });
      } else {
        setAngleFeedback(null);
      }
      
      // Trigger celebration if target hit
      if (result.hitTarget) {
        setShowCelebration(true);
        // Auto-hide celebration after animation
        setTimeout(() => setShowCelebration(false), 3000);
      }
      
      // Track which elements were hit and which were missed
      const hit = new Set<string>();
      const missed = new Set<string>();
      
      result.events.forEach(event => {
        if (event.elementId && (event.type === 'reflection' || event.type === 'refraction')) {
          hit.add(event.elementId);
        }
      });
      
      elements.forEach(el => {
        if (!hit.has(el.id)) {
          missed.add(el.id);
        }
      });
      
      setHitElements(hit);
      setMissedElements(missed);
    } else if (step === 'compare' && lastSimulationStep.current === 'simulate') {
      // Transition from simulate to compare - just update the ref
      lastSimulationStep.current = 'compare';
    } else if (step === 'predict' && lastSimulationStep.current !== 'predict') {
      // Going back to predict - reset everything
      lastSimulationStep.current = 'predict';
      hasNotifiedParent.current = false;
      setSimulationResult(null);
      setAnimatingSegmentIndex(0);
      setTargetHit(false);
      setShowCelebration(false);
      setHitElements(new Set());
      setMissedElements(new Set());
      setMultiWavelengthPaths([]);
      setAngleFeedback(null);
    }
  }, [step, elements, lightSource, target, isPrismGarden]);

  // Calculate real-time angle feedback during predict mode
  const prevAngleFeedbackRef = useRef<typeof angleFeedback>(null);
  useEffect(() => {
    if (step !== 'predict' || elements.length === 0) {
      setAngleFeedback(null);
      prevAngleFeedbackRef.current = null;
      return;
    }

    // Run a quick simulation to get angle feedback
    const initialDirection = { x: 1, y: 0 };
    let result: SimulationResult;
    
    if (isPrismGarden && elements.some(el => el.type === 'prism')) {
      const prismResult = simulatePrismGardenPath(
        lightSource,
        initialDirection,
        elements,
        target,
        canvasRef.current?.clientWidth || 800,
        canvasRef.current?.clientHeight || 600
      );
      result = prismResult.result;
    } else {
      result = simulateLightPath(
        lightSource,
        initialDirection,
        elements,
        target,
        15,
        canvasRef.current?.clientWidth || 800,
        canvasRef.current?.clientHeight || 600,
        levelId
      );
    }

    // Calculate angle feedback for mirrors
    const reflectionEvent = result.events.find(e => e.type === 'reflection');
    if (reflectionEvent && reflectionEvent.incidentAngle !== undefined && reflectionEvent.reflectedAngle !== undefined) {
      const angleDiff = Math.abs(reflectionEvent.incidentAngle - reflectionEvent.reflectedAngle);
      const isCorrect = angleDiff < 0.5; // Angles match within 0.5°
      const isClose = angleDiff < 5 && angleDiff >= 0.5; // Close but not perfect
      
      const newAngleFeedback = {
        incidentAngle: reflectionEvent.incidentAngle,
        reflectedAngle: reflectionEvent.reflectedAngle,
        position: (reflectionEvent as any).point || reflectionEvent.position,
        isCorrect,
      };
      
      // Play sound effects based on angle feedback changes
      if (!isSoundMuted() && prevAngleFeedbackRef.current) {
        const prevCorrect = prevAngleFeedbackRef.current.isCorrect;
        const prevClose = Math.abs(prevAngleFeedbackRef.current.incidentAngle - prevAngleFeedbackRef.current.reflectedAngle) < 5 && 
                         Math.abs(prevAngleFeedbackRef.current.incidentAngle - prevAngleFeedbackRef.current.reflectedAngle) >= 0.5;
        
        // Play sparkle sound when angles become correct
        if (isCorrect && !prevCorrect) {
          resumeAudioContext();
          playSparkle();
        }
        // Play ding sound when angles become close (but weren't before)
        else if (isClose && !prevClose && !prevCorrect) {
          resumeAudioContext();
          playDing();
        }
      }
      
      setAngleFeedback(newAngleFeedback);
      prevAngleFeedbackRef.current = newAngleFeedback;
    } else {
      setAngleFeedback(null);
      prevAngleFeedbackRef.current = null;
    }
  }, [step, elements, lightSource, target, isPrismGarden, levelId]);

  // Play sound effects on bounces and target hits
  useEffect(() => {
    if (!simulationResult || isSoundMuted() || step !== 'simulate') return;
    
    // Play sound when events occur
    simulationResult.events.forEach((event, idx) => {
      if (event.type === 'reflection') {
        // Play mirror click sound on reflection
        setTimeout(() => {
          if (!isSoundMuted()) {
            resumeAudioContext();
            playMirrorClick();
          }
        }, idx * 100);
      } else if (event.type === 'target_hit' || (simulationResult.hitTarget && idx === simulationResult.events.length - 1)) {
        // Play sparkle sound and success chime on target hit
        setTimeout(() => {
          if (!isSoundMuted()) {
            resumeAudioContext();
            playSparkle();
            playChime(800, 120);
            playSuccessMelody();
          }
          // Show celebration text
          setShowCelebration(true);
          setTimeout(() => setShowCelebration(false), 2000);
        }, idx * 100 + 50);
      }
    });
  }, [simulationResult, step]);

  // Notify parent when simulation result is ready (only once per simulation)
  useEffect(() => {
    if (simulationResult && step === 'simulate' && onSimulationComplete && !hasNotifiedParent.current) {
      hasNotifiedParent.current = true;
      onSimulationComplete(simulationResult);
    }
  }, [simulationResult, step, onSimulationComplete]);

  // Animate beam segments sequentially
  useEffect(() => {
    if (simulationResult && (step === 'simulate' || step === 'compare') && animatingSegmentIndex < simulationResult.segments.length) {
      const timer = setTimeout(() => {
        setAnimatingSegmentIndex(prev => prev + 1);
      }, (500 / simulationSpeed)); // Adjust animation speed
      
      return () => clearTimeout(timer);
    }
  }, [animatingSegmentIndex, simulationResult, step, simulationSpeed]);

  const handleElementMove = (id: string, position: Point) => {
    const element = elements.find(el => el.id === id);
    
    // Snap-assist: if dragging a mirror near the beam's Y coordinate, snap to it
    if (element && element.type === 'mirror' && step === 'predict') {
      const beamY = lightSource.y;
      const distanceFromBeam = Math.abs(position.y - beamY);
      const SNAP_TOLERANCE = 12; // px
      
      if (distanceFromBeam < SNAP_TOLERANCE) {
        // Snap to beam Y coordinate
        position = { ...position, y: beamY };
        setShowSnapGuide(true);
        setSnapGuideY(beamY);
        // Auto-hide after 2 seconds
        setTimeout(() => setShowSnapGuide(false), 2000);
      } else {
        setShowSnapGuide(false);
      }
    } else if (element && element.type === 'lens' && step === 'predict') {
      // Snap-to-beam for lenses: magnetic capture within 12px
      // Compute distance from lens center to beam path (ray from source going right)
      const beamStart = new Vec2(lightSource.x, lightSource.y);
      const beamDir = new Vec2(1, 0); // Beam goes right
      const lensCenter = new Vec2(position.x, position.y);
      
      // Find closest point on beam ray to lens center
      const toLens = lensCenter.sub(beamStart);
      const t = Math.max(0, beamDir.dot(toLens)); // Project onto beam direction
      const closestPointOnBeam = beamStart.add(beamDir.mul(t));
      
      const distanceToBeam = closestPointOnBeam.sub(lensCenter).len();
      const SNAP_TOLERANCE = 12; // px (matching spec)
      
      if (distanceToBeam < SNAP_TOLERANCE) {
        // Snap lens center to closest point on beam
        position = { x: closestPointOnBeam.x, y: closestPointOnBeam.y };
        setShowSnapGuide(true);
        setSnapGuideY(closestPointOnBeam.y);
        setTimeout(() => setShowSnapGuide(false), 2000);
      } else {
        setShowSnapGuide(false);
      }
    } else {
      setShowSnapGuide(false);
    }
    
    onUpdateElement(id, { position });
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    // Deselect element if clicking directly on the canvas background
    if (e.target === e.currentTarget && onSelectElement) {
      onSelectElement('');
      setGhostPath(null);
    }
  };

  // Handle mouse move for aim assist ghost path
  const handleMouseMove = (e: React.MouseEvent) => {
    if (step !== 'predict' || !selectedElementId) {
      setMousePos(null);
      setGhostPath(null);
      return;
    }

    const canvasRect = canvasRef.current?.getBoundingClientRect();
    if (!canvasRect) return;

    const mouseX = e.clientX - canvasRect.left;
    const mouseY = e.clientY - canvasRect.top;
    setMousePos({ x: mouseX, y: mouseY });

    const selectedElement = elements.find(el => el.id === selectedElementId);
    if (!selectedElement) {
      setGhostPath(null);
      return;
    }

    // Check if mouse is near target
    const distToTarget = Math.sqrt(
      Math.pow(mouseX - target.x, 2) + Math.pow(mouseY - target.y, 2)
    );
    
    if (distToTarget < 60) {
      if (selectedElement.type === 'mirror') {
        // Mirror ghost path (existing logic)
        const line = getElementLine(selectedElement);
        const incidentRay = {
          origin: lightSource,
          direction: normalize({
            x: selectedElement.position.x - lightSource.x,
            y: selectedElement.position.y - lightSource.y,
          }),
        };

        const lineStart = line.start;
        const lineEnd = line.end;
        const rayStart = incidentRay.origin;
        const rayEnd = {
          x: rayStart.x + incidentRay.direction.x * 1000,
          y: rayStart.y + incidentRay.direction.y * 1000,
        };

        const denom = (rayEnd.x - rayStart.x) * (lineEnd.y - lineStart.y) - (rayEnd.y - rayStart.y) * (lineEnd.x - lineStart.x);
        let hitPoint = { x: selectedElement.position.x, y: selectedElement.position.y };

        if (Math.abs(denom) > 1e-6) {
          const t = ((lineStart.x - rayStart.x) * (lineEnd.y - lineStart.y) - (lineStart.y - rayStart.y) * (lineEnd.x - lineStart.x)) / denom;
          const u = ((lineStart.x - rayStart.x) * (rayEnd.y - rayStart.y) - (lineStart.y - rayStart.y) * (rayEnd.x - rayStart.x)) / denom;
          
          if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
            hitPoint = {
              x: rayStart.x + t * (rayEnd.x - rayStart.x),
              y: rayStart.y + t * (rayEnd.y - rayStart.y),
            };
          }
        }

        const toTarget = normalize({
          x: target.x - hitPoint.x,
          y: target.y - hitPoint.y,
        });

        const incidentDir = normalize({
          x: hitPoint.x - lightSource.x,
          y: hitPoint.y - lightSource.y,
        });

        const normal = computeNormalToHit(incidentDir, toTarget);
        const incidentVec = new Vec2(incidentDir.x, incidentDir.y);
        const normalVec = new Vec2(normal.x, normal.y);
        const reflectedDir = reflectPhysics(incidentVec, normalVec);

        const ghostEnd = {
          x: hitPoint.x + reflectedDir.x * 300,
          y: hitPoint.y + reflectedDir.y * 300,
        };

        setGhostPath({ start: hitPoint, end: ghostEnd });
      } else if (selectedElement.type === 'lens') {
        // Lens ghost path - use reachability scan
        const lensWidth = selectedElement.properties?.width || 140;
        const lensHeight = selectedElement.properties?.height || 28;
        const refractiveIndex = selectedElement.properties?.refractiveIndex || 1.5;
        
        const result = findLensAngleToHitTarget(
          lightSource,
          target,
          selectedElement.position,
          lensWidth,
          lensHeight,
          refractiveIndex
        );
        
        if (result) {
          // Compute refracted ray for the optimal angle
          const refraction = computeLensRefraction(
            lightSource,
            selectedElement.position,
            lensWidth,
            lensHeight,
            result.angle,
            refractiveIndex
          );
          
          if (refraction) {
            const ghostEnd = {
              x: refraction.hitPoint.x + refraction.refractedDir.x * 300,
              y: refraction.hitPoint.y + refraction.refractedDir.y * 300,
            };
            
            // Show ghost path but do NOT auto-snap (removed auto-align feature)
            setGhostPath({ 
              start: refraction.hitPoint, 
              end: ghostEnd,
              suggestedAngle: result.angle
            });
          } else {
            setGhostPath({ 
              start: { x: selectedElement.position.x, y: selectedElement.position.y },
              end: { x: target.x, y: target.y },
              hint: "Move lens closer or change RI; no valid angle here."
            });
          }
        } else {
          setGhostPath({ 
            start: { x: selectedElement.position.x, y: selectedElement.position.y },
            end: { x: target.x, y: target.y },
            hint: "Move lens closer or change RI; no valid angle here."
          });
        }
      } else {
        setGhostPath(null);
      }
    } else {
      setGhostPath(null);
    }
  };


  // Particle state for ambient background
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; size: number; opacity: number; vx: number; vy: number }>>([]);

  // Initialize particles on mount (respect reduce motion)
  useEffect(() => {
    if (settings.reduceMotion) return;
    
    const particleCount = settings.particleDensity === 'low' ? 10 : settings.particleDensity === 'off' ? 0 : 30;
    if (particleCount === 0) return;
    
    const newParticles = Array.from({ length: particleCount }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 1 + Math.random() * 2,
      opacity: 0.15 + Math.random() * 0.2,
      vx: (Math.random() - 0.5) * 0.02,
      vy: (Math.random() - 0.5) * 0.02,
    }));
    setParticles(newParticles);

    // Animate particles
    const interval = setInterval(() => {
      setParticles(prev => prev.map(p => ({
        ...p,
        x: (p.x + p.vx + 100) % 100,
        y: (p.y + p.vy + 100) % 100,
      })));
    }, 50);

    return () => clearInterval(interval);
  }, [settings.reduceMotion, settings.particleDensity]);

  // Show hint pulse after 2 failures
  useEffect(() => {
    if (failedAttempts >= 2 && step === 'predict') {
      setHintPulse(true);
      const timer = setTimeout(() => setHintPulse(false), 5000);
      return () => clearTimeout(timer);
    } else {
      setHintPulse(false);
    }
  }, [failedAttempts, step]);

  // Handle Space key for ghost ray preview
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' && selectedElementId && step === 'predict') {
        e.preventDefault();
        setSpacePressed(true);
        setShowGhostRay(true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        setSpacePressed(false);
        setShowGhostRay(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [selectedElementId, step]);

  // Update settings when they change
  useEffect(() => {
    const handleSettingsChange = () => {
      setSettings(getSettings());
    };
    window.addEventListener('storage', handleSettingsChange);
    window.addEventListener('settingsChanged', handleSettingsChange);
    // Also check on mount
    setSettings(getSettings());
    return () => {
      window.removeEventListener('storage', handleSettingsChange);
      window.removeEventListener('settingsChanged', handleSettingsChange);
    };
  }, []);

  // Find selected element for ghost ray
  const selectedElement = selectedElementId 
    ? elements.find(el => el.id === selectedElementId)
    : null;

  // Calculate ghost ray for selected mirror
  const calculateGhostRay = (): { start: Point; end: Point } | null => {
    if (!selectedElement || selectedElement.type !== 'mirror' || !showGhostRay) {
      return null;
    }

    // Get mirror line
    const mirrorLine = getElementLine(selectedElement);
    if (!mirrorLine) return null;

    // Calculate incident direction from light source to mirror center
    const mirrorCenter = {
      x: (mirrorLine.start.x + mirrorLine.end.x) / 2,
      y: (mirrorLine.start.y + mirrorLine.end.y) / 2,
    };
    
    const incidentDir = new Vec2(
      mirrorCenter.x - lightSource.x,
      mirrorCenter.y - lightSource.y
    );
    const incidentLen = incidentDir.len();
    if (incidentLen < 1e-6) return null;
    
    const incidentNorm = incidentDir.norm();

    // Calculate mirror normal from angle
    const mirrorAngle = (selectedElement.angle * Math.PI) / 180;
    const normal = new Vec2(
      Math.cos(mirrorAngle + Math.PI / 2),
      Math.sin(mirrorAngle + Math.PI / 2)
    );

    // Use reflection physics
    const reflectedDir = reflect(incidentNorm, normal);

    return {
      start: mirrorCenter,
      end: {
        x: mirrorCenter.x + reflectedDir.x * 400,
        y: mirrorCenter.y + reflectedDir.y * 400,
      },
    };
  };

  const ghostRay = calculateGhostRay();

  return (
    <div
      ref={(node) => {
        canvasRef.current = node;
        drop(node);
      }}
      className="relative w-full h-full rounded-2xl overflow-hidden transition-all"
      style={{
        background: 'radial-gradient(ellipse at center, #1b2559 0%, #0a0f1d 100%), linear-gradient(135deg, #0a0f1d 0%, #1b2559 50%, #0a0f1d 100%)',
        boxShadow: isOver 
          ? '0 0 40px rgba(77, 243, 255, 0.6), 0 0 80px rgba(77, 243, 255, 0.4), inset 0 0 60px rgba(77, 243, 255, 0.1)' 
          : '0 0 20px rgba(77, 243, 255, 0.3), inset 0 0 40px rgba(77, 243, 255, 0.05)',
        minHeight: '500px',
      }}
      onClick={handleCanvasClick}
      data-canvas="simulation"
    >
      {/* Ambient particles background */}
      <div className="absolute inset-0 pointer-events-none z-0">
        {particles.map(p => (
          <motion.div
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              background: 'radial-gradient(circle, rgba(77, 243, 255, 0.8), transparent)',
              opacity: p.opacity,
            }}
            animate={{
              opacity: [p.opacity, p.opacity * 0.5, p.opacity],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Modern Grid Canvas - replaces old grid */}
      <GridCanvas
        zoom={1}
        showRuler={settings.showRuler}
        majorEvery={5}
        reduceMotion={settings.reduceMotion}
        highContrast={settings.highContrast}
        snapRadius={60}
        draggingElement={selectedElementId ? elements.find(el => el.id === selectedElementId)?.position : null}
      />

      {/* Initial beam path guide (shown when no elements placed) */}
      {step === 'predict' && elements.length === 0 && !hideHints && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute pointer-events-none z-5"
        >
          {/* Dotted line from source to edge of canvas */}
          <svg
            width="100%"
            height="100%"
            className="absolute inset-0"
            style={{ overflow: 'visible' }}
          >
            <line
              x1={lightSource.x}
              y1={lightSource.y}
              x2={800}
              y2={lightSource.y}
              stroke={beamColor}
              strokeWidth="2"
              strokeDasharray="10,10"
              opacity="0.4"
            />
          </svg>
        </motion.div>
      )}

      {/* Snap-to-beam guide line */}
      {showSnapGuide && step === 'predict' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute left-0 right-0 pointer-events-none z-20"
          style={{
            top: snapGuideY,
            height: '2px',
            background: 'linear-gradient(90deg, transparent, #22d3ee 20%, #22d3ee 80%, transparent)',
            boxShadow: '0 0 10px #22d3ee, 0 0 20px #22d3ee',
          }}
        >
          <div className="absolute left-1/2 -translate-x-1/2 -top-6 bg-cyan-500/20 border border-cyan-400 rounded px-2 py-0.5 text-xs text-cyan-300 whitespace-nowrap">
            ✨ Snap to beam path
          </div>
        </motion.div>
      )}

      {/* Light Source */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="absolute z-10"
        style={{ left: lightSource.x - 16, top: lightSource.y - 16 }}
      >
        <div className="relative w-8 h-8">
          <div className="absolute inset-0 bg-yellow-400 rounded-full shadow-[0_0_30px_rgba(250,204,21,0.9)]" />
          <motion.div
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.5, 0, 0.5],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute inset-0 bg-yellow-300 rounded-full"
          />
          {isSimulating && (
            <motion.div
              animate={{
                scale: [1, 2, 1],
                opacity: [0.8, 0, 0.8],
              }}
              transition={{
                duration: 1,
                repeat: Infinity,
              }}
              className="absolute inset-0 bg-yellow-200 rounded-full"
            />
          )}
        </div>
      </motion.div>

      {/* Hint Pulse on target after 2 failures */}
      {hintPulse && failedAttempts >= 2 && step === 'predict' && (
        <motion.div
          className="absolute z-20"
          style={{ left: target.x - 16, top: target.y - 16 }}
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.8, 1, 0.8],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <div className="w-8 h-8 rounded-full bg-teal-400/80 border-2 border-teal-300" />
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute -top-12 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#0B1526]/95 border border-teal-400/50 rounded-lg px-3 py-2 text-xs text-teal-300"
            style={{
              boxShadow: '0 0 20px rgba(46, 230, 184, 0.4)',
            }}
          >
            Tip: Equal angles. Try rotating the mirror until they match.
          </motion.div>
        </motion.div>
      )}

      {/* Ghost Ray Preview (hold Space) */}
      {ghostRay && showGhostRay && step === 'predict' && selectedElementId && (
        <svg className="absolute inset-0 pointer-events-none z-5" style={{ width: '100%', height: '100%' }}>
          <line
            x1={ghostRay.start.x}
            y1={ghostRay.start.y}
            x2={ghostRay.end.x}
            y2={ghostRay.end.y}
            stroke="rgba(123, 224, 255, 0.4)"
            strokeWidth="1"
            strokeDasharray="8,4"
            opacity={0.6}
          />
        </svg>
      )}

      {/* Crystal Bat Enemy (replaces target for all levels) */}
      <CrystalBat
        position={target}
        isHit={effectiveTargetHit}
        onHitComplete={() => {
          // Animation complete - game logic already handled by targetHit state
        }}
        levelId={levelId || 1}
        hp={levelId && levelId >= 5 ? 2 : 1}
        initialX={target.x}
        hitColor={
          // Pass the hit color for Prism Garden
          isPrismGarden && effectiveTargetHit && multiWavelengthPaths.length > 0
            ? multiWavelengthPaths.find((path: any) => path.hitTarget)?.color
            : undefined
        }
        requiredColor={undefined} // Prism Garden accepts any color, no specific color requirement
        showWeaknessBadge={!isPrismGarden} // Hide floating badge in Prism Garden, show in other levels
      />
      
      {/* Color indicators for Prism Garden */}
      {isPrismGarden && multiWavelengthPaths.length > 0 && (
        <div 
          className="absolute flex gap-1.5 pointer-events-none z-20" 
          style={{ 
            left: `${target.x + 55}px`, 
            top: `${target.y - 25}px`,
          }}
        >
          {['R', 'O', 'Y', 'G', 'B', 'V'].map(band => {
            const path = multiWavelengthPaths.find((p: any) => p.band === band);
            const hit = path?.hitTarget || false;
            
            // Calculate distance to target
            let minDist = Infinity;
            if (path?.points && Array.isArray(path.points)) {
              path.points.forEach((pt: any) => {
                if (pt && pt.x !== undefined && pt.y !== undefined) {
                  const dist = Math.sqrt(
                    Math.pow(pt.x - target.x, 2) + 
                    Math.pow(pt.y - target.y, 2)
                  );
                  minDist = Math.min(minDist, dist);
                }
              });
            }
            
            const isNear = minDist < 100;
            const opacity = hit ? 1.0 : isNear ? 0.6 : 0.25;
            
            const colors: Record<string, string> = {
              'R': '#ff0000', 'O': '#ff8800', 'Y': '#ffff00',
              'G': '#00ff00', 'B': '#0088ff', 'V': '#8800ff',
            };
            
            return (
              <motion.div
                key={band}
                className="w-4 h-4 rounded-full border-2"
                style={{
                  backgroundColor: colors[band],
                  opacity,
                  borderColor: hit ? '#ffffff' : 'transparent',
                  boxShadow: hit ? `0 0 8px ${colors[band]}` : 'none',
                }}
                animate={{
                  scale: hit ? [1, 1.2, 1] : 1,
                }}
                transition={{
                  duration: 0.5,
                  repeat: hit ? Infinity : 0,
                }}
                title={`${band} ${hit ? '✓ Hit!' : isNear ? 'Near' : 'Far'}`}
              />
            );
          })}
        </div>
      )}
      
      {/* Celebration text is now handled by CrystalBat component */}


      {false && (
        <svg />
      )}

      {/* Prism Garden: Multi-wavelength beam rendering */}
      {isPrismGarden && multiWavelengthPaths.length > 0 && (step === 'simulate' || step === 'compare') && (
        <svg className="absolute inset-0 pointer-events-none" style={{ width: '100%', height: '100%', zIndex: 6 }}>
          <BeamMultiRenderer 
            paths={multiWavelengthPaths} 
            highlightBand={
              // Highlight winning band when target is hit
              effectiveTargetHit && multiWavelengthPaths.length > 0
                ? multiWavelengthPaths.find((path: any) => path.hitTarget)?.band
                : undefined
            }
          />
        </svg>
      )}

      {/* Simulated light beam - segment by segment animation */}
      {simulationResult && (step === 'simulate' || step === 'compare') && !isPrismGarden && (
        <svg className="absolute inset-0 pointer-events-none" style={{ width: '100%', height: '100%', zIndex: 5 }}>
          <defs>
            <filter id="glowStrong">
              <feGaussianBlur stdDeviation="5" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="refractGlow">
              <feGaussianBlur stdDeviation="8" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="incidentBeamGlow">
              <feGaussianBlur stdDeviation="5" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id="rainbowGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="20%" stopColor="#f97316" />
              <stop offset="40%" stopColor="#eab308" />
              <stop offset="60%" stopColor="#22c55e" />
              <stop offset="80%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#a855f7" />
            </linearGradient>
            {/* Refracted beam: cyan like tutorial - solid color */}
            <linearGradient id="refractGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#46D6FF" stopOpacity="1" />
              <stop offset="100%" stopColor="#46D6FF" stopOpacity="1" />
            </linearGradient>
            {/* Incident beam: yellow like tutorial - solid color */}
            <linearGradient id="incidentGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="1" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="1" />
            </linearGradient>
            {/* Reflection beam gradient: Hot Pink to Cyan */}
            <linearGradient id="neonBeamGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#EC4899" stopOpacity="1" />
              <stop offset="50%" stopColor="#8B5CF6" stopOpacity="1" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="1" />
            </linearGradient>
            {/* Pattern for dotted markers on refraction beams */}
            <pattern id="refractDots" x="0" y="0" width="80" height="4" patternUnits="userSpaceOnUse">
              <circle cx="40" cy="2" r="2" fill="#46F0C2" opacity="0.8" />
            </pattern>
          </defs>

          {simulationResult!.segments.slice(0, animatingSegmentIndex + 1).map((segment, idx) => {
            // simulationResult is guaranteed non-null here due to outer check
            const result = simulationResult!;
            
            // Find the event that occurs at the start of this segment
            const eventAtStart = result.events.find((e) => 
              Math.abs(e.position.x - segment.start.x) < 15 &&
              Math.abs(e.position.y - segment.start.y) < 15
            );
            
            // Check if any refraction event occurred before this segment
            const refractionsBefore = result.events.filter((e, eventIdx) => 
              e.type === 'refraction' && 
              eventIdx < result.events.length
            );
            
            // Check if this segment starts after a refraction event
            const hasRefractionBefore = refractionsBefore.some(refEvent => {
              // Check if segment start is near or after this refraction event
              const dist = Math.sqrt(
                Math.pow(segment.start.x - refEvent.position.x, 2) + 
                Math.pow(segment.start.y - refEvent.position.y, 2)
              );
              return dist < 50; // Segment is close to or after refraction
            });
            
            // Determine if this is a refracted segment
            // Segment is refracted if it starts from a refraction event OR comes after refraction
            const isRefracted = eventAtStart?.type === 'refraction' || 
                               (hasRefractionBefore && idx > 0 && result.refractionCount > 0);
            
            // Determine if this is the incident beam (before any refraction)
            // First segment (idx === 0) is always incident if there's no refraction yet
            // Or if this segment ends before the first refraction event
            const firstRefractionEvent = result.events.find(e => e.type === 'refraction');
            const isIncident = !isRefracted && (
              idx === 0 || // First segment is always incident
              !firstRefractionEvent || // No refraction at all
              (firstRefractionEvent && segment.end.x < firstRefractionEvent.position.x + 30) // Segment ends before refraction
            );
            
            // Get refractive index from the event or find from elements
            let n = 1.0;
            if (eventAtStart && (eventAtStart as any).refractiveIndex) {
              n = (eventAtStart as any).refractiveIndex;
            } else {
              // Find the last refraction event for refractive index
              const lastRefraction = refractionsBefore[refractionsBefore.length - 1];
              if (lastRefraction && (lastRefraction as any).refractiveIndex) {
                n = (lastRefraction as any).refractiveIndex;
              } else {
                // Try to find from elements
                const lensElement = elements.find(el => 
                  el.type === 'lens' &&
                  Math.abs(el.position.x - segment.start.x) < 100 &&
                  Math.abs(el.position.y - segment.start.y) < 100
                );
                if (lensElement?.properties?.refractiveIndex) {
                  n = lensElement.properties.refractiveIndex;
                }
              }
            }
            
            const intensity = getBeamIntensity(n);
            const sharpness = getBeamSharpness(n);
            
            // Calculate angle feedback for beam brightness
            let angleFeedbackMultiplier = 1.0;
            let angleSoundTrigger = false;
            if (eventAtStart?.type === 'reflection' && eventAtStart.incidentAngle !== undefined && eventAtStart.reflectedAngle !== undefined) {
              const angleDiff = Math.abs(eventAtStart.incidentAngle - eventAtStart.reflectedAngle);
              if (angleDiff < 0.5) {
                // Perfect match - bright glow
                angleFeedbackMultiplier = 1.5;
                angleSoundTrigger = true;
              } else if (angleDiff < 5) {
                // Close - medium glow
                angleFeedbackMultiplier = 1.2;
                angleSoundTrigger = true;
              } else {
                // Wrong - dim glow
                angleFeedbackMultiplier = 0.6;
              }
            }
            
            // Determine beam color: match tutorial exactly, apply high contrast if enabled
            let beamColor: string;
            let beamGlowFilter: string;
            if (segment.type === 'dispersed') {
              beamColor = settings.highContrast ? '#FFFFFF' : 'url(#rainbowGradient)';
              beamGlowFilter = 'url(#glowStrong)';
            } else if (isRefracted && n > 1.01) {
              // Refracted beam: cyan like tutorial, pure white in high contrast
              beamColor = settings.highContrast ? '#FFFFFF' : '#46D6FF';
              beamGlowFilter = 'url(#refractGlow)';
            } else if (isIncident) {
              // Incident beam: yellow like tutorial, bright yellow in high contrast
              beamColor = settings.highContrast ? '#FFFF00' : '#fbbf24';
              beamGlowFilter = 'url(#incidentBeamGlow)';
            } else {
              // Reflection: Hot Pink to Cyan gradient, pure white in high contrast
              beamColor = settings.highContrast ? '#FFFFFF' : 'url(#neonBeamGradient)';
              beamGlowFilter = 'url(#glowStrong)';
            }
            
            // Adjust opacity based on intensity
            const glowOpacity = 0.4 * intensity;
            const mainOpacity = intensity;
            
            // No dots - always solid line
            const needsDots = false;
            
            // Calculate distance to target for dynamic glow (stronger as beam approaches target)
            const distToTarget = Math.sqrt(
              Math.pow(segment.end.x - target.x, 2) + 
              Math.pow(segment.end.y - target.y, 2)
            );
            const proximityGlow = Math.max(0, 1 - distToTarget / 200); // Stronger glow within 200px of target
            
            // Simple glow for segments close to target
            const enhancedGlowOpacity = glowOpacity + proximityGlow * 0.2;
            const enhancedGlowWidth = 10 * (1 + proximityGlow * 0.3);
            
            // For refraction, create a smooth curved path if angle changes
            const isBending = isRefracted && idx > 0;
            let pathData = `M ${segment.start.x},${segment.start.y} L ${segment.end.x},${segment.end.y}`;
            
            if (isBending && idx > 0 && result.segments[idx - 1]) {
              // Create smooth curve for refraction bending
              const prevSegment = result.segments[idx - 1];
              const prevDir = {
                x: prevSegment.end.x - prevSegment.start.x,
                y: prevSegment.end.y - prevSegment.start.y,
              };
              const currDir = {
                x: segment.end.x - segment.start.x,
                y: segment.end.y - segment.start.y,
              };
              
              // Calculate angle change
              const prevAngle = Math.atan2(prevDir.y, prevDir.x);
              const currAngle = Math.atan2(currDir.y, currDir.x);
              const angleChange = Math.abs(currAngle - prevAngle);
              
              // Add smooth curve if direction changes significantly (refraction)
              if (angleChange > 0.05) {
                const midX = (segment.start.x + segment.end.x) / 2;
                const midY = (segment.start.y + segment.end.y) / 2;
                // Adjust control point based on bend direction
                const controlOffset = angleChange * 30;
                const controlX = midX + Math.cos(currAngle + Math.PI / 2) * controlOffset;
                const controlY = midY + Math.sin(currAngle + Math.PI / 2) * controlOffset;
                pathData = `M ${segment.start.x},${segment.start.y} Q ${controlX},${controlY} ${segment.end.x},${segment.end.y}`;
              }
            }
            
            return (
              <g key={idx} className={isRefracted && n > 1.01 ? 'beam--refracted' : 'beam--reflected'}>
                {/* Outer glow layer - soft and wide (stronger in high contrast) */}
                {!settings.reduceMotion && (
                  <motion.path
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: settings.highContrast ? 0.4 : 0.2 }}
                    transition={{ duration: 0.5 / simulationSpeed, ease: 'easeOut' }}
                    d={pathData}
                    fill="none"
                    stroke={beamColor}
                    strokeWidth={settings.highContrast 
                      ? (isRefracted && n > 1.01 ? 24 : isIncident ? 24 : 18)
                      : (isRefracted && n > 1.01 ? 18 : isIncident ? 18 : 12)
                    }
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      filter: settings.highContrast ? 'blur(8px)' : 'blur(6px)',
                      opacity: settings.highContrast ? 0.4 : 0.2,
                    }}
                  />
                )}
                {/* Middle glow layer - medium intensity (stronger in high contrast) */}
                {!settings.reduceMotion && (
                  <motion.path
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: settings.highContrast ? 0.6 : 0.35 }}
                    transition={{ duration: 0.5 / simulationSpeed, ease: 'easeOut' }}
                    d={pathData}
                    fill="none"
                    stroke={beamColor}
                    strokeWidth={settings.highContrast 
                      ? (isRefracted && n > 1.01 ? 16 : isIncident ? 16 : 12)
                      : (isRefracted && n > 1.01 ? 12 : isIncident ? 12 : 8)
                    }
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      filter: settings.highContrast ? 'blur(6px)' : 'blur(4px)',
                      opacity: settings.highContrast ? 0.6 : 0.35,
                    }}
                  />
                )}
                {/* Main beam line - crisp and bright */}
                <motion.path
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ 
                    pathLength: 1,
                    opacity: 1,
                  }}
                  transition={{ 
                    pathLength: { duration: 0.5 / simulationSpeed, ease: 'easeOut' },
                  }}
                  d={pathData}
                  fill="none"
                  stroke={beamColor}
                  strokeWidth={settings.highContrast 
                    ? (isRefracted && n > 1.01 ? 10 : isIncident ? 10 : 6)
                    : (isRefracted && n > 1.01 ? 6 : isIncident ? 6 : 2)
                  }
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    filter: settings.highContrast
                      ? (isRefracted && n > 1.01 
                          ? 'drop-shadow(0 0 20px #FFFFFF), drop-shadow(0 0 40px rgba(255, 255, 255, 1)), drop-shadow(0 0 60px rgba(255, 255, 255, 0.8))'
                          : isIncident
                            ? 'drop-shadow(0 0 20px #FFFF00), drop-shadow(0 0 40px rgba(255, 255, 0, 1)), drop-shadow(0 0 60px rgba(255, 255, 0, 0.8))'
                            : 'drop-shadow(0 0 20px #FFFFFF), drop-shadow(0 0 40px rgba(255, 255, 255, 1)), drop-shadow(0 0 60px rgba(255, 255, 255, 0.8))')
                      : (isRefracted && n > 1.01 
                          ? 'drop-shadow(0 0 10px #46D6FF), drop-shadow(0 0 20px rgba(70, 214, 255, 0.5)), drop-shadow(0 0 30px rgba(70, 214, 255, 0.2))'
                          : isIncident
                            ? 'drop-shadow(0 0 10px #fbbf24), drop-shadow(0 0 20px rgba(251, 191, 36, 0.5)), drop-shadow(0 0 30px rgba(251, 191, 36, 0.2))'
                            : 'drop-shadow(0 0 6px rgba(123, 224, 255, 0.4))'),
                    opacity: settings.highContrast ? 1 : 1,
                  }}
                />
                
                
              </g>
            );
          })}

          {/* Enhanced Impact spark/particle burst on mirror hit */}
          {!settings.reduceMotion && (
            <AnimatePresence>
              {simulationResult.events
                .filter(event => event.type === 'reflection')
                .map((event, eventIdx) => {
                  const point = (event as any).point || event.position;
                  return (
                    <g key={`spark-${eventIdx}`}>
                      {/* Main spark burst */}
                      <motion.g
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ 
                          opacity: [0, 1, 0.8, 0], 
                          scale: [0, 1.5, 2, 0],
                          rotate: [0, 180, 360]
                        }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3, delay: eventIdx * 0.1 }}
                      >
                        {/* Outer glow */}
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r={8}
                          fill="#7BE0FF"
                          opacity={0.6}
                          style={{ filter: 'blur(4px)' }}
                        />
                        {/* Inner spark */}
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r={4}
                          fill="#FFFFFF"
                          opacity={1}
                          style={{ filter: 'blur(1px)' }}
                        />
                        {/* Core bright point */}
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r={2}
                          fill="#4df3ff"
                          opacity={1}
                        />
                      </motion.g>
                      
                      {/* Particle burst (8 particles) */}
                      {Array.from({ length: 8 }).map((_, particleIdx) => {
                        const angle = (particleIdx / 8) * Math.PI * 2;
                        const distance = 12;
                        return (
                          <motion.circle
                            key={`particle-${eventIdx}-${particleIdx}`}
                            cx={point.x}
                            cy={point.y}
                            r={1.5}
                            fill="#7BE0FF"
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{
                              cx: point.x + Math.cos(angle) * distance,
                              cy: point.y + Math.sin(angle) * distance,
                              opacity: [0, 1, 0],
                              scale: [0, 1, 0],
                            }}
                            transition={{
                              duration: 0.4,
                              delay: eventIdx * 0.1 + particleIdx * 0.02,
                              ease: 'easeOut',
                            }}
                            style={{ filter: 'blur(1px)' }}
                          />
                        );
                      })}
                    </g>
                  );
                })}
            </AnimatePresence>
          )}

          {/* Event icons: 💧 for refraction, ↩️ for reflection */}
          <AnimatePresence>
            {simulationResult.events.map((event, idx) => {
              if (event.type === 'refraction' || event.type === 'reflection' || event.type === 'TIR') {
                const Icon = event.type === 'refraction' ? Droplet : RotateCw;
                const iconColor = event.type === 'refraction' ? '#46F0C2' : '#3BE0FF';
                const iconSize = 24;
                const isRefraction = event.type === 'refraction';
                const tooltip = isRefraction
                  ? `Refraction: n₁ → n₂ = 1.0 → ${((event as any).refractiveIndex || 1.5).toFixed(2)}, θᵢ=${event.incidentAngle?.toFixed(1) || '?'}°, θ₂=${((event as any).refractedAngle || event.exitAngle)?.toFixed(1) || '?'}°`
                  : `Reflection: θᵢ = θᵣ = ${event.incidentAngle?.toFixed(1) || '?'}°`;
                
                return (
                  <g key={`event-icon-${idx}`}>
                    <foreignObject
                      x={event.position.x - iconSize / 2}
                      y={event.position.y - iconSize - 15}
                      width={iconSize}
                      height={iconSize}
                    >
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: [1, 1, 0] }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ duration: 0.7, delay: 0.3 }}
                        className="flex items-center justify-center pointer-events-auto"
                        title={tooltip}
                      >
                        <Icon 
                          size={iconSize} 
                          color={iconColor}
                          style={{
                            filter: `drop-shadow(0 0 6px ${iconColor})`,
                          }}
                        />
                      </motion.div>
                    </foreignObject>
                  </g>
                );
              }
              return null;
            })}
          </AnimatePresence>

        </svg>
      )}

      {/* Angle HUD - show when mirror is selected and settings allow */}
      {settings.showAngleHUD && angleFeedback && step === 'compare' && (
        <AngleHUD
          thetaI={angleFeedback.incidentAngle}
          thetaR={angleFeedback.reflectedAngle}
          position={angleFeedback.position}
          matched={angleFeedback.isCorrect}
        />
      )}

      {/* Reflection Engagement Features */}
      {theme.category === 'reflection' && (
        <ReflectionEngagement
          angleFeedback={angleFeedback}
          targetPosition={target}
          step={step}
          failedAttempts={failedAttempts}
          targetHit={simulationResult?.hitTarget || false}
        />
      )}

      {/* Visual Effects - Target Hit Celebration */}
      <VisualEffects
        targetHit={effectiveTargetHit}
        targetPosition={target}
        showCelebration={(showCelebration && step === 'simulate') || (externalTargetHit !== undefined && effectiveTargetHit)}
        stars={0}
      />

      {/* Particle effects along beam - DISABLED for simple look */}

      {/* Ghost path for aim assist */}
      {ghostPath && step === 'predict' && selectedElementId && (
        <>
          <svg className="absolute inset-0 pointer-events-none" style={{ width: '100%', height: '100%', zIndex: 6 }}>
            <defs>
              <linearGradient id="ghostGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={beamColor} stopOpacity="0.3" />
                <stop offset="100%" stopColor={beamColor} stopOpacity="0.1" />
              </linearGradient>
            </defs>
            <line
              x1={ghostPath.start.x}
              y1={ghostPath.start.y}
              x2={ghostPath.end.x}
              y2={ghostPath.end.y}
              stroke="url(#ghostGradient)"
              strokeWidth="3"
              strokeDasharray="8,4"
              opacity={0.6}
            />
          </svg>
          {ghostPath.hint && (
            <div 
              className="absolute px-3 py-1 bg-slate-900/90 border border-yellow-500/50 rounded text-xs text-yellow-300 pointer-events-none z-10"
              style={{
                left: `${ghostPath.end.x}px`,
                top: `${ghostPath.end.y - 30}px`,
                transform: 'translateX(-50%)',
              }}
            >
              {ghostPath.hint}
            </div>
          )}
        </>
      )}


      {/* Principal Ray Guides removed (Lens Factory deleted) */}
      {false && (() => {
        // Lens Factory code removed - this block is disabled
        // All variables below are placeholders to prevent TypeScript errors
        const selectedLens = elements.find(el => el.type === 'lens');
        if (!selectedLens) return null;
        
        const f = 0;
        const realFocus = { x: 0, y: 0 };
        const f2Back = { x: 0, y: 0 };
        const f2Front = { x: 0, y: 0 };
        const virtualFocus = { x: 0, y: 0 };
        
        // Principal axis - use non-null assertion since we checked above
        const lens = selectedLens!;
        const lensAngle = lens.angle;
        const lensPos = lens.position;
        const lensAxis = new Vec2(
          Math.cos((lensAngle * Math.PI) / 180),
          Math.sin((lensAngle * Math.PI) / 180)
        );
        const axisStart = lensPos.x - lensAxis.x * 500;
        const axisEnd = lensPos.x + lensAxis.x * 500;
        const axisYStart = lensPos.y - lensAxis.y * 500;
        const axisYEnd = lensPos.y + lensAxis.y * 500;
        
        // Principal rays (3 teaching rays)
        // 1. Parallel → Focus
        // 2. Through center → straight
        // 3. Through focus → Parallel
        
        return (
          <svg className="absolute inset-0 pointer-events-none z-5" style={{ width: '100%', height: '100%' }}>
            {/* Principal axis line */}
            <line
              x1={axisStart}
              y1={axisYStart}
              x2={axisEnd}
              y2={axisYEnd}
              stroke="#8b5cf6"
              strokeWidth="1"
              strokeDasharray="4,4"
              opacity="0.4"
            />
            
            {/* F markers */}
            {f > 0 && realFocus && (
              <>
                <line
                  x1={realFocus.x - 8}
                  y1={realFocus.y}
                  x2={realFocus.x + 8}
                  y2={realFocus.y}
                  stroke="#fbbf24"
                  strokeWidth="2"
                />
                <text
                  x={realFocus.x + 12}
                  y={realFocus.y + 5}
                  fill="#fbbf24"
                  fontSize="12"
                  fontWeight="bold"
                >
                  F
                </text>
              </>
            )}
            
            {/* 2F markers */}
            {f > 0 && (
              <>
                <line
                  x1={f2Back.x - 6}
                  y1={f2Back.y}
                  x2={f2Back.x + 6}
                  y2={f2Back.y}
                  stroke="#fbbf24"
                  strokeWidth="1.5"
                  strokeDasharray="3,3"
                  opacity="0.7"
                />
                <text
                  x={f2Back.x + 10}
                  y={f2Back.y + 5}
                  fill="#fbbf24"
                  fontSize="10"
                  opacity="0.8"
                >
                  2F
                </text>
              </>
            )}
            
            {/* Virtual focus (concave) */}
            {f < 0 && virtualFocus && (
              <>
                <line
                  x1={virtualFocus.x - 8}
                  y1={virtualFocus.y}
                  x2={virtualFocus.x + 8}
                  y2={virtualFocus.y}
                  stroke="#42d4f5"
                  strokeWidth="2"
                  strokeDasharray="5,5"
                />
                <text
                  x={virtualFocus.x + 12}
                  y={virtualFocus.y + 5}
                  fill="#42d4f5"
                  fontSize="12"
                  fontWeight="bold"
                >
                  F (virtual)
                </text>
              </>
            )}
            
            {/* Principal Ray 1: Parallel → Focus */}
            {f > 0 && realFocus && (
              <line
                x1={lightSource.x}
                y1={lightSource.y}
                x2={realFocus.x}
                y2={realFocus.y}
                stroke="#8b5cf6"
                strokeWidth="2"
                strokeDasharray="6,4"
                opacity="0.6"
              />
            )}
            
            {/* Principal Ray 2: Through center → straight */}
            <line
              x1={lightSource.x}
              y1={lightSource.y}
              x2={lensPos.x + lensAxis.x * 300}
              y2={lensPos.y + lensAxis.y * 300}
              stroke="#8b5cf6"
              strokeWidth="2"
              strokeDasharray="6,4"
              opacity="0.6"
            />
            
            {/* Principal Ray 3: Through focus → Parallel */}
            {f > 0 && realFocus && (
              <line
                x1={f2Front.x}
                y1={f2Front.y}
                x2={lensPos.x}
                y2={lensPos.y}
                stroke="#8b5cf6"
                strokeWidth="2"
                strokeDasharray="6,4"
                opacity="0.6"
              />
            )}
          </svg>
        );
      })()}

      {/* Placed optical elements */}
      <AnimatePresence>
        {elements.map((element) => {
          // Check if this is a fixed mirror (level 5+)
          const isFixedMirror = levelId && levelId >= 5 && 
                                element.type === 'mirror' && 
                                element.id.startsWith('fixed-mirror-');
          
          // In Prism Garden mode, prisms use their own draggable visuals
        if (isPrismGarden && element.type === 'prism') {
          const prism = elementToPrism(element);
          const isSelectedPrism = element.id === selectedElementId;
          const prismHit = hitElements.has(element.id);

          return (
            <React.Fragment key={element.id}>
              <DraggableElement
                id={element.id}
                type={element.type}
                position={element.position}
                angle={element.angle}
                element={element}
                onMove={handleElementMove}
                onRemove={onRemoveElement}
                onSelect={onSelectElement}
                isSelected={isSelectedPrism}
                isPlaced
                isHit={prismHit}
                isMissed={missedElements.has(element.id) && !prismHit && (step === 'compare')}
                targetHit={effectiveTargetHit}
                hideVisual
              />

              <svg
                className="absolute inset-0 pointer-events-none"
                style={{ width: '100%', height: '100%', zIndex: 8 }}
              >
                <PrismRenderer prism={prism} selected={isSelectedPrism} isHit={prismHit} />
              </svg>
            </React.Fragment>
          );
        }
          
          // Regular rendering for other elements
          return (
            <React.Fragment key={element.id}>
              <DraggableElement
                id={element.id}
                type={element.type}
                position={element.position}
                angle={element.angle}
                element={element}
                onMove={handleElementMove}
                onRemove={isFixedMirror ? () => {} : onRemoveElement} // Fixed mirrors can't be removed
                onSelect={onSelectElement}
                isSelected={element.id === selectedElementId}
                isPlaced
                isHit={hitElements.has(element.id)}
                isMissed={missedElements.has(element.id) && !hitElements.has(element.id) && (step === 'compare')}
                targetHit={effectiveTargetHit}
              />
              {/* Fixed mirror indicator */}
              {isFixedMirror && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute pointer-events-none z-30"
                  style={{
                    left: element.position.x + 30,
                    top: element.position.y - 20,
                  }}
                >
                  <div className="bg-slate-800/90 backdrop-blur-sm border border-yellow-500/50 rounded px-2 py-1 text-xs text-yellow-300 flex items-center gap-1">
                    <span>🔒</span>
                    <span>Fixed</span>
                  </div>
                </motion.div>
              )}
            </React.Fragment>
          );
        })}
      </AnimatePresence>

      {/* Drop zone hint */}
      {isOver && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 border-4 border-dashed pointer-events-none flex items-center justify-center"
          style={{
            backgroundColor: `${beamColor}10`,
            borderColor: beamColor,
          }}
        >
          <div className="flex items-center gap-2 text-white text-xl" style={{ color: beamColor }}>
            <Sparkles className="w-6 h-6" />
            <p>Drop element here</p>
          </div>
        </motion.div>
      )}

      {/* Target Reached Banner - Canvas Overlay (for non-reflection levels) */}
      {step === 'compare' && simulationResult && getLevelTheme(levelId || 1)?.category !== 'reflection' && simulationResult.hitTarget && requirementsMet && (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            transition={{ duration: 0.3 }}
            className="absolute top-6 left-1/2 transform -translate-x-1/2 z-40 pointer-events-none"
          >
            <motion.div
              animate={{
                scale: [1, 1.05, 1],
              }}
              transition={{
                duration: 0.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="bg-green-500/90 backdrop-blur-sm text-white px-6 py-3 rounded-full font-semibold shadow-lg flex items-center gap-3"
              style={{
                boxShadow: '0 0 30px rgba(74, 222, 128, 0.8), 0 0 60px rgba(74, 222, 128, 0.4)',
              }}
            >
              <motion.span
                animate={{ 
                  rotate: [0, 360],
                  scale: [1, 1.2, 1]
                }}
                transition={{ 
                  rotate: { duration: 1, repeat: Infinity, ease: "linear" },
                  scale: { duration: 0.5, repeat: Infinity, ease: "easeInOut" }
                }}
              >
                <Sparkles className="w-5 h-5" />
              </motion.span>
              <span className="text-sm">Target Reached! +100 Points</span>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      )}

      {/* Failure feedback overlay - Only for non-reflection levels */}
      {!hideFailureMessage && step === 'compare' && simulationResult && getLevelTheme(levelId || 1)?.category !== 'reflection' && !simulationResult.hitTarget && (
        <>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ 
              opacity: 1, 
              scale: 1,
            }}
            transition={{
              opacity: { duration: 0.1 },
              scale: { duration: 0.15 }
            }}
            className="absolute top-4 right-4 z-20"
          >
            <div className={`px-4 py-2 rounded-lg border-2 backdrop-blur-md text-xs bg-red-500/20 border-red-400 text-red-300`}
            style={{
              boxShadow: '0 0 30px rgba(239,68,68,0.5)',
            }}>
              <p className="font-semibold flex items-center gap-2">
                {(() => {
                  // For Prism Garden, show which color came closest
                      if (levelId && getLevelTheme(levelId)?.category === 'dispersion' && multiWavelengthPaths.length > 0) {
                        let closestBand = '';
                        let closestDist = Infinity;
                        
                        multiWavelengthPaths.forEach((path: any) => {
                          if (path.points && path.points.length > 1) {
                            for (let i = 0; i < path.points.length - 1; i++) {
                              const segStart = path.points[i];
                              const segEnd = path.points[i + 1];
                              const dist = distancePointToSegment(
                                new Vec2(target.x, target.y),
                                new Vec2(segStart.x, segStart.y),
                                new Vec2(segEnd.x, segEnd.y)
                              );
                              if (dist < closestDist) {
                                closestDist = dist;
                                closestBand = path.band;
                              }
                            }
                          }
                        });
                        
                        const bandNames: Record<string, string> = {
                          'R': 'Red (700nm)', 'O': 'Orange (620nm)', 'Y': 'Yellow (580nm)',
                          'G': 'Green (546nm)', 'B': 'Blue (486nm)', 'V': 'Violet (436nm)',
                        };
                        
                        const bandName = bandNames[closestBand] || 'Unknown';
                        const distPx = Math.round(closestDist);
                        
                        if (closestDist < 50) {
                          return `⚠️ Almost! ${bandName} was ${distPx}px away. Try rotating the prism slightly.`;
                        } else {
                          return `❌ Closest: ${bandName}. Remember: shorter wavelengths (violet/blue) bend MORE.`;
                        }
                      }
                      // For Lens Factory, check if refraction occurred
                      if (levelId && getLevelTheme(levelId)?.category === 'lenses') {
                        if (simulationResult.refractionCount === 0) {
                          return '❌ Beam Missed. No refraction occurred. Place lens to intersect beam.';
                        } else {
                          return '❌ Beam Missed. Focus not sharp enough. Adjust lens position/angle.';
                        }
                      }
                      return '❌ Beam Missed. Adjust Elements.';
                    })()}
              </p>
            </div>
          </motion.div>

          {/* Particle burst effect on target hit */}
          {simulationResult.hitTarget && (
            <div className="absolute inset-0 pointer-events-none z-15">
              {Array.from({ length: 12 }).map((_, i) => {
                const angle = (i * 360) / 12;
                const distance = 80;
                const radians = (angle * Math.PI) / 180;
                return (
                  <motion.div
                    key={i}
                    initial={{ 
                      x: target.x,
                      y: target.y,
                      opacity: 1,
                      scale: 0,
                    }}
                    animate={{
                      x: target.x + Math.cos(radians) * distance,
                      y: target.y + Math.sin(radians) * distance,
                      opacity: [1, 0.8, 0],
                      scale: [0, 1, 0.5],
                    }}
                    transition={{
                      duration: 0.8,
                      delay: i * 0.02,
                      ease: "easeOut",
                    }}
                    className="absolute w-2 h-2 rounded-full"
                    style={{
                      background: simulationResult.refractionCount > 0 
                        ? `radial-gradient(circle, #46F0C2, #22c55e)` 
                        : `radial-gradient(circle, #3BE0FF, #22c55e)`,
                      boxShadow: simulationResult.refractionCount > 0
                        ? '0 0 10px #46F0C2'
                        : '0 0 10px #3BE0FF',
                    }}
                  />
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Visual Hint: Ghost path after 2+ failed attempts */}
      {failedAttempts >= 2 && step === 'predict' && elements.length > 0 && (
        <svg className="absolute inset-0 pointer-events-none" style={{ width: '100%', height: '100%', zIndex: 3, opacity: 0.3 }}>
          <defs>
            <linearGradient id="ghostGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFD34D" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#41EBC1" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <motion.path
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            d={`M ${lightSource.x},${lightSource.y} L ${target.x},${target.y}`}
            stroke="url(#ghostGradient)"
            strokeWidth="3"
            strokeDasharray="10 5"
            fill="none"
            style={{
              filter: 'blur(2px)',
            }}
          />
          <motion.circle
            cx={target.x}
            cy={target.y}
            r="20"
            fill="none"
            stroke="#46F0C2"
            strokeWidth="2"
            strokeDasharray="5 5"
            animate={{
              opacity: [0.3, 0.6, 0.3],
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </svg>
      )}

      {/* Warnings display */}
      {(step === 'simulate' || step === 'compare') && simulationResult && simulationResult.warnings.length > 0 && (
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="absolute top-20 left-4 z-20 max-w-sm"
        >
          {simulationResult.warnings.map((warning, idx) => {
            // Enhanced warning messages with actionable advice
            const isNotIntersecting = warning.includes('not intersecting');
            const isLens = warning.toLowerCase().includes('lens');
            const isMirror = warning.toLowerCase().includes('mirror');
            const elementType = isLens ? 'lens' : isMirror ? 'mirror' : 'element';
            
            let enhancedWarning = warning;
            if (isNotIntersecting) {
              if (isLens) {
                // Check if it's an "almost aligned" message (from tolerant check)
                if (warning.includes('almost aligned')) {
                  // Use the enhanced message from tolerance check
                  enhancedWarning = `💡 ${warning}\n\nDrag it slightly so the beam passes through — you're very close!`;
                } else {
                  // Regular not intersecting message - extract distance if available
                  const distMatch = warning.match(/d=(\d+)px/);
                  const dist = distMatch ? parseInt(distMatch[1]) : null;
                  
                  // Extract coordinates from warning
                  const coordMatch = warning.match(/\((\d+),\s*(\d+)\)/);
                  const isAbove = coordMatch && parseInt(coordMatch[2]) < 400 ? true : false;
                  const isLeft = coordMatch && parseInt(coordMatch[1]) < 400 ? true : false;
                  
                  if (dist && dist < 20) {
                    enhancedWarning = `💡 Lens is almost aligned (${dist}px away) — drag it slightly so the beam passes through it.`;
                  } else {
                    enhancedWarning = `💡 ${warning.replace(/Lens \(.*?\) at/, 'Lens')}\n\nMove the lens ${isAbove ? 'down' : 'up'} ${isLeft ? 'right' : 'left'} — the light beam must pass through it!`;
                  }
                }
              } else if (isMirror) {
                enhancedWarning = `${warning}\n💡 Tip: Drag the mirror closer to the yellow beam path or use keyboard arrows to reposition.`;
              } else {
                enhancedWarning = `${warning}\n💡 Tip: Drag the ${elementType} so it intersects the beam path, or use keyboard arrows to reposition.`;
              }
            }
            
            return (
              <div
                key={idx}
                className="mb-2 px-4 py-3 rounded-lg border-2 border-orange-500 bg-orange-900/30 backdrop-blur-md text-orange-300 text-sm flex items-start gap-2"
                style={{ boxShadow: '0 0 20px rgba(249,115,22,0.4)' }}
              >
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span className="whitespace-pre-line">{enhancedWarning}</span>
              </div>
            );
          })}
        </motion.div>
      )}

    </div>
  );
}

