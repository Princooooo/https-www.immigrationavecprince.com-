export default function SlideConfirmations() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text flex flex-col">
      <div className="h-[15vh] bg-primary text-white px-[8vw] box-border flex justify-between items-center">
        <h2 className="font-display text-[2.7vw] font-semibold m-0 tracking-[-0.01em]">
          Les confirmations automatiques
        </h2>
        <div className="font-mono text-[1.5vw] opacity-80">06 / 09</div>
      </div>

      <div className="flex-1 px-[8vw] py-[6vh] box-border flex items-center gap-[3vw]">
        <div className="flex-1 bg-[#F5F7FA] p-[4vh] rounded-[0.5vw] border-l-[0.4vw] border-primary box-border self-stretch flex flex-col">
          <div className="font-mono text-muted text-[1.6vw] mb-[2vh]">01</div>
          <h3 className="text-[2.1vw] font-semibold text-primary m-0 mb-[1.5vh]">Courriel au client</h3>
          <p className="text-[2vw] text-accent leading-[1.5] m-0">
            Confirmation automatique envoyée au client après paiement.
          </p>
        </div>
        <div className="flex-1 bg-[#F5F7FA] p-[4vh] rounded-[0.5vw] border-l-[0.4vw] border-accent box-border self-stretch flex flex-col">
          <div className="font-mono text-muted text-[1.6vw] mb-[2vh]">02</div>
          <h3 className="text-[2.1vw] font-semibold text-primary m-0 mb-[1.5vh]">Reçu PDF</h3>
          <p className="text-[2vw] text-accent leading-[1.5] m-0">
            Un reçu en PDF généré pour chaque réservation.
          </p>
        </div>
        <div className="flex-1 bg-[#F5F7FA] p-[4vh] rounded-[0.5vw] border-l-[0.4vw] border-primary box-border self-stretch flex flex-col">
          <div className="font-mono text-muted text-[1.6vw] mb-[2vh]">03</div>
          <h3 className="text-[2.1vw] font-semibold text-primary m-0 mb-[1.5vh]">Alerte administrateur</h3>
          <p className="text-[2vw] text-accent leading-[1.5] m-0">
            Notification envoyée à l&apos;administrateur pour chaque réservation.
          </p>
        </div>
      </div>

      <div className="h-[8vh] px-[8vw] flex justify-between items-center border-t border-[#E0E0E0] font-mono text-[1.5vw] text-muted uppercase">
        <span>Prince — Conseiller en Immigration</span>
        <span>07</span>
      </div>
    </div>
  );
}
