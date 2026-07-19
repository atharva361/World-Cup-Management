import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { 
  useListGates, 
  useCreateGate, 
  useUpdateGate, 
  useDeleteGate, 
  getListGatesQueryKey,
  useListStadiums,
  Gate
} from '@workspace/api-client-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Plus, Edit2, Trash2, ArrowRightLeft, ArrowRight, ArrowLeft } from 'lucide-react';

const gateSchema = z.object({
  stadiumId: z.coerce.number().min(1, "Stadium is required"),
  gateLabel: z.string().min(1, "Gate label is required"),
  type: z.enum(['entry', 'exit', 'both']),
  status: z.enum(['open', 'closed', 'restricted']).default('open'),
  capacity: z.coerce.number().min(1, "Capacity required"),
  currentFlow: z.coerce.number().min(0).default(0)
});

type GateFormValues = z.infer<typeof gateSchema>;

export default function GatesPage() {
  const queryClient = useQueryClient();
  const { data: gates, isLoading: gatesLoading } = useListGates();
  const { data: stadiums } = useListStadiums();
  
  const createMutation = useCreateGate();
  const updateMutation = useUpdateGate();
  const deleteMutation = useDeleteGate();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<GateFormValues>({
    resolver: zodResolver(gateSchema),
    defaultValues: {
      stadiumId: 0, gateLabel: "", type: 'entry', status: 'closed', capacity: 1000, currentFlow: 0
    }
  });

  const onSubmit = (values: GateFormValues) => {
    if (editingId) {
      updateMutation.mutate({ gateId: editingId, data: values }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGatesQueryKey() });
          toast.success("Gate updated");
          setIsDialogOpen(false);
        }
      });
    } else {
      createMutation.mutate({ data: values }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGatesQueryKey() });
          toast.success("Gate added");
          setIsDialogOpen(false);
        }
      });
    }
  };

  const openCreateDialog = () => {
    setEditingId(null);
    form.reset({ stadiumId: stadiums?.[0]?.id || 0, gateLabel: "", type: 'both', status: 'closed', capacity: 1000, currentFlow: 0 });
    setIsDialogOpen(true);
  };

  const openEditDialog = (gate: Gate) => {
    setEditingId(gate.id);
    form.reset({
      stadiumId: gate.stadiumId,
      gateLabel: gate.gateLabel,
      type: gate.type,
      status: gate.status,
      capacity: gate.capacity,
      currentFlow: gate.currentFlow
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this gate?")) {
      deleteMutation.mutate({ gateId: id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGatesQueryKey() });
          toast.success("Gate deleted");
        }
      });
    }
  };

  const toggleGateStatus = (gate: Gate, isOpen: boolean) => {
    updateMutation.mutate({ 
      gateId: gate.id, 
      data: { status: isOpen ? 'open' : 'closed' } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGatesQueryKey() });
      }
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'entry': return <ArrowRight className="h-4 w-4 text-green-500" />;
      case 'exit': return <ArrowLeft className="h-4 w-4 text-red-500" />;
      case 'both': return <ArrowRightLeft className="h-4 w-4 text-blue-500" />;
      default: return null;
    }
  };

  // Group gates by stadium
  const gatesByStadium = gates?.reduce((acc, gate) => {
    const sId = gate.stadiumId;
    if (!acc[sId]) acc[sId] = [];
    acc[sId].push(gate);
    return acc;
  }, {} as Record<number, Gate[]>) || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Access Gates</h1>
          <p className="text-muted-foreground">Manage stadium entry points and flow control.</p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-create-gate">
          <Plus className="mr-2 h-4 w-4" /> Add Gate
        </Button>
      </div>

      {gatesLoading ? (
        <div className="text-center py-12">Loading gates data...</div>
      ) : Object.keys(gatesByStadium).length === 0 ? (
        <Card>
          <CardContent className="text-center py-12 text-muted-foreground">No gates configured.</CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {Object.entries(gatesByStadium).map(([stadiumId, stadiumGates]) => {
            const stadium = stadiums?.find(s => s.id === Number(stadiumId));
            return (
              <Card key={stadiumId} className="overflow-hidden">
                <CardHeader className="bg-muted/30 border-b py-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    {stadium?.name || `Stadium #${stadiumId}`}
                    <Badge variant="secondary" className="ml-2 font-mono">{stadiumGates.length} gates</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-6">Gate ID</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Flow Rate</TableHead>
                        <TableHead className="text-right pr-6">Quick Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stadiumGates.map(gate => (
                        <TableRow key={gate.id}>
                          <TableCell className="pl-6 font-mono font-bold">{gate.gateLabel}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 capitalize text-xs font-medium">
                              {getTypeIcon(gate.type)}
                              {gate.type}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={gate.status === 'open' ? 'success' : gate.status === 'restricted' ? 'warning' : 'destructive'} className="uppercase text-[10px]">
                              {gate.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            <span className={gate.currentFlow > gate.capacity * 0.8 ? "text-destructive font-bold" : ""}>
                              {gate.currentFlow}
                            </span> / {gate.capacity} p/h
                          </TableCell>
                          <TableCell className="text-right pr-6">
                            <div className="flex items-center justify-end gap-4">
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">Open</span>
                                <Switch 
                                  checked={gate.status === 'open'} 
                                  onCheckedChange={(c) => toggleGateStatus(gate, c)}
                                />
                              </div>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditDialog(gate)}>
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(gate.id)}>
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
            );
          })}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Gate" : "Add Gate"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                  name="gateLabel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Gate Label (e.g. North-A)</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="entry">Entry Only</SelectItem>
                          <SelectItem value="exit">Exit Only</SelectItem>
                          <SelectItem value="both">Both</SelectItem>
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
                  name="capacity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Flow Capacity (p/h)</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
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
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="closed">Closed</SelectItem>
                          <SelectItem value="restricted">Restricted</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              {editingId && (
                <FormField
                  control={form.control}
                  name="currentFlow"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Current Flow (Simulation)</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <Button type="submit" className="w-full mt-4" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingId ? "Save Changes" : "Create Gate"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
