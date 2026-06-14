export default function SlideCloture() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-primary font-body text-white flex flex-col">
      <div className="flex-1 px-[8vw] py-[10vh] box-border flex flex-col justify-center items-center text-center">
        <div className="w-[8vw] h-[8vw] rounded-full border-[0.15vw] border-white/20 flex items-center justify-center mb-[6vh]">
          <div className="w-[5vw] h-[5vw] rounded-full bg-white" />
        </div>

        <h2 className="font-display text-[4vw] font-semibold m-0 mb-[3vh] tracking-[-0.02em]">
          En ligne et opérationnel
        </h2>

        <p className="text-[2.2vw] text-white/70 max-w-[48vw] m-0 mb-[6vh] leading-[1.5]">
          Réservation, paiement et confirmation — de bout en bout.
        </p>

        <div className="px-[4vw] py-[2vh] border-[0.15vw] border-white/30 rounded-[0.5vw] font-mono text-[2vw] [overflow-wrap:anywhere]">
          www.immigrationavecprince.com
        </div>
      </div>

      <div className="h-[8vh] px-[8vw] flex justify-between items-center border-t border-white/10 font-mono text-[1.5vw] text-white/50 uppercase">
        <span>Prince — Conseiller en Immigration</span>
        <span>09</span>
      </div>
    </div>
  );
}
