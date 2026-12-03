export default function Footer() {
  return (
    <footer className="relative z-10 border-t border-sand/10 bg-ink px-5 pb-10 pt-16 text-sand/60 md:px-10">
      <div className="mx-auto max-w-7xl">
        <p className="font-display text-[22vw] leading-none text-sand/90 md:text-[14vw]">Alora</p>
        <div className="mt-10 flex flex-col justify-between gap-6 text-xs md:flex-row">
          <p className="max-w-xl leading-relaxed">
            Concept project, a design study by muphastudio. Alora Tower and Dune Meridian
            Developments are fictional. All prices, figures and plans are illustrative only and do
            not represent a real offer.
          </p>
          <p>
            Design & development by <span className="text-sand">muphastudio</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
