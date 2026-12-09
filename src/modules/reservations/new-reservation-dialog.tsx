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
import { RESERVATION_STATUS_LABEL } from "@/modules/shared/labels";
import { useRestaurant } from "@/modules/shared/restaurant-provider";
import { isReservationStatus, type ReservationStatus } from "@/modules/shared/types";

import { MAX_NAME_LENGTH, MAX_PARTY_SIZE, validateGuest } from "./guest-form";

const INITIAL_STATUSES: ReservationStatus[] = ["confirmada", "pendente"];

export function NewReservationDialog() {
  const { addReservation } = useRestaurant();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [time, setTime] = useState("21:00");
  const [partySize, setPartySize] = useState("2");
  const [status, setStatus] = useState<ReservationStatus>("confirmada");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    if (next) {
      setName("");
      setTime("21:00");
      setPartySize("2");
      setStatus("confirmada");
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
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      setError("Informe um horário válido.");
      return;
    }
    setBusy(true);
    const saved = await addReservation({ guestName: name.trim(), time, partySize: size, status }));
    setBusy(false);
    if (!saved) return;
    toast.success(`Reserva de ${name.trim()} criada para ${time}`);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden="true" />
          Nova reserva
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit} className="grid gap-5" noValidate>
          <DialogHeader>
            <DialogTitle>Criar reserva</DialogTitle>
            <DialogDescription>Reserva para o serviço de hoje.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="reservation-name">Cliente ou grupo</Label>
              <Input
                id="reservation-name"
                value={name}
                maxLength={MAX_NAME_LENGTH}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="reservation-time">Horário</Label>
              <Input
                id="reservation-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="reservation-size">Pessoas</Label>
              <Input
                id="reservation-size"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_PARTY_SIZE}
                value={partySize}
                onChange={(e) => setPartySize(e.target.value)}
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="reservation-status">Status</Label>
              <Select
                value={status}
                onValueChange={(value) => {
                  if (isReservationStatus(value)) setStatus(value);
                }}
              >
                <SelectTrigger id="reservation-status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INITIAL_STATUSES.map((option) => (
                    <SelectItem key={option} value={option}>
                      {RESERVATION_STATUS_LABEL[option]}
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
            <Button type="submit" disabled={busy}>Criar reserva</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
