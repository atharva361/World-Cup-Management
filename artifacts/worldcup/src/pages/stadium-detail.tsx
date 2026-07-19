import React from 'react';
import { useParams, Link } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { 
  useGetStadium, 
  getGetStadiumQueryKey,
  useGetStadiumGates,
  getGetStadiumGatesQueryKey,
  useGetStadiumAlerts,
  getGetStadiumAlertsQueryKey,
  useUpdateGate,
  Gate
} from '@workspace/api-client-react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Users, ShieldAlert, DoorOpen, MapPin, AlertTriangle } from 'lucide-react';

export default function StadiumDetailPage() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  const queryClient = useQueryClient();

  const { data: stadium, isLoading: stadiumLoading } = useGetStadium(id, { 
    query: { enabled: !!id, queryKey: getGetStadiumQueryKey(id) } 
  });
  
  const { data: gates, isLoading: gatesLoading } = useGetStadiumGates(id, { 
    query: { enabled: !!id, queryKey: getGetStadiumGatesQueryKey(id) } 
  });
  
  const { data: alerts, isLoading: alertsLoading } = useGetStadiumAlerts(id, { 
    query: { enabled: !!id, queryKey: getGetStadiumAlertsQueryKey(id) } 
  });

  const updateGateMutation = useUpdateGate();

  const toggleGate = (gate: Gate, isOpen: boolean) => {
    updateGateMutation.mutate({ gateId: gate.id, data: { status: isOpen ? 'open' : 'closed' } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetStadiumGatesQueryKey(id) });
      }
    });
  };

  if (stadiumLoading) {
    return <div className="space-y-6">
      <Skeleton className="h-10 w-32 mb-8" />
      <Skeleton className="h-32 w-full" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>;
  }

  if (!stadium) {
    return <div className="py-12 text-center text-muted-foreground">Stadium not found.</div>;
  }

  const occupancyPercent = stadium.capacity > 0 ? (stadium.currentOccupancy / stadium.capacity) * 100 : 0;
  const isHighOccupancy = occupancyPercent > 90;

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-2 -ml-3 text-muted-foreground">
          <Link href="/stadiums">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Stadiums
          </Link>
        </Button>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{stadium.name}</h1>
            <div className="flex items-center gap-2 mt-2 text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>{stadium.city}, {stadium.country}</span>
              <span className="text-border px-2">|</span>
              <Badge variant={stadium.status === 'active' ? 'success' : 'secondary'} className="uppercase text-[10px]">
                {stadium.status.replace('_', ' ')}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Main Status Card */}
        <Card className="md:col-span-2 bg-primary text-primary-foreground overflow-hidden relative">
          <div className="absolute top-0 right-0 -mt-16 -mr-16 text-primary-foreground/5">
            <Users className="w-64 h-64" />
          </div>
          <CardHeader className="relative z-10 pb-2">
            <CardTitle className="text-primary-foreground/80 flex items-center gap-2">
              <Users className="h-5 w-5" /> Current Occupancy
            </CardTitle>
          </CardHeader>
          <CardContent className="relative z-10">
            <div className="text-5xl font-mono font-bold tracking-tight mb-2">
              {stadium.currentOccupancy.toLocaleString()}
            </div>
            <div className="text-primary-foreground/70 font-mono mb-6">
              / {stadium.capacity.toLocaleString()} Total Capacity
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold font-mono">
                <span>{occupancyPercent.toFixed(1)}%</span>
                {isHighOccupancy && <span className="text-destructive flex items-center gap-1 animate-pulse"><AlertTriangle className="h-3 w-3" /> CRITICAL LEVEL</span>}
              </div>
              <Progress 
                value={occupancyPercent} 
                className="bg-primary-foreground/20 h-3" 
                indicatorClassName={isHighOccupancy ? "bg-destructive" : "bg-primary-foreground"} 
              />
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <DoorOpen className="h-4 w-4" /> Gate Operations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-mono font-bold">
                {gates?.filter(g => g.status === 'open').length || 0}
                <span className="text-sm font-normal text-muted-foreground ml-2">/ {gates?.length || 0} Open</span>
              </div>
            </CardContent>
          </Card>
          <Card className={alerts && alerts.length > 0 ? "border-destructive/50" : ""}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <ShieldAlert className="h-4 w-4" /> Active Incidents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-mono font-bold ${alerts && alerts.length > 0 ? "text-destructive" : ""}`}>
                {alerts?.length || 0}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Gates List */}
        <Card className="h-[500px] flex flex-col">
          <CardHeader className="border-b bg-muted/20">
            <div className="flex items-center justify-between">
              <CardTitle>Access Control</CardTitle>
              <Button variant="outline" size="sm" asChild>
                <Link href="/gates">Manage All</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-auto flex-1">
            {gatesLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading gates...</div>
            ) : gates?.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">No gates configured for this stadium.</div>
            ) : (
              <div className="divide-y">
                {gates?.map(gate => (
                  <div key={gate.id} className="p-4 flex items-center justify-between hover:bg-muted/10 transition-colors">
                    <div>
                      <div className="font-bold font-mono text-lg">{gate.gateLabel}</div>
                      <div className="text-xs text-muted-foreground uppercase mt-1 tracking-wider">Type: {gate.type}</div>
                      <div className="text-xs font-mono text-muted-foreground mt-1">Flow: {gate.currentFlow} / {gate.capacity} p/h</div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge variant={gate.status === 'open' ? 'success' : gate.status === 'restricted' ? 'warning' : 'destructive'} className="uppercase text-[10px]">
                        {gate.status}
                      </Badge>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs font-medium">{gate.status === 'open' ? 'OPEN' : 'CLOSED'}</span>
                        <Switch 
                          checked={gate.status === 'open'} 
                          onCheckedChange={(c) => toggleGate(gate, c)}
                          disabled={updateGateMutation.isPending}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Alerts Feed */}
        <Card className="h-[500px] flex flex-col border-destructive/20">
          <CardHeader className="border-b bg-destructive/5">
             <div className="flex items-center justify-between">
              <CardTitle className="text-destructive flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" /> Local Alerts
              </CardTitle>
              <Button variant="outline" size="sm" asChild>
                <Link href="/alerts">Command Center</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-4 overflow-auto flex-1 space-y-4">
            {alertsLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading alerts...</div>
            ) : alerts?.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
                <ShieldAlert className="h-12 w-12 mb-4" />
                <p>No active incidents at this location.</p>
              </div>
            ) : (
              alerts?.map(alert => (
                <div key={alert.id} className="p-3 border border-border/50 bg-card rounded-md shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <Badge variant={
                      alert.severity === 'critical' ? 'destructive' : 
                      alert.severity === 'high' ? 'warning' : 'secondary'
                    } className="uppercase text-[10px]">
                      {alert.severity} • {alert.type}
                    </Badge>
                    <span className="text-xs font-mono text-muted-foreground">{format(new Date(alert.createdAt), 'HH:mm:ss')}</span>
                  </div>
                  <p className="text-sm font-medium">{alert.message}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
