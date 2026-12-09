/** CSS-pixel geometry, shared by every Singularity shader sample. */
export function placeSingularity(width: number, height: number, copyTop: number, mass: number, desktop = width >= 1024) {
  if (!desktop) {
    const top = 96 // 80px navigation plus breathing room
    const bottom = Math.max(top, copyTop - 24)
    // The bright Einstein arcs extend to roughly twice the event-horizon radius.
    const maxRadius = Math.max(1, Math.min((bottom - top) / 4, (width - 32) / 4))
    return {
      x: width * 0.5,
      y: (top + bottom) / 2,
      radius: Math.min(maxRadius, Math.min(width * 0.16, 68) * mass),
    }
  }
  return {
    x: width * 0.7,
    y: height * 0.51,
    radius: Math.min(126, Math.max(68, Math.min(height * 0.16, width * 0.095))) * mass,
  }
}
