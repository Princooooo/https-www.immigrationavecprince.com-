import { useState } from "react";
import { useGetAdminStats, useListAppointments, useUpdateAppointment, getListAppointmentsQueryKey, getGetAdminStatsQueryKey } from "@workspace/api-client-react";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatFcfa } from "@/lib/utils";
import { format } from "date-fns";
import { Users, Calendar as CalendarIcon, CheckCircle, DollarSign, Clock, Lock, LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { AppointmentUpdateStatus } from "@workspace/api-client-react";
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
      </div>
    </div>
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
