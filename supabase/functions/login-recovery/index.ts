import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { username, recovery_code } = await req.json();
    const cleanUser = String(username || "").trim().toLowerCase();
    const cleanCode = String(recovery_code || "").trim().toUpperCase();

    if (!cleanUser || !cleanCode) {
      return new Response(JSON.stringify({ error: "Username and Recovery code required." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: user, error } = await supabase
      .from("hero_users")
      .select("username, email, recovery_code, gb_balance, is_unlimited_dev")
      .eq("username", cleanUser)
      .single();

    if (error || !user || user.recovery_code !== cleanCode) {
      return new Response(JSON.stringify({ error: "Invalid Username or Recovery code." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        username: user.username,
        email: user.email,
        gb_balance: Number(user.gb_balance || 0),
        is_unlimited_dev: Boolean(user.is_unlimited_dev),
        token: btoa(`${user.username}:${Date.now()}`),
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
