import React, { useState, useEffect } from 'react';
import { RotateCw, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Slider } from '../ui/slider';
import { motion } from 'motion/react';

interface AngleMatchingGameProps {
  onComplete: (score: number) => void;
  onSkip: () => void;
}

export function AngleMatchingGame({ onComplete, onSkip }: AngleMatchingGameProps) {
  const [targetAngle, setTargetAngle] = useState(0);
  const [playerAngle, setPlayerAngle] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(30);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);

  useEffect(() => {
    // Generate random target angle
    setTargetAngle(Math.floor(Math.random() * 360));
  }, [round]);

  useEffect(() => {
    if (timeRemaining <= 0) {
      onComplete(score);
      return;
    }

    const timer = setInterval(() => {
      setTimeRemaining((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, score, onComplete]);

  const checkAnswer = () => {
    const difference = Math.abs(targetAngle - playerAngle);
    const tolerance = 5;

    if (difference <= tolerance || Math.abs(difference - 360) <= tolerance) {
      setFeedback('correct');
      setScore((prev) => prev + 100);
      setTimeout(() => {
        setFeedback(null);
        setRound((prev) => prev + 1);
        setPlayerAngle(0);
      }, 1000);
    } else {
      setFeedback('incorrect');
      setTimeout(() => setFeedback(null), 1000);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-gradient-to-br from-slate-900 via-purple-900 to-blue-900">
      <Card className="max-w-2xl w-full bg-slate-800/60 backdrop-blur-sm border-2 border-purple-500/50 shadow-[0_0_30px_rgba(147,51,234,0.4)] p-8">
        <div className="text-center mb-8">
          <h2 className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-purple-400 mb-2">
            Angle Matching Challenge
          </h2>
          <p className="text-slate-300">Match the target angle as closely as possible!</p>
        </div>

        <div className="flex items-center justify-between mb-6">
          <Badge className="bg-cyan-600/80 border-cyan-400/50">
            Round {round}
          </Badge>
          <Badge className="bg-yellow-600/80 border-yellow-400/50">
            Score: {score}
          </Badge>
          <Badge className="bg-red-600/80 border-red-400/50">
            Time: {timeRemaining}s
          </Badge>
        </div>

        {/* Visual representation */}
        <div className="grid grid-cols-2 gap-8 mb-8">
          {/* Target angle */}
          <div className="text-center">
            <p className="text-purple-300 mb-4">Target Angle: {targetAngle}°</p>
            <div className="relative w-48 h-48 mx-auto bg-slate-900 rounded-full border-2 border-purple-500/50">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-2 h-2 bg-purple-400 rounded-full shadow-[0_0_15px_rgba(168,85,247,0.6)]" />
              </div>
              <motion.div
                className="absolute top-1/2 left-1/2 w-20 h-1 bg-gradient-to-r from-purple-500 to-transparent origin-left shadow-[0_0_15px_rgba(168,85,247,0.6)]"
                style={{
                  transform: `rotate(${targetAngle}deg)`,
                  transformOrigin: 'left center',
                }}
              />
            </div>
          </div>

          {/* Player angle */}
          <div className="text-center">
            <p className="text-cyan-300 mb-4">Your Angle: {playerAngle}°</p>
            <div className="relative w-48 h-48 mx-auto bg-slate-900 rounded-full border-2 border-cyan-500/50">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-2 h-2 bg-cyan-400 rounded-full shadow-[0_0_15px_rgba(34,211,238,0.6)]" />
              </div>
              <motion.div
                animate={{ rotate: playerAngle }}
                className="absolute top-1/2 left-1/2 w-20 h-1 bg-gradient-to-r from-cyan-500 to-transparent origin-left shadow-[0_0_15px_rgba(34,211,238,0.6)]"
                style={{
                  transformOrigin: 'left center',
                }}
              />
            </div>
          </div>
        </div>

        {/* Slider control */}
        <div className="mb-6">
          <div className="flex items-center gap-4 mb-3">
            <RotateCw className="w-5 h-5 text-cyan-300" />
            <Slider
              value={[playerAngle]}
              onValueChange={(value) => setPlayerAngle(value[0])}
              max={360}
              step={1}
              className="flex-1"
            />
            <span className="text-cyan-300 w-12">{playerAngle}°</span>
          </div>
        </div>

        {/* Feedback */}
        {feedback && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`flex items-center justify-center gap-2 mb-6 p-4 rounded-lg ${
              feedback === 'correct'
                ? 'bg-green-900/30 border-2 border-green-500/50'
                : 'bg-red-900/30 border-2 border-red-500/50'
            }`}
          >
            {feedback === 'correct' ? (
              <>
                <CheckCircle2 className="w-6 h-6 text-green-400" />
                <span className="text-green-300">Perfect match! +100 points</span>
              </>
            ) : (
              <>
                <XCircle className="w-6 h-6 text-red-400" />
                <span className="text-red-300">Try again! Get within 5°</span>
              </>
            )}
          </motion.div>
        )}

        {/* Actions */}
        <div className="flex gap-4">
          <Button
            onClick={checkAnswer}
            className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-[0_0_20px_rgba(147,51,234,0.5)] text-white"
          >
            Check Answer
          </Button>
          <Button
            onClick={onSkip}
            variant="outline"
            className="border-slate-600 text-slate-300 hover:bg-slate-700"
          >
            Skip Mini-Game
          </Button>
        </div>

        <div className="mt-6 bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
          <p className="text-blue-300 text-sm">
            💡 <span className="text-white">Tip:</span> Use the slider to rotate your angle. Match within 5° for full points!
          </p>
        </div>
      </Card>
    </div>
  );
}
