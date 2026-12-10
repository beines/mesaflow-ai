import { useEffect,useState } from 'react';
import { Outlet, getRouteApi, useNavigate, useRouterState } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { AppSidebar } from './app-sidebar';
import { SidebarInset,SidebarProvider,SidebarTrigger } from './ui/sidebar';
import { Button } from './ui/button';
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from './ui/select';
import { RestaurantSettings } from './restaurant-settings';
import { RestaurantProvider,useRestaurant } from '@/modules/shared/restaurant-provider';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
const route=getRouteApi('/_authenticated');
function Shell(){
 const {state,snapshot,canWrite}=useRestaurant();const client=useQueryClient();const navigate=useNavigate();const pathname=useRouterState({select:router=>router.location.pathname});
 async function signOut(){await client.cancelQueries();client.clear();await supabase.auth.signOut();await navigate({to:'/auth',replace:true});}
 return <SidebarProvider><AppSidebar/><SidebarInset className="min-w-0"><header className="sticky top-0 z-20 flex min-h-14 flex-wrap items-center gap-2 border-b bg-background/95 px-3 py-2 backdrop-blur-sm sm:px-6"><SidebarTrigger aria-label="Abrir ou recolher o menu"/>
 {snapshot.restaurants.length>1?<Select value={snapshot.restaurant?.id ?? ''} onValueChange={id=>{void navigate({to:'.',search:prev=>({...prev,restaurant:id})});}}><SelectTrigger className="w-48" aria-label="Restaurante"><SelectValue/></SelectTrigger><SelectContent>{snapshot.restaurants.map(r=><SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent></Select>:<p className="min-w-0 flex-1 truncate text-sm font-medium">{state.restaurantName}</p>}
 <RestaurantSettings/><span className="text-xs text-muted-foreground">{canWrite?'Cloud':'Somente leitura'}</span><span className="ml-auto hidden text-sm tabular-nums sm:block">{state.now}</span><Button variant="ghost" size="icon" title="Atualizar dados" aria-label="Atualizar dados" onClick={()=>void client.invalidateQueries({queryKey:['operations']})}><RefreshCw/></Button><Button variant="ghost" size="icon" title="Sair" aria-label="Sair" onClick={()=>void signOut()}><LogOut/></Button></header>
 <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-6 sm:px-6 sm:py-8">{pathname==='/admin'?<Outlet/>:<fieldset disabled={!canWrite} className="min-w-0 border-0 p-0"><Outlet/></fieldset>}</main></SidebarInset></SidebarProvider>;
}
function PlatformAdminShell(){
 const pathname=useRouterState({select:router=>router.location.pathname});const navigate=useNavigate();const client=useQueryClient();
 useEffect(()=>{if(pathname!=='/admin')void navigate({to:'/admin',replace:true});},[pathname,navigate]);
 async function signOut(){await client.cancelQueries();client.clear();await supabase.auth.signOut();await navigate({to:'/auth',replace:true});}
 return <div className="min-h-screen bg-background"><header className="flex items-center justify-between border-b px-4 py-4"><p className="font-display font-semibold">MesaFlow AI · Administração</p><Button variant="ghost" size="sm" onClick={()=>void signOut()}><LogOut className="mr-2 size-4"/>Sair</Button></header><main className="mx-auto max-w-7xl px-4 py-8">{pathname==='/admin'?<Outlet/>:<p className="text-sm text-muted-foreground">Abrindo o gerenciamento de acessos…</p>}</main></div>;
}
export function CloudAppShell(){
 const loaderData=route.useLoaderData();const [isPlatformAdmin,setIsPlatformAdmin]=useState(false);
 useEffect(()=>{let active=true;void supabase.auth.getUser().then(({data})=>{if(active)setIsPlatformAdmin(isPlatformAdminEmail(data.user?.email));});return()=>{active=false;};},[]);
 if(!loaderData.state&&isPlatformAdmin)return <PlatformAdminShell/>;
 return <><div className="sr-only">{loaderData.role}</div><RestaurantProvider><Shell/></RestaurantProvider></>;
}
