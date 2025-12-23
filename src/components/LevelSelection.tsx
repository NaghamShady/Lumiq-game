import React from 'react';
import { ArrowLeft, Lock, Star, Square, Droplet, Glasses, Palette, Crown } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';

interface LevelSelectionProps {
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

const worlds = [
  {
    id: 1,
    name: 'Mirror Lab',
    icon: Square,
    description: 'Master the art of reflection',
    color: 'from-cyan-600 to-blue-600',
    borderColor: 'border-cyan-400/50',
    glowColor: 'shadow-[0_0_25px_rgba(34,211,238,0.5)]',
    unlocked: true,
    stars: 3,
  },
  {
    id: 2,
    name: 'Refraction Bay',
    icon: Droplet,
    description: 'Bend light through different mediums',
    color: 'from-blue-600 to-indigo-600',
    borderColor: 'border-blue-400/50',
    glowColor: 'shadow-[0_0_25px_rgba(59,130,246,0.5)]',
    unlocked: true,
    stars: 2,
  },
  {
    id: 4,
    name: 'Prism Garden',
    icon: Palette,
    description: 'Separate light into colors',
    color: 'from-pink-600 to-rose-600',
    borderColor: 'border-pink-400/50',
    glowColor: 'shadow-[0_0_25px_rgba(236,72,153,0.5)]',
    unlocked: false,
    stars: 0,
  },
  {
    id: 5,
    name: 'Optical Mastery',
    icon: Crown,
    description: 'Combine all concepts',
    color: 'from-yellow-600 to-orange-600',
    borderColor: 'border-yellow-400/50',
    glowColor: 'shadow-[0_0_25px_rgba(234,179,8,0.5)]',
    unlocked: false,
    stars: 0,
  },
];

export function LevelSelection({ onSelectLevel, onBack }: LevelSelectionProps) {
  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-12">
          <Button
            onClick={onBack}
            variant="outline"
            className="bg-slate-800/50 border-cyan-500/50 hover:bg-cyan-900/30 text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.3)]"
          >
            <ArrowLeft className="mr-2 h-5 w-5" />
            Back to Menu
          </Button>
          
          <h2 className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-purple-400 drop-shadow-[0_0_20px_rgba(147,51,234,0.6)]">
            Select Your World
          </h2>
          
          <div className="w-32" /> {/* Spacer for alignment */}
        </div>

        {/* World Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {worlds.map((world) => {
            const Icon = world.icon;
            return (
              <Card
                key={world.id}
                className={`relative overflow-hidden bg-slate-800/40 backdrop-blur-sm border-2 ${world.borderColor} ${
                  world.unlocked ? world.glowColor : 'opacity-60'
                } hover:scale-105 transition-all duration-300 cursor-pointer`}
                onClick={() => world.unlocked && onSelectLevel(world.id)}
              >
                <div className="p-6">
                  {/* Lock Badge for locked worlds */}
                  {!world.unlocked && (
                    <div className="absolute top-4 right-4">
                      <Lock className="w-6 h-6 text-slate-400" />
                    </div>
                  )}

                  {/* Icon with gradient background */}
                  <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${world.color} flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(147,51,234,0.4)]`}>
                    <Icon className="w-10 h-10 text-white" />
                  </div>

                  {/* World Info */}
                  <h3 className="mb-2 text-white">{world.name}</h3>
                  <p className="text-slate-300 mb-4">{world.description}</p>

                  {/* Stars */}
                  {world.unlocked && (
                    <div className="flex gap-1">
                      {[1, 2, 3].map((star) => (
                        <Star
                          key={star}
                          className={`w-5 h-5 ${
                            star <= world.stars
                              ? 'text-yellow-400 fill-yellow-400'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  {!world.unlocked && (
                    <Badge variant="outline" className="border-slate-500 text-slate-400">
                      Complete previous levels
                    </Badge>
                  )}
                </div>

                {/* Gradient overlay */}
                <div className={`absolute inset-0 bg-gradient-to-br ${world.color} opacity-0 hover:opacity-10 transition-opacity duration-300 pointer-events-none`} />
              </Card>
            );
          })}
        </div>

        {/* Progress indicator */}
        <div className="mt-12 text-center">
          <p className="text-cyan-300">
            Worlds Completed: <span className="text-white">3 / 5</span>
          </p>
          <div className="w-full max-w-md mx-auto mt-4 h-3 bg-slate-800 rounded-full overflow-hidden border border-cyan-500/30">
            <div className="h-full w-3/5 bg-gradient-to-r from-cyan-500 to-purple-500 shadow-[0_0_15px_rgba(34,211,238,0.6)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
