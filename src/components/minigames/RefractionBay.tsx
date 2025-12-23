import React, { useState } from 'react';
import { Vec2 } from '../../game/geometry/vec2';
import { Source, Boundary, Target } from '../../game/engine/scene';

/**
 * Refraction Bay minigame
 * Uses Snell's law with TIR handling
 */
export function RefractionBay() {
  const [n1, setN1] = useState(1.0003); // Air
  const [n2, setN2] = useState(1.5);    // Glass
  
  return (
    <div className="p-4">
      <h2>Refraction Bay</h2>
      <div>
        <label>Medium 1 (n1):</label>
        <select value={n1} onChange={(e) => setN1(parseFloat(e.target.value))}>
          <option value={1.0003}>Air (1.0003)</option>
          <option value={1.333}>Water (1.333)</option>
          <option value={1.5}>Glass (1.5)</option>
        </select>
        <label>Medium 2 (n2):</label>
        <select value={n2} onChange={(e) => setN2(parseFloat(e.target.value))}>
          <option value={1.0003}>Air (1.0003)</option>
          <option value={1.333}>Water (1.333)</option>
          <option value={1.5}>Glass (1.5)</option>
        </select>
      </div>
    </div>
  );
}
