import { useState } from "react";
import {
  useGetAdminStats,
  useListAppointments,
  useUpdateAppointment,
  getListAppointmentsQueryKey,
  getGetAdminStatsQueryKey,
  useListAdminServices,
  useCreateService,
  useUpdateService,
  getListAdminServicesQueryKey,
  getListServicesQueryKey,
} from "@workspace/api-client-react";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatFcfa } from "@/lib/utils";
import { format } from "date-fns";
import { Users, Calendar as CalendarIcon, CheckCircle, DollarSign, Clock, Lock, LogOut, Plus, Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { AppointmentUpdateStatus, Service } from "@workspace/api-client-react";
import { useLanguage } from "@/i18n/LanguageContext";

const TOKEN_KEY = "prince_admin_token";

function AdminLogin({ onLogin }: { onLogin: (token: string) => void }) {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { language } = useLanguage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        setError(language === "fr" ? "Mot de passe incorrect." : "Incorrect password.");
        return;
      }
      const data = await res.json() as { token: string };
      localStorage.setItem(TOKEN_KEY, data.token);
      onLogin(data.token);
    } catch {
      setError(language === "fr" ? "Erreur de connexion." : "Connection error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <Card className="w-full max-w-sm shadow-lg">
        <CardContent className="p-8">
          <div className="flex flex-col items-center mb-8">
            <img src="/logo.jpeg" alt="Prince" className="h-20 w-auto object-contain mb-4" />
            <h1 className="text-2xl font-serif font-bold text-foreground">
              {language === "fr" ? "Accès administrateur" : "Admin Access"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {language === "fr" ? "Réservé au personnel autorisé" : "Authorized personnel only"}
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="password"
                placeholder={language === "fr" ? "Mot de passe" : "Password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-9"
                autoFocus
              />
            </div>
            {error && <p className="text-sm text-destructive font-medium">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading || !password}>
              {loading
                ? (language === "fr" ? "Connexion..." : "Signing in...")
                : (language === "fr" ? "Se connecter" : "Sign In")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function AdminDashboard({ token, onLogout }: { token: string; onLogout: () => void }) {
  setAuthTokenGetter(() => token);

  const { t, language } = useLanguage();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { data: stats } = useGetAdminStats();
  const { data: appointments } = useListAppointments(statusFilter !== "all" ? { status: statusFilter } : undefined);
  const updateAppointment = useUpdateAppointment();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleStatusChange = (id: number, newStatus: AppointmentUpdateStatus) => {
    updateAppointment.mutate({ id, data: { status: newStatus } }, {
      onSuccess: () => {
        toast({ title: t.admin.toastSuccessTitle, description: t.admin.toastSuccessDesc });
        queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetAdminStatsQueryKey() });
      },
      onError: () => {
        toast({ title: t.admin.toastErrorTitle, description: t.admin.toastErrorDesc, variant: "destructive" });
      }
    });
  };

  const handleMarkPaid = (id: number) => {
    updateAppointment.mutate({ id, data: { paymentStatus: "paid" } }, {
      onSuccess: () => {
        toast({ title: t.admin.toastSuccessTitle, description: t.admin.toastSuccessDesc });
        queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetAdminStatsQueryKey() });
      },
      onError: () => {
        toast({ title: t.admin.toastErrorTitle, description: t.admin.toastErrorDesc, variant: "destructive" });
      }
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending': return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200">{t.admin.statusPending}</Badge>;
      case 'confirmed': return <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200">{t.admin.statusConfirmed}</Badge>;
      case 'completed': return <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">{t.admin.statusCompleted}</Badge>;
      case 'cancelled': return <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200">{t.admin.statusCancelled}</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  const getPaymentBadge = (apt: { paymentMethod?: string | null; paymentStatus?: string | null }) => {
    if (apt.paymentMethod === "wave" && apt.paymentStatus === "wave_pending") {
      return <Badge variant="outline" className="bg-orange-100 text-orange-800 border-orange-200">{t.admin.payWavePending}</Badge>;
    }
    if (apt.paymentStatus === "paid") {
      return <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">{t.admin.payPaid}</Badge>;
    }
    return <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-200">{t.admin.payUnpaid}</Badge>;
  };

  return (
    <div className="py-10 bg-gray-50 min-h-screen">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-serif font-bold text-foreground">{t.admin.title}</h1>
          <Button variant="outline" size="sm" onClick={onLogout} className="flex items-center gap-2 text-muted-foreground">
            <LogOut size={16} />
            {language === "fr" ? "Déconnexion" : "Sign Out"}
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-full text-primary"><CalendarIcon size={24} /></div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t.admin.totalBookings}</p>
                <h3 className="text-2xl font-bold">{stats?.totalAppointments || 0}</h3>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-yellow-100 rounded-full text-yellow-600"><Clock size={24} /></div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t.admin.pending}</p>
                <h3 className="text-2xl font-bold">{stats?.pendingAppointments || 0}</h3>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-blue-100 rounded-full text-blue-600"><CheckCircle size={24} /></div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t.admin.confirmed}</p>
                <h3 className="text-2xl font-bold">{stats?.confirmedAppointments || 0}</h3>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-full text-green-600"><DollarSign size={24} /></div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t.admin.totalRevenue}</p>
                <h3 className="text-2xl font-bold">{formatFcfa(stats?.totalRevenue || 0)}</h3>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="appointments" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="appointments">{t.admin.tabAppointments}</TabsTrigger>
            <TabsTrigger value="services">{t.admin.tabServices}</TabsTrigger>
          </TabsList>

          <TabsContent value="appointments">
        {/* Appointments Table */}
        <Card>
          <CardHeader className="border-b pb-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <CardTitle className="font-serif text-xl">{t.admin.appointments}</CardTitle>
              <Tabs defaultValue="all" onValueChange={setStatusFilter} className="w-full md:w-auto">
                <TabsList>
                  <TabsTrigger value="all">{t.admin.all}</TabsTrigger>
                  <TabsTrigger value="pending">{t.admin.statusPending}</TabsTrigger>
                  <TabsTrigger value="confirmed">{t.admin.statusConfirmed}</TabsTrigger>
                  <TabsTrigger value="completed">{t.admin.statusCompleted}</TabsTrigger>
                  <TabsTrigger value="cancelled">{t.admin.statusCancelled}</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">{t.admin.client}</TableHead>
                    <TableHead>{t.admin.service}</TableHead>
                    <TableHead>{t.admin.dateTime}</TableHead>
                    <TableHead>{t.admin.status}</TableHead>
                    <TableHead className="text-right pr-6">{t.admin.action}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                        {t.admin.noAppointments}
                      </TableCell>
                    </TableRow>
                  ) : appointments?.map((apt) => (
                    <TableRow key={apt.id}>
                      <TableCell className="pl-6">
                        <div className="font-medium text-foreground">{apt.clientName}</div>
                        <div className="text-xs text-muted-foreground">{apt.clientEmail}</div>
                        <div className="text-xs text-muted-foreground">{apt.clientPhone}</div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{apt.serviceName}</div>
                        <div className="text-xs text-muted-foreground mb-1.5">{formatFcfa(apt.servicePrice ?? 0)}</div>
                        {Number(apt.servicePrice ?? 0) > 0 && getPaymentBadge(apt)}
                      </TableCell>
                      <TableCell>
                        {apt.date ? (
                          <>
                            <div className="font-medium">{format(new Date(apt.date), 'MMM d, yyyy')}</div>
                            <div className="text-sm text-muted-foreground">{apt.timeSlot}</div>
                          </>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(apt.status)}</TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex flex-col items-end gap-2">
                          <Select
                            defaultValue={apt.status}
                            onValueChange={(val: any) => handleStatusChange(apt.id, val)}
                          >
                            <SelectTrigger className="w-[140px] ml-auto h-8 text-xs">
                              <SelectValue placeholder={t.admin.updateStatus} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">{t.admin.setPending}</SelectItem>
                              <SelectItem value="confirmed">{t.admin.setConfirmed}</SelectItem>
                              <SelectItem value="completed">{t.admin.setCompleted}</SelectItem>
                              <SelectItem value="cancelled">{t.admin.setCancelled}</SelectItem>
                            </SelectContent>
                          </Select>
                          {apt.paymentMethod === "wave" && apt.paymentStatus === "wave_pending" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs border-green-200 text-green-700 hover:bg-green-50"
                              onClick={() => handleMarkPaid(apt.id)}
                            >
                              {t.admin.markPaid}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
          </TabsContent>

          <TabsContent value="services">
            <ServicesManager />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

type ServiceFormState = {
  name: string;
  nameFr: string;
  description: string;
  descriptionFr: string;
  duration: string;
  price: string;
  category: string;
  isActive: boolean;
};

const EMPTY_SERVICE_FORM: ServiceFormState = {
  name: "",
  nameFr: "",
  description: "",
  descriptionFr: "",
  duration: "60",
  price: "0",
  category: "",
  isActive: true,
};

function ServicesManager() {
  const { t } = useLanguage();
  const { data: services } = useListAdminServices();
  const createService = useCreateService();
  const updateService = useUpdateService();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // null = no form open; 0 = creating new; >0 = editing that service id.
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formState, setFormState] = useState<ServiceFormState>(EMPTY_SERVICE_FORM);

  const openCreate = () => {
    setFormState(EMPTY_SERVICE_FORM);
    setEditingId(0);
  };

  const openEdit = (service: Service) => {
    setFormState({
      name: service.name,
      nameFr: service.nameFr ?? "",
      description: service.description,
      descriptionFr: service.descriptionFr ?? "",
      duration: String(service.duration),
      price: String(service.price),
      category: service.category,
      isActive: service.isActive,
    });
    setEditingId(service.id);
  };

  const closeForm = () => setEditingId(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getListAdminServicesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListServicesQueryKey() });
  };

  const onSaved = () => {
    toast({ title: t.admin.serviceSavedTitle, description: t.admin.serviceSavedDesc });
    invalidate();
    closeForm();
  };

  const onError = () => {
    toast({ title: t.admin.serviceErrorTitle, description: t.admin.serviceErrorDesc, variant: "destructive" });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: formState.name,
      description: formState.description,
      nameFr: formState.nameFr.trim() === "" ? null : formState.nameFr,
      descriptionFr: formState.descriptionFr.trim() === "" ? null : formState.descriptionFr,
      duration: Number(formState.duration),
      price: Number(formState.price),
      category: formState.category,
      isActive: formState.isActive,
    };
    if (editingId && editingId > 0) {
      updateService.mutate({ id: editingId, data: payload }, { onSuccess: onSaved, onError });
    } else {
      createService.mutate({ data: payload }, { onSuccess: onSaved, onError });
    }
  };

  const isSaving = createService.isPending || updateService.isPending;
  const setField = <K extends keyof ServiceFormState>(key: K, value: ServiceFormState[K]) =>
    setFormState((prev) => ({ ...prev, [key]: value }));

  return (
    <Card>
      <CardHeader className="border-b pb-4">
        <div className="flex items-center justify-between gap-4">
          <CardTitle className="font-serif text-xl">{t.admin.servicesTitle}</CardTitle>
          {editingId === null && (
            <Button size="sm" onClick={openCreate} className="flex items-center gap-2">
              <Plus size={16} /> {t.admin.addService}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {editingId !== null ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-w-2xl">
            <h3 className="font-semibold text-lg">
              {editingId > 0 ? t.admin.editService : t.admin.newService}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t.admin.fieldNameEn}</label>
                <Input value={formState.name} onChange={(e) => setField("name", e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.admin.fieldNameFr}</label>
                <Input value={formState.nameFr} onChange={(e) => setField("nameFr", e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t.admin.fieldDescEn}</label>
              <Textarea value={formState.description} onChange={(e) => setField("description", e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t.admin.fieldDescFr}</label>
              <Textarea value={formState.descriptionFr} onChange={(e) => setField("descriptionFr", e.target.value)} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t.admin.fieldDuration}</label>
                <Input type="number" min="0" value={formState.duration} onChange={(e) => setField("duration", e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.admin.fieldPrice}</label>
                <Input type="number" min="0" value={formState.price} onChange={(e) => setField("price", e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.admin.fieldCategory}</label>
                <Input value={formState.category} onChange={(e) => setField("category", e.target.value)} required />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={formState.isActive}
                onChange={(e) => setField("isActive", e.target.checked)}
                className="h-4 w-4 rounded border-gray-300"
              />
              {t.admin.fieldActive}
            </label>
            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? t.admin.saving : t.admin.save}
              </Button>
              <Button type="button" variant="outline" onClick={closeForm} disabled={isSaving}>
                {t.admin.cancel}
              </Button>
            </div>
          </form>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">{t.admin.service}</TableHead>
                  <TableHead>{t.admin.fieldPrice}</TableHead>
                  <TableHead>{t.admin.status}</TableHead>
                  <TableHead className="text-right pr-6">{t.admin.action}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {services?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                      {t.admin.noServices}
                    </TableCell>
                  </TableRow>
                ) : services?.map((service) => (
                  <TableRow key={service.id}>
                    <TableCell className="pl-6">
                      <div className="font-medium text-foreground">{service.name}</div>
                      {service.nameFr && <div className="text-xs text-muted-foreground">{service.nameFr}</div>}
                      <div className="text-xs text-muted-foreground">{service.category}</div>
                    </TableCell>
                    <TableCell className="font-medium">{formatFcfa(service.price)}</TableCell>
                    <TableCell>
                      {service.isActive ? (
                        <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">{t.admin.active}</Badge>
                      ) : (
                        <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-200">{t.admin.inactive}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => openEdit(service)}>
                        <Pencil size={14} className="mr-1.5" /> {t.admin.edit}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Admin() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));

  const handleLogin = (newToken: string) => {
    setToken(newToken);
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setAuthTokenGetter(null);
    setToken(null);
  };

  if (!token) {
    return <AdminLogin onLogin={handleLogin} />;
  }

  return <AdminDashboard token={token} onLogout={handleLogout} />;
}
