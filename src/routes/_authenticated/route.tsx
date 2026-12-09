import { createFileRoute,redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { CloudAppShell } from '@/components/cloud-app-shell';
import { operationsQuery } from '@/lib/cloud/queries';
import { Button } from '@/components/ui/button';
export const Route=createFileRoute('/_authenticated')({
 ssr:false,
 validateSearch:z.object({restaurant:z.uuid().optional()}),
 loaderDeps:({search})=>({restaurant:search.restaurant}),
 beforeLoad:async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user)throw redirect({to:'/auth'});},
 loader:({context,deps})=>context.queryClient.ensureQueryData(operationsQuery(deps.restaurant)),
 component:CloudAppShell,
 pendingComponent:()=> <p className="p-8 text-muted-foreground">Carregando seu restaurante…</p>,
 errorComponent:({error,reset})=><div className="p-8"><p role="alert">{error.message}</p><Button className="mt-4" onClick={()=>{reset();}}>Tentar novamente</Button></div>,
 notFoundComponent:()=> <p className="p-8">Restaurante não encontrado.</p>,
});
