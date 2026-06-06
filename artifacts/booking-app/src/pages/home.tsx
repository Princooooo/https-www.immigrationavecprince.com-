import { Link } from "wouter";
import { useListServices, useListTestimonials, useSubmitContact } from "@workspace/api-client-react";
import { SiTiktok } from "react-icons/si";
import { ArrowRight, CheckCircle2, Clock, Star } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { useLanguage } from "@/i18n/LanguageContext";
import { faqsData, servicesData, testimonialsData } from "@/i18n/translations";
import { formatFcfa } from "@/lib/utils";

export default function Home() {
  const { t, language } = useLanguage();
  const { data: services } = useListServices();
  const { data: testimonials } = useListTestimonials();
  const submitContact = useSubmitContact();
  const { toast } = useToast();

  const faqs = faqsData[language];
  const svcTranslations = servicesData[language] as Record<number, { name: string; description: string }>;
  const testimonialTranslations = testimonialsData[language] as Record<number, { clientName: string; country: string; serviceUsed: string; comment: string }>;

  const contactSchema = z.object({
    name: z.string().min(1, t.home.validationName),
    email: z.string().email(t.home.validationEmail),
    subject: z.string().min(1, t.home.validationSubject),
    message: z.string().min(10, t.home.validationMessage),
  });

  const form = useForm<z.infer<typeof contactSchema>>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", subject: "", message: "" }
  });

  const onSubmitContact = (data: z.infer<typeof contactSchema>) => {
    submitContact.mutate({ data }, {
      onSuccess: () => {
        toast({ title: t.home.contactSuccessTitle, description: t.home.contactSuccessDesc });
        form.reset();
      },
      onError: () => {
        toast({ title: t.home.contactErrorTitle, description: t.home.contactErrorDesc, variant: "destructive" });
      }
    });
  };

  const featuredServices = services?.slice(0, 3) || [];

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <section className="relative bg-secondary text-secondary-foreground overflow-hidden py-24 md:py-32 lg:py-40">
        <div className="absolute inset-0 z-0 opacity-10 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-primary/40 via-transparent to-transparent"></div>
        <div className="container mx-auto px-4 md:px-6 relative z-10 flex flex-col items-center text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-4xl md:text-6xl lg:text-7xl font-bold font-serif max-w-4xl text-white leading-tight"
          >
            {t.home.heroTitle}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mt-6 text-lg md:text-xl text-secondary-foreground/80 max-w-2xl font-light"
          >
            {t.home.heroSubtitle}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-10 flex flex-col sm:flex-row gap-4 w-full sm:w-auto"
          >
            <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 text-lg px-8 h-14" asChild>
              <Link href="/book">{t.home.heroBook}</Link>
            </Button>
            <Button size="lg" variant="outline" className="border-secondary-foreground/20 text-white hover:bg-secondary-foreground/10 text-lg px-8 h-14" asChild>
              <Link href="/services">{t.home.heroServices}</Link>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* TikTok Proof */}
      <section className="bg-primary/10 py-10 border-y border-primary/20">
        <div className="container mx-auto px-4 md:px-6 flex flex-col md:flex-row items-center justify-center gap-6 text-center md:text-left">
          <div className="bg-primary text-primary-foreground p-4 rounded-full flex-shrink-0">
            <SiTiktok size={32} />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-serif font-bold text-foreground">{t.home.tiktokTitle}</h2>
            <p className="text-muted-foreground mt-1">{t.home.tiktokSubtitle}</p>
          </div>
          <a href="https://www.tiktok.com/@princ_oooooooooo" target="_blank" rel="noreferrer" className="md:ml-auto flex items-center gap-2 text-primary font-semibold hover:underline">
            {t.home.tiktokCTA} <ArrowRight size={18} />
          </a>
        </div>
      </section>

      {/* Services Preview */}
      <section className="py-20 md:py-28">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-serif font-bold text-foreground">{t.home.servicesTitle}</h2>
            <p className="text-muted-foreground mt-4 text-lg">{t.home.servicesSubtitle}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featuredServices.map((service, index) => {
              const translated = svcTranslations[service.id];
              return (
                <motion.div
                  key={service.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card className="h-full flex flex-col border-border/50 hover:shadow-lg transition-all hover:border-primary/50 group">
                    <CardContent className="p-8 flex flex-col flex-1">
                      <h3 className="text-2xl font-serif font-bold mb-3">{translated?.name ?? service.name}</h3>
                      <p className="text-muted-foreground mb-6 flex-1">{translated?.description ?? service.description}</p>
                      <div className="flex items-center justify-between mb-8 pb-6 border-b border-border/50">
                        {service.id === 1 && (
                          <div className="flex items-center text-foreground font-medium gap-2">
                            <Clock size={18} className="text-primary" /> {service.duration} {t.book.minutesShort}
                          </div>
                        )}
                        <div className="text-xl font-bold whitespace-nowrap">{Number(service.price) === 0 ? t.book.free : formatFcfa(service.price)}</div>
                      </div>
                      <Button className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors" variant="outline" asChild>
                        <Link href={`/book?service=${service.id}`}>{t.home.bookSession}</Link>
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
          <div className="mt-12 text-center">
            <Button variant="ghost" className="text-primary font-semibold hover:text-primary/80 hover:bg-transparent" asChild>
              <Link href="/services" className="flex items-center gap-2">{t.home.viewAllServices} <ArrowRight size={18} /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {testimonials && testimonials.length > 0 && (
        <section className="py-20 md:py-28 bg-muted">
          <div className="container mx-auto px-4 md:px-6">
            <h2 className="text-3xl md:text-4xl font-serif font-bold text-center text-foreground mb-16">{t.home.successStories}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testimonials.slice(0, 3).map((testimonial) => {
                const tt = testimonialTranslations[testimonial.id];
                return (
                <Card key={testimonial.id} className="bg-card border-none shadow-md">
                  <CardContent className="p-8">
                    <div className="flex text-primary mb-4">
                      {[...Array(testimonial.rating)].map((_, i) => <Star key={i} size={18} fill="currentColor" />)}
                    </div>
                    <p className="text-foreground/80 italic mb-6">"{tt?.comment ?? testimonial.comment}"</p>
                    <div className="flex flex-col">
                      <span className="font-bold text-foreground">{tt?.clientName ?? testimonial.clientName}</span>
                      <span className="text-sm text-muted-foreground">{tt?.country ?? testimonial.country} • {tt?.serviceUsed ?? testimonial.serviceUsed}</span>
                    </div>
                  </CardContent>
                </Card>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* FAQ — uses translated content */}
      {faqs.length > 0 && (
        <section className="py-20 md:py-28">
          <div className="container mx-auto px-4 md:px-6 max-w-3xl">
            <h2 className="text-3xl md:text-4xl font-serif font-bold text-center text-foreground mb-12">{t.home.faqTitle}</h2>
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((faq) => (
                <AccordionItem key={faq.id} value={`faq-${faq.id}`}>
                  <AccordionTrigger className="text-lg font-medium text-left">{faq.question}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground text-base leading-relaxed">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      )}

      {/* Contact */}
      <section className="py-20 md:py-28 bg-secondary text-secondary-foreground">
        <div className="container mx-auto px-4 md:px-6 max-w-4xl flex flex-col md:flex-row gap-12 items-center">
          <div className="flex-1">
            <h2 className="text-3xl md:text-4xl font-serif font-bold text-white mb-4">{t.home.contactTitle}</h2>
            <p className="text-secondary-foreground/80 mb-8 text-lg">{t.home.contactSubtitle}</p>
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-secondary-foreground/90">
                <CheckCircle2 className="text-primary" /> {t.home.contactPromise1}
              </div>
              <div className="flex items-center gap-3 text-secondary-foreground/90">
                <CheckCircle2 className="text-primary" /> {t.home.contactPromise2}
              </div>
            </div>
          </div>
          <div className="flex-1 w-full bg-card text-card-foreground p-8 rounded-xl shadow-xl border border-border">
            <form onSubmit={form.handleSubmit(onSubmitContact)} className="space-y-4">
              <div>
                <Input placeholder={t.home.contactNamePlaceholder} {...form.register("name")} className="bg-background" />
                {form.formState.errors.name && <p className="text-sm text-destructive mt-1">{form.formState.errors.name.message}</p>}
              </div>
              <div>
                <Input type="email" placeholder={t.home.contactEmailPlaceholder} {...form.register("email")} className="bg-background" />
                {form.formState.errors.email && <p className="text-sm text-destructive mt-1">{form.formState.errors.email.message}</p>}
              </div>
              <div>
                <Input placeholder={t.home.contactSubjectPlaceholder} {...form.register("subject")} className="bg-background" />
                {form.formState.errors.subject && <p className="text-sm text-destructive mt-1">{form.formState.errors.subject.message}</p>}
              </div>
              <div>
                <Textarea placeholder={t.home.contactMessagePlaceholder} className="min-h-[120px] bg-background" {...form.register("message")} />
                {form.formState.errors.message && <p className="text-sm text-destructive mt-1">{form.formState.errors.message.message}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={submitContact.isPending}>
                {submitContact.isPending ? t.home.contactSending : t.home.contactSend}
              </Button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
