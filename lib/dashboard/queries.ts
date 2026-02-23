import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export type SongStatus = "drafting" | "mastering" | "delivered";

export type UserProfile = {
  id: string;
  name: string | null;
  email: string;
  credits: number;
};

export type SongListItem = {
  id: string;
  slug: string;
  title: string | null;
  status: SongStatus;
  genre: string;
  mood: string;
  dropAt: string | null;
  deliveredAt: string | null;
  playCount: number;
  createdAt: string;
  audioUrl: string | null;
  dedicationUrl: string | null;
  recipientId: string | null;
  recipientName: string | null;
  occasionId: string | null;
  occasionLabel: string | null;
  occasionDate: string | null;
};

export type RecipientListItem = {
  id: string;
  name: string;
  relationship: string | null;
  createdAt: string;
};

export type OccasionListItem = {
  id: string;
  recipientId: string | null;
  recipientName: string | null;
  label: string;
  date: string | null;
  createdAt: string;
};

export type ActivityListItem = {
  id: string;
  type: string;
  metadata: unknown;
  createdAt: string;
  songId: string | null;
};

export type OverviewStats = {
  totalSongs: number;
  songsDelivered: number;
  upcomingDrops: number;
  totalPlays: number;
  creditsRemaining: number;
};

export type NowPlaying = {
  playedAt: string;
  title: string | null;
  recipientName: string | null;
  genre: string | null;
  audioUrl: string | null;
} | null;

export type OverviewData = {
  profile: UserProfile;
  stats: OverviewStats;
  songs: SongListItem[];
  activity: ActivityListItem[];
  recipients: RecipientListItem[];
  occasions: OccasionListItem[];
  nowPlaying: NowPlaying;
};

function first<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function asString(value: unknown) {
  return typeof value === "string" ? value : null;
}

function asNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export async function getUserProfile(
  supabaseUserId: string,
): Promise<UserProfile> {
  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("users")
    .select("id,name,email,credits")
    .eq("id", supabaseUserId)
    .single();

  if (error || !data) {
    throw new Error(`Failed to load user profile: ${error?.message ?? ""}`);
  }

  return {
    id: String(data.id),
    name: asString((data as any).name),
    email: String((data as any).email ?? ""),
    credits: asNumber((data as any).credits) ?? 0,
  };
}

export async function getSongsList(
  supabaseUserId: string,
  opts?: { limit?: number; status?: SongStatus[] },
): Promise<SongListItem[]> {
  const admin = getSupabaseAdminClient();
  const limit = opts?.limit ?? 50;

  let query = admin
    .from("songs")
    .select(
      `
        id,
        slug,
        title,
        status,
        genre,
        mood,
        drop_at,
        delivered_at,
        play_count,
        created_at,
        recipient_id,
        occasion_id,
        audio_url,
        dedication_url,
        recipient:recipients(name),
        occasion:occasions(label,date)
      `,
    )
    .eq("user_id", supabaseUserId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (opts?.status && opts.status.length > 0) {
    query = query.in("status", opts.status);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load songs: ${error.message}`);
  }

  const rows = (data ?? []) as any[];
  return rows.map((s) => {
    const recipient = first<any>(s.recipient);
    const occasion = first<any>(s.occasion);

    return {
      id: String(s.id),
      slug: String(s.slug),
      title: asString(s.title),
      status: s.status as SongStatus,
      genre: String(s.genre),
      mood: String(s.mood),
      dropAt: asString(s.drop_at),
      deliveredAt: asString(s.delivered_at),
      playCount: asNumber(s.play_count) ?? 0,
      createdAt: String(s.created_at),
      audioUrl: asString(s.audio_url),
      dedicationUrl: asString(s.dedication_url),
      recipientId: asString(s.recipient_id),
      recipientName: asString(recipient?.name),
      occasionId: asString(s.occasion_id),
      occasionLabel: asString(occasion?.label),
      occasionDate: asString(occasion?.date),
    };
  });
}

export async function getRecipients(
  supabaseUserId: string,
  opts?: { limit?: number },
): Promise<RecipientListItem[]> {
  const admin = getSupabaseAdminClient();
  const limit = opts?.limit ?? 50;

  const { data, error } = await admin
    .from("recipients")
    .select("id,name,relationship,created_at")
    .eq("user_id", supabaseUserId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to load recipients: ${error.message}`);

  const rows = (data ?? []) as any[];
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name ?? ""),
    relationship: asString(r.relationship),
    createdAt: String(r.created_at),
  }));
}

export async function getUpcomingOccasions(
  supabaseUserId: string,
  opts?: { limit?: number },
): Promise<OccasionListItem[]> {
  const admin = getSupabaseAdminClient();
  const limit = opts?.limit ?? 50;
  const todayIso = new Date().toISOString().slice(0, 10);

  const { data, error } = await admin
    .from("occasions")
    .select("id,recipient_id,label,date,created_at,recipient:recipients(name)")
    .eq("user_id", supabaseUserId)
    .gte("date", todayIso)
    .order("date", { ascending: true })
    .limit(limit);

  if (error) throw new Error(`Failed to load occasions: ${error.message}`);

  const rows = (data ?? []) as any[];
  return rows.map((o) => {
    const recipient = first<any>(o.recipient);
    return {
      id: String(o.id),
      recipientId: asString(o.recipient_id),
      recipientName: asString(recipient?.name),
      label: String(o.label ?? ""),
      date: asString(o.date),
      createdAt: String(o.created_at),
    };
  });
}

export async function getActivity(
  supabaseUserId: string,
  opts?: { limit?: number },
): Promise<ActivityListItem[]> {
  const admin = getSupabaseAdminClient();
  const limit = opts?.limit ?? 25;

  const { data, error } = await admin
    .from("activity")
    .select("id,type,metadata,created_at,song_id")
    .eq("user_id", supabaseUserId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to load activity: ${error.message}`);

  const rows = (data ?? []) as any[];
  return rows.map((a) => ({
    id: String(a.id),
    type: String(a.type ?? ""),
    metadata: (a as any).metadata ?? null,
    createdAt: String(a.created_at),
    songId: asString(a.song_id),
  }));
}

export async function getNowPlaying(supabaseUserId: string): Promise<NowPlaying> {
  const admin = getSupabaseAdminClient();

  const { data, error } = await admin
    .from("song_plays")
    .select(
      "played_at, songs!inner(title,genre,audio_url,user_id, recipient:recipients(name))",
    )
    .eq("songs.user_id", supabaseUserId)
    .order("played_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;

  const song = first<any>((data as any).songs);
  const recipient = first<any>(song?.recipient);

  return {
    playedAt: String((data as any).played_at),
    title: asString(song?.title),
    recipientName: asString(recipient?.name),
    genre: asString(song?.genre),
    audioUrl: asString(song?.audio_url),
  };
}

export async function getOverviewStats(
  supabaseUserId: string,
  creditsRemaining: number,
): Promise<Omit<OverviewStats, "creditsRemaining"> & { creditsRemaining: number }> {
  const admin = getSupabaseAdminClient();
  const nowIso = new Date().toISOString();

  const [totalSongsRes, deliveredRes, upcomingRes, playsRes] = await Promise.all([
    admin
      .from("songs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", supabaseUserId),
    admin
      .from("songs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", supabaseUserId)
      .not("delivered_at", "is", null),
    admin
      .from("songs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", supabaseUserId)
      .gt("drop_at", nowIso),
    admin
      .from("song_plays")
      .select("id, songs!inner(user_id)", { count: "exact", head: true })
      .eq("songs.user_id", supabaseUserId),
  ]);

  const totalSongs = totalSongsRes.error ? 0 : (totalSongsRes.count ?? 0);
  const songsDelivered = deliveredRes.error ? 0 : (deliveredRes.count ?? 0);
  const upcomingDrops = upcomingRes.error ? 0 : (upcomingRes.count ?? 0);
  const totalPlays = playsRes.error ? 0 : (playsRes.count ?? 0);

  return { totalSongs, songsDelivered, upcomingDrops, totalPlays, creditsRemaining };
}

export async function getOverviewData(
  supabaseUserId: string,
): Promise<OverviewData> {
  const [profile, songs, activity, recipients, occasions, nowPlaying] =
    await Promise.all([
      getUserProfile(supabaseUserId),
      getSongsList(supabaseUserId, { limit: 200 }),
      getActivity(supabaseUserId, { limit: 12 }),
      getRecipients(supabaseUserId, { limit: 12 }),
      getUpcomingOccasions(supabaseUserId, { limit: 25 }),
      getNowPlaying(supabaseUserId),
    ]);

  const stats = await getOverviewStats(supabaseUserId, profile.credits);

  return {
    profile,
    stats,
    songs,
    activity,
    recipients,
    occasions,
    nowPlaying,
  };
}
