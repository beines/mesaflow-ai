import { UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRestaurant } from "@/modules/shared/restaurant-provider";

import { MAX_NAME_LENGTH, MAX_PARTY_SIZE, validateGuest } from "./guest-form";

export function NewQueueDialog() {
  const { state, addQueueEntry } = useRestaurant();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [partySize, setPartySize] = useState("2");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    if (next) {
      setName("");
      setPartySize("2");
      setError(null);
    }
    setOpen(next);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const size = Number(partySize);
    const problem = validateGuest(name, size);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    const saved = await addQueueEntry({ guestName: name.trim(), partySize: size }));
    setBusy(false);
    if (!saved) return;
    toast.success(`${name.trim()} entrou na fila`);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <UserPlus aria-hidden="true" />
          Adicionar à fila
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit} className="grid gap-5" noValidate>
          <DialogHeader>
            <DialogTitle>Registrar grupo na fila</DialogTitle>
            <DialogDescription>
              A chegada é registrada às {state.now}, no fim da fila.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
            <div className="grid gap-2">
              <Label htmlFor="queue-name">Cliente ou grupo</Label>
              <Input
                id="queue-name"
                value={name}
                maxLength={MAX_NAME_LENGTH}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="queue-size">Pessoas</Label>
              <Input
                id="queue-size"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_PARTY_SIZE}
                value={partySize}
                onChange={(e) => setPartySize(e.target.value)}
              />
            </div>
          </div>

          {error ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>Adicionar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
