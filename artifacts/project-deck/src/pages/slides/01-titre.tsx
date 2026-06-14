export default function SlideTitre() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text flex flex-col">
      <div className="h-[35vh] bg-primary text-white px-[8vw] py-[6vh] box-border flex flex-col justify-between relative">
        <div className="flex justify-between items-center">
          <div className="text-[1.5vw] font-medium tracking-[0.12em] uppercase opacity-80">
            Conseiller en Immigration
          </div>
          <div className="text-[1.5vw] font-medium tracking-[0.08em] opacity-80">
            immigrationavecprince.com
          </div>
        </div>

        <h1 className="font-display text-[4.6vw] font-semibold m-0 tracking-[-0.02em] leading-[1.1]">
          Prince — Conseiller en Immigration
        </h1>

        <div className="absolute bottom-[-4vw] right-[8vw] w-[8vw] h-[8vw] rounded-full border-[0.2vw] border-primary bg-bg z-10 flex items-center justify-center">
          <div className="w-[6.5vw] h-[6.5vw] rounded-full border-[0.1vw] border-primary opacity-50" />
        </div>
      </div>

      <div className="h-[65vh] px-[8vw] py-[8vh] box-border flex flex-col">
        <p className="text-[2.3vw] font-normal text-accent m-0 max-w-[62vw] leading-[1.45]">
          Plateforme de réservation et de paiement pour consultations en
          immigration. Un parcours clair, du premier appel jusqu&apos;au
          paiement.
        </p>

        <div className="mt-auto grid grid-cols-2 gap-[4vh_8vw] font-mono max-w-[58vw] border-t border-[#E0E0E0] pt-[4vh]">
          <div className="flex flex-col gap-[1vh]">
            <span className="text-muted text-[1.5vw] uppercase">Clientèle</span>
            <span className="text-[1.8vw] font-medium">Sénégal → Canada</span>
          </div>
          <div className="flex flex-col gap-[1vh]">
            <span className="text-muted text-[1.5vw] uppercase">Langues</span>
            <span className="text-[1.8vw] font-medium">Français / Anglais</span>
          </div>
          <div className="flex flex-col gap-[1vh]">
            <span className="text-muted text-[1.5vw] uppercase">Paiement</span>
            <span className="text-[1.8vw] font-medium">Carte &amp; Wave</span>
          </div>
          <div className="flex flex-col gap-[1vh]">
            <span className="text-muted text-[1.5vw] uppercase">Statut</span>
            <span className="text-[1.8vw] font-medium text-primary">En ligne</span>
          </div>
        </div>
      </div>
    </div>
  );
}
