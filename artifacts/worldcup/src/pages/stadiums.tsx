import React, { useState } from 'react';
import { Link } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { 
  useListStadiums, 
  useCreateStadium, 
  useUpdateStadium, 
  useDeleteStadium, 
  getListStadiumsQueryKey,
  Stadium
} from '@workspace/api-client-react';

import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit2, Trash2, MapPin, Eye, Search } from 'lucide-react';

const stadiumSchema = z.object({
  name: z.string().min(1, "Name is required"),
  city: z.string().min(1, "City is required"),
  country: z.string().min(1, "Country is required"),
  capacity: z.coerce.number().min(1, "Capacity must be at least 1"),
  currentOccupancy: z.coerce.number().min(0).optional(),
  status: z.enum(['active', 'inactive', 'under_maintenance']).default('active'),
  imageUrl: z.string().optional()
});

type StadiumFormValues = z.infer<typeof stadiumSchema>;

export default function StadiumsPage() {
  const queryClient = useQueryClient();
  const { data: stadiums, isLoading } = useListStadiums();
  const createMutation = useCreateStadium();
  const updateMutation = useUpdateStadium();
  const deleteMutation = useDeleteStadium();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const form = useForm<StadiumFormValues>({
    resolver: zodResolver(stadiumSchema),
    defaultValues: {
      name: "", city: "", country: "", capacity: 50000, currentOccupancy: 0, status: 'active', imageUrl: ""
    }
  });

  const onSubmit = (values: StadiumFormValues) => {
    if (editingId) {
      updateMutation.mutate({ stadiumId: editingId, data: values }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListStadiumsQueryKey() });
          toast.success("Stadium updated successfully");
          setIsDialogOpen(false);
        }
      });
    } else {
      createMutation.mutate({ data: values }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListStadiumsQueryKey() });
          toast.success("Stadium created successfully");
          setIsDialogOpen(false);
        }
      });
    }
  };

  const openCreateDialog = () => {
    setEditingId(null);
    form.reset({ name: "", city: "", country: "", capacity: 50000, currentOccupancy: 0, status: 'active', imageUrl: "" });
    setIsDialogOpen(true);
  };

  const openEditDialog = (stadium: Stadium) => {
    setEditingId(stadium.id);
    form.reset({
      name: stadium.name,
      city: stadium.city,
      country: stadium.country,
      capacity: stadium.capacity,
      currentOccupancy: stadium.currentOccupancy,
      status: stadium.status,
      imageUrl: stadium.imageUrl || ""
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this stadium?")) {
      deleteMutation.mutate({ stadiumId: id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListStadiumsQueryKey() });
          toast.success("Stadium deleted");
        }
      });
    }
  };

  const filteredStadiums = stadiums?.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) || 
    s.city.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Stadiums</h1>
          <p className="text-muted-foreground">Manage tournament venues and capacity.</p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-create-stadium">
          <Plus className="mr-2 h-4 w-4" /> Add Stadium
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search stadiums..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="max-w-sm"
              data-testid="input-search-stadiums"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Stadium</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Occupancy</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">Loading stadiums...</TableCell>
                </TableRow>
              ) : filteredStadiums?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No stadiums found.</TableCell>
                </TableRow>
              ) : filteredStadiums?.map(stadium => {
                const percent = stadium.capacity > 0 ? (stadium.currentOccupancy / stadium.capacity) * 100 : 0;
                return (
                  <TableRow key={stadium.id} data-testid={`row-stadium-${stadium.id}`}>
                    <TableCell className="font-medium">
                      <Link href={`/stadiums/${stadium.id}`} className="hover:underline hover:text-primary font-bold tracking-tight">
                        {stadium.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-muted-foreground text-sm">
                        <MapPin className="h-3 w-3" />
                        {stadium.city}, {stadium.country}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={stadium.status === 'active' ? 'success' : stadium.status === 'under_maintenance' ? 'warning' : 'secondary'} className="uppercase tracking-wider text-[10px]">
                        {stadium.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="w-[200px]">
                      <div className="flex items-center justify-between text-xs mb-1 font-mono">
                        <span>{stadium.currentOccupancy.toLocaleString()}</span>
                        <span className="text-muted-foreground">{stadium.capacity.toLocaleString()}</span>
                      </div>
                      <Progress value={percent} indicatorClassName={percent > 90 ? "bg-destructive" : percent > 75 ? "bg-[#ffba08]" : "bg-primary"} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="outline" size="icon" asChild>
                          <Link href={`/stadiums/${stadium.id}`} data-testid={`link-stadium-${stadium.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button variant="outline" size="icon" onClick={() => openEditDialog(stadium)} data-testid={`btn-edit-${stadium.id}`}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="icon" className="text-destructive hover:bg-destructive/10" onClick={() => handleDelete(stadium.id)} data-testid={`btn-delete-${stadium.id}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Stadium" : "Add Stadium"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stadium Name</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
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
                  name="capacity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Capacity</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="currentOccupancy"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Current Occupancy</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="under_maintenance">Under Maintenance</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full mt-4" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingId ? "Save Changes" : "Create Stadium"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
