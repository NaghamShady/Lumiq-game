# 🧪 How to Test All Polish Features

## Quick Start
1. Open browser to `http://localhost:5173`
2. Log in (or continue as guest)
3. Navigate to **Prism Garden (Level 9)** - "Rainbow Split"

---

## 🎯 Test Scenario 1: Miss the Target

### Steps:
1. Place a prism in the beam path (anywhere)
2. Click "Launch Beam" (or "Simulate")
3. Click "Compare"

### What You Should See:
✅ **Message at top**: 
```
❌ Closest: Violet (436nm). Remember: shorter wavelengths (violet/blue) bend MORE.
```
(Or similar message showing which color came closest)

✅ **Color indicators** (6 dots next to bat):
- Some dots will be **bright** (near the bat)
- Some dots will be **dim** (far from bat)
- Hover over them: Tooltip shows "R Far" or "G Near"

✅ **Wavelength Info Panel** (bottom-left):
```
📊 Wavelength vs Refraction
Material: Flint
Refractive Index Order:
🟣 Violet (n ≈ 1.65) → bends MOST
...
💡 Shorter wavelength = higher n = more bending!
```

---

## 🎯 Test Scenario 2: Almost Hit the Target

### Steps:
1. Rotate the prism to get a color close to the bat (within 50px)
2. Click "Launch Beam" → "Compare"

### What You Should See:
✅ **Message at top**: 
```
⚠️ Almost! Green (546nm) was 23px away. Try rotating the prism slightly.
```

✅ **Color indicator for Green**:
- **Brighter** than other dots (60% opacity)
- Still no pulse animation (not hit yet)

---

## 🎯 Test Scenario 3: Hit the Target! 🎉

### Steps:
1. Rotate the prism to aim **Green light** at the bat
2. Click "Launch Beam" → "Compare"

### What You Should See:
✅ **Success message**:
```
✅ Green light hit the Crystal Bat! +100 Points
```

✅ **Crystal Bat glows GREEN**:
- Bat sprite has green drop-shadow
- Matches the color that hit it

✅ **Color indicator for Green**:
- **100% opacity**
- **White border** around the dot
- **Pulsing animation** (scale 1 → 1.2 → 1)
- **Glow effect**

✅ **Highlight winning ray**:
- **Green beam is thicker and brighter**
- **Other beams are dimmed to 30% opacity**
- Clear visual separation

✅ **Particle burst** at bat position

---

## 🎯 Test Scenario 4: Use Hints

### Steps:
1. Click the "Hint" button (💡) in the top-left panel
2. Click again for hint #2
3. Click again for hint #3

### What You Should See:
✅ **Hint 1**:
```
💡 Hint: Violet and blue light bend the most in a prism. 
Try aiming those colors toward the Crystal Bat!
```

✅ **Hint 2**:
```
💡 Hint: Rotate the prism to change which direction the colors spread. 
The violet/blue rays bend more than red/orange.
```

✅ **Hint 3**:
```
💡 Hint: The target needs a specific color. 
Check the 'Learning Focus' panel to see which wavelengths bend more!
```

---

## 🎯 Test Scenario 5: Requirements Not Met

### Steps:
1. Hit the bat with the WRONG color (e.g., Red instead of Green)
2. Click "Launch Beam" → "Compare"

### What You Should See:
✅ **Orange warning banner** (top-center):
```
⚠️ Requirements Not Met
You need Green light to hit the target! Adjust the prism position or angle.
```

✅ **Requirements Checklist** shows:
```
❌ Target hit by Green light
   ⚠️ Currently hitting: Red (need Green)
✅ Dispersion occurred
✅ Prism placed
```

---

## 🎯 Test Scenario 6: Color Indicators Update in Real-Time

### Steps:
1. Place prism
2. Click "Simulate" (NOT "Compare" yet)
3. **While in Simulate mode**, rotate the prism using the Angle Control
4. Watch the color indicators

### What You Should See:
✅ **Dots update as you rotate**:
- Dots near the bat get **brighter**
- Dots far from bat get **dimmer**
- Updates happen **live** as you adjust the angle

---

## 🐛 Common Issues to Check

### Issue: "Beam Missed. Adjust Elements."
**Problem**: You might be on the wrong level.
**Solution**: Make sure you're on **Level 9 (Prism Garden - Rainbow Split)**.

### Issue: No color indicators appear
**Problem**: No prism placed, or beam hasn't run.
**Solution**: Place a prism, then click "Launch Beam".

### Issue: Wavelength panel doesn't show
**Problem**: Not in "Compare" step.
**Solution**: Click "Compare" after "Simulate".

### Issue: All dots are dim
**Problem**: Prism is pointed away from the bat.
**Solution**: Rotate the prism (use the Angle Control or drag the prism) to aim beams toward the bat.

---

## 📊 Expected Behavior Summary

| Feature | Where to Look | What to See |
|---------|---------------|-------------|
| **Closest Color Message** | Top-center (Compare step) | "❌ Closest: Green (546nm)..." |
| **Success Message** | Top-center (Compare step) | "✅ Green light hit the Crystal Bat!" |
| **Color Indicators** | Right of bat (all steps) | 6 colored dots with opacity/animation |
| **Winning Ray Highlight** | Canvas (Compare step, on hit) | Green ray thicker, others dimmed |
| **Bat Color Glow** | Crystal Bat (Compare step, on hit) | Bat glows in hit color |
| **Wavelength Panel** | Bottom-left (Compare step) | Table of n values |
| **Tiered Hints** | Alert popup (when hint clicked) | Different message each time |

---

## 🎓 Educational Test: Can a Student Learn?

### Challenge a friend to:
1. Play Level 9 without explaining anything
2. Ask them after 5 minutes: "Why does violet bend more than red?"

### Expected Answer:
> "Because violet has a higher refractive index (1.65 vs 1.58), and shorter wavelengths bend more in a prism!"

**If they can answer this**, the polish features are working as intended! 🎉

---

## 🚀 Pro Tips for Testing

1. **Hard refresh** (Cmd+Shift+R / Ctrl+Shift+R) if you see stale code
2. **Check console** for debug logs (should see "🌈 PRISM SIMULATION DEBUG")
3. **Try different angles** to see the full range of feedback messages
4. **Test with all 6 colors** - some levels might require different colors
5. **Use Incognito mode** if browser cache is stubborn

---

**Everything should work perfectly! Enjoy testing the educational polish features!** ✨🌈

