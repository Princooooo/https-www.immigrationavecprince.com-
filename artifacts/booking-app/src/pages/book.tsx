import { useState } from "react";
import { useListServices, useCreateAppointment, getListAppointmentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { format, addDays, isWeekend, isBefore, startOfToday } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { Check, ChevronRight, Clock, ArrowLeft } from "lucide-react";

const timeSlots = ["09:00 AM", "10:00 AM", "11:00 AM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM"];

const clientSchema = z.object({
  clientName: z.string().min(1, "Name is required"),
  clientEmail: z.string().email("Invalid email"),
  clientPhone: z.string().min(1, "Phone is required"),
  notes: z.string().optional()
});

export default function Book() {
  const searchParams = new URLSearchParams(useSearch());
  const initialServiceId = searchParams.get("service") ? Number(searchParams.get("service")) : null;

  const [step, setStep] = useState(1);
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(initialServiceId);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const { data: services } = useListServices();
  const createAppointment = useCreateAppointment();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof clientSchema>>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      clientName: "",
      clientEmail: "",
      clientPhone: "",
      notes: ""
    }
  });

  const selectedService = services?.find(s => s.id === selectedServiceId);

  const onSubmit = (data: z.infer<typeof clientSchema>) => {
    if (!selectedServiceId || !selectedDate || !selectedTime) return;

    createAppointment.mutate({
      data: {
        serviceId: selectedServiceId,
        date: format(selectedDate, 'yyyy-MM-dd'),
        timeSlot: selectedTime,
        clientName: data.clientName,
        clientEmail: data.clientEmail,
        clientPhone: data.clientPhone,
        notes: data.notes
      }
    }, {
      onSuccess: () => {
        toast({ title: "Booking Confirmed", description: "Your consultation has been scheduled successfully." });
        queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        setLocation("/");
      },
      onError: () => {
        toast({ title: "Booking Failed", description: "There was an error scheduling your appointment.", variant: "destructive" });
      }
    });
  };

  const handleNextStep = () => {
    if (step === 1 && selectedServiceId) setStep(2);
    if (step === 2 && selectedDate && selectedTime) setStep(3);
  };

  return (
    <div className="py-16 md:py-24 bg-gray-50 min-h-[calc(100vh-80px)]">
      <div className="container mx-auto px-4 md:px-6 max-w-4xl">
        
        {/* Progress Bar */}
        <div className="mb-12">
          <div className="flex items-center justify-between relative">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-gray-200 -z-10"></div>
            <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-primary -z-10 transition-all duration-300" style={{ width: `${((step - 1) / 2) * 100}%` }}></div>
            
            {[1, 2, 3].map((num) => (
              <div key={num} className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-2 bg-white transition-colors
                ${step >= num ? 'border-primary text-primary' : 'border-gray-300 text-gray-400'}
                ${step > num ? 'bg-primary text-white' : ''}
              `}>
                {step > num ? <Check size={18} /> : num}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-3 text-sm font-medium text-muted-foreground">
            <span className={step >= 1 ? 'text-foreground' : ''}>Service</span>
            <span className={step >= 2 ? 'text-foreground' : ''}>Date & Time</span>
            <span className={step >= 3 ? 'text-foreground' : ''}>Details</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-border p-6 md:p-10">
          
          {step > 1 && (
            <button onClick={() => setStep(step - 1)} className="mb-6 flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm font-medium transition-colors">
              <ArrowLeft size={16} /> Back
            </button>
          )}

          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-serif font-bold mb-6">Select a Service</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {services?.map((service) => (
                  <Card 
                    key={service.id} 
                    className={`cursor-pointer transition-all ${selectedServiceId === service.id ? 'border-primary ring-1 ring-primary shadow-md' : 'hover:border-primary/50'}`}
                    onClick={() => setSelectedServiceId(service.id)}
                  >
                    <CardContent className="p-6">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold font-serif text-lg">{service.name}</h3>
                        <span className="font-bold text-primary">${service.price}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                        <Clock size={14} /> {service.duration} mins
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">{service.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <div className="mt-8 flex justify-end">
                <Button onClick={handleNextStep} disabled={!selectedServiceId} className="w-full sm:w-auto px-8">
                  Continue <ChevronRight size={18} className="ml-2" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-serif font-bold mb-2">Choose Date & Time</h2>
              {selectedService && (
                <p className="text-muted-foreground mb-8">Booking: <span className="font-medium text-foreground">{selectedService.name}</span> ({selectedService.duration} mins)</p>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div>
                  <h3 className="font-medium mb-4">Select Date</h3>
                  <div className="border rounded-xl p-2 inline-block">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      disabled={(date) => isBefore(date, startOfToday()) || isWeekend(date)}
                      className="rounded-md"
                    />
                  </div>
                </div>
                
                <div>
                  <h3 className="font-medium mb-4">Available Times</h3>
                  {selectedDate ? (
                    <div className="grid grid-cols-2 gap-3">
                      {timeSlots.map((time) => (
                        <Button
                          key={time}
                          variant={selectedTime === time ? "default" : "outline"}
                          className={`justify-start ${selectedTime === time ? 'border-primary' : ''}`}
                          onClick={() => setSelectedTime(time)}
                        >
                          <Clock size={16} className="mr-2" /> {time}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center text-muted-foreground bg-gray-50 rounded-xl border border-dashed p-6 text-center">
                      Please select a date first to see available times.
                    </div>
                  )}
                </div>
              </div>
              
              <div className="mt-10 flex justify-end">
                <Button onClick={handleNextStep} disabled={!selectedDate || !selectedTime} className="w-full sm:w-auto px-8">
                  Continue <ChevronRight size={18} className="ml-2" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-serif font-bold mb-6">Your Details</h2>
              
              <div className="bg-gray-50 p-4 rounded-lg mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 border">
                <div>
                  <h4 className="font-bold text-foreground">{selectedService?.name}</h4>
                  <p className="text-sm text-muted-foreground">
                    {selectedDate && format(selectedDate, 'MMMM d, yyyy')} at {selectedTime}
                  </p>
                </div>
                <div className="text-xl font-bold text-primary font-serif">
                  ${selectedService?.price}
                </div>
              </div>

              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium mb-1">Full Name *</label>
                  <Input {...form.register("clientName")} placeholder="John Doe" />
                  {form.formState.errors.clientName && <p className="text-sm text-destructive mt-1">{form.formState.errors.clientName.message}</p>}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium mb-1">Email Address *</label>
                    <Input type="email" {...form.register("clientEmail")} placeholder="john@example.com" />
                    {form.formState.errors.clientEmail && <p className="text-sm text-destructive mt-1">{form.formState.errors.clientEmail.message}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Phone Number *</label>
                    <Input {...form.register("clientPhone")} placeholder="+1 (555) 000-0000" />
                    {form.formState.errors.clientPhone && <p className="text-sm text-destructive mt-1">{form.formState.errors.clientPhone.message}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Notes (Optional)</label>
                  <Textarea {...form.register("notes")} placeholder="Any specific questions or details to share before the meeting?" className="min-h-[100px]" />
                </div>

                <div className="pt-6 mt-6 border-t flex justify-end">
                  <Button type="submit" size="lg" className="w-full sm:w-auto px-10" disabled={createAppointment.isPending}>
                    {createAppointment.isPending ? "Confirming..." : "Confirm Booking"}
                  </Button>
                </div>
              </form>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
