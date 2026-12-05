import { supabase } from '../lib/supabase';
import {
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_OWNED_COSMETIC_IDS,
  MYSTERY_CRATES,
  MysteryCrateId,
  SHOP_COSMETIC_ITEMS,
  ShopCosmeticItem,
  UserAvatarConfig,
  CosmeticRarity,
} from '../types/avatar3d';

const LOCAL_AVATAR_PREFIX = 'tmh_avatar_config_v1_';
const LOCAL_COSMETICS_KEY = 'tmh_owned_cosmetics_v1';

export function getLocalAvatarConfig(userId?: string | null): UserAvatarConfig {
  try {
    const raw =
      localStorage.getItem(`${LOCAL_AVATAR_PREFIX}${userId || 'guest'}`) ||
      localStorage.getItem(`${LOCAL_AVATAR_PREFIX}guest`);
    if (!raw) return { ...DEFAULT_AVATAR_CONFIG };
    const parsed = JSON.parse(raw) as Partial<UserAvatarConfig>;
    return { ...DEFAULT_AVATAR_CONFIG, ...parsed };
  } catch {
    return { ...DEFAULT_AVATAR_CONFIG };
  }
}

export function setLocalAvatarConfig(
  userId: string | null | undefined,
  config: UserAvatarConfig
): void {
  try {
    const serialized = JSON.stringify(config);
    localStorage.setItem(`${LOCAL_AVATAR_PREFIX}${userId || 'guest'}`, serialized);
    if (userId) {
      localStorage.setItem(`${LOCAL_AVATAR_PREFIX}guest`, serialized);
    }
  } catch {
    // Ignore quota errors
  }
}

export function getLocalOwnedCosmetics(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_COSMETICS_KEY);
    if (!raw) return [...DEFAULT_OWNED_COSMETIC_IDS];
    const parsed = JSON.parse(raw) as string[];
    const merged = new Set([...DEFAULT_OWNED_COSMETIC_IDS, ...(Array.isArray(parsed) ? parsed : [])]);
    return Array.from(merged);
  } catch {
    return [...DEFAULT_OWNED_COSMETIC_IDS];
  }
}

export function setLocalOwnedCosmetics(ids: string[]): void {
  try {
    const merged = Array.from(new Set([...DEFAULT_OWNED_COSMETIC_IDS, ...ids]));
    localStorage.setItem(LOCAL_COSMETICS_KEY, JSON.stringify(merged));
  } catch {
    // Ignore
  }
}

let cosmeticsSchemaReadyCache: boolean | null = null;

export async function isCosmeticsSchemaReady(): Promise<boolean> {
  if (!supabase) return false;
  if (cosmeticsSchemaReadyCache !== null) return cosmeticsSchemaReadyCache;
  try {
    const { error } = await supabase.from('user_avatar_config').select('user_id').limit(1);
    cosmeticsSchemaReadyCache = !error;
    return cosmeticsSchemaReadyCache;
  } catch {
    cosmeticsSchemaReadyCache = false;
    return false;
  }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function fetchUserAvatarConfig(
  userId?: string | null,
  viewerId?: string | null
): Promise<UserAvatarConfig> {
  if (!userId || userId === 'me' || userId === 'guest') {
    return getLocalAvatarConfig(viewerId);
  }

  // Deterministic cool presets for community preview accounts
  if (!UUID_REGEX.test(userId)) {
    if (userId === 'preview-thao-vy') {
      return {
        character: 'astro_bot',
        hat: 'hat_royal_crown',
        glasses: 'glasses_cyber',
        companion_orbit: 'orbit_trophy',
        pedestal: 'pedestal_rune',
        skin: 'skin_platinum',
        frame: 'frame_gold',
        title: 'title_toeic_master',
      };
    }
    if (userId === 'preview-minh-anh') {
      return {
        character: 'crystal_fox',
        hat: 'hat_grad_cap',
        glasses: 'glasses_round',
        companion_orbit: 'orbit_star',
        pedestal: 'pedestal_crystal',
        skin: 'skin_emerald',
        frame: 'frame_cobalt',
        title: 'title_scholar',
      };
    }
    if (userId === 'preview-hoang-nam') {
      return {
        character: 'scholar_owl',
        hat: 'hat_headphones',
        glasses: 'glasses_monocle',
        companion_orbit: 'orbit_book',
        pedestal: 'pedestal_cloud',
        skin: 'skin_sunset',
        frame: 'frame_emerald',
        title: 'title_speedster',
      };
    }
    return getLocalAvatarConfig(viewerId);
  }

  const ready = await isCosmeticsSchemaReady();
  if (!ready || !supabase) {
    return userId === viewerId ? getLocalAvatarConfig(userId) : { ...DEFAULT_AVATAR_CONFIG };
  }

  const { data } = await supabase
    .from('user_avatar_config')
    .select('config')
    .eq('user_id', userId)
    .maybeSingle();

  if (data?.config && typeof data.config === 'object') {
    return { ...DEFAULT_AVATAR_CONFIG, ...(data.config as Partial<UserAvatarConfig>) };
  }
  return userId === viewerId ? getLocalAvatarConfig(userId) : { ...DEFAULT_AVATAR_CONFIG };
}

export async function fetchOwnedCosmeticsFromCloud(userId: string): Promise<string[]> {
  const local = getLocalOwnedCosmetics();
  const ready = await isCosmeticsSchemaReady();
  if (!ready || !supabase || !UUID_REGEX.test(userId)) return local;

  const { data } = await supabase
    .from('user_cosmetics')
    .select('item_id')
    .eq('user_id', userId);

  if (!Array.isArray(data) || data.length === 0) return local;
  const merged = Array.from(
    new Set([...local, ...data.map((r) => String((r as { item_id: string }).item_id))])
  );
  setLocalOwnedCosmetics(merged);
  return merged;
}

export async function persistAvatarConfig(
  userId: string | null | undefined,
  config: UserAvatarConfig
): Promise<{ ok: boolean; syncedCloud: boolean; error?: string }> {
  setLocalAvatarConfig(userId, config);
  if (!userId || !supabase || !UUID_REGEX.test(userId)) {
    return { ok: true, syncedCloud: false };
  }
  const ready = await isCosmeticsSchemaReady();
  if (!ready) {
    return { ok: true, syncedCloud: false };
  }
  const { error } = await supabase.from('user_avatar_config').upsert(
    {
      user_id: userId,
      config,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  return { ok: !error, syncedCloud: !error, error: error?.message };
}

export async function syncCloudPurchaseCosmetic(
  userId: string | null | undefined,
  itemId: string,
  priceDiamonds: number
): Promise<boolean> {
  if (!userId || !supabase || !UUID_REGEX.test(userId)) return false;
  const ready = await isCosmeticsSchemaReady();
  if (!ready) return false;
  try {
    const rpc = await supabase.rpc('purchase_shop_item', {
      p_item_id: itemId,
      p_price_diamonds: priceDiamonds,
    });
    if (!rpc.error) return true;
    // Fallback direct upsert if RPC not yet created
    await supabase.from('user_cosmetics').upsert(
      { user_id: userId, item_id: itemId },
      { onConflict: 'user_id,item_id' }
    );
    return true;
  } catch {
    return false;
  }
}

export async function syncCloudOpenCrate(params: {
  userId: string | null | undefined;
  crateId: MysteryCrateId;
  costDiamonds: number;
  rolledItemId: string;
  refundDiamonds: number;
}): Promise<boolean> {
  if (!params.userId || !supabase || !UUID_REGEX.test(params.userId)) return false;
  const ready = await isCosmeticsSchemaReady();
  if (!ready) return false;
  try {
    const rpc = await supabase.rpc('open_mystery_crate', {
      p_crate_id: params.crateId,
      p_cost_diamonds: params.costDiamonds,
      p_rolled_item_id: params.rolledItemId,
      p_refund_diamonds: params.refundDiamonds,
    });
    if (!rpc.error) return true;
    await supabase.from('user_cosmetics').upsert(
      { user_id: params.userId, item_id: params.rolledItemId },
      { onConflict: 'user_id,item_id' }
    );
    return true;
  } catch {
    return false;
  }
}

export function rollMysteryCrateItem(crateId: MysteryCrateId): ShopCosmeticItem {
  const crate = MYSTERY_CRATES.find((c) => c.id === crateId) || MYSTERY_CRATES[0];
  const roll = Math.random() * 100;
  const order: CosmeticRarity[] = ['legendary', 'epic', 'rare', 'common'];

  let cumulative = 0;
  let chosenRarity: CosmeticRarity = 'rare';
  for (const rarity of order) {
    cumulative += crate.dropRates[rarity];
    if (roll <= cumulative && crate.dropRates[rarity] > 0) {
      chosenRarity = rarity;
      break;
    }
  }

  const paidPool = SHOP_COSMETIC_ITEMS.filter(
    (it) => !it.isDefaultFree && it.priceDiamonds > 0
  );
  const rarityPool = paidPool.filter((it) => it.rarity === chosenRarity);
  const finalPool = rarityPool.length > 0 ? rarityPool : paidPool;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}
