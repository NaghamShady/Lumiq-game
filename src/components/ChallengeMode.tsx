import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Clock, Target, Zap, Trophy, Medal, Timer } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';

interface ChallengeModeProps {
  onStartChallenge: (challengeId: number) => void;
  onBack: () => void;
}

const CHALLENGES = [
  {
    id: 101,
    type: 'daily',
    title: 'Daily Challenge',
    description: 'A unique puzzle that resets every 24 hours',
    icon: Clock,
    color: '#00FFFF',
    gradient: 'from-cyan-500 to-blue-600',
    timeLeft: '14h 23m',
    reward: '150 XP',
    difficulty: 'Medium',
  },
  {
    id: 102,
    type: 'limited',
    title: 'Limited Moves',
    description: 'Solve the puzzle using maximum 3 optical elements',
    icon: Target,
    color: '#FF66CC',
    gradient: 'from-pink-500 to-orange-500',
    restriction: '3 elements max',
    reward: '200 XP',
    difficulty: 'Hard',
  },
  {
    id: 103,
    type: 'speed',
    title: 'Speed Run',
    description: 'Complete the level under 2 minutes',
    icon: Zap,
    color: '#FFD700',
    gradient: 'from-yellow-500 to-orange-600',
    timeLimit: '2:00',
    reward: '250 XP',
    difficulty: 'Expert',
  },
];

const LEADERBOARD = [
  { rank: 1, name: 'Dr. Photon', score: 9850, time: '1:23' },
  { rank: 2, name: 'Ray Master', score: 9720, time: '1:35' },
  { rank: 3, name: 'Light Wizard', score: 9500, time: '1:42' },
  { rank: 4, name: 'Beam Bender', score: 9200, time: '1:58' },
  { rank: 5, name: 'Prism Pro', score: 8950, time: '2:05' },
];

export function ChallengeMode({ onStartChallenge, onBack }: ChallengeModeProps) {
  const [countdown, setCountdown] = useState({ hours: 14, minutes: 23, seconds: 45 });

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        }
        return prev;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B0C20] via-orange-950 to-red-950 p-8">
      {/* Animated background */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        {Array.from({ length: 20 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-20 bg-gradient-to-b from-transparent via-orange-400 to-transparent"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              opacity: [0.2, 0.8, 0.2],
              height: ['20px', '60px', '20px'],
            }}
            transition={{
              duration: 2 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-12">
          <Button
            onClick={onBack}
            variant="outline"
            className="bg-slate-800/50 border-orange-500/50 hover:bg-orange-900/30 text-orange-300"
          >
            <ArrowLeft className="mr-2 h-5 w-5" />
            Back to Menu
          </Button>

          <motion.h2
            className="text-5xl text-transparent bg-clip-text bg-gradient-to-r from-orange-300 to-red-400"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ textShadow: '0 0 30px rgba(249, 115, 22, 0.6)' }}
          >
            Challenge Mode
          </motion.h2>

          {/* Timer */}
          <div className="bg-slate-800/50 border-2 border-cyan-500/50 rounded-lg px-4 py-2">
            <div className="flex items-center gap-2">
              <Timer className="w-5 h-5 text-cyan-400" />
              <div className="text-center">
                <p className="text-xs text-slate-400">Daily Reset</p>
                <p className="text-cyan-300">
                  {String(countdown.hours).padStart(2, '0')}:
                  {String(countdown.minutes).padStart(2, '0')}:
                  {String(countdown.seconds).padStart(2, '0')}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Challenge Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {CHALLENGES.map((challenge, idx) => {
            const Icon = challenge.icon;

            return (
              <motion.div
                key={challenge.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.15 }}
              >
                <Card
                  className="relative overflow-hidden backdrop-blur-sm border-2 p-6 h-full group hover:scale-105 transition-all cursor-pointer"
                  style={{
                    backgroundColor: 'rgba(15, 23, 42, 0.6)',
                    borderColor: `${challenge.color}50`,
                  }}
                  onClick={() => onStartChallenge(challenge.id)}
                >
                  {/* Glow effect */}
                  <motion.div
                    className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{
                      background: `radial-gradient(circle at center, ${challenge.color}20, transparent)`,
                    }}
                  />

                  {/* Icon */}
                  <div
                    className="w-20 h-20 rounded-full flex items-center justify-center mb-4 mx-auto"
                    style={{
                      background: `linear-gradient(135deg, ${challenge.gradient})`,
                      boxShadow: `0 0 30px ${challenge.color}60`,
                    }}
                  >
                    <Icon className="w-10 h-10 text-white" />
                  </div>

                  {/* Title */}
                  <h3 className="text-white text-center mb-2">{challenge.title}</h3>

                  {/* Difficulty */}
                  <div className="flex justify-center mb-3">
                    <Badge
                      className="text-xs"
                      style={{
                        backgroundColor: `${challenge.color}30`,
                        color: challenge.color,
                        borderColor: `${challenge.color}50`,
                      }}
                    >
                      {challenge.difficulty}
                    </Badge>
                  </div>

                  {/* Description */}
                  <p className="text-slate-300 text-sm text-center mb-4">
                    {challenge.description}
                  </p>

                  {/* Challenge info */}
                  <div className="space-y-2 mb-4">
                    {challenge.timeLeft && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">Resets in:</span>
                        <span className="text-cyan-400">{challenge.timeLeft}</span>
                      </div>
                    )}
                    {challenge.restriction && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">Restriction:</span>
                        <span className="text-orange-400">{challenge.restriction}</span>
                      </div>
                    )}
                    {challenge.timeLimit && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">Time Limit:</span>
                        <span className="text-yellow-400">{challenge.timeLimit}</span>
                      </div>
                    )}
                  </div>

                  {/* Reward */}
                  <div
                    className="text-center py-2 rounded-lg border"
                    style={{
                      backgroundColor: `${challenge.color}15`,
                      borderColor: `${challenge.color}30`,
                    }}
                  >
                    <p className="text-sm" style={{ color: challenge.color }}>
                      🏆 {challenge.reward}
                    </p>
                  </div>

                  {/* Start button */}
                  <Button
                    className="w-full mt-4 text-white border-2 group-hover:shadow-lg transition-all"
                    style={{
                      background: `linear-gradient(135deg, ${challenge.gradient})`,
                      borderColor: challenge.color,
                    }}
                    onClick={() => onStartChallenge(challenge.id)}
                  >
                    Start Challenge
                  </Button>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Leaderboard */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="bg-slate-900/50 backdrop-blur-sm border-2 border-yellow-500/30 p-6">
            <div className="flex items-center gap-3 mb-6">
              <Trophy className="w-8 h-8 text-yellow-400" />
              <h3 className="text-2xl text-yellow-300">Leaderboard - Top Players</h3>
            </div>

            <div className="space-y-3">
              {LEADERBOARD.map((entry, idx) => (
                <motion.div
                  key={entry.rank}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + idx * 0.1 }}
                  className="flex items-center gap-4 p-4 rounded-lg bg-slate-800/50 border border-slate-700 hover:border-yellow-500/50 transition-all"
                >
                  {/* Rank */}
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      entry.rank === 1
                        ? 'bg-gradient-to-br from-yellow-400 to-yellow-600'
                        : entry.rank === 2
                        ? 'bg-gradient-to-br from-gray-300 to-gray-500'
                        : entry.rank === 3
                        ? 'bg-gradient-to-br from-orange-400 to-orange-600'
                        : 'bg-slate-700'
                    }`}
                  >
                    {entry.rank <= 3 ? (
                      <Medal className="w-6 h-6 text-white" />
                    ) : (
                      <span className="text-white">{entry.rank}</span>
                    )}
                  </div>

                  {/* Name */}
                  <div className="flex-1">
                    <p className="text-white">{entry.name}</p>
                  </div>

                  {/* Score */}
                  <div className="text-right">
                    <p className="text-yellow-400">{entry.score.toLocaleString()}</p>
                    <p className="text-xs text-slate-400">points</p>
                  </div>

                  {/* Time */}
                  <div className="text-right min-w-[60px]">
                    <p className="text-cyan-400">{entry.time}</p>
                    <p className="text-xs text-slate-400">time</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Player's rank */}
            <div className="mt-6 pt-4 border-t border-slate-700">
              <div className="flex items-center gap-4 p-4 rounded-lg bg-gradient-to-r from-cyan-900/30 to-blue-900/30 border-2 border-cyan-500/50">
                <div className="w-12 h-12 rounded-full bg-cyan-600 flex items-center justify-center">
                  <span className="text-white">42</span>
                </div>
                <div className="flex-1">
                  <p className="text-cyan-300">You</p>
                </div>
                <div className="text-right">
                  <p className="text-cyan-400">7,250</p>
                  <p className="text-xs text-slate-400">points</p>
                </div>
                <div className="text-right min-w-[60px]">
                  <p className="text-cyan-400">2:34</p>
                  <p className="text-xs text-slate-400">time</p>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
