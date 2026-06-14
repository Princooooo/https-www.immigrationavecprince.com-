export default function SlideParcours() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text flex flex-col">
      <div className="h-[15vh] bg-primary text-white px-[8vw] box-border flex justify-between items-center">
        <h2 className="font-display text-[2.7vw] font-semibold m-0 tracking-[-0.01em]">
          Le parcours de réservation
        </h2>
        <div className="font-mono text-[1.5vw] opacity-80">03 / 09</div>
      </div>

      <div className="flex-1 px-[8vw] py-[6vh] box-border flex flex-col justify-center gap-[3vh]">
        <div className="flex items-start gap-[3vw]">
          <div className="font-display text-[4vw] font-bold text-primary leading-none w-[7vw] shrink-0">01</div>
          <div className="flex flex-col gap-[0.6vh]">
            <h3 className="text-[2.2vw] font-semibold text-primary m-0">Choisir un service</h3>
            <p className="text-[2vw] text-accent leading-[1.4] m-0">
              Parcourir le catalogue et sélectionner la consultation adaptée.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-[3vw]">
          <div className="font-display text-[4vw] font-bold text-primary leading-none w-[7vw] shrink-0">02</div>
          <div className="flex flex-col gap-[0.6vh]">
            <h3 className="text-[2.2vw] font-semibold text-primary m-0">Renseigner ses coordonnées</h3>
            <p className="text-[2vw] text-accent leading-[1.4] m-0">
              Pour l&apos;appel d&apos;orientation, choisir aussi une date et un créneau horaire.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-[3vw]">
          <div className="font-display text-[4vw] font-bold text-primary leading-none w-[7vw] shrink-0">03</div>
          <div className="flex flex-col gap-[0.6vh]">
            <h3 className="text-[2.2vw] font-semibold text-primary m-0">Payer</h3>
            <p className="text-[2vw] text-accent leading-[1.4] m-0">
              Régler en ligne par carte, ou réserver pour payer par Wave.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-[3vw]">
          <div className="font-display text-[4vw] font-bold text-primary leading-none w-[7vw] shrink-0">04</div>
          <div className="flex flex-col gap-[0.6vh]">
            <h3 className="text-[2.2vw] font-semibold text-primary m-0">Recevoir la confirmation</h3>
            <p className="text-[2vw] text-accent leading-[1.4] m-0">
              Une confirmation par courriel, accompagnée d&apos;un reçu.
            </p>
          </div>
        </div>
      </div>

      <div className="h-[8vh] px-[8vw] flex justify-between items-center border-t border-[#E0E0E0] font-mono text-[1.5vw] text-muted uppercase">
        <span>Prince — Conseiller en Immigration</span>
        <span>04</span>
      </div>
    </div>
  );
}
