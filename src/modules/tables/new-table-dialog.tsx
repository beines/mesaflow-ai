import { Plus } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRestaurant } from "@/modules/shared/restaurant-provider";

const MAX_CAPACITY = 20;

export function NewTableDialog() {
  const { state, addTable } = useRestaurant();
  const [open, setOpen] = useState(false);
  const [number, setNumber] = useState("");
  const [capacity, setCapacity] = useState("4");
  const [area, setArea] = useState(state.areas[0] ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    if (next) {
      const highest = state.tables.reduce((max, table) => Math.max(max, table.number), 0);
      setNumber(String(highest + 1));
      setCapacity("4");
      setArea(state.areas[0] ?? "");
      setError(null);
    }
    setOpen(next);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedNumber = Number(number);
    const parsedCapacity = Number(capacity);

    if (!Number.isInteger(parsedNumber) || parsedNumber < 1) {
      setError("Informe um número de mesa válido.");
      return;
    }
    if (state.tables.some((table) => table.number === parsedNumber)) {
      setError(`Já existe uma mesa ${parsedNumber}.`);
      return;
    }
    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1 || parsedCapacity > MAX_CAPACITY) {
      setError(`A capacidade deve ficar entre 1 e ${MAX_CAPACITY} pessoas.`);
      return;
    }

    setBusy(true);
    const saved = await addTable({ number: parsedNumber, capacity: parsedCapacity, area }));
    setBusy(false);
    if (!saved) return;
    toast.success(`Mesa ${parsedNumber} cadastrada`);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden="true" />
          Nova mesa
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit} className="grid gap-5" noValidate>
          <DialogHeader>
            <DialogTitle>Cadastrar mesa</DialogTitle>
            <DialogDescription>A mesa entra como disponível.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="table-number">Número da mesa</Label>
              <Input
                id="table-number"
                type="number"
                inputMode="numeric"
                min={1}
                value={number}
                onChange={(e) => setNumber(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="table-capacity">Capacidade (pessoas)</Label>
              <Input
                id="table-capacity"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_CAPACITY}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="table-area">Área</Label>
              <Select value={area} onValueChange={setArea}>
                <SelectTrigger id="table-area" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {state.areas.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
            <Button type="submit" disabled={busy}>Cadastrar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
