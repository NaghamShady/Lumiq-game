import React, { useState } from 'react';
import { ArrowLeft, Zap, Eye, GitCompare, RotateCw, ChevronRight } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';

interface GameplayScreenProps {
  levelId: number;
  onComplete: (isCorrect: boolean) => void;
  onBack: () => void;
}

export function GameplayScreen({ levelId, onComplete, onBack }: GameplayScreenProps) {
  const [step, setStep] = useState<'predict' | 'simulate' | 'compare'>('predict');
  const [selectedMirror, setSelectedMirror] = useState<number | null>(null);

  const tools = [
    { id: 1, name: 'Mirror', icon: '🪞', type: 'mirror' },
    { id: 2, name: 'Lens', icon: '🔍', type: 'lens' },
    { id: 3, name: 'Prism', icon: '🌈', type: 'prism' },
  ];

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Button
            onClick={onBack}
            variant="outline"
            className="bg-slate-800/50 border-cyan-500/50 hover:bg-cyan-900/30 text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.3)]"
          >
            <ArrowLeft className="mr-2 h-5 w-5" />
            Back to Levels
          </Button>

          <div className="flex items-center gap-4">
            <Badge className="bg-purple-600/80 text-white border-purple-400/50 shadow-[0_0_15px_rgba(147,51,234,0.4)] px-4 py-2">
              Level {levelId} - Mirror Lab
            </Badge>
            <Badge className="bg-cyan-600/80 text-white border-cyan-400/50 shadow-[0_0_15px_rgba(34,211,238,0.4)] px-4 py-2">
              ⭐ Score: 0 / 100
            </Badge>
          </div>

          <div className="w-32" /> {/* Spacer */}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Tools Panel */}
          <Card className="bg-slate-800/40 backdrop-blur-sm border-2 border-purple-500/50 shadow-[0_0_20px_rgba(147,51,234,0.3)] p-6">
            <h3 className="mb-4 text-purple-300">Optical Tools</h3>
            
            <div className="space-y-3">
              {tools.map((tool) => (
                <Button
                  key={tool.id}
                  onClick={() => setSelectedMirror(tool.id)}
                  variant="outline"
                  className={`w-full justify-start h-14 ${
                    selectedMirror === tool.id
                      ? 'bg-purple-600/50 border-purple-400 shadow-[0_0_15px_rgba(147,51,234,0.5)]'
                      : 'bg-slate-700/50 border-slate-600 hover:bg-purple-900/30 hover:border-purple-500'
                  } text-white transition-all duration-300`}
                >
                  <span className="mr-3">{tool.icon}</span>
                  {tool.name}
                </Button>
              ))}
            </div>

            <div className="mt-6 p-4 bg-cyan-900/20 border border-cyan-500/30 rounded-lg">
              <p className="text-cyan-300">
                💡 Tip: Place mirrors to reflect the light beam to the target!
              </p>
            </div>
          </Card>

          {/* Simulation Area */}
          <Card className="lg:col-span-3 bg-slate-800/40 backdrop-blur-sm border-2 border-cyan-500/50 shadow-[0_0_25px_rgba(34,211,238,0.4)] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-cyan-300">Simulation Area</h3>
              <div className="flex gap-2">
                <Badge variant="outline" className="border-yellow-500 text-yellow-300">
                  Step: {step === 'predict' ? 'Predict' : step === 'simulate' ? 'Simulate' : 'Compare'}
                </Badge>
              </div>
            </div>

            {/* Canvas Area */}
            <div className="relative bg-gradient-to-br from-slate-900 to-slate-800 border-2 border-cyan-400/30 rounded-lg h-96 mb-6 overflow-hidden">
              {/* Light Source */}
              <div className="absolute top-1/2 left-8 -translate-y-1/2">
                <div className="w-8 h-8 bg-yellow-400 rounded-full shadow-[0_0_30px_rgba(250,204,21,0.9)] animate-pulse" />
              </div>

              {/* Light Beam */}
              {step !== 'predict' && (
                <div className="absolute top-1/2 left-16 w-80 h-1 bg-gradient-to-r from-yellow-300 via-cyan-300 to-transparent shadow-[0_0_20px_rgba(34,211,238,0.8)] animate-pulse" />
              )}

              {/* Mirror */}
              <div className="absolute top-1/2 left-96 -translate-y-1/2 rotate-45">
                <div className="w-2 h-32 bg-gradient-to-r from-slate-400 via-white to-slate-400 shadow-[0_0_15px_rgba(255,255,255,0.6)]" />
              </div>

              {/* Reflected Beam */}
              {step === 'simulate' && (
                <div className="absolute top-1/2 left-96 w-1 h-60 -translate-y-full bg-gradient-to-b from-cyan-300 via-purple-300 to-transparent shadow-[0_0_20px_rgba(147,51,234,0.8)] animate-pulse" />
              )}

              {/* Target */}
              <div className="absolute top-8 left-96">
                <div className="w-12 h-12 rounded-full border-4 border-dashed border-green-400 shadow-[0_0_20px_rgba(74,222,128,0.6)] flex items-center justify-center">
                  <div className="w-6 h-6 bg-green-400 rounded-full shadow-[0_0_15px_rgba(74,222,128,0.8)]" />
                </div>
              </div>

              {/* Grid overlay */}
              <div className="absolute inset-0 opacity-10" style={{
                backgroundImage: 'linear-gradient(rgba(34,211,238,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.3) 1px, transparent 1px)',
                backgroundSize: '40px 40px'
              }} />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 justify-center">
              <Button
                onClick={() => setStep('predict')}
                disabled={step === 'predict'}
                className="bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 shadow-[0_0_20px_rgba(234,179,8,0.5)] text-white border-2 border-yellow-400/50 disabled:opacity-50 disabled:shadow-none"
              >
                <Eye className="mr-2 h-5 w-5" />
                Predict Path
              </Button>

              <Button
                onClick={() => setStep('simulate')}
                disabled={step === 'simulate'}
                className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 shadow-[0_0_20px_rgba(34,211,238,0.5)] text-white border-2 border-cyan-400/50 disabled:opacity-50 disabled:shadow-none"
              >
                <Zap className="mr-2 h-5 w-5" />
                Simulate
              </Button>

              <Button
                onClick={() => setStep('compare')}
                disabled={step === 'compare'}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 shadow-[0_0_20px_rgba(147,51,234,0.5)] text-white border-2 border-purple-400/50 disabled:opacity-50 disabled:shadow-none"
              >
                <GitCompare className="mr-2 h-5 w-5" />
                Compare
              </Button>

              {step === 'compare' && (
                <Button
                  onClick={() => onComplete(Math.random() > 0.5)}
                  className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 shadow-[0_0_20px_rgba(34,197,94,0.5)] text-white border-2 border-green-400/50"
                >
                  Submit
                  <ChevronRight className="ml-2 h-5 w-5" />
                </Button>
              )}
            </div>
          </Card>
        </div>

        {/* Instructions */}
        <Card className="mt-6 bg-gradient-to-r from-purple-900/30 to-blue-900/30 backdrop-blur-sm border-2 border-purple-500/30 p-6">
          <h3 className="text-purple-300 mb-3">Challenge Objective</h3>
          <p className="text-slate-300">
            Use mirrors to redirect the light beam from the source (yellow circle) to reach the target (green circle). 
            First <span className="text-yellow-300">predict</span> where you think the light will go, then <span className="text-cyan-300">simulate</span> to see the actual path, 
            and finally <span className="text-purple-300">compare</span> your prediction with the result!
          </p>
        </Card>
      </div>
    </div>
  );
}
