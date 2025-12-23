import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, XCircle, RotateCw, ChevronRight, Trophy, Star, Home, Lightbulb, Sparkles, Play, Eye, EyeOff } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { getLevelTheme } from '../utils/levelThemes';
import { playChime, playClick, playStarPulse, resumeAudioContext, isSoundMuted } from '../utils/sounds';
import { getPlayerName } from '../utils/player';
// Removed: savePlayerStat - everything now saved to users/{uid} via saveAttemptResult
import type { SimulationResult } from '../utils/physics';
import { checkAchievements, ACHIEVEMENTS, type AchievementId } from '../utils/achievements';
import { getRandomScienceFact } from '../utils/scienceFacts';
import { Lumina } from './Lumina';
import { getAvailableChallenges, checkCompletedChallenges, calculateChallengeBonusXP, type MiniChallenge } from '../utils/miniChallenges';
import { calcSpeedBonus } from '../core/scoring/speedBonus';

interface ResultsScreenProps {
  result: {
    isCorrect: boolean;
    score: number;
    timeRemaining: number;
    hintsUsed: number;
    stars: number;
    simulationResult?: SimulationResult; // Add simulation result for path replay
    mirrorRotations?: number;
    timeSpent?: number;
    isFirstAttempt?: boolean;
    totalAttempts?: number;
    accuracy?: number;
    xpEarned?: number; // Actual XP earned (from GameplayScreenEnhanced)
    baseXP?: number;
    timeBonusXP?: number;
    accuracyBonusXP?: number;
    starsBonusXP?: number;
    hintsPenaltyXP?: number;
    challengeBonusXP?: number;
  };
  levelId: number;
  onRetry: () => void;
  onNextLevel: () => void;
  onBackToLevels: () => void;
}

export function ResultsScreen({
  result,
  levelId,
  onRetry,
  onNextLevel,
  onBackToLevels,
}: ResultsScreenProps) {
  const theme = getLevelTheme(levelId);
  
  // Calculate speed bonus
  const speedBonusData = calcSpeedBonus({
    timeRemaining: result.timeRemaining,
    timeLimit: theme.timeLimit,
    hintsUsed: result.hintsUsed,
    firstTry: result.isFirstAttempt || false,
  });
  
  // Total score = base score + speed bonus
  const totalScore = result.score + speedBonusData.total;
  
  // Calculate accuracy based on total score (max ~600: 500 base + 200 speed bonus)
  const maxPossibleScore = 600;
  const accuracy = result.isCorrect 
    ? Math.min(100, Math.round((totalScore / maxPossibleScore) * 100))
    : 0;
  
  const [showReplay, setShowReplay] = useState(false);
  const [replayProgress, setReplayProgress] = useState(0);
  const [isReplaying, setIsReplaying] = useState(false);
  const [showVictoryBanner, setShowVictoryBanner] = useState(false);
  const [xpGained, setXpGained] = useState(0);
  const [xpProgress, setXpProgress] = useState(0);
  const [moduleProgress, setModuleProgress] = useState({ current: 1, total: 5 });
  const [newAchievements, setNewAchievements] = useState<AchievementId[]>([]);
  const [scienceFact, setScienceFact] = useState<string | null>(null);
  const [showAchievementToast, setShowAchievementToast] = useState(false);
  const [showOptimalPath, setShowOptimalPath] = useState(false);
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);
  const [showConfetti, setShowConfetti] = useState(false);
  const [completedChallenges, setCompletedChallenges] = useState<MiniChallenge[]>([]);
  const [challengeBonusXP, setChallengeBonusXP] = useState(0);
  const [baseXP, setBaseXP] = useState(100);
  const hasPlayedSounds = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const optimalPathCanvasRef = useRef<HTMLCanvasElement>(null);

  // Calculate XP gained and check achievements
  useEffect(() => {
    if (result.isCorrect) {
      // Calculate speed bonus for achievements (needed for both paths)
      const speedBonus = calcSpeedBonus({
        timeRemaining: result.timeRemaining,
        timeLimit: theme.timeLimit,
        hintsUsed: result.hintsUsed,
        firstTry: (result.totalAttempts || 0) === 1,
      });
      
      const totalScoreForAccuracy = result.score + speedBonus.total;
      const maxPossibleScoreForAccuracy = 600;
      const calculatedAccuracy = result.isCorrect 
        ? Math.min(100, Math.round((totalScoreForAccuracy / maxPossibleScoreForAccuracy) * 100))
        : 0;
      
      // Get available challenges for achievements
      const availableChallenges = getAvailableChallenges(levelId);
      const elementsUsed = result.simulationResult 
        ? (result.simulationResult.reflectionCount + result.simulationResult.refractionCount)
        : 0;
      
      const completed = checkCompletedChallenges(availableChallenges, {
        elementsUsed,
        hintsUsed: result.hintsUsed,
        timeSpent: result.timeSpent || (theme.timeLimit - result.timeRemaining),
        timeLimit: theme.timeLimit,
        mirrorRotations: result.mirrorRotations,
        firstTry: (result.totalAttempts || 0) === 1,
        accuracy: result.accuracy || calculatedAccuracy,
      });
      setCompletedChallenges(completed);
      
      // Use XP values passed from GameplayScreenEnhanced if available (more accurate)
      let finalTotalXP: number;
      if (result.xpEarned !== undefined) {
        // Use the actual XP calculation from GameplayScreenEnhanced
        finalTotalXP = result.xpEarned;
        setXpGained(result.xpEarned);
        setBaseXP(result.baseXP ?? 100);
        setChallengeBonusXP(result.challengeBonusXP ?? 0);
      } else {
        // Fallback: Calculate XP here if not passed (shouldn't happen)
        const bonusXP = calculateChallengeBonusXP(completed);
        setChallengeBonusXP(bonusXP);
        
        const calculatedBaseXP = 100;
        setBaseXP(calculatedBaseXP);
        const timeBonus = Math.floor(result.timeRemaining * 0.5);
        const starsBonus = result.stars * 25;
        
        finalTotalXP = calculatedBaseXP + timeBonus + starsBonus + bonusXP;
        setXpGained(finalTotalXP);
      }
      
      // Animate XP bar
      setTimeout(() => {
        setXpProgress(finalTotalXP);
      }, 1200);
      
      // No badges for now (removed hints and accuracy badges)
      setEarnedBadges([]);
      
      // Show confetti for high scores (80% of max possible)
      if (totalScoreForAccuracy >= 480) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3000);
      }
      
      // Update total stars for mirror skins
      try {
        import('../utils/mirrorSkins').then(({ updateTotalStars }) => {
          updateTotalStars(levelId, result.stars);
        }).catch(() => {
          // Silently fail if mirror skins not available
        });
      } catch (e) {
        // Silently fail if mirror skins not available
      }
      
      // Check for achievements
      const timeSpent = result.timeRemaining ? (theme.timeLimit - result.timeRemaining) : 0;
      const newlyUnlocked = checkAchievements({
        isCorrect: result.isCorrect,
        hintsUsed: result.hintsUsed,
        timeRemaining: result.timeRemaining,
        timeLimit: theme.timeLimit,
        firstTry: result.hintsUsed === 0 && result.stars === 3, // Approximate first try
      });
      
      if (newlyUnlocked.length > 0) {
        setNewAchievements(newlyUnlocked);
        setShowAchievementToast(true);
        setTimeout(() => setShowAchievementToast(false), 5000);
      }
      
      // Get science fact
      const fact = getRandomScienceFact(
        theme.category === 'reflection' ? 'reflection' :
        theme.category === 'refraction' ? 'refraction' :
        theme.category === 'prism' ? 'prism' : undefined
      );
      setScienceFact(fact.fact);
      
      // Play victory sounds
      if (!hasPlayedSounds.current && result.isCorrect && !isSoundMuted()) {
        resumeAudioContext();
        setTimeout(() => playChime(800, 300), 100);
        setTimeout(() => playChime(1000, 200), 400);
        hasPlayedSounds.current = true;
      }
      
      // Save stats to Firestore
      (async () => {
        try {
          // Extract simulation metrics
          const simResult = result.simulationResult;
          const lastReflection = simResult?.events
            ?.filter((e: any) => e.type === 'reflection')
            ?.pop();
          const lastRefraction = simResult?.events
            ?.filter((e: any) => e.type === 'refraction')
            ?.pop();
          
          // Get player name and generate ID
          const playerName = getPlayerName();
          const playerId = playerName 
            ? `user-${playerName.toLowerCase().replace(/\s+/g, '-')}-${Date.now() % 10000}` 
            : `guest-${Date.now() % 100000}`;
          
          // Build stat object, only including defined values (Firebase doesn't allow undefined)
          const statData: any = {
            playerId,
            playerName: playerName || "Guest",
            level: `${theme.world} - ${theme.name}`,
            score: result.score + speedBonus.total,
            accuracy: calculatedAccuracy,
            timeRemaining: result.timeRemaining,
            hintsUsed: result.hintsUsed,
            completed: result.isCorrect,
          };
          
          // Only add optional fields if they have values
          if (simResult?.totalPathLength !== undefined) {
            statData.pathLengthPx = simResult.totalPathLength;
          }
          if (simResult?.reflectionCount !== undefined) {
            statData.reflections = simResult.reflectionCount;
          }
          if (simResult?.refractionCount !== undefined) {
            statData.refractions = simResult.refractionCount;
          }
          const incidentAngle = lastReflection?.incidentAngle || lastRefraction?.incidentAngle;
          if (incidentAngle !== undefined) {
            statData.incidentDeg = incidentAngle;
          }
          if (lastReflection?.reflectedAngle !== undefined) {
            statData.reflectedDeg = lastReflection.reflectedAngle;
          }
          const refractedAngle = lastRefraction?.reflectedAngle || lastRefraction?.exitAngle;
          if (refractedAngle !== undefined) {
            statData.refractedDeg = refractedAngle;
          }
          if (lastRefraction?.refractiveIndex !== undefined) {
            statData.refractiveIndex = lastRefraction.refractiveIndex;
          }
          
          // Removed: savePlayerStat - everything now saved to users/{uid} via saveAttemptResult in GameplayScreenEnhanced
          // No longer saving to playerStats collection - everything in users/{uid} only
          
          console.log('✅ Level stats saved via atomic saveAttemptResult (users/{uid} only)');
        } catch (error) {
          console.error('❌ Failed to save stat:', error);
        }
      })();
    }
  }, [result.isCorrect, result.timeRemaining, result.hintsUsed, result.score, result.stars, theme.name, theme.timeLimit, result.isFirstAttempt, levelId, result.simulationResult, result.timeSpent, result.mirrorRotations, result.accuracy]);

  // Show victory banner after initial delay
  useEffect(() => {
    if (result.isCorrect) {
      setTimeout(() => setShowVictoryBanner(true), 300);
    } else {
      setShowVictoryBanner(true);
    }
  }, [result.isCorrect]);

  // Manual replay function
  const handleReplayBeamPath = () => {
    if (!result.simulationResult) return;
    
    setIsReplaying(true);
    setShowReplay(true);
    setReplayProgress(0);
    
    const duration = 2000; // 2 seconds
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      setReplayProgress(progress);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setIsReplaying(false);
        setTimeout(() => {
          setShowReplay(false);
        }, 1000);
      }
    };
    
    requestAnimationFrame(animate);
  };

  // Render light path replay
  useEffect(() => {
    if (!canvasRef.current || !result.simulationResult || !showReplay) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Get path segments
    const segments = result.simulationResult.segments || [];
    if (segments.length === 0) return;
    
    // Find bounds of the path to scale it to fit the canvas
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    segments.forEach(segment => {
      minX = Math.min(minX, segment.start.x, segment.end.x);
      minY = Math.min(minY, segment.start.y, segment.end.y);
      maxX = Math.max(maxX, segment.start.x, segment.end.x);
      maxY = Math.max(maxY, segment.start.y, segment.end.y);
    });
    
    const pathWidth = maxX - minX;
    const pathHeight = maxY - minY;
    const scaleX = (canvas.width - 40) / pathWidth;
    const scaleY = (canvas.height - 40) / pathHeight;
    const scale = Math.min(scaleX, scaleY, 1); // Don't scale up, only down
    
    const offsetX = (canvas.width - pathWidth * scale) / 2 - minX * scale;
    const offsetY = (canvas.height - pathHeight * scale) / 2 - minY * scale;
    
    // Draw path segments up to replay progress
    const segmentCount = Math.floor(segments.length * replayProgress);
    
    segments.slice(0, segmentCount).forEach((segment, idx) => {
      const alpha = idx === segmentCount - 1 ? replayProgress * segments.length - segmentCount + 1 : 1;
      const glowIntensity = segmentCount === segments.length && idx === segments.length - 1 ? 0.8 : 0.3;
      
      ctx.strokeStyle = segment.color || '#22d3ee';
      ctx.lineWidth = 3;
      ctx.globalAlpha = alpha * glowIntensity;
      
      ctx.beginPath();
      ctx.moveTo(segment.start.x * scale + offsetX, segment.start.y * scale + offsetY);
      ctx.lineTo(segment.end.x * scale + offsetX, segment.end.y * scale + offsetY);
      ctx.stroke();
      
      // Add glow effect
      ctx.shadowBlur = 10;
      ctx.shadowColor = segment.color || '#22d3ee';
      ctx.stroke();
      ctx.shadowBlur = 0;
    });
  }, [showReplay, replayProgress, result.simulationResult]);

  // Render optimal path overlay
  useEffect(() => {
    if (!optimalPathCanvasRef.current || !result.simulationResult || !showOptimalPath || !showReplay) return;
    
    const canvas = optimalPathCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Get path segments
    const segments = result.simulationResult.segments || [];
    if (segments.length === 0) return;
    
    // Use same scaling as main canvas
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    segments.forEach(segment => {
      minX = Math.min(minX, segment.start.x, segment.end.x);
      minY = Math.min(minY, segment.start.y, segment.end.y);
      maxX = Math.max(maxX, segment.start.x, segment.end.x);
      maxY = Math.max(maxY, segment.start.y, segment.end.y);
    });
    
    const pathWidth = maxX - minX;
    const pathHeight = maxY - minY;
    const scaleX = (canvas.width - 40) / pathWidth;
    const scaleY = (canvas.height - 40) / pathHeight;
    const scale = Math.min(scaleX, scaleY, 1);
    
    const offsetX = (canvas.width - pathWidth * scale) / 2 - minX * scale;
    const offsetY = (canvas.height - pathHeight * scale) / 2 - minY * scale;
    
    // Draw optimal path as dashed cyan line
    ctx.strokeStyle = '#00FFFF';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 3]);
    ctx.globalAlpha = 0.7;
    
    segments.forEach((segment) => {
      ctx.beginPath();
      ctx.moveTo(segment.start.x * scale + offsetX, segment.start.y * scale + offsetY);
      ctx.lineTo(segment.end.x * scale + offsetX, segment.end.y * scale + offsetY);
      ctx.stroke();
    });
    
    ctx.setLineDash([]);
  }, [showOptimalPath, showReplay, result.simulationResult]);

  // Generate simplified feedback based on performance
  const getFeedback = () => {
    if (result.isCorrect) {
      return {
        title: 'Good Job!',
        message: '',
        tip: '',
      };
    } else {
      return {
        title: 'Keep Trying!',
        message: '',
        tip: '',
      };
    }
  };

  const feedback = getFeedback();

  // Get law of reflection explanation for Mirror Lab
  const getConceptExplanation = () => {
    if (theme.category === 'reflection') {
      return "The angle between the incident ray and the normal equals the angle between the reflected ray and the normal.";
    }
    return theme.learningFocus;
  };

  const handleNextChallenge = () => {
    playClick();
    onNextLevel();
  };

  const handleRetry = () => {
    playClick();
    onRetry();
  };

  const handleBackToLevels = () => {
    playClick();
    onBackToLevels();
  };

  return (
    <div
      className="min-h-screen p-8 relative overflow-hidden"
      style={{
        background: `linear-gradient(135deg, ${theme.backgroundColor})`,
      }}
    >
      {/* Animated background */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        {result.isCorrect ? (
          <>
            {/* Success particles */}
            {Array.from({ length: 30 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-3 h-3 rounded-full"
                style={{
                  background: theme.accentColor,
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                }}
                animate={{
                  y: [0, -100],
                  opacity: [0, 1, 0],
                  scale: [0, 1.5, 0],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  delay: Math.random() * 2,
                }}
              />
            ))}
          </>
        ) : (
          <motion.div
            className="absolute inset-0"
            animate={{
              opacity: [0.1, 0.2, 0.1],
            }}
            transition={{ duration: 3, repeat: Infinity }}
          />
        )}
      </div>

      {/* Confetti Effect */}
      <AnimatePresence>
        {showConfetti && (
          <div className="fixed inset-0 z-50 pointer-events-none">
            {Array.from({ length: 50 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-2 h-2 rounded-full"
                style={{
                  background: ['#00FFFF', '#FF00FF', '#FFFF00', '#00FF00', '#FF0000'][i % 5],
                  left: `${Math.random() * 100}%`,
                  top: '-10px',
                }}
                animate={{
                  y: [0, window.innerHeight + 100],
                  x: [0, (Math.random() - 0.5) * 200],
                  rotate: [0, 360],
                  opacity: [1, 0],
                }}
                transition={{
                  duration: 2 + Math.random(),
                  delay: Math.random() * 0.5,
                  ease: 'easeOut',
                }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>


      <div className="max-w-6xl mx-auto relative z-10">
        {/* Result Header */}
        <AnimatePresence>
          {showVictoryBanner && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: 'spring', duration: 0.8 }}
              className="text-center mb-12"
            >
              {result.isCorrect ? (
                <>
                  <motion.div
                    className="flex items-center justify-center mb-6"
                    animate={{
                      scale: [1, 1.1, 1],
                    }}
                    transition={{ duration: 1, repeat: Infinity }}
                  >
                    <CheckCircle2
                      className="w-32 h-32"
                      style={{
                        color: theme.accentColor,
                        filter: `drop-shadow(0 0 40px ${theme.glowColor})`,
                      }}
                    />
                  </motion.div>
                  <h2
                    className="mb-4 text-5xl"
                    style={{
                      color: theme.accentColor,
                      textShadow: `0 0 30px ${theme.glowColor}`,
                    }}
                  >
                    {feedback.title}
                  </h2>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-center mb-6">
                    <XCircle className="w-32 h-32 text-orange-400" style={{ filter: 'drop-shadow(0 0 40px rgba(251,146,60,0.8))' }} />
                  </div>
                  <h2 className="mb-4 text-4xl text-orange-300">
                    {feedback.title}
                  </h2>
                </>
              )}

              {/* Stars with bounce animation */}
              <div className="flex justify-center gap-3 mb-4">
                {[1, 2, 3].map((star) => (
                  <motion.div
                    key={star}
                    initial={{ scale: 0, rotate: -180, opacity: 0 }}
                    animate={{ 
                      scale: star <= result.stars ? [0, 1.25, 1] : 0,
                      rotate: star <= result.stars ? 0 : -180,
                      opacity: star <= result.stars ? 1 : 0
                    }}
                    transition={{ 
                      delay: 0.5 + star * 0.2, 
                      type: 'spring',
                      stiffness: 200,
                      damping: 10,
                      scale: {
                        times: [0, 0.5, 1],
                        duration: 0.6
                      }
                    }}
                    onAnimationComplete={() => {
                      if (star <= result.stars) {
                        playStarPulse(800 + star * 100);
                      }
                    }}
                  >
                    <Star
                      className={`w-12 h-12 ${
                        star <= result.stars
                          ? 'text-yellow-400 fill-yellow-400'
                          : 'text-slate-600'
                      }`}
                      style={{
                        filter: star <= result.stars ? 'drop-shadow(0 0 10px rgba(250,204,21,0.8))' : 'none',
                      }}
                    />
                  </motion.div>
                ))}
              </div>

              {/* Badges */}
              {result.isCorrect && earnedBadges.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.2 }}
                  className="flex justify-center gap-3 mb-4 flex-wrap"
                >
                  {earnedBadges.map((badge, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 1.3 + idx * 0.1, type: 'spring' }}
                      className="px-4 py-2 rounded-full bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-400/50"
                    >
                      <span className="text-cyan-300 text-sm font-semibold">{badge}</span>
                    </motion.div>
                  ))}
                </motion.div>
              )}

              {/* Mini Challenges */}
              {result.isCorrect && completedChallenges.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.4 }}
                  className="mb-6"
                >
                  <motion.h4 
                    className="text-cyan-300 font-semibold mb-4 flex items-center gap-2 text-center justify-center text-lg"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1.5 }}
                  >
                    <motion.span
                      animate={{ rotate: [0, 360] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    >
                      <Sparkles className="w-5 h-5" />
                    </motion.span>
                    Bonus Challenges Completed
                  </motion.h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {completedChallenges.map((challenge, idx) => (
                      <motion.div
                        key={challenge.id}
                        initial={{ opacity: 0, scale: 0.8, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ delay: 1.6 + idx * 0.1, type: 'spring' }}
                        className="flex flex-col items-center justify-between p-4 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border-2 border-cyan-500/50 hover:border-cyan-500/70 transition-all"
                      >
                        <div className="text-4xl mb-2">{challenge.icon}</div>
                        <div className="text-center mb-2">
                          <div className="text-cyan-200 font-semibold text-sm mb-1">{challenge.name}</div>
                          <div className="text-slate-400 text-xs">{challenge.description}</div>
                        </div>
                        <Badge className="bg-green-500/30 text-green-200 border-green-500/50 font-bold">
                          +{challenge.bonusXP} XP
                        </Badge>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Lumina Victory Message */}
              {result.isCorrect && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.5 }}
                  className="flex items-center justify-center gap-3 mt-4 p-4 rounded-lg"
                  style={{
                    background: 'rgba(0, 255, 255, 0.1)',
                    border: '1px solid rgba(0, 255, 255, 0.3)',
                  }}
                >
                  <Lumina size="small" />
                  <p className="text-cyan-300 text-sm">
                    {result.stars === 3 
                      ? 'Yessss! The beam found its way! 🌈🎉'
                      : result.stars === 2
                      ? 'Connection restored — you did it!! 💚'
                      : 'Brilliant! You and light make a great team ✨'
                    }
                  </p>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Achievement Toast */}
        <AnimatePresence>
          {showAchievementToast && newAchievements.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -50, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: -50, x: '-50%' }}
              className="fixed top-20 left-1/2 z-50"
            >
              {newAchievements.map((achievementId, idx) => {
                const achievement = ACHIEVEMENTS[achievementId];
                return (
                  <motion.div
                    key={achievementId}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: idx * 0.2 }}
                    className="backdrop-blur-[20px] rounded-2xl p-6 mb-4 border shadow-lg"
                    style={{
                      background: 'rgba(15, 23, 42, 0.9)',
                      borderColor: 'rgba(0, 255, 255, 0.5)',
                      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), 0 0 40px rgba(0, 255, 255, 0.3)',
                    }}
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-4xl">{achievement.icon}</div>
                      <div>
                        <h3 className="text-cyan-300 font-bold text-lg mb-1">{achievement.name}</h3>
                        <p className="text-slate-300 text-sm mb-2">{achievement.description}</p>
                        <div className="flex items-center gap-2">
                          <Lumina size="small" />
                          <p className="text-cyan-200 text-xs">{achievement.luminaMessage}</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* XP & Level Progression */}
        {result.isCorrect && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            className="mb-8"
          >
            <Card 
              className="backdrop-blur-sm border-2 p-8 relative overflow-hidden" 
              style={{ 
                backgroundColor: 'rgba(30, 41, 59, 0.85)', 
                borderColor: `${theme.accentColor}80`,
                boxShadow: `0 0 40px ${theme.accentColor}30`,
              }}
            >
              {/* Animated background gradient */}
              <motion.div
                className="absolute inset-0 opacity-20"
                style={{
                  background: `radial-gradient(circle at center, ${theme.accentColor}40, transparent 70%)`,
                }}
                animate={{
                  scale: [1, 1.1, 1],
                  opacity: [0.2, 0.3, 0.2],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
              
              <div className="relative z-10">
                <div className="text-center mb-6">
                  <motion.h3 
                    className="text-white mb-3 text-xl font-semibold"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1.1 }}
                  >
                    Total XP Earned
                  </motion.h3>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.5, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ delay: 1.2, type: 'spring', stiffness: 150 }}
                    className="inline-block"
                  >
                    <motion.span
                      className="text-6xl font-bold block"
                      style={{ 
                        color: theme.accentColor,
                        textShadow: `0 0 30px ${theme.glowColor}`,
                      }}
                      animate={{
                        scale: [1, 1.05, 1],
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    >
                      +{result.xpEarned ?? xpGained}
                    </motion.span>
                    <span className="text-2xl text-slate-400 font-medium">XP</span>
                  </motion.div>
                </div>
                
                {/* Complete XP Breakdown */}
                <div className="space-y-2 pt-6 border-t border-slate-600/60">
                  <motion.div 
                    className="flex justify-between items-center p-2 rounded-lg bg-slate-700/50 border border-slate-600/30"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 1.3 }}
                  >
                    <span className="text-slate-200 text-sm">Base XP</span>
                    <span className="text-white font-semibold">+{result.baseXP ?? baseXP}</span>
                  </motion.div>
                  <motion.div 
                    className="flex justify-between items-center p-2 rounded-lg bg-slate-700/50 border border-slate-600/30"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 1.35 }}
                  >
                    <span className="text-slate-200 text-sm">Time Bonus</span>
                    <span className="text-green-400 font-semibold">+{result.timeBonusXP ?? Math.floor(result.timeRemaining * 0.5)}</span>
                  </motion.div>
                  {(result.starsBonusXP ?? (result.stars * 25)) > 0 && (
                    <motion.div 
                      className="flex justify-between items-center p-2 rounded-lg bg-yellow-500/20 border border-yellow-400/30"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 1.4 }}
                    >
                      <span className="text-yellow-200 text-sm">Stars Bonus</span>
                      <span className="text-yellow-300 font-semibold">+{result.starsBonusXP ?? (result.stars * 25)}</span>
                    </motion.div>
                  )}
                  {(result.accuracyBonusXP ?? 0) > 0 && (
                    <motion.div 
                      className="flex justify-between items-center p-2 rounded-lg bg-blue-500/20 border border-blue-400/30"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 1.45 }}
                    >
                      <span className="text-blue-200 text-sm">Accuracy Bonus</span>
                      <span className="text-blue-300 font-semibold">+{result.accuracyBonusXP ?? 0}</span>
                    </motion.div>
                  )}
                  {(result.challengeBonusXP ?? challengeBonusXP) > 0 && (
                    <motion.div 
                      className="flex justify-between items-center p-2 rounded-lg bg-gradient-to-r from-cyan-500/30 to-purple-500/30 border-2 border-cyan-500/50"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 1.5 }}
                    >
                      <span className="text-cyan-100 text-sm">Challenge Bonus</span>
                      <span className="text-cyan-200 font-bold">+{result.challengeBonusXP ?? challengeBonusXP}</span>
                    </motion.div>
                  )}
                  {(result.hintsPenaltyXP ?? 0) > 0 && (
                    <motion.div 
                      className="flex justify-between items-center p-2 rounded-lg bg-red-500/20 border border-red-400/30"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 1.55 }}
                    >
                      <span className="text-red-200 text-sm">Hints Penalty</span>
                      <span className="text-red-300 font-semibold">-{result.hintsPenaltyXP ?? 0}</span>
                    </motion.div>
                  )}
                </div>
              </div>
            </Card>
          </motion.div>
        )}



        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="flex flex-wrap justify-center gap-4"
        >
          <Button
            onClick={handleBackToLevels}
            variant="outline"
            className="bg-slate-800/50 border-slate-500 hover:bg-slate-700/50 text-slate-200"
          >
            <Home className="mr-2 h-5 w-5" />
            Back to Levels
          </Button>

          <Button
            onClick={handleRetry}
            variant="outline"
            className="bg-slate-800/50 border-orange-500/50 hover:bg-orange-900/30 text-orange-300"
          >
            <RotateCw className="mr-2 h-5 w-5" />
            Try Again
          </Button>

          {result.isCorrect && (
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onHoverStart={() => {
                // Subtle glow animation on hover
              }}
            >
              <Button
                onClick={handleNextChallenge}
                className="text-white border-2 relative overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${theme.colorGradient})`,
                  borderColor: theme.accentColor,
                  boxShadow: `0 0 25px ${theme.glowColor}`,
                }}
              >
                <motion.div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(135deg, ${theme.colorGradient})`,
                    filter: 'blur(10px)',
                    opacity: 0,
                  }}
                  whileHover={{
                    opacity: 0.3,
                    transition: { duration: 0.3 },
                  }}
                />
                <span className="relative z-10">
                  {theme.world === 'Mirror Lab' ? 'Continue to Refraction Bay' : 
                   theme.world === 'Refraction Bay' ? 'Continue to Prism Garden' : 
                   'Next Level'}
                </span>
                <ChevronRight className="ml-2 h-5 w-5 relative z-10" />
              </Button>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
