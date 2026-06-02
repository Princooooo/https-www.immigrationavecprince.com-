import { useEffect, useRef, useState } from "react";
import { useSearch } from "wouter";
import { Link } from "wouter";
import { CheckCircle, Calendar, Mail, ArrowRight, Smartphone, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useGetAppointment,
  useConfirmWaveCheckout,
  useCreateWaveCheckoutSession,
} from "@workspace/api-client-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { formatFcfa } from "@/lib/utils";

type WaveStatus = "paid" | "pending" | "failed";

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

  const isWave = appointment?.paymentMethod === "wave";
  const alreadyPaid = appointment?.paymentStatus === "paid";

  const confirmWave = useConfirmWaveCheckout();
  const createWaveCheckoutSession = useCreateWaveCheckoutSession();
  const [waveStatus, setWaveStatus] = useState<WaveStatus | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const triggered = useRef(false);

  // When a Wave customer returns from Wave's hosted page, verify the payment with
  // Wave server-side before confirming. The amount was locked, so this only marks
  // the appointment paid when the exact displayed price succeeded.
  useEffect(() => {
    if (parsedId === null || !isWave || alreadyPaid || triggered.current) return;
    triggered.current = true;
    confirmWave.mutate(
      { data: { appointmentId: parsedId } },
      {
        onSuccess: (res) => setWaveStatus(res.paymentStatus as WaveStatus),
        onError: () => setWaveStatus("pending"),
      }
    );
  }, [parsedId, isWave, alreadyPaid, confirmWave]);

  const handleRetry = () => {
    if (parsedId === null) return;
    createWaveCheckoutSession.mutate(
      { data: { appointmentId: parsedId } },
      {
        onSuccess: (result) => {
          if (result.url) {
            setIsRetrying(true);
            window.location.href = result.url;
          }
        },
      }
    );
  };

  const wavePaid = isWave && (alreadyPaid || waveStatus === "paid");
  const waveVerifying = isWave && !alreadyPaid && waveStatus === null;
  const wavePendingPayment = isWave && waveStatus === "pending";
  const waveFailed = isWave && waveStatus === "failed";

  let icon: React.ReactNode;
  let title: string;
  let subtitle: string;

  if (waveVerifying) {
    icon = <Loader2 className="w-12 h-12 text-primary animate-spin" />;
    title = t.bookSuccess.waveVerifyingTitle;
    subtitle = t.bookSuccess.waveVerifyingSubtitle;
  } else if (wavePendingPayment) {
    icon = <Smartphone className="w-12 h-12 text-primary" />;
    title = t.bookSuccess.wavePendingTitle;
    subtitle = t.bookSuccess.wavePendingSubtitle;
  } else if (waveFailed) {
    icon = <AlertCircle className="w-12 h-12 text-destructive" />;
    title = t.bookSuccess.waveFailedTitle;
    subtitle = t.bookSuccess.waveFailedSubtitle;
  } else {
    icon = <CheckCircle className="w-12 h-12 text-green-500" />;
    title = t.bookSuccess.title;
    subtitle = t.bookSuccess.subtitle;
  }

  const iconBg = waveVerifying || wavePendingPayment
    ? "bg-primary/10"
    : waveFailed
      ? "bg-destructive/10"
      : "bg-green-50";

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

          {wavePendingPayment && (
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 mb-6 text-center">
              <p className="text-sm text-muted-foreground mb-1">{t.bookSuccess.waveAmountLabel}</p>
              <p className="text-3xl font-bold font-serif text-primary mb-5 whitespace-nowrap">
                {formatFcfa(appointment?.servicePrice ?? 0)}
              </p>
              <Button size="lg" className="w-full" onClick={handleRetry} disabled={isRetrying || createWaveCheckoutSession.isPending}>
                <Smartphone className="mr-2 w-5 h-5" /> {t.bookSuccess.waveRetryButton}
              </Button>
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
