import React, { useEffect, useState } from 'react';
import { Clock, Trophy, Zap, Target } from 'lucide-react';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { motion } from 'motion/react';

interface TimerAndScoreProps {
  timeLimit: number; // in seconds
  onTimeUp: () => void;
  currentScore: number;
  elementsUsed: number;
  optimalElements: number;
  isPaused?: boolean;
}

export function TimerAndScore({
  timeLimit,
  onTimeUp,
  currentScore,
  elementsUsed,
  optimalElements,
  isPaused = false,
}: TimerAndScoreProps) {
  const [timeRemaining, setTimeRemaining] = useState(timeLimit);
  const [comboMultiplier, setComboMultiplier] = useState(1);

  useEffect(() => {
    if (isPaused || timeRemaining <= 0) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        const newTime = prev - 1;
        if (newTime <= 0) {
          onTimeUp();
          return 0;
        }
        return newTime;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPaused, timeRemaining, onTimeUp]);

  const timePercentage = (timeRemaining / timeLimit) * 100;
  const efficiency = optimalElements > 0 ? Math.min(100, (optimalElements / Math.max(1, elementsUsed)) * 100) : 100;

  const getTimeColor = () => {
    if (timePercentage > 50) return 'text-green-300';
    if (timePercentage > 25) return 'text-yellow-300';
    return 'text-red-300';
  };

  const getTimerGlow = () => {
    if (timePercentage > 50) return 'shadow-[0_0_20px_rgba(74,222,128,0.5)]';
    if (timePercentage > 25) return 'shadow-[0_0_20px_rgba(234,179,8,0.5)]';
    return 'shadow-[0_0_20px_rgba(239,68,68,0.5)] animate-pulse';
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4">
      {/* Timer */}
      <Card className={`bg-slate-800/60 backdrop-blur-sm border-2 border-cyan-500/50 ${getTimerGlow()} p-4`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock className={`w-5 h-5 ${getTimeColor()}`} />
            <span className="text-slate-300">Time Remaining</span>
          </div>
          <motion.span
            key={timeRemaining}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
            className={`text-2xl ${getTimeColor()}`}
          >
            {formatTime(timeRemaining)}
          </motion.span>
        </div>
        <Progress
          value={timePercentage}
          className={`h-2 ${
            timePercentage > 50
              ? '[&>div]:bg-green-500'
              : timePercentage > 25
              ? '[&>div]:bg-yellow-500'
              : '[&>div]:bg-red-500 [&>div]:animate-pulse'
          }`}
        />
      </Card>

      {/* Score */}
      <Card className="bg-slate-800/60 backdrop-blur-sm border-2 border-purple-500/50 shadow-[0_0_20px_rgba(147,51,234,0.3)] p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-400" />
            <span className="text-slate-300">Current Score</span>
          </div>
          <motion.span
            key={currentScore}
            initial={{ scale: 1.3, color: '#fbbf24' }}
            animate={{ scale: 1, color: '#ffffff' }}
            className="text-2xl text-white"
          >
            {currentScore}
          </motion.span>
        </div>

        {/* Combo multiplier */}
        {comboMultiplier > 1 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 mb-2"
          >
            <Zap className="w-4 h-4 text-yellow-400" />
            <Badge className="bg-gradient-to-r from-yellow-600 to-orange-600 border-yellow-400/50">
              {comboMultiplier}x Combo!
            </Badge>
          </motion.div>
        )}
      </Card>

      {/* Efficiency */}
      <Card className="bg-slate-800/60 backdrop-blur-sm border-2 border-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.3)] p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-blue-400" />
            <span className="text-slate-300">Efficiency</span>
          </div>
          <div className="text-right">
            <p className="text-white">{elementsUsed} / {optimalElements}</p>
            <p className="text-xs text-slate-400">elements used</p>
          </div>
        </div>
        <Progress
          value={efficiency}
          className={`h-2 ${
            efficiency >= 100
              ? '[&>div]:bg-green-500 [&>div]:shadow-[0_0_10px_rgba(74,222,128,0.5)]'
              : efficiency >= 50
              ? '[&>div]:bg-blue-500'
              : '[&>div]:bg-orange-500'
          }`}
        />
        <p className="text-xs text-slate-400 mt-1">
          {efficiency >= 100
            ? '✓ Perfect efficiency!'
            : efficiency >= 50
            ? 'Good progress'
            : 'Try using fewer elements'}
        </p>
      </Card>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-2">
        <Card className="bg-cyan-900/30 border border-cyan-500/30 p-3 text-center">
          <p className="text-cyan-300">Time</p>
          <p className="text-white text-sm">+{Math.floor(timeRemaining * 2)}</p>
        </Card>
        <Card className="bg-purple-900/30 border border-purple-500/30 p-3 text-center">
          <p className="text-purple-300">Base</p>
          <p className="text-white text-sm">100</p>
        </Card>
        <Card className="bg-green-900/30 border border-green-500/30 p-3 text-center">
          <p className="text-green-300">Bonus</p>
          <p className="text-white text-sm">+{Math.floor((efficiency / 100) * 50)}</p>
        </Card>
      </div>
    </div>
  );
}
