import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { 
  useListMatches, 
  useCreateMatch, 
  useUpdateMatch, 
  useDeleteMatch, 
  getListMatchesQueryKey,
  useListTeams,
  useListStadiums,
  Match
} from '@workspace/api-client-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit2, Trash2, MapPin, Calendar, Clock } from 'lucide-react';
import { getFlagEmoji } from '@/lib/utils';

const matchSchema = z.object({
  homeTeamId: z.coerce.number().min(1, "Required"),
  awayTeamId: z.coerce.number().min(1, "Required"),
  stadiumId: z.coerce.number().min(1, "Required"),
  scheduledAt: z.string().min(1, "Required"),
  status: z.enum(['scheduled', 'live', 'completed', 'cancelled']).default('scheduled'),
  homeScore: z.coerce.number().nullable().optional(),
  awayScore: z.coerce.number().nullable().optional(),
  stage: z.enum(['group', 'round_of_16', 'quarterfinal', 'semifinal', 'final']),
  groupName: z.string().optional()
});

type MatchFormValues = z.infer<typeof matchSchema>;

export default function MatchesPage() {
  const queryClient = useQueryClient();
  const [filterStage, setFilterStage] = useState<string>("all");
  
  const { data: matches, isLoading: matchesLoading } = useListMatches(filterStage !== "all" ? { stage: filterStage } : undefined);
  const { data: teams } = useListTeams();
  const { data: stadiums } = useListStadiums();
  
  const createMutation = useCreateMatch();
  const updateMutation = useUpdateMatch();
  const deleteMutation = useDeleteMatch();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<MatchFormValues>({
    resolver: zodResolver(matchSchema),
    defaultValues: {
      homeTeamId: 0, awayTeamId: 0, stadiumId: 0, scheduledAt: new Date().toISOString().slice(0, 16),
      status: 'scheduled', homeScore: null, awayScore: null, stage: 'group', groupName: ""
    }
  });

  const onSubmit = (values: MatchFormValues) => {
    // Basic validation
    if (values.homeTeamId === values.awayTeamId) {
      toast.error("Home and away teams cannot be the same");
      return;
    }

    if (editingId) {
      updateMutation.mutate({ matchId: editingId, data: values }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListMatchesQueryKey() });
          toast.success("Match updated");
          setIsDialogOpen(false);
        }
      });
    } else {
      createMutation.mutate({ data: values }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListMatchesQueryKey() });
          toast.success("Match scheduled");
          setIsDialogOpen(false);
        }
      });
    }
  };

  const openCreateDialog = () => {
    setEditingId(null);
    form.reset({ 
      homeTeamId: 0, awayTeamId: 0, stadiumId: 0, 
      scheduledAt: new Date().toISOString().slice(0, 16),
      status: 'scheduled', homeScore: null, awayScore: null, stage: 'group', groupName: ""
    });
    setIsDialogOpen(true);
  };

  const openEditDialog = (match: Match) => {
    setEditingId(match.id);
    form.reset({
      homeTeamId: match.homeTeamId,
      awayTeamId: match.awayTeamId,
      stadiumId: match.stadiumId,
      scheduledAt: new Date(match.scheduledAt).toISOString().slice(0, 16),
      status: match.status,
      homeScore: match.homeScore ?? null,
      awayScore: match.awayScore ?? null,
      stage: match.stage,
      groupName: match.groupName || ""
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this match?")) {
      deleteMutation.mutate({ matchId: id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListMatchesQueryKey() });
          toast.success("Match deleted");
        }
      });
    }
  };

  const updateScore = (id: number, homeScore: number, awayScore: number) => {
    updateMutation.mutate({ matchId: id, data: { homeScore, awayScore } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMatchesQueryKey() });
        toast.success("Score updated");
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Match Schedule</h1>
          <p className="text-muted-foreground">Tournament fixture operations and scoring.</p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-create-match">
          <Plus className="mr-2 h-4 w-4" /> Schedule Match
        </Button>
      </div>

      <Tabs value={filterStage} onValueChange={setFilterStage} className="w-full">
        <TabsList className="mb-4 flex flex-wrap h-auto justify-start">
          <TabsTrigger value="all">All Matches</TabsTrigger>
          <TabsTrigger value="group">Group Stage</TabsTrigger>
          <TabsTrigger value="round_of_16">Round of 16</TabsTrigger>
          <TabsTrigger value="quarterfinal">Quarterfinals</TabsTrigger>
          <TabsTrigger value="semifinal">Semifinals</TabsTrigger>
          <TabsTrigger value="final">Final</TabsTrigger>
        </TabsList>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {matchesLoading ? (
            <div className="col-span-full text-center py-8">Loading matches...</div>
          ) : matches?.length === 0 ? (
            <div className="col-span-full text-center py-12 text-muted-foreground bg-card rounded-lg border border-dashed">
              No matches found for this stage.
            </div>
          ) : matches?.map(match => (
            <Card key={match.id} className="relative overflow-hidden group border-border/50 hover:border-border transition-colors">
              <CardHeader className="p-4 pb-0 flex flex-row items-start justify-between">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant={
                    match.status === 'live' ? 'destructive' : 
                    match.status === 'completed' ? 'secondary' : 
                    match.status === 'cancelled' ? 'outline' : 'default'
                  } className="uppercase text-[10px]">
                    {match.status}
                  </Badge>
                  <span className="uppercase tracking-wider font-semibold">{match.stage.replace(/_/g, ' ')}</span>
                  {match.groupName && <span className="font-mono bg-muted px-1.5 py-0.5 rounded">Gr {match.groupName}</span>}
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openEditDialog(match)}>
                    <Edit2 className="h-3 w-3" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleDelete(match.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-2 space-y-4">
                <div className="flex justify-between items-center px-2 py-4 bg-muted/20 rounded-lg">
                  <div className="flex flex-col items-center gap-1 w-2/5">
                    <span className="text-4xl" aria-hidden="true">{getFlagEmoji(match.homeTeamCountryCode || '')}</span>
                    <span className="font-bold text-sm text-center line-clamp-1">{match.homeTeamCountryCode || match.homeTeamName}</span>
                  </div>
                  
                  <div className="flex flex-col items-center justify-center w-1/5">
                    {match.status === 'scheduled' ? (
                      <span className="text-sm font-bold text-muted-foreground">VS</span>
                    ) : (
                      <div className="text-2xl font-mono font-black tracking-widest bg-background border px-3 py-1 rounded shadow-sm">
                        {match.homeScore ?? 0}-{match.awayScore ?? 0}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-col items-center gap-1 w-2/5">
                    <span className="text-4xl" aria-hidden="true">{getFlagEmoji(match.awayTeamCountryCode || '')}</span>
                    <span className="font-bold text-sm text-center line-clamp-1">{match.awayTeamCountryCode || match.awayTeamName}</span>
                  </div>
                </div>
                
                {match.status === 'live' && (
                  <div className="flex justify-center gap-2 border-t pt-3">
                    <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => updateScore(match.id, (match.homeScore ?? 0) + 1, match.awayScore ?? 0)}>
                      +1 {match.homeTeamCountryCode}
                    </Button>
                    <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => updateScore(match.id, match.homeScore ?? 0, (match.awayScore ?? 0) + 1)}>
                      +1 {match.awayTeamCountryCode}
                    </Button>
                  </div>
                )}
                
                <div className="flex flex-col gap-1.5 text-xs text-muted-foreground mt-4 pt-2 border-t border-dashed">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{format(new Date(match.scheduledAt), 'PPP')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5" />
                    <span className="truncate">{match.stadiumName}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </Tabs>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Match" : "Schedule Match"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="homeTeamId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Home Team</FormLabel>
                      <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value ? String(field.value) : undefined}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Select home team" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {teams?.map(t => (
                            <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="awayTeamId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Away Team</FormLabel>
                      <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value ? String(field.value) : undefined}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Select away team" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {teams?.map(t => (
                            <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="stadiumId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stadium</FormLabel>
                    <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value ? String(field.value) : undefined}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select stadium" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {stadiums?.map(s => (
                          <SelectItem key={s.id} value={String(s.id)}>{s.name} ({s.city})</SelectItem>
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
                  name="scheduledAt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date & Time</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="scheduled">Scheduled</SelectItem>
                          <SelectItem value="live">Live</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="stage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stage</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Select stage" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="group">Group Stage</SelectItem>
                          <SelectItem value="round_of_16">Round of 16</SelectItem>
                          <SelectItem value="quarterfinal">Quarterfinal</SelectItem>
                          <SelectItem value="semifinal">Semifinal</SelectItem>
                          <SelectItem value="final">Final</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="groupName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Group (optional)</FormLabel>
                      <FormControl><Input {...field} maxLength={1} className="uppercase" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              {form.watch("status") !== 'scheduled' && (
                <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                  <FormField
                    control={form.control}
                    name="homeScore"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Home Score</FormLabel>
                        <FormControl><Input type="number" {...field} value={field.value ?? ""} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="awayScore"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Away Score</FormLabel>
                        <FormControl><Input type="number" {...field} value={field.value ?? ""} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
              <Button type="submit" className="w-full mt-4" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingId ? "Save Match" : "Schedule Match"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
