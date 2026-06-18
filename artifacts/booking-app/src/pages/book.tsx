import { useState } from "react";
import { useListServices, useCreateAppointment, useCreateCheckoutSession, useListAvailability } from "@workspace/api-client-react";
import { useSearch } from "wouter";
import { format, isWeekend, isBefore, startOfToday } from "date-fns";
import { fr as frLocale, enUS } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { Check, ChevronRight, Clock, ArrowLeft, CreditCard, Lock, Smartphone } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { formatFcfa, localizedService } from "@/lib/utils";
import type { PaymentMethod } from "@/lib/payment";

// Availability in Senegal time (GMT): weekdays from 19:00 to midnight,
// weekends (Sat/Sun) from 14:00 to midnight. The last slot starts at 23:00.
function getTimeSlotsForDate(date: Date | undefined): string[] {
  if (!date) return [];
  const startHour = isWeekend(date) ? 14 : 19;
  const slots: string[] = [];
  for (let h = startHour; h <= 23; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`);
  }
  return slots;
}

export default function Book() {
  const { t, language } = useLanguage();
  const searchParams = new URLSearchParams(useSearch());
  const initialServiceId = searchParams.get("service") ? Number(searchParams.get("service")) : null;
  const wasCancelled = searchParams.get("cancelled") === "1";

  const [step, setStep] = useState(initialServiceId ? (initialServiceId === 1 ? 2 : 3) : 1);
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(initialServiceId);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("stripe");
  const [isRedirecting, setIsRedirecting] = useState(false);

  const { data: services } = useListServices();
  const createAppointment = useCreateAppointment();
  const createCheckoutSession = useCreateCheckoutSession();
  const { toast } = useToast();

  // Fetch slots already taken for the chosen date so we don't offer them.
  // Only the orientation call (id 1) is scheduled, so we only query when a date is set.
  const dateKey = selectedDate ? format(selectedDate, "yyyy-MM-dd") : undefined;
  const { data: availability } = useListAvailability(
    { date: dateKey ?? "" },
    { query: { enabled: !!dateKey, queryKey: ["availability", dateKey] } },
  );
  const takenSlots = availability?.takenSlots ?? [];

  const clientSchema = z.object({
    clientName: z.string().min(1, t.book.validationName),
    clientEmail: z.string().email(t.book.validationEmail),
    clientPhone: z.string().min(1, t.book.validationPhone),
    notes: z.string().optional(),
  });

  const form = useForm<z.infer<typeof clientSchema>>({
    resolver: zodResolver(clientSchema),
    defaultValues: { clientName: "", clientEmail: "", clientPhone: "", notes: "" }
  });

  const selectedService = services?.find(s => s.id === selectedServiceId);
  const selectedServiceName = selectedService ? localizedService(selectedService, language).name : "";

  // Only the orientation call (id 1) is scheduled at a specific date/time.
  // All other services skip the date & time step.
  const needsScheduling = selectedServiceId === 1;
  const flowSteps: { n: number; label: string }[] = needsScheduling
    ? [
        { n: 1, label: t.book.stepService },
        { n: 2, label: t.book.stepDateTime },
        { n: 3, label: t.book.stepDetails },
      ]
    : [
        { n: 1, label: t.book.stepService },
        { n: 3, label: t.book.stepDetails },
      ];
  const currentStepIndex = Math.max(0, flowSteps.findIndex((s) => s.n === step));

  const onSubmit = (data: z.infer<typeof clientSchema>) => {
    if (!selectedServiceId) return;
    if (needsScheduling && (!selectedDate || !selectedTime)) return;

    const isPaid = !!selectedService && Number(selectedService.price) > 0;
    const method: PaymentMethod = isPaid ? paymentMethod : "stripe";

    createAppointment.mutate({
      data: {
        serviceId: selectedServiceId,
        date: needsScheduling && selectedDate ? format(selectedDate, 'yyyy-MM-dd') : undefined,
        timeSlot: needsScheduling ? selectedTime ?? undefined : undefined,
        clientName: data.clientName,
        clientEmail: data.clientEmail,
        clientPhone: data.clientPhone,
        notes: data.notes,
        paymentMethod: method
      }
    }, {
      onSuccess: (appointment) => {
        // Wave is a manual mobile-money flow: skip Stripe and send the client to the
        // success page, which shows the Wave payment instructions with the exact
        // amount to pay (in FCFA). The booking is confirmed once payment is verified.
        if (isPaid && method === "wave") {
          setIsRedirecting(true);
          window.location.href = `/book/success?appointmentId=${appointment.id}`;
          return;
        }
        createCheckoutSession.mutate({ data: { appointmentId: appointment.id } }, {
          onSuccess: (result) => {
            if (result.isFree || !result.url) {
              window.location.href = `/book/success?appointmentId=${appointment.id}`;
            } else {
              setIsRedirecting(true);
              window.location.href = result.url;
            }
          },
          onError: () => {
            toast({ title: t.book.errorPaymentTitle, description: t.book.errorPaymentDesc, variant: "destructive" });
          }
        });
      },
      onError: () => {
        toast({ title: t.book.errorBookingTitle, description: t.book.errorBookingDesc, variant: "destructive" });
      }
    });
  };

  const handleNextStep = () => {
    if (step === 1 && selectedServiceId) setStep(needsScheduling ? 2 : 3);
    if (step === 2 && selectedDate && selectedTime) setStep(3);
  };

  const isPending = createAppointment.isPending || createCheckoutSession.isPending || isRedirecting;

  return (
    <div className="py-16 md:py-24 bg-gray-50 min-h-[calc(100vh-80px)]">
      <div className="container mx-auto px-4 md:px-6 max-w-4xl">

        {wasCancelled && (
          <div className="mb-6 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-5 py-4 text-sm font-medium">
            {t.book.cancelledNotice}
          </div>
        )}

        {/* Progress Bar */}
        <div className="mb-12">
          <div className="flex items-center justify-between relative">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-gray-200 -z-10"></div>
            <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-primary -z-10 transition-all duration-300" style={{ width: `${flowSteps.length > 1 ? (currentStepIndex / (flowSteps.length - 1)) * 100 : 0}%` }}></div>
            {flowSteps.map((s, idx) => (
              <div key={s.n} className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-2 bg-white transition-colors
                ${currentStepIndex >= idx ? 'border-primary text-primary' : 'border-gray-300 text-gray-400'}
                ${currentStepIndex > idx ? 'bg-primary text-white border-primary' : ''}
              `}>
                {currentStepIndex > idx ? <Check size={18} /> : idx + 1}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-3 text-sm font-medium text-muted-foreground">
            {flowSteps.map((s, idx) => (
              <span key={s.n} className={currentStepIndex >= idx ? 'text-foreground' : ''}>{s.label}</span>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-border p-6 md:p-10">

          {currentStepIndex > 0 && (
            <button onClick={() => setStep(flowSteps[currentStepIndex - 1].n)} className="mb-6 flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm font-medium transition-colors">
              <ArrowLeft size={16} /> {t.book.back}
            </button>
          )}

          {/* Step 1: Select Service */}
          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-serif font-bold mb-6">{t.book.selectService}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {services?.map((service) => {
                  const tr = localizedService(service, language);
                  return (
                    <Card
                      key={service.id}
                      className={`cursor-pointer transition-all ${selectedServiceId === service.id ? 'border-primary ring-1 ring-primary shadow-md' : 'hover:border-primary/50'}`}
                      onClick={() => setSelectedServiceId(service.id)}
                    >
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-bold font-serif text-lg">{tr?.name ?? service.name}</h3>
                          <span className="font-bold text-primary whitespace-nowrap pl-3">
                            {Number(service.price) === 0 ? t.book.free : formatFcfa(service.price)}
                          </span>
                        </div>
                        {service.id === 1 && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                            <Clock size={14} /> {service.duration} {t.book.minutesShort}
                          </div>
                        )}
                        <p className="text-sm text-muted-foreground line-clamp-2">{tr?.description ?? service.description}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              <div className="mt-8 flex justify-end">
                <Button onClick={handleNextStep} disabled={!selectedServiceId} className="w-full sm:w-auto px-8">
                  {t.book.continue} <ChevronRight size={18} className="ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Date & Time */}
          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-serif font-bold mb-2">{t.book.chooseDatetime}</h2>
              {selectedService && (
                <p className="text-muted-foreground mb-8">
                  {t.book.booking} <span className="font-medium text-foreground">{selectedServiceName}</span>{selectedService.id === 1 ? ` (${selectedService.duration} ${t.book.minutesShort})` : ""}
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div>
                  <h3 className="font-medium mb-4">{t.book.selectDate}</h3>
                  <div className="border rounded-xl p-2 inline-block">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={(date) => { setSelectedDate(date); setSelectedTime(null); }}
                      disabled={(date) => isBefore(date, startOfToday())}
                      className="rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <h3 className="font-medium mb-4">{t.book.availableTimes}</h3>
                  {selectedDate ? (
                    <>
                      <p className="text-xs text-muted-foreground mb-3">{t.book.timezoneNote}</p>
                      <div className="grid grid-cols-2 gap-3">
                        {getTimeSlotsForDate(selectedDate).map((time) => {
                          const isTaken = takenSlots.includes(time);
                          return (
                            <Button
                              key={time}
                              variant={selectedTime === time ? "default" : "outline"}
                              disabled={isTaken}
                              className={`justify-start ${selectedTime === time ? 'border-primary' : ''} ${isTaken ? 'line-through opacity-50' : ''}`}
                              onClick={() => setSelectedTime(time)}
                            >
                              <Clock size={16} className="mr-2" /> {time}
                            </Button>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="h-full flex items-center justify-center text-muted-foreground bg-gray-50 rounded-xl border border-dashed p-6 text-center">
                      {t.book.selectDateFirst}
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-10 flex justify-end">
                <Button onClick={handleNextStep} disabled={!selectedDate || !selectedTime} className="w-full sm:w-auto px-8">
                  {t.book.continue} <ChevronRight size={18} className="ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Your Details */}
          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-serif font-bold mb-6">{t.book.yourDetails}</h2>

              <div className="bg-gray-50 p-4 rounded-lg mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 border">
                <div>
                  <h4 className="font-bold text-foreground">{selectedServiceName}</h4>
                  {needsScheduling && selectedDate && (
                    <p className="text-sm text-muted-foreground">
                      {format(selectedDate, language === 'fr' ? 'd MMMM yyyy' : 'MMMM d, yyyy', { locale: language === 'fr' ? frLocale : enUS })} {t.book.at} {selectedTime}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <div className="flex items-baseline justify-end gap-2 flex-wrap">
                    {selectedService && Number(selectedService.price) > 0 && paymentMethod === "stripe" && (
                      <span className="text-xs text-muted-foreground">{t.book.paymentInCad}</span>
                    )}
                    <span className="text-xl font-bold text-primary font-serif">
                      {selectedService && Number(selectedService.price) === 0
                        ? t.book.free
                        : formatFcfa(selectedService?.price ?? 0)}
                    </span>
                  </div>
                </div>
              </div>

              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium mb-1">{t.book.fullName}</label>
                  <Input {...form.register("clientName")} placeholder="Jean Tremblay" />
                  {form.formState.errors.clientName && <p className="text-sm text-destructive mt-1">{form.formState.errors.clientName.message}</p>}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.book.emailAddress}</label>
                    <Input type="email" {...form.register("clientEmail")} placeholder="jean@exemple.com" />
                    {form.formState.errors.clientEmail && <p className="text-sm text-destructive mt-1">{form.formState.errors.clientEmail.message}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.book.phoneNumber}</label>
                    <Input {...form.register("clientPhone")} placeholder="+1 (514) 000-0000" />
                    {form.formState.errors.clientPhone && <p className="text-sm text-destructive mt-1">{form.formState.errors.clientPhone.message}</p>}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t.book.notes}</label>
                  <Textarea {...form.register("notes")} placeholder={t.book.notesPlaceholder} className="min-h-[100px]" />
                </div>

                <div className="pt-6 mt-6 border-t">
                  {selectedService && Number(selectedService.price) > 0 && (
                    <div className="mb-6">
                      <p className="text-sm font-medium mb-3">{t.book.choosePayment}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod("stripe")}
                          className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${paymentMethod === "stripe" ? "border-primary ring-1 ring-primary bg-primary/5" : "hover:border-primary/50"}`}
                        >
                          <CreditCard size={20} className="text-primary mt-0.5 shrink-0" />
                          <div>
                            <div className="font-semibold text-sm">{t.book.payWithCard}</div>
                            <div className="text-xs text-muted-foreground">{t.book.payWithCardDesc}</div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod("wave")}
                          className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${paymentMethod === "wave" ? "border-primary ring-1 ring-primary bg-primary/5" : "hover:border-primary/50"}`}
                        >
                          <Smartphone size={20} className="text-primary mt-0.5 shrink-0" />
                          <div>
                            <div className="font-semibold text-sm">{t.book.payWithWave}</div>
                            <div className="text-xs text-muted-foreground">{t.book.payWithWaveDesc}</div>
                          </div>
                        </button>
                      </div>
                    </div>
                  )}
                  {selectedService && Number(selectedService.price) > 0 && paymentMethod === "stripe" && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                      <Lock size={14} />
                      <span>{t.book.stripeRedirect}</span>
                    </div>
                  )}
                  <div className="flex justify-end">
                    <Button type="submit" size="lg" className="w-full sm:w-auto px-10" disabled={isPending}>
                      {isPending ? (
                        isRedirecting ? t.book.redirecting : t.book.processing
                      ) : selectedService && Number(selectedService.price) > 0 ? (
                        paymentMethod === "wave" ? (
                          <><Smartphone size={18} className="mr-2" /> {t.book.proceedToWave}</>
                        ) : (
                          <><CreditCard size={18} className="mr-2" /> {t.book.proceedToPayment}</>
                        )
                      ) : (
                        t.book.confirmBooking
                      )}
                    </Button>
                  </div>
                </div>
              </form>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
