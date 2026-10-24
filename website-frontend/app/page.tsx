import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center px-4">
      <div className="mx-auto max-w-2xl py-24 text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-stone-800 sm:text-5xl">
          Tutaj bedzie jakas zawartosc kiedys
        </h1>
        <p className="mt-4 text-lg text-stone-600">
          Lorem ipsum dolor sit, amet consectetur adipisicing elit. Autem eum perferendis quis consequatur minima laborum cumque nam aut dicta doloribus quod hic, nulla veritatis voluptatum corporis, ea cupiditate omnis sapiente.
        </p>
        <div className="mt-8 flex justify-center">
          <Link
            href="/tasks"
            className="rounded-md bg-accent px-5 py-2.5 font-medium text-white transition-colors duration-200 hover:bg-accent-hover"
          >
            Get started
          </Link>
        </div>
      </div>
    </main>
  );
}
