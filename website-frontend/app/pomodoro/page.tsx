import PomodoroTimer from "@/components/features/PomodoroTimer";

export default function PomodoroPage() {
  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">Pomodoro</h1>
      <PomodoroTimer />
    </div>
  );
}
