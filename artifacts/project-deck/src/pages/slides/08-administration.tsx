export default function SlideAdministration() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text flex flex-col">
      <div className="h-[15vh] bg-primary text-white px-[8vw] box-border flex justify-between items-center">
        <h2 className="font-display text-[2.7vw] font-semibold m-0 tracking-[-0.01em]">
          L&apos;espace administrateur
        </h2>
        <div className="font-mono text-[1.5vw] opacity-80">07 / 09</div>
      </div>

      <div className="flex-1 px-[8vw] py-[6vh] box-border flex flex-col justify-center gap-[5vh] max-w-[78vw]">
        <div className="flex items-start gap-[2.5vw]">
          <span className="text-primary text-[2.6vw] leading-none">→</span>
          <p className="text-[2.2vw] text-text leading-[1.4] m-0">
            Tableau de bord protégé par mot de passe.
          </p>
        </div>
        <div className="flex items-start gap-[2.5vw]">
          <span className="text-primary text-[2.6vw] leading-none">→</span>
          <p className="text-[2.2vw] text-text leading-[1.4] m-0">
            Voir, gérer et suivre tous les rendez-vous.
          </p>
        </div>
        <div className="flex items-start gap-[2.5vw]">
          <span className="text-primary text-[2.6vw] leading-none">→</span>
          <p className="text-[2.2vw] text-text leading-[1.4] m-0">
            Marquer un paiement Wave comme «&nbsp;payé&nbsp;» en un clic.
          </p>
        </div>
      </div>

      <div className="h-[8vh] px-[8vw] flex justify-between items-center border-t border-[#E0E0E0] font-mono text-[1.5vw] text-muted uppercase">
        <span>Prince — Conseiller en Immigration</span>
        <span>08</span>
      </div>
    </div>
  );
}
