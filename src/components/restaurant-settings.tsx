import { useState,type FormEvent } from 'react';
import { Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { useRestaurant } from '@/modules/shared/restaurant-provider';
import { Button } from './ui/button';
import { Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle,DialogTrigger } from './ui/dialog';
import { Label } from './ui/label';
import { Input } from './ui/input';
export function RestaurantSettings(){const {snapshot,state,restaurantId,run}=useRestaurant();const [open,setOpen]=useState(false);const [name,setName]=useState(state.restaurantName);const [busy,setBusy]=useState(false);if(snapshot.role!=='admin')return null;async function submit(e:FormEvent){e.preventDefault();setBusy(true);if(await run({kind:'restaurantName',restaurantId,name})){toast.success('Restaurante atualizado');setOpen(false);}setBusy(false);}return <Dialog open={open} onOpenChange={next=>{setName(state.restaurantName);setOpen(next);}}><DialogTrigger asChild><Button variant="ghost" size="icon" title="Editar restaurante" aria-label="Editar restaurante"><Pencil/></Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Editar restaurante</DialogTitle><DialogDescription>Alteração disponível para administradores deste restaurante.</DialogDescription></DialogHeader><form onSubmit={submit} className="grid gap-4"><Label htmlFor="restaurant-name">Nome do restaurante</Label><Input id="restaurant-name" maxLength={120} required value={name} onChange={e=>setName(e.target.value)}/><Button disabled={busy}>Salvar alterações</Button></form></DialogContent></Dialog>;}
