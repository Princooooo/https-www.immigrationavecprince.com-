export default function SlidePaiements() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text flex flex-col">
      <div className="h-[15vh] bg-primary text-white px-[8vw] box-border flex justify-between items-center">
        <h2 className="font-display text-[2.7vw] font-semibold m-0 tracking-[-0.01em]">
          Les paiements
        </h2>
        <div className="font-mono text-[1.5vw] opacity-80">04 / 09</div>
      </div>

      <div className="flex-1 px-[8vw] py-[6vh] box-border flex flex-col justify-center gap-[5vh]">
        <div className="flex gap-[4vw]">
          <div className="flex-1 bg-[#F5F7FA] p-[4vh] rounded-[0.5vw] border-l-[0.4vw] border-primary box-border">
            <div className="font-mono text-muted text-[1.6vw] mb-[1.5vh]">Carte bancaire</div>
            <h3 className="text-[2.5vw] font-semibold text-primary m-0 mb-[1.5vh]">Stripe Checkout</h3>
            <p className="text-[2vw] text-accent leading-[1.5] m-0">
              Paiement sécurisé en ligne, débité en dollars canadiens.
            </p>
          </div>
          <div className="flex-1 bg-[#F5F7FA] p-[4vh] rounded-[0.5vw] border-l-[0.4vw] border-accent box-border">
            <div className="font-mono text-muted text-[1.6vw] mb-[1.5vh]">Mobile money</div>
            <h3 className="text-[2.5vw] font-semibold text-primary m-0 mb-[1.5vh]">Wave</h3>
            <p className="text-[2vw] text-accent leading-[1.5] m-0">
              Paiement en FCFA, confirmé manuellement par l&apos;administrateur.
            </p>
          </div>
        </div>

        <p className="text-[1.8vw] text-muted m-0 border-t border-[#E0E0E0] pt-[3vh]">
          Les prix sont fixés et affichés en FCFA.
        </p>
      </div>

      <div className="h-[8vh] px-[8vw] flex justify-between items-center border-t border-[#E0E0E0] font-mono text-[1.5vw] text-muted uppercase">
        <span>Prince — Conseiller en Immigration</span>
        <span>05</span>
      </div>
    </div>
  );
}
