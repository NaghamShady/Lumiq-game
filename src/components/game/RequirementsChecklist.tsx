/**
 * Requirements Checklist Component
 * Shows completion criteria with ✓/✗ checkmarks for Lens Factory levels
 */

import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Card } from '../ui/card';

interface RequirementsChecklistProps {
  targetHit: boolean;
  refractionCount: number;
  lensesUsed?: number;
  prismsUsed?: number;
  minLenses?: number;
  minRefractions?: number; // For Prism Garden: require 2 refractions (enter + exit)
  spotRMSPx?: number;
  maxRMS?: number;
  levelCategory?: string;
}

export function RequirementsChecklist({
  targetHit,
  refractionCount,
  lensesUsed = 0,
  prismsUsed = 0,
  minLenses = 1,
  minRefractions = 1, // Default 1, but Prism Garden should use 2
  spotRMSPx,
  maxRMS = 22,
  levelCategory,
}: RequirementsChecklistProps) {
  // Show for Lens Factory or Prism Garden
  if (levelCategory !== 'lenses' && levelCategory !== 'dispersion') {
    return null;
  }
  
  // Check each requirement
  const requirements = [
    {
      label: 'Target intersected by refracted ray',
      met: targetHit,
      detail: targetHit ? '✓ Target reached' : '✗ Target not hit',
    },
    {
      label: `Refraction events ≥ ${minRefractions}`,
      met: refractionCount >= minRefractions,
      detail: refractionCount === 0 
        ? '✗ No refraction occurred — place prism so beam passes through it'
        : `Currently: ${refractionCount} refraction${refractionCount !== 1 ? 's' : ''}`,
      warning: refractionCount === 0,
    },
  ];
  
  // Add element count requirement based on category
  if (levelCategory === 'lenses') {
    requirements.push({
      label: `Lenses used ≥ ${minLenses}`,
      met: lensesUsed >= minLenses,
      detail: `Currently: ${lensesUsed} lens${lensesUsed !== 1 ? 'es' : ''}`,
      warning: false,
    });
  } else if (levelCategory === 'dispersion') {
    // Prism Garden: require at least 1 prism used
    requirements.push({
      label: 'Prism placed',
      met: prismsUsed >= 1,
      detail: `Currently: ${prismsUsed} prism${prismsUsed !== 1 ? 's' : ''}`,
      warning: false,
    });
  }
  
  // Add spot size requirement if provided
  if (spotRMSPx !== undefined) {
    requirements.push({
      label: `Spot size ≤ ${maxRMS}px (if focus challenge)`,
      met: spotRMSPx <= maxRMS,
      detail: `Current: ${spotRMSPx.toFixed(1)}px ${spotRMSPx <= maxRMS ? '✓' : '✗'}`,
      warning: false,
    });
  }
  
  const allMet = requirements.every(req => req.met);
  
  return (
    <Card className="bg-slate-800/50 backdrop-blur-sm border-2 border-purple-500/30 p-4 mt-4">
      <h4 className="text-sm font-semibold text-purple-300 mb-3">Requirements Checklist</h4>
      <div className="space-y-2">
        {requirements.map((req, idx) => (
          <div key={idx} className="flex items-start gap-2">
            <div className="flex-shrink-0 mt-0.5">
              {req.met ? (
                <CheckCircle2 className="w-4 h-4 text-green-400" />
              ) : (
                <XCircle className={`w-4 h-4 ${req.warning ? 'text-orange-400' : 'text-red-400'}`} />
              )}
            </div>
            <div className="flex-1">
              <div className={`text-xs ${req.met ? 'text-green-300' : req.warning ? 'text-orange-300' : 'text-red-300'}`}>
                {req.label}
              </div>
              <div className={`text-xs mt-0.5 ${req.warning ? 'text-orange-400' : 'text-slate-400'}`}>
                {req.detail}
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {allMet && (
        <div className="mt-3 pt-2 border-t border-green-500/30">
          <div className="text-green-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            All requirements met! ✓
          </div>
        </div>
      )}
    </Card>
  );
}

