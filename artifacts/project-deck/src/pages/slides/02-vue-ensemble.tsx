export default function SlideVueEnsemble() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text flex flex-col">
      <div className="h-[15vh] bg-primary text-white px-[8vw] box-border flex justify-between items-center">
        <h2 className="font-display text-[2.7vw] font-semibold m-0 tracking-[-0.01em]">
          Vue d&apos;ensemble
        </h2>
        <div className="font-mono text-[1.5vw] opacity-80">01 / 09</div>
      </div>

      <div className="flex-1 px-[8vw] py-[7vh] box-border grid grid-cols-2 gap-[6vh_7vw] content-center">
        <div className="flex flex-col gap-[1.6vh]">
          <div className="font-mono text-muted text-[1.5vw] uppercase">
            01 — Réservation en ligne
          </div>
          <p className="text-[2vw] leading-[1.5] text-accent m-0">
            Un site web pour réserver une consultation en immigration, simplement.
          </p>
        </div>
        <div className="flex flex-col gap-[1.6vh]">
          <div className="font-mono text-muted text-[1.5vw] uppercase">
            02 — Clientèle ciblée
          </div>
          <p className="text-[2vw] leading-[1.5] text-accent m-0">
            Pensé pour une clientèle sénégalaise visant le Canada.
          </p>
        </div>
        <div className="flex flex-col gap-[1.6vh]">
          <div className="font-mono text-muted text-[1.5vw] uppercase">
            03 — Paiement intégré
          </div>
          <p className="text-[2vw] leading-[1.5] text-accent m-0">
            Réservation, paiement par carte ou Wave, et confirmation automatique.
          </p>
        </div>
        <div className="flex flex-col gap-[1.6vh]">
          <div className="font-mono text-muted text-[1.5vw] uppercase">
            04 — Accessible
          </div>
          <p className="text-[2vw] leading-[1.5] text-accent m-0">
            En ligne sur www.immigrationavecprince.com.
          </p>
        </div>
      </div>

      <div className="h-[8vh] px-[8vw] flex justify-between items-center border-t border-[#E0E0E0] font-mono text-[1.5vw] text-muted uppercase">
        <span>Prince — Conseiller en Immigration</span>
        <span>02</span>
      </div>
    </div>
  );
}
