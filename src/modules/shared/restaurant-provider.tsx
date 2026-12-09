import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi,useNavigate } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { operationsQuery } from '@/lib/cloud/queries';
import { mutateOperation } from '@/lib/cloud/operations.functions';
import type { CloudMutation } from '@/lib/cloud/contracts';
import type { QueueStatus, ReservationStatus, RestaurantState, TableStatus } from './types';
const route=getRouteApi('/_authenticated');
type Snapshot=Awaited<ReturnType<typeof import('@/lib/cloud/operations.functions').getOperations>>;
interface RestaurantContextValue {
 state:RestaurantState; snapshot:Snapshot; restaurantId:string; canWrite:boolean;
 run:(input:CloudMutation)=>Promise<boolean>;
 addTable:(input:{number:number;capacity:number;area:string})=>Promise<boolean>;
 setTableStatus:(tableId:string,status:TableStatus)=>Promise<boolean>;
 addReservation:(input:{guestName:string;time:string;partySize:number;status:ReservationStatus})=>Promise<boolean>;
 setReservationStatus:(id:string,status:ReservationStatus)=>Promise<boolean>;
 addQueueEntry:(input:{guestName:string;partySize:number})=>Promise<boolean>;
 setQueueStatus:(id:string,status:QueueStatus)=>Promise<boolean>;
}
const RestaurantContext=createContext<RestaurantContextValue|null>(null);
export function RestaurantProvider({children}:{children:ReactNode}){
 const {restaurant}=route.useSearch(); const {data:snapshot}=useSuspenseQuery(operationsQuery(restaurant));
 const navigate=useNavigate();const client=useQueryClient(); const mutate=useServerFn(mutateOperation);
 const value=useMemo<RestaurantContextValue|null>(()=>{
  if(!snapshot.state||!snapshot.restaurant)return null;
  const restaurantId=snapshot.restaurant.id;
  const run=async(input:CloudMutation)=>{try{await mutate({data:input});await client.invalidateQueries({queryKey:['operations']});return true;}catch(error){toast.error(error instanceof Error?error.message:'Não foi possível salvar.');return false;}};
  return {state:snapshot.state,snapshot,restaurantId,canWrite:snapshot.role==='admin'||snapshot.role==='operator',run,
   addTable:input=>run({kind:'addTable',restaurantId,...input}),
   setTableStatus:(id,status)=>run({kind:'tableStatus',restaurantId,id,status}),
   addReservation:input=>run({kind:'addReservation',restaurantId,customer_name:input.guestName,party_size:input.partySize,time:input.time,status:input.status}),
   setReservationStatus:(id,status)=>run({kind:'reservationStatus',restaurantId,id,status}),
   addQueueEntry:input=>run({kind:'addQueue',restaurantId,customer_name:input.guestName,party_size:input.partySize}),
   setQueueStatus:(id,status)=>run({kind:'queueStatus',restaurantId,id,status})};
 },[snapshot,client,mutate]);
 if(!value)return <section className="mx-auto max-w-lg px-6 py-20"><h1 className="font-display text-2xl font-semibold">Acesso ao restaurante pendente</h1><p className="mt-4 text-muted-foreground">Sua conta ainda não está vinculada a um restaurante. Solicite o vínculo ao responsável pelo MesaFlow AI.</p><Button className="mt-6" variant="outline" onClick={async()=>{await client.cancelQueries();client.clear();await supabase.auth.signOut();await navigate({to:"/auth",replace:true});}}>Sair</Button></section>;
 return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>;
}
export function useRestaurant(){const value=useContext(RestaurantContext);if(!value)throw new Error('RestaurantProvider ausente');return value;}
