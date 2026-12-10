import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createRestaurantWithAccess,
  getAdminAccess,
  removeRestaurantMembership,
  saveRestaurantMembership,
} from "@/lib/cloud/admin.functions";

const adminAccessQuery = {
  queryKey: ["platform-admin", "restaurant-access"],
  queryFn: () => getAdminAccess({ data: {} }),
};

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Gerenciar acessos — MesaFlow AI" },
      { name: "description", content: "Gerencie o acesso das contas aos restaurantes." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminAccessQuery),
  component: AdminAccessPage,
});

function AdminAccessPage() {
  const { data } = useSuspenseQuery(adminAccessQuery);
  const queryClient = useQueryClient();
  const createRestaurant = useServerFn(createRestaurantWithAccess);
  const saveMembership = useServerFn(saveRestaurantMembership);
  const removeMembership = useServerFn(removeRestaurantMembership);
  const [newRestaurantName, setNewRestaurantName] = useState("");
  const [newRestaurantUserId, setNewRestaurantUserId] = useState("");
  const [newRestaurantRole, setNewRestaurantRole] = useState<"admin" | "operator" | "viewer">(
    "admin",
  );
  const [userId, setUserId] = useState("");
  const [restaurantId, setRestaurantId] = useState("");
  const [role, setRole] = useState<"admin" | "operator" | "viewer">("operator");
  const [search, setSearch] = useState("");
  const createRestaurantMutation = useMutation({
    mutationFn: createRestaurant,
    onSuccess: async (restaurant) => {
      toast.success(`Restaurante "${restaurant.name}" criado e vinculado.`);
      setNewRestaurantName("");
      setRestaurantId(restaurant.id);
      setUserId(newRestaurantUserId);
      setRole(newRestaurantRole);
      await queryClient.invalidateQueries({ queryKey: adminAccessQuery.queryKey });
    },
    onError: (error) => toast.error(error.message || "Não foi possível criar o restaurante."),
  });
  const saveMutation = useMutation({
    mutationFn: saveMembership,
    onSuccess: async () => {
      toast.success("Acesso ao restaurante salvo.");
      await queryClient.invalidateQueries({ queryKey: adminAccessQuery.queryKey });
    },
    onError: (error) => toast.error(error.message || "Não foi possível salvar o vínculo."),
  });
  const removeMutation = useMutation({
    mutationFn: removeMembership,
    onSuccess: async () => {
      toast.success("Acesso removido.");
      await queryClient.invalidateQueries({ queryKey: adminAccessQuery.queryKey });
    },
    onError: (error) => toast.error(error.message || "Não foi possível remover o vínculo."),
  });

  const usersById = new Map(data.users.map((user) => [user.id, user]));
  const restaurantsById = new Map(
    data.restaurants.map((restaurant) => [restaurant.id, restaurant]),
  );
  const memberships = data.memberships.filter((membership) => {
    const email = usersById.get(membership.user_id)?.email ?? membership.user_id;
    const restaurantName = restaurantsById.get(membership.restaurant_id)?.name ?? "";
    const value = `${email} ${restaurantName} ${membership.role}`.toLowerCase();
    return value.includes(search.trim().toLowerCase());
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !restaurantId) return;
    saveMutation.mutate({ data: { userId, restaurantId, role } });
  }

  function submitNewRestaurant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newRestaurantName.trim() || !newRestaurantUserId) return;
    createRestaurantMutation.mutate({
      data: {
        name: newRestaurantName,
        userId: newRestaurantUserId,
        role: newRestaurantRole,
      },
    });
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Administração"
        title="Acessos aos restaurantes"
        description="Vincule contas que já existem no MesaFlow AI e defina o nível de acesso. Não são criadas nem convidadas novas contas aqui."
      />

      <section className="space-y-4 rounded-xl border bg-card p-4">
        <div>
          <h2 className="font-display text-xl font-semibold">Adicionar restaurante</h2>
          <p className="text-sm text-muted-foreground">
            Crie um restaurante e já vincule uma conta existente com a permissão escolhida.
          </p>
        </div>
        <form onSubmit={submitNewRestaurant} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="grid gap-2">
            <Label htmlFor="new-restaurant-name">Nome do restaurante</Label>
            <Input
              id="new-restaurant-name"
              maxLength={120}
              required
              value={newRestaurantName}
              onChange={(event) => setNewRestaurantName(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="new-restaurant-user">Conta para vincular</Label>
            <Select value={newRestaurantUserId} onValueChange={setNewRestaurantUserId}>
              <SelectTrigger id="new-restaurant-user" aria-label="Conta para vincular">
                <SelectValue placeholder="Selecione uma conta" />
              </SelectTrigger>
              <SelectContent>
                {data.users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.email ?? `Conta ${user.id.slice(0, 8)}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="new-restaurant-role">Permissão inicial</Label>
            <Select
              value={newRestaurantRole}
              onValueChange={(value) => setNewRestaurantRole(value as typeof newRestaurantRole)}
            >
              <SelectTrigger id="new-restaurant-role" aria-label="Permissão inicial">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Administrador</SelectItem>
                <SelectItem value="operator">Operador</SelectItem>
                <SelectItem value="viewer">Somente leitura</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button
              className="w-full"
              disabled={
                createRestaurantMutation.isPending || !data.users.length || !newRestaurantUserId
              }
            >
              {createRestaurantMutation.isPending ? "Criando…" : "Criar e vincular"}
            </Button>
          </div>
        </form>
      </section>

      <form
        onSubmit={submit}
        className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="grid gap-2">
          <Label htmlFor="access-user">Conta existente</Label>
          <Select value={userId} onValueChange={setUserId}>
            <SelectTrigger id="access-user" aria-label="Conta existente">
              <SelectValue placeholder="Selecione uma conta" />
            </SelectTrigger>
            <SelectContent>
              {data.users.map((user) => (
                <SelectItem key={user.id} value={user.id}>
                  {user.email ?? `Conta ${user.id.slice(0, 8)}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="access-restaurant">Restaurante</Label>
          <Select value={restaurantId} onValueChange={setRestaurantId}>
            <SelectTrigger id="access-restaurant" aria-label="Restaurante">
              <SelectValue placeholder="Selecione um restaurante" />
            </SelectTrigger>
            <SelectContent>
              {data.restaurants.map((restaurant) => (
                <SelectItem key={restaurant.id} value={restaurant.id}>
                  {restaurant.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="access-role">Permissão</Label>
          <Select value={role} onValueChange={(value) => setRole(value as typeof role)}>
            <SelectTrigger id="access-role" aria-label="Permissão">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="admin">Administrador</SelectItem>
              <SelectItem value="operator">Operador</SelectItem>
              <SelectItem value="viewer">Somente leitura</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end">
          <Button
            className="w-full"
            disabled={saveMutation.isPending || !data.users.length || !data.restaurants.length}
          >
            {saveMutation.isPending ? "Salvando…" : "Vincular / atualizar acesso"}
          </Button>
        </div>
      </form>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold">Vínculos atuais</h2>
            <p className="text-sm text-muted-foreground">{data.users.length} contas existentes</p>
          </div>
          <Input
            aria-label="Buscar vínculos"
            className="sm:max-w-xs"
            placeholder="Buscar conta ou restaurante"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {memberships.length ? (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Conta</th>
                  <th className="px-4 py-3 font-medium">Restaurante</th>
                  <th className="px-4 py-3 font-medium">Permissão</th>
                  <th className="px-4 py-3 text-right font-medium">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {memberships.map((membership) => (
                  <tr key={`${membership.restaurant_id}:${membership.user_id}`}>
                    <td className="px-4 py-3">
                      {usersById.get(membership.user_id)?.email ??
                        `Conta ${membership.user_id.slice(0, 8)}`}
                    </td>
                    <td className="px-4 py-3">
                      {restaurantsById.get(membership.restaurant_id)?.name ??
                        "Restaurante indisponível"}
                    </td>
                    <td className="px-4 py-3">
                      {membership.role === "admin"
                        ? "Administrador"
                        : membership.role === "operator"
                          ? "Operador"
                          : "Somente leitura"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={removeMutation.isPending}
                        onClick={() =>
                          removeMutation.mutate({
                            data: {
                              restaurantId: membership.restaurant_id,
                              userId: membership.user_id,
                            },
                          })
                        }
                      >
                        Remover
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
            {search
              ? "Nenhum vínculo corresponde à busca."
              : "Ainda não há contas vinculadas a restaurantes."}
          </p>
        )}
      </section>
    </div>
  );
}
