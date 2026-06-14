export default function SlideServices() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text flex flex-col">
      <div className="h-[15vh] bg-primary text-white px-[8vw] box-border flex justify-between items-center">
        <h2 className="font-display text-[2.7vw] font-semibold m-0 tracking-[-0.01em]">
          Les services
        </h2>
        <div className="font-mono text-[1.5vw] opacity-80">02 / 09</div>
      </div>

      <div className="flex-1 px-[8vw] py-[5vh] box-border flex flex-col">
        <div className="font-mono text-muted text-[1.6vw] uppercase mb-[2vh]">
          7 services · prix en FCFA
        </div>

        <div className="flex flex-col border-t-[0.2vh] border-primary">
          <div className="flex justify-between items-center py-[1.5vh] border-b border-[#E0E0E0]">
            <span className="text-[2vw] font-medium">Appel d&apos;orientation</span>
            <span className="font-mono text-[2vw] text-primary">10 000 FCFA</span>
          </div>
          <div className="flex justify-between items-center py-[1.5vh] border-b border-[#E0E0E0]">
            <span className="text-[2vw] font-medium">CAQ seulement</span>
            <span className="font-mono text-[2vw] text-primary">50 000 FCFA</span>
          </div>
          <div className="flex justify-between items-center py-[1.5vh] border-b border-[#E0E0E0]">
            <span className="text-[2vw] font-medium">Admission seulement</span>
            <span className="font-mono text-[2vw] text-primary">50 000 FCFA</span>
          </div>
          <div className="flex justify-between items-center py-[1.5vh] border-b border-[#E0E0E0]">
            <span className="text-[2vw] font-medium">Permis d&apos;études seulement</span>
            <span className="font-mono text-[2vw] text-primary">100 000 FCFA</span>
          </div>
          <div className="flex justify-between items-center py-[1.5vh] border-b border-[#E0E0E0]">
            <span className="text-[2vw] font-medium">Accompagnement toute la procédure</span>
            <span className="font-mono text-[2vw] text-primary">150 000 FCFA</span>
          </div>
          <div className="flex justify-between items-center py-[1.5vh] border-b border-[#E0E0E0]">
            <span className="text-[2vw] font-medium">Visa Visiteur</span>
            <span className="font-mono text-[2vw] text-primary">150 000 FCFA</span>
          </div>
          <div className="flex justify-between items-center py-[1.5vh] border-b border-[#E0E0E0]">
            <span className="text-[2vw] font-medium">Permis de travail post-diplôme</span>
            <span className="font-mono text-[2vw] text-primary">175 000 FCFA</span>
          </div>
        </div>
      </div>

      <div className="h-[8vh] px-[8vw] flex justify-between items-center border-t border-[#E0E0E0] font-mono text-[1.5vw] text-muted uppercase">
        <span>Prince — Conseiller en Immigration</span>
        <span>03</span>
      </div>
    </div>
  );
}
