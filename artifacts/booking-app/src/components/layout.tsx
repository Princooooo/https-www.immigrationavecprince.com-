import { Link } from "wouter";
import { ReactNode } from "react";
import { SiTiktok } from "react-icons/si";
import { MapPin, Mail } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  return (
    <div className="flex items-center gap-1 border border-border rounded-md overflow-hidden text-xs font-semibold">
      <button
        onClick={() => setLanguage("en")}
        className={`px-2.5 py-1.5 transition-colors ${language === "en" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground"}`}
        aria-label="English"
      >
        EN
      </button>
      <button
        onClick={() => setLanguage("fr")}
        className={`px-2.5 py-1.5 transition-colors ${language === "fr" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground"}`}
        aria-label="Français"
      >
        FR
      </button>
    </div>
  );
}

function MarqueeGroup({ text }: { text: string }) {
  return (
    <div className="flex shrink-0 items-center">
      {[0, 1, 2].map((i) => (
        <span key={i} className="flex items-center text-sm font-medium tracking-wide text-muted-foreground">
          <span className="px-6 whitespace-nowrap">{text}</span>
          <span className="text-primary">✦</span>
        </span>
      ))}
    </div>
  );
}

function WelcomeMarquee({ text }: { text: string }) {
  return (
    <div className="group hidden sm:flex flex-1 min-w-0 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <span className="sr-only">{text}</span>
      <div aria-hidden="true" className="flex w-max animate-marquee group-hover:[animation-play-state:paused]">
        <MarqueeGroup text={text} />
        <MarqueeGroup text={text} />
      </div>
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { t } = useLanguage();

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 md:px-6 h-24 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <img src="/logo.jpeg" alt="Prince Conseiller en Immigration" className="h-20 w-auto object-contain" />
          </Link>
          <WelcomeMarquee text={t.nav.marquee} />
          <div className="flex items-center gap-3 shrink-0">
            <nav className="hidden md:flex gap-6 items-center font-medium mr-1">
              <Link href="/" className="hover:text-primary transition-colors">{t.nav.home}</Link>
              <Link href="/services" className="hover:text-primary transition-colors">{t.nav.services}</Link>
            </nav>
            <LanguageToggle />
            <Link href="/book" className="bg-primary text-primary-foreground px-6 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors hidden md:inline-flex">
              {t.nav.bookNow}
            </Link>
            <Link href="/book" className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors md:hidden text-sm">
              {t.nav.book}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full">{children}</main>

      <footer className="bg-secondary text-secondary-foreground py-12 md:py-16">
        <div className="container mx-auto px-4 md:px-6 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <img src="/logo.jpeg" alt="Prince Conseiller en Immigration" className="h-20 w-auto object-contain mb-4 brightness-0 invert" />
            <p className="text-secondary-foreground/80 max-w-sm mb-6">
              {t.footer.tagline}
            </p>
            <a href="https://www.tiktok.com/@princ_oooooooooo" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors font-medium">
              <SiTiktok size={20} />
              <span>{t.footer.followTikTok}</span>
            </a>
          </div>
          <div>
            <h3 className="font-serif text-xl mb-4 text-white">{t.footer.quickLinks}</h3>
            <ul className="space-y-3">
              <li><Link href="/" className="text-secondary-foreground/80 hover:text-primary transition-colors">{t.nav.home}</Link></li>
              <li><Link href="/services" className="text-secondary-foreground/80 hover:text-primary transition-colors">{t.footer.ourServices}</Link></li>
              <li><Link href="/book" className="text-secondary-foreground/80 hover:text-primary transition-colors">{t.footer.bookConsultation}</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-serif text-xl mb-4 text-white">{t.footer.contact}</h3>
            <ul className="space-y-3 text-secondary-foreground/80">
              <li className="flex items-center gap-3"><Mail size={18} className="text-primary" /> immigrationavecprince@yahoo.com</li>
              <li className="flex items-center gap-3"><MapPin size={18} className="text-primary" /> Montreal, QC, Canada</li>
            </ul>
          </div>
        </div>
        <div className="container mx-auto px-4 md:px-6 mt-12 pt-8 border-t border-secondary-foreground/10 text-center text-secondary-foreground/60 text-sm">
          &copy; {new Date().getFullYear()} Prince Conseiller en Immigration. {t.footer.allRightsReserved}
        </div>
      </footer>
    </div>
  );
}
