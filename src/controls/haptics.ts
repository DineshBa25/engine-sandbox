/** The motor is shared by all fingertips. Never queue patterns or make input
 * depend on vibration hardware, browser policy or a successful pulse. */
export function touchMotor() {
  let last = -Infinity;
  function pulse(ms:number) {
    try {
      if (document.hidden || !window.isSecureContext) return false;
      const now = performance.now();
      if (now - last < 100) return true;
      const sent = navigator.vibrate(ms);
      if (sent) last = now;
      return sent;
    } catch { return false; }
  }
  return {
    available() {
      try { return window.isSecureContext && typeof navigator.vibrate === "function"; }
      catch { return false; }
    },
    preview:()=>pulse(20),
    start() {
      // Arm each cue again only after a deliberate move away. Use both axes
      // together on a yoke, so straight pitch never buzzes for centered roll.
      let away = false, atStop = false;
      return (x:number, y=0) => {
        const amount = Math.max(Math.abs(x),Math.abs(y));
        if (amount >= .25) away = true;
        if (amount < .86) atStop = false;
        if (amount >= .995 && !atStop) {
          atStop = true;
          pulse(20);
        } else if (amount <= .035 && away) {
          away = false;
          pulse(12);
        }
      };
    },
  };
}

export const haptics = touchMotor();
