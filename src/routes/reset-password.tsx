import { createFileRoute,Link } from '@tanstack/react-router';
import { useEffect,useState,type FormEvent } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
export const Route=createFileRoute('/reset-password')({head:()=>({meta:[{title:'Nova senha — MesaFlow AI'},{name:'description',content:'Redefina sua senha de acesso ao MesaFlow AI.'},{property:'og:title',content:'Nova senha — MesaFlow AI'},{property:'og:description',content:'Recuperação segura de acesso.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:Reset});
function Reset(){const [recovery,setRecovery]=useState(false);const [password,setPassword]=useState('');const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);useEffect(()=>{setRecovery(new URLSearchParams(window.location.hash.slice(1)).get('type')==='recovery');},[]);
 async function submit(e:FormEvent){e.preventDefault();if(!recovery)return;setBusy(true);const {error}=await supabase.auth.updateUser({password});setMessage(error?'Não foi possível alterar a senha. Solicite um novo link.':'Senha atualizada. Você já pode entrar.');setBusy(false);}
 return <main className="mx-auto max-w-md px-6 py-20"><h1 className="font-display text-2xl font-semibold">Nova senha</h1>{recovery?<form onSubmit={submit} className="mt-6 grid gap-4"><Label htmlFor="new-password">Senha</Label><Input id="new-password" type="password" minLength={8} required autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/><Button disabled={busy}>Salvar senha</Button></form>:<p className="mt-4 text-muted-foreground">Abra o link de recuperação enviado ao seu e-mail.</p>}{message&&<p role="status" className="mt-4">{message}</p>}<Button asChild variant="link" className="mt-4"><Link to="/auth">Voltar ao acesso</Link></Button></main>;
}
