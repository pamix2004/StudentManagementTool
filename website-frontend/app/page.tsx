import Link from "next/link";

type Feature = {
  title: string;
  href: string;
  description: string;
};

const features: Feature[] = [
  {
    title: "Kanban",
    href: "/kanban-module",
    description:
      "Boards with your own columns. Give cards a priority and set WIP limits so you don't start too much at once.",
  },
  {
    title: "Pomodoro",
    href: "/pomodoro",
    description:
      "A 25-minute timer by default. Start it in the browser or on your phone, it stays in sync on both.",
  },
  {
    title: "Notes",
    href: "/notes",
    description: "Notes for subjects and tasks. Add tags to find related notes later.",
  },
  {
    title: "Flashcards",
    href: "/flashcards",
    description:
      "Make decks of flashcards and go through them. Your correct and wrong answers are saved.",
  },
  {
    title: "Calendar",
    href: "/calendar",
    description: "Exams, tests and deadlines in one place, so nothing catches you off guard.",
  },
  {
    title: "Statistics",
    href: "/statistics",
    description: "See how your boards, decks and calendar look over time, all on one page.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16">
      <section className="max-w-2xl">
        <h1 className="text-3xl font-semibold text-stone-800">Praca Inż</h1>
        <p className="mt-3 text-stone-600">
          A tool for students to plan their work and keep track of their studies. It works in the
          browser and on Android.
        </p>
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-semibold text-stone-800">Features</h2>
        <div className="mt-6 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(function (feature: Feature) {
            return (
              <div key={feature.href}>
                <h3 className="font-semibold text-stone-800">
                  <Link
                    href={feature.href}
                    className="transition-colors duration-200 hover:text-accent"
                  >
                    {feature.title}
                  </Link>
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
