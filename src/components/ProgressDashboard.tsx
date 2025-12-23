import React, { useState, useEffect } from 'react';
import { ArrowLeft, Trophy, Star, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Progress } from './ui/progress';
import { auth } from '../services/auth';
import { 
  getWorldProgress, 
  getPlayerStats, 
  WorldProgress, 
  PlayerStats,
  getUserTotals,
  getWorldProgressNew,
  getXPBreakdown,
  UserTotals,
  WorldProgressNew,
  XPBreakdown
} from '../services/gameDataService';

interface ProgressDashboardProps {
  onBack: () => void;
}

// Real world data - 3 worlds exist
const TOTAL_WORLDS = 3;


export function ProgressDashboard({ onBack }: ProgressDashboardProps) {
  // NEW: Use new structure
  const [userTotals, setUserTotals] = useState<UserTotals | null>(null);
  const [worldProgressData, setWorldProgressData] = useState<WorldProgressNew[]>([]);
  const [xpBreakdown, setXpBreakdown] = useState<XPBreakdown[]>([]);
  
  // LEGACY: Keep for backward compatibility during transition
  const [legacyWorldProgress, setLegacyWorldProgress] = useState<WorldProgress[]>([]);
  const [legacyPlayerStats, setLegacyPlayerStats] = useState<PlayerStats | null>(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentUser, setCurrentUser] = useState(auth.current());

  // Subscribe to auth changes
  useEffect(() => {
    const unsubscribe = auth.onChange((session) => {
      setCurrentUser(session);
    });
    return unsubscribe;
  }, []);

  // Load user data function
  const loadUserData = React.useCallback(async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    try {
      console.log('📊 Loading dashboard data for user:', currentUser?.name || 'Guest');
      
      // NEW: Read from new structure
      const [newUserTotals, newWorldProgress, xpBreakdownData] = await Promise.all([
        getUserTotals(), // users/{uid}
        getWorldProgressNew(), // users/{uid}/worldProgress/{worldId}
        getXPBreakdown(), // users/{uid}/attempts - XP breakdown by level
      ]);
      
      // LEGACY: Also load old structure for backward compatibility
      const [legacyWorldProgress, legacyPlayerStats] = await Promise.all([
        getWorldProgress(), // Legacy world progress
        getPlayerStats(), // Legacy player stats
      ]);
      
      // Calculate XP from breakdown to verify
      const xpFromBreakdown = xpBreakdownData.reduce((sum, b) => sum + b.totalXP, 0);
      
      console.log('📊 Dashboard data loaded:', {
        // New structure
        newTotalXP: newUserTotals?.totalXP ?? 0,
        newMissionsCompleted: newUserTotals?.missionsCompleted ?? 0,
        newWorldProgressCount: newWorldProgress.length,
        newWorldsCompleted: newWorldProgress.filter(w => w.completed).length,
        
        // XP Breakdown verification
        xpBreakdownCount: xpBreakdownData.length,
        xpFromBreakdown,
        breakdownDetails: xpBreakdownData.map(b => ({
          levelId: b.levelId,
          levelName: b.levelName,
          totalXP: b.totalXP,
          completionCount: b.completionCount,
        })),
        
        // Legacy structure (for comparison - should be ignored)
        legacyTotalXP: legacyPlayerStats?.totalXP ?? 0,
        legacyWorldsCompleted: legacyWorldProgress.filter(w => w.completed).length,
        
        // Verification
        xpMatches: Math.abs((newUserTotals?.totalXP ?? 0) - xpFromBreakdown) < 1,
      });
      
      // Use new structure if available, fallback to legacy
      setUserTotals(newUserTotals);
      setWorldProgressData(newWorldProgress);
      setXpBreakdown(xpBreakdownData);
      
      // Keep legacy for fallback
      setLegacyWorldProgress(legacyWorldProgress);
      setLegacyPlayerStats(legacyPlayerStats);
    } catch (error) {
      console.error('❌ Failed to load user data:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [currentUser]);

  // Load user data on mount and when user changes
  useEffect(() => {
    if (currentUser) {
      loadUserData(true);
    } else {
      setIsLoading(false);
    }
  }, [currentUser, loadUserData]);

  // Auto-refresh when window regains focus (user returns to tab)
  useEffect(() => {
    const handleFocus = () => {
      if (currentUser && !isLoading) {
        console.log('🔄 Window focused, refreshing dashboard data...');
        loadUserData(false);
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [currentUser, isLoading, loadUserData]);

  // Refresh handler
  const handleRefresh = () => {
    loadUserData(false);
  };

  // Calculate real world progress - REAL DATA (from NEW world-based structure)
  const worldProgress = React.useMemo(() => {
    // Define all worlds in order
    const allWorlds = [
      { id: 'mirrorLab', name: 'Mirror Lab', levelId: 1 },
      { id: 'refractionBay', name: 'Refraction Bay', levelId: 3 },
      { id: 'prismGarden', name: 'Prism Garden', levelId: 9 },
    ];
    
    // Use new structure if available, fallback to legacy
    const progressData = worldProgressData.length > 0 ? worldProgressData : legacyWorldProgress;
    const worldMap = new Map(
      progressData.map(w => [w.worldId, w])
    );
    
    const result = allWorlds.map(worldDef => {
      const worldData = worldMap.get(worldDef.id);
      if (!worldData) {
        return {
          world: worldDef.name,
          completed: 0,
          total: 1,
          percentage: 0,
          starsEarned: 0,
        };
      }
      
      // Handle both new and legacy structures
      const isNewStructure = 'progressPercent' in worldData;
      return {
        world: worldDef.name,
        completed: worldData.completed ? 1 : 0,
        total: 1,
        percentage: isNewStructure 
          ? (worldData as WorldProgressNew).progressPercent 
          : (worldData as WorldProgress).completionPercent ?? 0,
        starsEarned: worldData.starsEarned ?? 0,
      };
    });
    
    console.log('📊 World progress:', result);
    return result;
  }, [worldProgressData, legacyWorldProgress]);

  // Calculate overall completion percentage - REAL DATA (from world-based structure)
  const overallCompletion = React.useMemo(() => {
    const progressData = worldProgressData.length > 0 ? worldProgressData : legacyWorldProgress;
    const completed = progressData.filter(w => w.completed).length;
    const percentage = Math.round((completed / TOTAL_WORLDS) * 100);
    console.log('📊 Overall completion:', {
      completed,
      totalWorlds: TOTAL_WORLDS,
      percentage,
    });
    return percentage;
  }, [worldProgressData, legacyWorldProgress]);

  // Calculate worlds completed count - REAL DATA (from world-based structure)
  const worldsCompletedCount = React.useMemo(() => {
    const progressData = worldProgressData.length > 0 ? worldProgressData : legacyWorldProgress;
    const completed = progressData.filter(w => w.completed).length;
    console.log('📊 Worlds completed:', completed);
    return completed;
  }, [worldProgressData, legacyWorldProgress]);

  // Calculate total XP - REAL DATA (from NEW user totals ONLY, ignore legacy)
  const totalXP = React.useMemo(() => {
    // ONLY use new structure - ignore legacy to avoid double-counting
    const xp = userTotals?.totalXP ?? 0;
    console.log('📊 Total XP (new structure only):', {
      newTotalXP: userTotals?.totalXP,
      finalTotalXP: xp,
      hasNewData: !!userTotals,
      note: 'Legacy stats ignored to prevent double-counting',
    });
    return xp;
  }, [userTotals]);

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
            Back to Menu
          </Button>

          <h2 className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-purple-400 drop-shadow-[0_0_20px_rgba(147,51,234,0.6)]">
            Progress Dashboard
          </h2>

          <Button
            onClick={handleRefresh}
            variant="outline"
            disabled={isRefreshing || isLoading}
            className="bg-slate-800/50 border-purple-500/50 hover:bg-purple-900/30 text-purple-300 shadow-[0_0_15px_rgba(147,51,234,0.3)]"
          >
            <RefreshCw className={`mr-2 h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* User Info */}
        {currentUser && (
          <Card className="bg-gradient-to-br from-purple-900/40 to-blue-900/40 backdrop-blur-sm border-2 border-purple-500/50 shadow-[0_0_25px_rgba(147,51,234,0.3)] p-6 mb-8 hover:shadow-[0_0_35px_rgba(147,51,234,0.4)] transition-all duration-300">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 border-2 border-purple-400/50 flex items-center justify-center text-xl">
                  {currentUser.isGuest ? '👤' : currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-purple-300 text-lg font-semibold mb-1">
                    {currentUser.isGuest ? 'Guest Player' : currentUser.name}
                  </h3>
                  {currentUser.email && (
                    <p className="text-slate-400 text-sm">{currentUser.email}</p>
                  )}
                </div>
              </div>
              {isLoading && (
                <div className="text-cyan-400 animate-pulse">Loading...</div>
              )}
            </div>
          </Card>
        )}

        {/* Stats Overview - 3 Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Total XP */}
          <Card className="bg-gradient-to-br from-cyan-900/40 to-blue-900/40 backdrop-blur-sm border-2 border-cyan-500/50 shadow-[0_0_25px_rgba(34,211,238,0.3)] p-6 hover:shadow-[0_0_35px_rgba(34,211,238,0.5)] hover:scale-[1.02] transition-all duration-300 cursor-default">
            <div className="flex items-center mb-3">
              <div className="p-2 rounded-lg bg-cyan-500/20 border border-cyan-400/30">
                <Trophy className="w-8 h-8 text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.6)]" />
              </div>
            </div>
            <p className="text-cyan-300 mb-2 text-sm font-medium">Total XP</p>
            <p className="text-white text-5xl font-bold tracking-tight">
              {isLoading ? '...' : totalXP.toLocaleString()}
            </p>
            <p className="text-cyan-400/70 text-xs mt-2">Overall engagement</p>
          </Card>

          {/* Levels Completed */}
          <Card className="bg-gradient-to-br from-purple-900/40 to-pink-900/40 backdrop-blur-sm border-2 border-purple-500/50 shadow-[0_0_25px_rgba(147,51,234,0.3)] p-6 hover:shadow-[0_0_35px_rgba(147,51,234,0.5)] hover:scale-[1.02] transition-all duration-300 cursor-default">
            <div className="flex items-center mb-3">
              <div className="p-2 rounded-lg bg-purple-500/20 border border-purple-400/30">
                <Star className="w-8 h-8 text-yellow-400 fill-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.6)]" />
              </div>
            </div>
            <p className="text-purple-300 mb-2 text-sm font-medium">Worlds Completed</p>
            <p className="text-white text-5xl font-bold tracking-tight">
              {isLoading ? '...' : `${worldsCompletedCount} / ${TOTAL_WORLDS}`}
            </p>
            <p className="text-purple-400/70 text-xs mt-2">Learning progress</p>
          </Card>

          {/* Overall Progress */}
          <Card className="bg-gradient-to-br from-green-900/40 to-emerald-900/40 backdrop-blur-sm border-2 border-green-500/50 shadow-[0_0_25px_rgba(34,211,238,0.3)] p-6 hover:shadow-[0_0_35px_rgba(34,211,238,0.5)] hover:scale-[1.02] transition-all duration-300 cursor-default">
            <div className="flex items-center mb-3">
              <div className="w-12 h-12 rounded-full border-4 border-green-400/80 flex items-center justify-center bg-green-500/10 shadow-[0_0_15px_rgba(34,211,238,0.4)]">
                <span className="text-green-400 font-bold text-xl">{overallCompletion}%</span>
              </div>
            </div>
            <p className="text-green-300 mb-2 text-sm font-medium">Overall Progress</p>
            <p className="text-white text-5xl font-bold tracking-tight">
              {isLoading ? '...' : `${overallCompletion}%`}
            </p>
            <p className="text-green-400/70 text-xs mt-2">Completion summary</p>
          </Card>
        </div>

        {/* XP Breakdown */}
        {xpBreakdown.length > 0 && (
          <Card className="bg-slate-800/40 backdrop-blur-sm border-2 border-purple-500/50 shadow-[0_0_25px_rgba(147,51,234,0.3)] p-6 mb-8 hover:shadow-[0_0_35px_rgba(147,51,234,0.5)] transition-all duration-300">
            <div className="mb-4">
              <h3 className="text-purple-300 mb-1 text-xl font-semibold">XP Breakdown</h3>
              <p className="text-slate-400 text-sm">See where your XP came from</p>
            </div>
            <div className="space-y-3">
              {xpBreakdown.map((breakdown) => (
                <div
                  key={breakdown.levelId}
                  className="p-4 rounded-lg bg-slate-900/50 border border-slate-700/50 hover:border-purple-400/50 transition-all duration-300"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-purple-500/20 border border-purple-400/30 flex items-center justify-center">
                        <span className="text-purple-300 font-bold text-sm">L{breakdown.levelId}</span>
                      </div>
                      <div>
                        <h4 className="text-white font-semibold">{breakdown.levelName}</h4>
                        <p className="text-slate-400 text-xs">{breakdown.worldName}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-purple-300 font-bold text-lg">+{breakdown.totalXP} XP</p>
                      <p className="text-slate-400 text-xs">
                        {breakdown.completionCount} {breakdown.completionCount === 1 ? 'completion' : 'completions'}
                      </p>
                    </div>
                  </div>
                  {breakdown.attempts.length > 1 && (
                    <div className="mt-2 pt-2 border-t border-slate-700/50">
                      <details className="cursor-pointer">
                        <summary className="text-slate-400 text-xs hover:text-slate-300">
                          View {breakdown.attempts.length} attempts
                        </summary>
                        <div className="mt-2 space-y-1">
                          {breakdown.attempts.map((attempt, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs text-slate-400 pl-4">
                              <span>
                                Attempt {idx + 1}: {attempt.stars}⭐
                              </span>
                              <span className="text-purple-300">+{attempt.xpEarned} XP</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* World Progress */}
        <Card className="bg-slate-800/40 backdrop-blur-sm border-2 border-blue-500/50 shadow-[0_0_25px_rgba(59,130,246,0.3)] p-6 mb-8 hover:shadow-[0_0_35px_rgba(59,130,246,0.5)] transition-all duration-300">
          <div className="mb-2">
            <h3 className="text-blue-300 mb-1 text-xl font-semibold">World Progress</h3>
            <p className="text-slate-400 text-sm">Track your progress across learning worlds</p>
          </div>
          {isLoading ? (
            <div className="text-center py-8 text-slate-400">
              <div className="animate-pulse">Loading progress...</div>
            </div>
          ) : worldProgress.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <p className="mb-2">No progress yet.</p>
              <p className="text-sm">Start playing to see your world progress!</p>
            </div>
          ) : (
          <div className="space-y-4">
              {worldProgress.map((world) => {
                const isNotStarted = world.completed === 0;
                const starsEarned = world.starsEarned || 0;
                return (
              <div 
                key={world.world} 
                className={`p-4 rounded-lg border transition-all duration-300 ${
                  isNotStarted 
                    ? 'bg-slate-900/30 border-slate-700/30 opacity-60 hover:opacity-80' 
                    : 'bg-slate-900/50 border-slate-700/50 hover:border-blue-400/50'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className={`font-semibold text-lg ${isNotStarted ? 'text-slate-400' : 'text-white'}`}>
                      {world.world}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        {[1, 2, 3].map((star) => (
                          <Star
                            key={star}
                            className={`w-5 h-5 transition-all duration-300 ${
                              star <= starsEarned
                                ? 'text-yellow-400 fill-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]'
                                : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                      {starsEarned > 0 && (
                        <span className="text-xs text-slate-400 ml-1">(Stars earned)</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`font-bold text-lg ${isNotStarted ? 'text-slate-500' : 'text-cyan-300'}`}>
                      {world.percentage}%
                    </span>
                    {isNotStarted && (
                      <p className="text-xs text-slate-500 mt-0.5">Not started yet</p>
                    )}
                  </div>
                </div>
                <Progress 
                  value={world.percentage} 
                  className={`h-3 bg-slate-700/50 transition-all duration-500 ${
                    isNotStarted 
                      ? 'opacity-40 [&>div]:bg-gradient-to-r [&>div]:from-slate-600 [&>div]:to-slate-700' 
                      : '[&>div]:bg-gradient-to-r [&>div]:from-cyan-500 [&>div]:via-blue-500 [&>div]:to-purple-500 [&>div]:shadow-[0_0_15px_rgba(34,211,238,0.6)]'
                  }`}
                />
              </div>
            )})}
          </div>
          )}
        </Card>
      </div>
    </div>
  );
}
