import React from "react";
import { 
  useGetDashboardSummary, 
  useListStadiums, 
  useListCrowdAlerts,
  useGetLiveMatches
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, MapPin, Users, ShieldAlert, AlertTriangle, DoorOpen } from "lucide-react";
import { getFlagEmoji } from "@/lib/utils";

export default function DashboardPage() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: stadiums, isLoading: stadiumsLoading } = useListStadiums();
  const { data: alerts, isLoading: alertsLoading } = useListCrowdAlerts({ status: 'active' });
  const { data: liveMatches, isLoading: liveMatchesLoading } = useGetLiveMatches();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Operations Command</h1>
          <p className="text-muted-foreground">Tournament overview and real-time alerts</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground font-mono bg-card px-3 py-1.5 border rounded-md shadow-sm">
          <span className="flex h-2 w-2 rounded-full bg-destructive animate-pulse"></span>
          LIVE DATA STREAM
        </div>
      </div>

      {/* Key Stats Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Capacity</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            {summaryLoading ? <Skeleton className="h-8 w-20" /> : (
              <>
                <div className="text-2xl font-bold font-mono">
                  {summary?.currentOccupancy.toLocaleString()} <span className="text-muted-foreground text-sm font-normal">/ {summary?.totalCapacity.toLocaleString()}</span>
                </div>
                <Progress 
                  value={summary && summary.totalCapacity > 0 ? (summary.currentOccupancy / summary.totalCapacity) * 100 : 0} 
                  className="mt-2" 
                />
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Matches</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            {summaryLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="text-2xl font-bold font-mono">
                {summary?.matchesLive} <span className="text-muted-foreground text-sm font-normal">live now</span>
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {summary?.matchesScheduled} scheduled today
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Gate Status</CardTitle>
            <DoorOpen className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            {summaryLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="text-2xl font-bold font-mono text-[#38b000]">
                {summary?.openGates} <span className="text-muted-foreground text-sm font-normal">open</span>
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {summary?.closedGates} gates closed
            </p>
          </CardContent>
        </Card>

        <Card className={summary?.criticalAlerts ? "border-destructive/50 bg-destructive/5" : ""}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Alerts</CardTitle>
            <ShieldAlert className={cn("h-4 w-4", summary?.criticalAlerts ? "text-destructive" : "text-muted-foreground")} aria-hidden="true" />
          </CardHeader>
          <CardContent>
            {summaryLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="flex items-baseline gap-2">
                <div className="text-2xl font-bold font-mono text-destructive">
                  {summary?.criticalAlerts} <span className="text-muted-foreground text-sm font-normal">critical</span>
                </div>
                <div className="text-xl font-bold font-mono">
                  / {summary?.activeAlerts} <span className="text-muted-foreground text-sm font-normal">total</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        {/* Live Matches Widget */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Live Matches</CardTitle>
            <CardDescription>Real-time scoreboard</CardDescription>
          </CardHeader>
          <CardContent>
            {liveMatchesLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : liveMatches && liveMatches.length > 0 ? (
              <div className="space-y-4">
                {liveMatches.map(match => (
                  <div key={match.id} className="flex items-center justify-between p-4 border rounded-lg bg-muted/20">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="flex flex-col items-center gap-1 w-1/3">
                        <span className="text-3xl" aria-hidden="true">{getFlagEmoji(match.homeTeamCountryCode || '')}</span>
                        <span className="font-semibold text-sm truncate w-full text-center">{match.homeTeamName}</span>
                      </div>
                      <div className="flex flex-col items-center justify-center w-1/3">
                        <Badge variant="destructive" className="mb-2 uppercase text-[10px] px-1.5 py-0">LIVE</Badge>
                        <div className="text-3xl font-mono font-bold tracking-widest bg-card px-4 py-1 rounded border shadow-sm">
                          {match.homeScore ?? 0} - {match.awayScore ?? 0}
                        </div>
                        <span className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {match.stadiumName}
                        </span>
                      </div>
                      <div className="flex flex-col items-center gap-1 w-1/3">
                        <span className="text-3xl" aria-hidden="true">{getFlagEmoji(match.awayTeamCountryCode || '')}</span>
                        <span className="font-semibold text-sm truncate w-full text-center">{match.awayTeamName}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground border border-dashed rounded-lg bg-muted/10">
                <Trophy className="h-8 w-8 mb-2 opacity-50" />
                <p>No matches currently live</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stadium Occupancy */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Stadium Occupancy</CardTitle>
            <CardDescription>Live crowd volume</CardDescription>
          </CardHeader>
          <CardContent>
            {stadiumsLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : stadiums && stadiums.length > 0 ? (
              <div className="space-y-5">
                {stadiums.slice(0, 5).map(stadium => {
                  const percent = stadium.capacity > 0 ? (stadium.currentOccupancy / stadium.capacity) * 100 : 0;
                  const isHigh = percent >= 90;
                  return (
                    <div key={stadium.id} className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium truncate">{stadium.name}</span>
                        <span className="font-mono text-muted-foreground">
                          {(stadium.currentOccupancy / 1000).toFixed(1)}k / {(stadium.capacity / 1000).toFixed(1)}k
                        </span>
                      </div>
                      <Progress 
                        value={percent} 
                        indicatorClassName={isHigh ? 'bg-destructive' : 'bg-primary'} 
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No stadium data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Critical Alerts */}
      <Card className="border-destructive/20">
        <CardHeader className="bg-destructive/5 pb-4 border-b border-destructive/10">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" aria-hidden="true" />
            <CardTitle className="text-destructive">Active Alerts</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {alertsLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : alerts && alerts.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {alerts.slice(0, 6).map(alert => (
                <div key={alert.id} className="p-3 border rounded-md flex flex-col gap-2 bg-card">
                  <div className="flex items-start justify-between">
                    <Badge variant={alert.severity === 'critical' ? 'destructive' : alert.severity === 'high' ? 'warning' : 'secondary'} className="uppercase text-[10px]">
                      {alert.severity}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{new Date(alert.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-sm font-medium">{alert.message}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-auto">
                    <MapPin className="h-3 w-3" /> {alert.stadiumName}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No active alerts</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Ensure cn is imported
function cn(...classes: string[]) {
  return classes.filter(Boolean).join(" ");
}
