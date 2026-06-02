import { useEffect, useState } from "react";
import { useSearch } from "wouter";
import { Link } from "wouter";
import { CheckCircle, Calendar, Mail, ArrowRight, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetAppointment } from "@workspace/api-client-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { formatFcfa } from "@/lib/utils";
import { WAVE_PAYMENT_URL } from "@/lib/payment";

export default function BookSuccess() {
  const { t } = useLanguage();
  const searchParams = new URLSearchParams(useSearch());
  const appointmentId = searchParams.get("appointmentId");
  const [parsedId, setParsedId] = useState<number | null>(null);

  useEffect(() => {
    if (appointmentId) {
      const num = parseInt(appointmentId, 10);
      if (!isNaN(num)) setParsedId(num);
    }
  }, [appointmentId]);

  const { data: appointment } = useGetAppointment(
    parsedId ?? 0,
    { query: { enabled: parsedId !== null, queryKey: ["appointment", parsedId] } }
  );

  const isWavePending =
    appointment?.paymentMethod === "wave" && appointment?.paymentStatus === "wave_pending";

  return (
    <div className="min-h-[calc(100vh-80px)] bg-gray-50 flex items-center justify-center py-16 px-4">
      <div className="max-w-lg w-full text-center">
        <div className="bg-white rounded-2xl shadow-sm border border-border p-10">
          <div className="flex justify-center mb-6">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center ${isWavePending ? "bg-primary/10" : "bg-green-50"}`}>
              {isWavePending ? (
                <Smartphone className="w-12 h-12 text-primary" />
              ) : (
                <CheckCircle className="w-12 h-12 text-green-500" />
              )}
            </div>
          </div>

          <h1 className="text-3xl font-serif font-bold text-foreground mb-3">
            {isWavePending ? t.bookSuccess.waveTitle : t.bookSuccess.title}
          </h1>
          <p className="text-muted-foreground text-lg mb-8">
            {isWavePending ? t.bookSuccess.waveSubtitle : t.bookSuccess.subtitle}
          </p>

          {isWavePending && (
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 mb-6 text-center">
              <p className="text-sm text-muted-foreground mb-1">{t.bookSuccess.waveAmountLabel}</p>
              <p className="text-3xl font-bold font-serif text-primary mb-5 whitespace-nowrap">
                {formatFcfa(appointment?.servicePrice ?? 0)}
              </p>
              <a href={WAVE_PAYMENT_URL} target="_blank" rel="noreferrer">
                <Button size="lg" className="w-full">
                  <Smartphone className="mr-2 w-5 h-5" /> {t.bookSuccess.wavePayButton}
                </Button>
              </a>
              <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
                {t.bookSuccess.wavePendingNote}
              </p>
            </div>
          )}

          {appointment && (
            <div className="bg-gray-50 rounded-xl p-5 mb-8 text-left space-y-3 border">
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm text-muted-foreground">{t.bookSuccess.labelService}</p>
                  <p className="font-semibold">{appointment.serviceName}</p>
                </div>
              </div>
              {appointment.date && (
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm text-muted-foreground">{t.bookSuccess.labelDateTime}</p>
                    <p className="font-semibold">{appointment.date} at {appointment.timeSlot}</p>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm text-muted-foreground">{t.bookSuccess.labelConfirmation}</p>
                  <p className="font-semibold">{appointment.clientEmail}</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <Link href="/">
              <Button size="lg" className="w-full">
                {t.bookSuccess.returnHome} <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
            <Link href="/book">
              <Button variant="outline" size="lg" className="w-full">
                {t.bookSuccess.bookAnother}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
