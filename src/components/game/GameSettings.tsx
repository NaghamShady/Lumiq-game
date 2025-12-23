import React from 'react';
import { motion } from 'motion/react';
import { Settings, Eye, EyeOff, Ruler, Gauge, Sparkles, X } from 'lucide-react';
import { getSettings, updateSetting, type GameSettings } from '../../utils/settings';
import { Button } from '../ui/button';

interface GameSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsChange?: (settings: GameSettings) => void;
}

export function GameSettings({ isOpen, onClose, onSettingsChange }: GameSettingsProps) {
  const [settings, setSettings] = React.useState<GameSettings>(getSettings());

  const handleToggle = (key: keyof GameSettings, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    updateSetting(key, value);
    if (onSettingsChange) {
      onSettingsChange(newSettings);
    }
    // Trigger storage event and custom event for other components
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new Event('settingsChanged'));
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-[#0B1526] border-2 border-cyan-500/50 rounded-2xl p-6 max-w-md w-full mx-4 shadow-[0_0_40px_rgba(20,150,255,0.15)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-cyan-400" />
            <h2 className="text-xl font-bold text-cyan-300">Game Settings</h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-cyan-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {/* High Contrast */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
            <div className="flex items-center gap-3">
              {settings.highContrast ? (
                <Eye className="w-5 h-5 text-cyan-400" />
              ) : (
                <EyeOff className="w-5 h-5 text-slate-400" />
              )}
              <div>
                <div className="text-sm font-medium text-cyan-300">High Contrast</div>
                <div className="text-xs text-slate-400">White beam, darker grid</div>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.highContrast}
                onChange={(e) => handleToggle('highContrast', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-cyan-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
            </label>
          </div>

          {/* Reduce Motion */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-purple-400" />
              <div>
                <div className="text-sm font-medium text-cyan-300">Reduce Motion</div>
                <div className="text-xs text-slate-400">Disable animations & effects</div>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.reduceMotion}
                onChange={(e) => handleToggle('reduceMotion', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-cyan-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
            </label>
          </div>

          {/* Show Ruler */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
            <div className="flex items-center gap-3">
              <Ruler className="w-5 h-5 text-yellow-400" />
              <div>
                <div className="text-sm font-medium text-cyan-300">Show Ruler</div>
                <div className="text-xs text-slate-400">Display X/Y coordinates</div>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showRuler}
                onChange={(e) => handleToggle('showRuler', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-cyan-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
            </label>
          </div>

          {/* Show Angle HUD */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
            <div className="flex items-center gap-3">
              <Gauge className="w-5 h-5 text-teal-400" />
              <div>
                <div className="text-sm font-medium text-cyan-300">Show Angle HUD</div>
                <div className="text-xs text-slate-400">Display θᵢ and θᵣ values</div>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showAngleHUD}
                onChange={(e) => handleToggle('showAngleHUD', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-cyan-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
            </label>
          </div>

          {/* Particle Density */}
          <div className="p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
            <div className="flex items-center gap-3 mb-3">
              <Sparkles className="w-5 h-5 text-pink-400" />
              <div>
                <div className="text-sm font-medium text-cyan-300">Particle Density</div>
                <div className="text-xs text-slate-400">Background particle effects</div>
              </div>
            </div>
            <div className="flex gap-2">
              {(['off', 'low', 'normal'] as const).map((density) => (
                <button
                  key={density}
                  onClick={() => handleToggle('particleDensity', density)}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    settings.particleDensity === density
                      ? 'bg-cyan-500 text-white shadow-[0_0_15px_rgba(34,211,238,0.5)]'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {density.charAt(0).toUpperCase() + density.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-700/50">
          <div className="text-xs text-slate-400 text-center">
            Settings are saved automatically
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

