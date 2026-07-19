import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { 
  useListTeams, 
  useCreateTeam, 
  useUpdateTeam, 
  useDeleteTeam, 
  getListTeamsQueryKey,
  useGetTeamStandings,
  getGetTeamStandingsQueryKey,
  Team
} from '@workspace/api-client-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { getFlagEmoji } from '@/lib/utils';

const teamSchema = z.object({
  name: z.string().min(1, "Name is required"),
  country: z.string().min(1, "Country is required"),
  countryCode: z.string().min(2).max(3, "Must be 2 or 3 letters"),
  groupName: z.string().min(1, "Group is required"),
  wins: z.coerce.number().min(0).default(0),
  draws: z.coerce.number().min(0).default(0),
  losses: z.coerce.number().min(0).default(0),
  goalsFor: z.coerce.number().min(0).default(0),
  goalsAgainst: z.coerce.number().min(0).default(0),
  points: z.coerce.number().min(0).default(0),
  flagUrl: z.string().optional()
});

type TeamFormValues = z.infer<typeof teamSchema>;

export default function TeamsPage() {
  const queryClient = useQueryClient();
  const { data: teams, isLoading: teamsLoading } = useListTeams();
  const { data: standings, isLoading: standingsLoading } = useGetTeamStandings();
  
  const createMutation = useCreateTeam();
  const updateMutation = useUpdateTeam();
  const deleteMutation = useDeleteTeam();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<TeamFormValues>({
    resolver: zodResolver(teamSchema),
    defaultValues: {
      name: "", country: "", countryCode: "", groupName: "A", wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0
    }
  });

  const onSubmit = (values: TeamFormValues) => {
    if (editingId) {
      updateMutation.mutate({ teamId: editingId, data: values }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTeamsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetTeamStandingsQueryKey() });
          toast.success("Team updated successfully");
          setIsDialogOpen(false);
        }
      });
    } else {
      createMutation.mutate({ data: values }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTeamsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetTeamStandingsQueryKey() });
          toast.success("Team created successfully");
          setIsDialogOpen(false);
        }
      });
    }
  };

  const openCreateDialog = () => {
    setEditingId(null);
    form.reset({ name: "", country: "", countryCode: "", groupName: "A", wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 });
    setIsDialogOpen(true);
  };

  const openEditDialog = (team: Team) => {
    setEditingId(team.id);
    form.reset({
      name: team.name,
      country: team.country,
      countryCode: team.countryCode,
      groupName: team.groupName,
      wins: team.wins,
      draws: team.draws,
      losses: team.losses,
      goalsFor: team.goalsFor,
      goalsAgainst: team.goalsAgainst,
      points: team.points,
      flagUrl: team.flagUrl || ""
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this team?")) {
      deleteMutation.mutate({ teamId: id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTeamsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetTeamStandingsQueryKey() });
          toast.success("Team deleted");
        }
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Teams & Groups</h1>
          <p className="text-muted-foreground">Manage participating nations and standings.</p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-create-team">
          <Plus className="mr-2 h-4 w-4" /> Add Team
        </Button>
      </div>

      <Tabs defaultValue="standings" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="standings">Group Standings</TabsTrigger>
          <TabsTrigger value="all">All Teams</TabsTrigger>
        </TabsList>
        
        <TabsContent value="standings" className="space-y-6">
          {standingsLoading ? (
            <div className="text-center py-8">Loading standings...</div>
          ) : standings?.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8 text-muted-foreground">No standings available.</CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {standings?.map(group => (
                <Card key={group.groupName} className="overflow-hidden">
                  <CardHeader className="bg-muted/50 py-3 border-b">
                    <CardTitle className="text-lg">Group {group.groupName}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="w-[40px] text-center px-2">#</TableHead>
                          <TableHead>Team</TableHead>
                          <TableHead className="text-center px-2">P</TableHead>
                          <TableHead className="text-center px-2">GD</TableHead>
                          <TableHead className="text-center px-2 font-bold text-foreground">Pts</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {group.teams.map((team, idx) => (
                          <TableRow key={team.id}>
                            <TableCell className="text-center px-2 text-muted-foreground font-mono">{idx + 1}</TableCell>
                            <TableCell className="font-medium flex items-center gap-2">
                              <span className="text-lg" aria-hidden="true">{getFlagEmoji(team.countryCode)}</span>
                              <span className="truncate max-w-[100px]" title={team.name}>{team.countryCode}</span>
                            </TableCell>
                            <TableCell className="text-center px-2 font-mono">{team.wins + team.draws + team.losses}</TableCell>
                            <TableCell className="text-center px-2 font-mono">{team.goalsFor - team.goalsAgainst}</TableCell>
                            <TableCell className="text-center px-2 font-bold font-mono">{team.points}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="all">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Team</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Group</TableHead>
                    <TableHead>W-D-L</TableHead>
                    <TableHead>Goals</TableHead>
                    <TableHead>Points</TableHead>
                    <TableHead className="text-right pr-6">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teamsLoading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
                  ) : teams?.map(team => (
                    <TableRow key={team.id} data-testid={`row-team-${team.id}`}>
                      <TableCell className="pl-6">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl" aria-hidden="true">{getFlagEmoji(team.countryCode)}</span>
                          <div>
                            <div className="font-bold">{team.name}</div>
                            <div className="text-xs text-muted-foreground">{team.country}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-muted-foreground">{team.countryCode}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-muted font-bold text-xs">
                          {team.groupName}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{team.wins}-{team.draws}-{team.losses}</TableCell>
                      <TableCell className="font-mono text-xs">{team.goalsFor}:{team.goalsAgainst}</TableCell>
                      <TableCell className="font-bold font-mono">{team.points}</TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="outline" size="icon" onClick={() => openEditDialog(team)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="icon" className="text-destructive hover:bg-destructive/10" onClick={() => handleDelete(team.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Team" : "Add Team"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Country</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="countryCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Code (e.g. BR, FR)</FormLabel>
                      <FormControl><Input {...field} maxLength={3} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="groupName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Group</FormLabel>
                      <FormControl><Input {...field} maxLength={1} className="uppercase" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="wins"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>W</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="draws"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>D</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="losses"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>L</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="goalsFor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>GF</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="goalsAgainst"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>GA</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="points"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pts</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <Button type="submit" className="w-full mt-4" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingId ? "Save Changes" : "Create Team"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
