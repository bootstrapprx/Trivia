import { useEffect, useState } from "react";

export function FocusTimer() {
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(
      () => setSeconds(value => (value > 0 ? value - 1 : 25 * 60)),
      1000
    );
    return () => window.clearInterval(id);
  }, [running]);
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return (
    <div className="pomodoro-card">
      <div>
        <span className="new-kicker">POMODORO · FOCO</span>
        <strong>
          {mins}:{secs}
        </strong>
        <small>Uma sessão sem distrações.</small>
      </div>
      <button onClick={() => setRunning(!running)}>
        {running ? "Pausar" : "Começar"}
      </button>
      <button
        className="pomodoro-reset"
        onClick={() => {
          setRunning(false);
          setSeconds(25 * 60);
        }}
      >
        ↺
      </button>
    </div>
  );
}
