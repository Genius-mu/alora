import ThemeToggle from "./ThemeToggle";

const links = [
  ["Residences", "#residences"],
  ["Floor plans", "#floor-plans"],
  ["Location", "#location"],
  ["Payment plan", "#payment-plan"],
];

/**
 * Glass header attached to the top edge: 90% of the viewport wide, rounded only at the
 * bottom so it reads as hanging from the top. Frosted so the 3D scene shows through.
 */
export default function Nav() {
  return (
    <header className="fixed left-1/2 top-0 z-50 w-[90%] -translate-x-1/2">
      <div className="flex items-center justify-between gap-4 rounded-b-2xl border border-t-0 border-ink/10 bg-sand/45 px-4 py-3 shadow-[0_10px_40px_-18px_rgba(0,0,0,0.35)] backdrop-blur-xl backdrop-saturate-150 md:px-7">
        <a href="#top" className="flex items-baseline gap-3">
          <span className="font-display text-2xl tracking-wide text-ink">Alora</span>
          <span className="hidden text-[0.65rem] uppercase tracking-[0.25em] text-stone sm:inline">
            Concept project
          </span>
        </a>
        <nav className="hidden items-center gap-8 text-sm lg:flex">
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
