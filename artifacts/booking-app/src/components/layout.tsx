import { Link } from "wouter";
import { ReactNode } from "react";
import { SiTiktok } from "react-icons/si";
import { MapPin, Mail } from "lucide-react";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 md:px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="font-serif text-2xl font-bold text-primary">StudyPath Canada</span>
          </Link>
          <nav className="hidden md:flex gap-8 items-center font-medium">
            <Link href="/" className="hover:text-primary transition-colors">Home</Link>
            <Link href="/services" className="hover:text-primary transition-colors">Services</Link>
            <Link href="/admin" className="hover:text-primary transition-colors">Admin</Link>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/book" className="bg-primary text-primary-foreground px-6 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors hidden md:inline-flex">
              Book Now
            </Link>
            <Link href="/book" className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors md:hidden text-sm">
              Book
            </Link>
          </div>
        </div>
      </header>
      
      <main className="flex-1 w-full">{children}</main>

      <footer className="bg-secondary text-secondary-foreground py-12 md:py-16">
        <div className="container mx-auto px-4 md:px-6 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <span className="font-serif text-2xl font-bold text-primary block mb-4">StudyPath Canada</span>
            <p className="text-secondary-foreground/80 max-w-sm mb-6">
              Your trusted partner for navigating study permits, CAQ, and college admissions in Canada. Expert advice with a personal touch.
            </p>
            <a href="https://www.tiktok.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors font-medium">
              <SiTiktok size={20} />
              <span>Follow us on TikTok</span>
            </a>
          </div>
          <div>
            <h3 className="font-serif text-xl mb-4 text-white">Quick Links</h3>
            <ul className="space-y-3">
              <li><Link href="/" className="text-secondary-foreground/80 hover:text-primary transition-colors">Home</Link></li>
              <li><Link href="/services" className="text-secondary-foreground/80 hover:text-primary transition-colors">Our Services</Link></li>
              <li><Link href="/book" className="text-secondary-foreground/80 hover:text-primary transition-colors">Book a Consultation</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-serif text-xl mb-4 text-white">Contact</h3>
            <ul className="space-y-3 text-secondary-foreground/80">
              <li className="flex items-center gap-3"><Mail size={18} className="text-primary" /> hello@studypathcanada.com</li>
              <li className="flex items-center gap-3"><MapPin size={18} className="text-primary" /> Toronto, ON, Canada</li>
            </ul>
          </div>
        </div>
        <div className="container mx-auto px-4 md:px-6 mt-12 pt-8 border-t border-secondary-foreground/10 text-center text-secondary-foreground/60 text-sm">
          &copy; {new Date().getFullYear()} StudyPath Canada. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
