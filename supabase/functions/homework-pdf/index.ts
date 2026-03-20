import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const submissionId = url.searchParams.get("id");

    if (!submissionId) {
      return new Response("Missing id parameter", { status: 400, headers: corsHeaders });
    }

    // Auth: only from Authorization header (token must never appear in URL)
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response("Unauthorized", { status: 401, headers: corsHeaders });
    }
    const bearerToken = authHeader.replace("Bearer ", "");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // User client for auth validation
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${bearerToken}` } },
    });

    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData?.user) {
      return new Response("Unauthorized", { status: 401, headers: corsHeaders });
    }
    const userId = userData.user.id;

    // Check role: admin or editor
    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: roles } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .in("role", ["admin", "editor"]);

    const isAdminOrEditor = (roles?.length ?? 0) > 0;

    // Get submission
    const { data: submission, error: subError } = await adminClient
      .from("homework_submissions")
      .select("file_path, original_filename, user_id")
      .eq("id", submissionId)
      .single();

    if (subError || !submission) {
      return new Response("Submission not found", { status: 404, headers: corsHeaders });
    }

    // Access: own submission OR admin/editor
    if (submission.user_id !== userId && !isAdminOrEditor) {
      return new Response("Forbidden", { status: 403, headers: corsHeaders });
    }

    // Normalize path
    let filePath = submission.file_path;
    if (filePath.startsWith("http")) {
      const match = filePath.match(/\/object\/(?:sign|public)\/homework\/(.+?)(?:\?|$)/);
      if (match?.[1]) {
        filePath = decodeURIComponent(match[1]);
      } else {
        const idx = filePath.indexOf("/homework/");
        if (idx !== -1) {
          filePath = decodeURIComponent(filePath.substring(idx + "/homework/".length).split("?")[0]);
        }
      }
    }
    if (filePath.startsWith("homework/")) {
      filePath = filePath.slice("homework/".length);
    }

    if (!filePath || filePath.trim() === "") {
      return new Response("File path is empty", { status: 404, headers: corsHeaders });
    }

    // Download via service role
    const { data: fileData, error: dlError } = await adminClient.storage
      .from("homework")
      .download(filePath);

    if (dlError || !fileData) {
      return new Response(`File download error: ${dlError?.message ?? "unknown"}`, {
        status: 502,
        headers: corsHeaders,
      });
    }

    const rawFilename = submission.original_filename || "homework.pdf";
    // RFC 5987: encode non-ASCII filenames for Content-Disposition
    const asciiFilename = rawFilename.replace(/[^\x20-\x7E]/g, "_");
    const encodedFilename = encodeURIComponent(rawFilename);
    const contentDisposition = `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodedFilename}`;

    return new Response(fileData, {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/pdf",
        "Content-Disposition": contentDisposition,
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch (err) {
    return new Response(`Internal error: ${(err as Error).message}`, {
      status: 500,
      headers: corsHeaders,
    });
  }
});
