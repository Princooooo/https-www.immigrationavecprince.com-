import { useEffect, useState } from "react";
import { useSearch } from "wouter";
import { Link } from "wouter";
import { CheckCircle, Calendar, Mail, ArrowRight, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetAppointment, useConfirmCheckout } from "@workspace/api-client-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { formatFcfa } from "@/lib/utils";
import { buildWaveUrl } from "@/lib/payment";

export default function BookSuccess() {
  const { t } = useLanguage();
  const searchParams = new URLSearchParams(useSearch());
  const appointmentId = searchParams.get("appointmentId");
  const sessionId = searchParams.get("session_id");
  const [parsedId, setParsedId] = useState<number | null>(null);

  useEffect(() => {
    if (appointmentId) {
      const num = parseInt(appointmentId, 10);
      if (!isNaN(num)) setParsedId(num);
    }
  }, [appointmentId]);

  const { data: appointment, refetch } = useGetAppointment(
    parsedId ?? 0,
    { query: { enabled: parsedId !== null, queryKey: ["appointment", parsedId] } }
  );

  // After a card payment Stripe redirects here with a session_id. Ask the server
  // to verify the payment with Stripe and confirm the appointment (this is what
  // triggers the client confirmation email and the consultant's paid alert),
  // then refresh so the page shows the confirmed state. Runs once per session.
  const confirmCheckout = useConfirmCheckout();
  const [confirmTriggered, setConfirmTriggered] = useState(false);
  useEffect(() => {
    if (parsedId === null || !sessionId || confirmTriggered) return;
    setConfirmTriggered(true);
    confirmCheckout.mutate(
      { data: { appointmentId: parsedId, sessionId } },
      { onSuccess: () => void refetch() },
    );
  }, [parsedId, sessionId, confirmTriggered, confirmCheckout, refetch]);

  const isWave = appointment?.paymentMethod === "wave";
  const isWavePending = isWave && appointment?.paymentStatus !== "paid";

  const icon = isWavePending ? (
    <Smartphone className="w-12 h-12 text-primary" />
  ) : (
    <CheckCircle className="w-12 h-12 text-green-500" />
  );
  const title = isWavePending ? t.bookSuccess.waveTitle : t.bookSuccess.title;
  const subtitle = isWavePending ? t.bookSuccess.waveSubtitle : t.bookSuccess.subtitle;
  const iconBg = isWavePending ? "bg-primary/10" : "bg-green-50";

  return (
    <div className="min-h-[calc(100vh-80px)] bg-gray-50 flex items-center justify-center py-16 px-4">
      <div className="max-w-lg w-full text-center">
        <div className="bg-white rounded-2xl shadow-sm border border-border p-10">
          <div className="flex justify-center mb-6">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center ${iconBg}`}>
              {icon}
            </div>
          </div>

          <h1 className="text-3xl font-serif font-bold text-foreground mb-3">{title}</h1>
          <p className="text-muted-foreground text-lg mb-8">{subtitle}</p>

          {isWavePending && (
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 mb-6 text-center">
              <p className="text-sm text-muted-foreground mb-1">{t.bookSuccess.waveAmountLabel}</p>
              <p className="text-3xl font-bold font-serif text-primary mb-5 whitespace-nowrap">
                {formatFcfa(appointment?.servicePrice ?? 0)}
              </p>
              <a href={buildWaveUrl(appointment?.servicePrice ?? 0)} target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="w-full">
                  <Smartphone className="mr-2 w-5 h-5" /> {t.bookSuccess.wavePayButton}
                </Button>
              </a>
              <p className="text-xs text-muted-foreground mt-4">{t.bookSuccess.wavePendingNote}</p>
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
                    <p className="font-semibold">{appointment.date} {t.bookSuccess.at} {appointment.timeSlot}</p>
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
