import { useListServices } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Clock, Check } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/i18n/LanguageContext";
import { servicesData } from "@/i18n/translations";
import { formatFcfa } from "@/lib/utils";

export default function Services() {
  const { t, language } = useLanguage();
  const { data: services, isLoading } = useListServices();
  const svcTranslations = servicesData[language] as Record<number, { name: string; description: string }>;

  return (
    <div className="py-20 md:py-28">
      <div className="container mx-auto px-4 md:px-6">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-6">{t.services.title}</h1>
          <p className="text-xl text-muted-foreground">{t.services.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {isLoading ? (
            Array(5).fill(0).map((_, i) => (
              <Card key={i} className="h-[400px]">
                <CardContent className="p-8 h-full flex flex-col">
                  <Skeleton className="h-8 w-3/4 mb-4" />
                  <Skeleton className="h-20 w-full mb-6" />
                  <div className="mt-auto">
                    <Skeleton className="h-6 w-1/3 mb-6" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                </CardContent>
              </Card>
            ))
          ) : services?.map((service, index) => {
            const translated = svcTranslations[service.id];
            return (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
              >
                <Card className="h-full flex flex-col border-border/60 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                  <CardContent className="p-8 flex flex-col flex-1 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full -z-10"></div>

                    <div className="inline-block px-3 py-1 rounded-full bg-muted text-xs font-medium text-foreground mb-6 w-fit">
                      {service.category}
                    </div>

                    <h3 className="text-2xl font-serif font-bold mb-4">{translated?.name ?? service.name}</h3>
                    <p className="text-muted-foreground mb-8 flex-1 leading-relaxed">{translated?.description ?? service.description}</p>

                    <div className="space-y-4 mb-8">
                      {service.id === 1 && (
                        <div className="flex items-center gap-3 text-sm text-foreground">
                          <Clock size={16} className="text-primary" />
                          <span className="font-medium">{service.duration} {t.services.minuteSession}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-3 text-sm text-foreground">
                        <Check size={16} className="text-primary" />
                        <span>{t.services.expertGuidance}</span>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-border/50 flex items-center justify-between">
                      <div className="text-3xl font-bold font-serif text-foreground whitespace-nowrap">
                        {Number(service.price) === 0 ? t.book.free : formatFcfa(service.price)}
                      </div>
                      <Button asChild className="bg-secondary text-secondary-foreground hover:bg-secondary/90 px-6">
                        <Link href={`/book?service=${service.id}`}>{t.services.bookNow}</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
