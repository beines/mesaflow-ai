import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isPlatformAdminEmail } from "@/lib/platform-admin";

const emptyInput = z.object({});
const membershipInput = z.object({
  restaurantId: z.uuid(),
  userId: z.uuid(),
  role: z.enum(["admin", "operator", "viewer"]),
});
const membershipRemovalInput = z.object({
  restaurantId: z.uuid(),
  userId: z.uuid(),
});

async function requirePlatformAdmin(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (error || !data.user?.email_confirmed_at || !isPlatformAdminEmail(data.user.email)) {
    throw new Error("Acesso restrito ao administrador da plataforma.");
  }
  return supabaseAdmin;
}

export const getAdminAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(emptyInput)
  .handler(async ({ context }) => {
    const supabaseAdmin = await requirePlatformAdmin(context.userId);
    const [restaurantsResult, membershipsResult] = await Promise.all([
      supabaseAdmin.from("restaurants").select("id,name").order("name"),
      supabaseAdmin.from("restaurant_memberships").select("restaurant_id,user_id,role"),
    ]);

    if (restaurantsResult.error) throw new Error("Não foi possível carregar os restaurantes.");
    if (membershipsResult.error) throw new Error("Não foi possível carregar os vínculos.");

    const users: { id: string; email: string | null }[] = [];
    for (let page = 1; ; page += 1) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw new Error("Não foi possível carregar as contas existentes.");
      users.push(
        ...data.users.map((user) => ({
          id: user.id,
          email: user.email ?? null,
        })),
      );
      if (data.users.length < 1000) break;
    }

    users.sort((a, b) => (a.email ?? "").localeCompare(b.email ?? ""));
    return {
      restaurants: restaurantsResult.data,
      memberships: membershipsResult.data,
      users,
    };
  });

export const saveRestaurantMembership = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(membershipInput)
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await requirePlatformAdmin(context.userId);
    const [{ data: userResult, error: userError }, { data: restaurant, error: restaurantError }] =
      await Promise.all([
        supabaseAdmin.auth.admin.getUserById(data.userId),
        supabaseAdmin.from("restaurants").select("id").eq("id", data.restaurantId).maybeSingle(),
      ]);

    if (userError || !userResult.user) throw new Error("A conta selecionada não foi encontrada.");
    if (restaurantError || !restaurant)
      throw new Error("O restaurante selecionado não foi encontrado.");

    const { error } = await supabaseAdmin
      .from("restaurant_memberships")
      .upsert(
        { restaurant_id: data.restaurantId, user_id: data.userId, role: data.role },
        { onConflict: "restaurant_id,user_id" },
      );
    if (error) throw new Error("Não foi possível salvar o vínculo.");
  });

export const removeRestaurantMembership = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(membershipRemovalInput)
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await requirePlatformAdmin(context.userId);
    const { error } = await supabaseAdmin
      .from("restaurant_memberships")
      .delete()
      .eq("restaurant_id", data.restaurantId)
      .eq("user_id", data.userId);

    if (error) throw new Error("Não foi possível remover o vínculo.");
  });
