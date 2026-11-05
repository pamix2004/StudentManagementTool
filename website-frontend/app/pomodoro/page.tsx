import { Suspense } from "react";
import PomodoroTimer from "@/components/features/PomodoroTimer";
import { getPomodoro } from "@/lib/api/pomodoro";

async function Pomodoro() {
  const result = await getPomodoro();

  if (!result.ok) {
    return <p className="text-red-700">{result.message}</p>;
  }

  return <PomodoroTimer initialPomodoro={result.pomodoro} />;
}

export default function PomodoroPage() {
  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">Pomodoro</h1>
      <Suspense fallback={<p className="text-stone-600">Loading...</p>}>
        <Pomodoro />
      </Suspense>
    </div>
  );
}
