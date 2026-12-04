const SUPABASE_URL = "https://sokswjqgtrovluexsokq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_PXC8Ut0sF3xDD5Kw3XHj5A__LVt4L8W";

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const $ = s => document.querySelector(s);

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));

function toast(text) {
  const element = $("#toast");
  element.textContent = text;
  element.style.display = "block";

  setTimeout(() => {
    element.style.display = "none";
  }, 2600);
}

async function getProfile(id) {
  const { data, error } = await sb
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function upsertProfile(id, data) {
  const { error } = await sb
    .from("profiles")
    .update(data)
    .eq("id", id);

  if (error) throw error;
}

async function heartbeat() {
  if (!state.user) return;

  await sb
    .from("profiles")
    .update({
      last_seen: new Date().toISOString()
    })
    .eq("id", state.user.id);
}

function badge(profile) {
  return profile?.is_verified
    ? '<span class="badge">✔</span>'
    : "";
}

function avatar(profile) {
  const name = (
    profile?.display_name ||
    profile?.username ||
    "?"
  ).trim();

  return esc((name[0] || "?").toUpperCase());
}
