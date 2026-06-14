export default function SlideBilingue() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text flex flex-col">
      <div className="h-[15vh] bg-primary text-white px-[8vw] box-border flex justify-between items-center">
        <h2 className="font-display text-[2.7vw] font-semibold m-0 tracking-[-0.01em]">
          Une expérience bilingue
        </h2>
        <div className="font-mono text-[1.5vw] opacity-80">05 / 09</div>
      </div>

      <div className="flex-1 px-[8vw] py-[6vh] box-border flex items-center gap-[6vw]">
        <div className="flex flex-col items-start shrink-0">
          <div className="font-display text-[6vw] font-bold text-primary leading-none">
            FR ↔ EN
          </div>
          <div className="text-[1.8vw] text-muted mt-[2vh] max-w-[26vw]">
            Un clic pour changer de langue.
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-[4vh]">
          <div className="flex flex-col gap-[0.6vh]">
            <h3 className="text-[2.1vw] font-semibold text-primary m-0">Bascule instantanée</h3>
            <p className="text-[2vw] text-accent leading-[1.4] m-0">
              Tout le site passe du français à l&apos;anglais d&apos;un simple clic.
            </p>
          </div>
          <div className="flex flex-col gap-[0.6vh]">
            <h3 className="text-[2.1vw] font-semibold text-primary m-0">Contenu traduit</h3>
            <p className="text-[2vw] text-accent leading-[1.4] m-0">
              Services, descriptions, témoignages et FAQ entièrement traduits.
            </p>
          </div>
          <div className="flex flex-col gap-[0.6vh]">
            <h3 className="text-[2.1vw] font-semibold text-primary m-0">Portée internationale</h3>
            <p className="text-[2vw] text-accent leading-[1.4] m-0">
              Une expérience adaptée à une clientèle internationale.
            </p>
          </div>
        </div>
      </div>

      <div className="h-[8vh] px-[8vw] flex justify-between items-center border-t border-[#E0E0E0] font-mono text-[1.5vw] text-muted uppercase">
        <span>Prince — Conseiller en Immigration</span>
        <span>06</span>
      </div>
    </div>
  );
}
