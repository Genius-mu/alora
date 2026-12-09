import ThemeToggle from "./ThemeToggle";

const links = [
  ["Residences", "#residences"],
  ["Floor plans", "#floor-plans"],
  ["Location", "#location"],
  ["Payment plan", "#payment-plan"],
];

export default function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-10">
        <a href="#top" className="flex items-baseline gap-3">
          <span className="font-display text-2xl tracking-wide text-ink">Alora</span>
          <span className="hidden text-[0.65rem] uppercase tracking-[0.25em] text-stone sm:inline">
            Concept project
          </span>
        </a>
        <nav className="hidden items-center gap-8 rounded-full border border-ink/10 bg-sand/70 px-6 py-2.5 text-sm backdrop-blur-md lg:flex">
          {links.map(([label, href]) => (
            <a key={href} href={href} className="text-ink/70 transition hover:text-ink">
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <a
          href="#register"
          className="rounded-full bg-ink px-5 py-2.5 text-sm text-sand transition hover:bg-gold"
        >
          Register interest
          </a>
        </div>
      </div>
    </header>
  );
}
