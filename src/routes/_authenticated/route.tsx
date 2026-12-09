import { createFileRoute,redirect,useRouter } from '@tanstack/react-router';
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
 errorComponent:OperationsError,
 notFoundComponent:()=> <p className="p-8">Restaurante não encontrado.</p>,
});
function OperationsError({error,reset}:{error:unknown;reset:()=>void}) {
 const router=useRouter();
 return <div className="p-8"><p role="alert">{error instanceof Error?error.message:'Não foi possível carregar o restaurante.'}</p><Button className="mt-4" onClick={()=>{void router.invalidate();reset();}}>Tentar novamente</Button></div>;
}
