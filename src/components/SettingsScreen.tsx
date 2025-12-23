import React, { useState, useEffect } from 'react';
import { ArrowLeft, Volume2, Sun, Settings as SettingsIcon, Type, Music, Headphones } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Slider } from './ui/slider';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { getSettings, saveSettings, updateSetting, type GameSettings } from '../utils/settings';
import { setSoundMuted, playClick } from '../utils/sounds';

interface SettingsScreenProps {
  onBack: () => void;
}

export function SettingsScreen({ onBack }: SettingsScreenProps) {
  const [settings, setSettings] = useState<GameSettings>(getSettings());
  const [isResetting, setIsResetting] = useState(false);

  // Apply text size to document root
  useEffect(() => {
    const sizeMap = {
      small: '14px',
      medium: '16px',
      large: '18px',
    };
    document.documentElement.style.fontSize = sizeMap[settings.textSize];
  }, [settings.textSize]);

  // Load settings on mount
  useEffect(() => {
    const loadedSettings = getSettings();
    setSettings(loadedSettings);
    // Sync muteAll with sound mute state
    if (loadedSettings.muteAll) {
      setSoundMuted(true);
    }
  }, []);

  // Update setting helper with sound feedback
  const updateSettingValue = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    playClick(); // Play click sound on any setting change
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    updateSetting(key, value); // This will dispatch events automatically
    
    // Special handling for muteAll - also update sound mute state
    if (key === 'muteAll') {
      setSoundMuted(value as boolean);
    }
    
    // Special handling for musicEnabled/sfxEnabled - disable when muted
    if (key === 'musicEnabled' || key === 'sfxEnabled') {
      if (!(value as boolean)) {
        // If disabling music or SFX, also mute if both are off
        const bothOff = (key === 'musicEnabled' ? !value : !settings.musicEnabled) && 
                       (key === 'sfxEnabled' ? !value : !settings.sfxEnabled);
        if (bothOff) {
          updateSetting('muteAll', true);
          setSoundMuted(true);
        }
      } else {
        // If enabling, unmute if muteAll was on
        if (settings.muteAll) {
          updateSetting('muteAll', false);
          setSoundMuted(false);
        }
      }
    }
  };

  // Reset all settings with animation
  const handleReset = () => {
    if (confirm('Are you sure you want to reset all settings to default values?')) {
      setIsResetting(true);
      playClick();
      
      setTimeout(() => {
        const resetSettings: GameSettings = {
          highContrast: false,
          reduceMotion: false,
          showRuler: false,
          showAngleHUD: true,
          particleDensity: 'normal',
          masterVolume: 75,
          musicEnabled: true,
          sfxEnabled: true,
          muteAll: false,
          showHints: true,
          tutorialMode: true,
          textSize: 'medium',
        };
      setSettings(resetSettings);
      saveSettings(resetSettings); // This will dispatch events automatically
      setSoundMuted(false);
        setIsResetting(false);
      }, 300);
    }
  };

  const handleBack = () => {
    playClick();
    onBack();
  };

  return (
    <div 
      className="min-h-screen p-6 md:p-8 relative overflow-hidden"
      style={{
        background: 'linear-gradient(to bottom, rgba(15, 23, 42, 0.98) 0%, rgba(30, 41, 59, 0.95) 50%, rgba(51, 65, 85, 0.92) 100%)',
      }}
    >
      {/* Enhanced Animated Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-transparent to-cyan-900/20" />
        
        {/* Animated light beams */}
        {Array.from({ length: 6 }).map((_, i) => (
          <motion.div
            key={`beam-${i}`}
            className="absolute w-px h-full opacity-10"
            style={{
              background: 'linear-gradient(to bottom, transparent, #00FFFF, transparent)',
              left: `${15 + i * 15}%`,
              transformOrigin: 'top',
            }}
            animate={{
              opacity: [0.05, 0.15, 0.05],
              scaleY: [0.8, 1.2, 0.8],
            }}
            transition={{
              duration: 4 + i * 0.5,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: i * 0.3,
            }}
          />
        ))}
        
        {/* Floating particles */}
        {Array.from({ length: 30 }).map((_, i) => (
          <motion.div
            key={`particle-${i}`}
            className="absolute rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              width: `${2 + Math.random() * 4}px`,
              height: `${2 + Math.random() * 4}px`,
              background: i % 3 === 0 
                ? 'rgba(34, 211, 238, 0.4)' 
                : i % 3 === 1 
                ? 'rgba(168, 85, 247, 0.4)' 
                : 'rgba(236, 72, 153, 0.4)',
              boxShadow: `0 0 ${4 + Math.random() * 4}px currentColor`,
            }}
            animate={{
              y: [0, -40 - Math.random() * 20, 0],
              x: [0, Math.random() * 20 - 10, 0],
              opacity: [0.2, 0.6, 0.2],
              scale: [1, 1.3, 1],
            }}
            transition={{
              duration: 5 + Math.random() * 3,
              repeat: Infinity,
              delay: Math.random() * 2,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-4xl mx-auto">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between mb-10"
        >
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              onClick={handleBack}
              variant="outline"
              className="bg-slate-800/80 backdrop-blur-sm border-cyan-500/50 hover:bg-cyan-900/30 text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.3)] transition-all duration-200"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </motion.div>

          <motion.div 
            className="flex items-center gap-3"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center border border-cyan-500/30 shadow-[0_0_20px_rgba(34,211,238,0.4)]">
              <SettingsIcon className="w-6 h-6 text-cyan-400" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-cyan-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
              Settings
            </h2>
          </motion.div>

          <div className="w-24" />
        </motion.div>

        {/* Settings Cards */}
        <div className="space-y-6">
          {/* Audio Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            <Card className="bg-slate-800/80 backdrop-blur-md border-2 border-purple-500/40 shadow-[0_0_30px_rgba(168,85,247,0.3)] p-6 hover:border-purple-500/60 transition-all duration-300">
              <div className="flex items-center gap-3 mb-6">
                <motion.div 
                  className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center border border-purple-400/40 shadow-[0_0_15px_rgba(168,85,247,0.4)]"
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                >
                  <Volume2 className="w-6 h-6 text-purple-300" />
                </motion.div>
                <h3 className="text-xl font-bold text-white">Audio</h3>
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-slate-200 text-base font-medium">Master Volume</Label>
                    <motion.span 
                      className="text-purple-300 text-lg font-bold px-3 py-1 rounded-lg bg-purple-500/20 border border-purple-400/30"
                      key={settings.masterVolume}
                      initial={{ scale: 1.2 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.2 }}
                    >
                      {settings.masterVolume}%
                    </motion.span>
                  </div>
                  <Slider
                    value={[settings.masterVolume]}
                    onValueChange={(value) => updateSettingValue('masterVolume', value[0])}
                    max={100}
                    step={1}
                    className="[&_[role=slider]]:bg-gradient-to-r [&_[role=slider]]:from-purple-500 [&_[role=slider]]:to-pink-500 [&_[role=slider]]:shadow-[0_0_10px_rgba(168,85,247,0.6)]"
                  />
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-purple-500/20">
                  <div className="flex items-center gap-3">
                    <Music className="w-5 h-5 text-purple-300" />
                    <Label className="text-slate-200 text-base font-medium">Music</Label>
                  </div>
                  <Switch 
                    checked={settings.musicEnabled} 
                    onCheckedChange={(checked) => updateSettingValue('musicEnabled', checked)}
                    className="data-[state=checked]:bg-purple-500"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Headphones className="w-5 h-5 text-purple-300" />
                    <Label className="text-slate-200 text-base font-medium">Sound Effects</Label>
                  </div>
                  <Switch 
                    checked={settings.sfxEnabled} 
                    onCheckedChange={(checked) => updateSettingValue('sfxEnabled', checked)}
                    className="data-[state=checked]:bg-purple-500"
                  />
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Gameplay Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.5 }}
          >
            <Card className="bg-slate-800/80 backdrop-blur-md border-2 border-blue-500/40 shadow-[0_0_30px_rgba(59,130,246,0.3)] p-6 hover:border-blue-500/60 transition-all duration-300">
              <div className="flex items-center gap-3 mb-6">
                <motion.div 
                  className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/30 to-cyan-500/30 flex items-center justify-center border border-blue-400/40 shadow-[0_0_15px_rgba(59,130,246,0.4)]"
                  whileHover={{ scale: 1.1, rotate: -5 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                >
                  <SettingsIcon className="w-6 h-6 text-blue-300" />
                </motion.div>
                <h3 className="text-xl font-bold text-white">Gameplay</h3>
              </div>

              <div className="space-y-5">
                <div className="flex items-center justify-between p-4 rounded-lg bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/15 transition-colors">
                  <div>
                    <Label className="text-slate-200 text-base font-medium">Tutorial Mode</Label>
                    <p className="text-slate-400 text-xs mt-1">Step-by-step guidance</p>
                  </div>
                  <Switch 
                    checked={settings.tutorialMode} 
                    onCheckedChange={(checked) => updateSettingValue('tutorialMode', checked)}
                    className="data-[state=checked]:bg-blue-500"
                  />
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Accessibility Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.5 }}
          >
            <Card className="bg-slate-800/80 backdrop-blur-md border-2 border-cyan-500/40 shadow-[0_0_30px_rgba(34,211,238,0.3)] p-6 hover:border-cyan-500/60 transition-all duration-300">
              <div className="flex items-center gap-3 mb-6">
                <motion.div 
                  className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/30 to-teal-500/30 flex items-center justify-center border border-cyan-400/40 shadow-[0_0_15px_rgba(34,211,238,0.4)]"
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                >
                  <Sun className="w-6 h-6 text-cyan-300" />
                </motion.div>
                <h3 className="text-xl font-bold text-white">Accessibility</h3>
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <Label className="text-slate-200 text-base font-medium">Text Size</Label>
                  <div className="flex gap-3">
                    {(['small', 'medium', 'large'] as const).map((size) => (
                      <motion.div
                        key={size}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="flex-1"
                      >
                        <Button
                          variant={settings.textSize === size ? 'default' : 'outline'}
                          className={`w-full h-12 font-semibold transition-all duration-200 ${
                            settings.textSize === size
                              ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-white border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.5)]'
                              : 'bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-700 hover:border-cyan-500/50'
                          }`}
                          onClick={() => updateSettingValue('textSize', size)}
                        >
                          {size.charAt(0).toUpperCase() + size.slice(1)}
                        </Button>
                      </motion.div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-cyan-500/20 p-4 rounded-lg bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/15 transition-colors">
                  <div>
                    <Label className="text-slate-200 text-base font-medium">High Contrast</Label>
                    <p className="text-slate-400 text-xs mt-1">Better visibility</p>
                  </div>
                  <Switch 
                    checked={settings.highContrast} 
                    onCheckedChange={(checked) => updateSettingValue('highContrast', checked)}
                    className="data-[state=checked]:bg-cyan-500"
                  />
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Reset Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.5 }}
          >
            <Card className="bg-gradient-to-r from-red-900/40 to-orange-900/40 backdrop-blur-md border-2 border-red-500/40 shadow-[0_0_30px_rgba(239,68,68,0.3)] p-6 hover:border-red-500/60 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-red-300 font-bold text-lg mb-1">Reset Settings</h3>
                  <p className="text-slate-400 text-sm">Restore all settings to defaults</p>
                </div>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button
                    variant="outline"
                    className="border-red-500/60 text-red-300 hover:bg-red-900/40 hover:border-red-400 shadow-[0_0_15px_rgba(239,68,68,0.3)] transition-all duration-200 font-semibold px-6"
                    onClick={handleReset}
                    disabled={isResetting}
                  >
                    <AnimatePresence mode="wait">
                      {isResetting ? (
                        <motion.span
                          key="resetting"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                        >
                          Resetting...
                        </motion.span>
                      ) : (
                        <motion.span
                          key="reset"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                        >
                          Reset
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </Button>
                </motion.div>
              </div>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
