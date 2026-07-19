import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { 
  useListCrowdAlerts, 
  useCreateCrowdAlert, 
  useUpdateCrowdAlert, 
  useDeleteCrowdAlert, 
  getListCrowdAlertsQueryKey,
  useListStadiums
} from '@workspace/api-client-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ShieldAlert, AlertTriangle, CheckCircle2, MapPin, Clock, Plus, Trash2 } from 'lucide-react';

const alertSchema = z.object({
  stadiumId: z.coerce.number().min(1, "Stadium is required"),
  type: z.enum(['overcrowding', 'security', 'emergency', 'weather', 'medical']),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  message: z.string().min(5, "Message must be detailed")
});

type AlertFormValues = z.infer<typeof alertSchema>;

export default function AlertsPage() {
  const queryClient = useQueryClient();
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  
  const { data: alerts, isLoading: alertsLoading } = useListCrowdAlerts();
  const { data: stadiums } = useListStadiums();
  
  const createMutation = useCreateCrowdAlert();
  const updateMutation = useUpdateCrowdAlert();
  const deleteMutation = useDeleteCrowdAlert();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const form = useForm<AlertFormValues>({
    resolver: zodResolver(alertSchema),
    defaultValues: {
      stadiumId: 0, type: 'security', severity: 'medium', message: ""
    }
  });

  const onSubmit = (values: AlertFormValues) => {
    createMutation.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCrowdAlertsQueryKey() });
        toast.success("Alert dispatched successfully");
        setIsDialogOpen(false);
      }
    });
  };

  const handleResolve = (id: number) => {
    updateMutation.mutate({ alertId: id, data: { status: 'resolved' } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCrowdAlertsQueryKey() });
        toast.success("Alert marked as resolved");
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this alert log?")) {
      deleteMutation.mutate({ alertId: id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCrowdAlertsQueryKey() });
          toast.success("Alert deleted");
        }
      });
    }
  };

  const filteredAlerts = alerts?.filter(a => {
    if (filterSeverity !== "all" && a.severity !== filterSeverity) return false;
    return true;
  }).sort((a, b) => {
    if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-destructive flex items-center gap-2">
            <ShieldAlert className="h-8 w-8" /> Alert Center
          </h1>
          <p className="text-muted-foreground">Monitor and dispatch crowd and safety alerts.</p>
        </div>
        <Button variant="destructive" onClick={() => { form.reset(); setIsDialogOpen(true); }} data-testid="button-create-alert">
          <Plus className="mr-2 h-4 w-4" /> Dispatch Alert
        </Button>
      </div>

      <Tabs value={filterSeverity} onValueChange={setFilterSeverity} className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="all">All Alerts</TabsTrigger>
          <TabsTrigger value="critical" className="text-destructive data-[state=active]:bg-destructive data-[state=active]:text-white">Critical</TabsTrigger>
          <TabsTrigger value="high">High</TabsTrigger>
          <TabsTrigger value="medium">Medium</TabsTrigger>
          <TabsTrigger value="low">Low</TabsTrigger>
        </TabsList>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {alertsLoading ? (
            <div className="col-span-full text-center py-8">Loading alerts...</div>
          ) : filteredAlerts?.length === 0 ? (
            <div className="col-span-full text-center py-12 text-muted-foreground bg-card rounded-lg border border-dashed">
              No alerts found for this filter.
            </div>
          ) : filteredAlerts?.map(alert => (
            <Card key={alert.id} className={`overflow-hidden transition-all ${alert.status === 'active' ? (alert.severity === 'critical' ? 'border-destructive bg-destructive/5' : 'border-border/80') : 'opacity-70 bg-muted/30 grayscale-[50%]'}`}>
              <CardHeader className="p-4 pb-2">
                <div className="flex justify-between items-start">
                  <div className="flex gap-2">
                    <Badge variant={
                      alert.status === 'resolved' ? 'outline' :
                      alert.severity === 'critical' ? 'destructive' : 
                      alert.severity === 'high' ? 'warning' : 
                      alert.severity === 'medium' ? 'secondary' : 'default'
                    } className="uppercase text-[10px]">
                      {alert.severity}
                    </Badge>
                    <Badge variant="outline" className="uppercase text-[10px] bg-background">
                      {alert.type}
                    </Badge>
                  </div>
                  {alert.status === 'active' ? (
                    <span className="flex h-3 w-3 relative">
                      {alert.severity === 'critical' && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>}
                      <span className={`relative inline-flex rounded-full h-3 w-3 ${alert.severity === 'critical' ? 'bg-destructive' : 'bg-orange-500'}`}></span>
                    </span>
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-2">
                <p className="font-semibold text-lg leading-tight mb-4">{alert.message}</p>
                <div className="flex flex-col gap-1.5 text-xs text-muted-foreground font-mono">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{alert.stadiumName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{format(new Date(alert.createdAt), 'HH:mm:ss')}</span>
                    </div>
                    {alert.status === 'resolved' && alert.resolvedAt && (
                      <span className="text-green-600">Resolved at {format(new Date(alert.resolvedAt), 'HH:mm')}</span>
                    )}
                  </div>
                </div>
                
                <div className="mt-4 flex gap-2">
                  {alert.status === 'active' && (
                    <Button size="sm" className="w-full" onClick={() => handleResolve(alert.id)}>
                      Mark Resolved
                    </Button>
                  )}
                  <Button variant="outline" size="sm" className="px-2 text-destructive hover:bg-destructive hover:text-white" onClick={() => handleDelete(alert.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </Tabs>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" /> Dispatch Alert
            </DialogTitle>
            <DialogDescription>Broadcast a safety or operations alert to the command center.</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="stadiumId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value ? String(field.value) : undefined}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select affected stadium" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {stadiums?.map(s => (
                          <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Incident Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="overcrowding">Overcrowding</SelectItem>
                          <SelectItem value="security">Security</SelectItem>
                          <SelectItem value="emergency">Emergency</SelectItem>
                          <SelectItem value="medical">Medical</SelectItem>
                          <SelectItem value="weather">Weather</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="severity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Severity</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Select severity" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="critical" className="text-destructive font-bold">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Incident Details</FormLabel>
                    <FormControl><Textarea placeholder="Describe the incident clearly..." className="resize-none" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" variant="destructive" className="w-full mt-4" disabled={createMutation.isPending}>
                Dispatch Alert
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
