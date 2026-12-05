export type CosmeticRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type CosmeticSlot =
  | 'character'
  | 'hat'
  | 'glasses'
  | 'companion_orbit'
  | 'pedestal'
  | 'skin'
  | 'frame'
  | 'title';

export type CharacterModelId = 'scholar_owl' | 'crystal_fox' | 'astro_bot';
export type HatId =
  | 'hat_none'
  | 'hat_grad_cap'
  | 'hat_headphones'
  | 'hat_wizard'
  | 'hat_halo'
  | 'hat_royal_crown';
export type GlassesId =
  | 'glasses_none'
  | 'glasses_round'
  | 'glasses_monocle'
  | 'glasses_cyber';
export type CompanionOrbitId =
  | 'orbit_none'
  | 'orbit_book'
  | 'orbit_planet'
  | 'orbit_star'
  | 'orbit_trophy';
export type PedestalId =
  | 'pedestal_wood'
  | 'pedestal_crystal'
  | 'pedestal_cloud'
  | 'pedestal_rune';
export type SkinId =
  | 'skin_cobalt'
  | 'skin_emerald'
  | 'skin_sunset'
  | 'skin_galaxy'
  | 'skin_platinum';
export type AvatarFrameId =
  | 'frame_none'
  | 'frame_cobalt'
  | 'frame_emerald'
  | 'frame_gold'
  | 'frame_prism';
export type ProfileTitleId =
  | 'title_none'
  | 'title_scholar'
  | 'title_speedster'
  | 'title_toeic_master'
  | 'title_legend';

export interface UserAvatarConfig {
  character: CharacterModelId;
  hat: HatId;
  glasses: GlassesId;
  companion_orbit: CompanionOrbitId;
  pedestal: PedestalId;
  skin: SkinId;
  frame: AvatarFrameId;
  title: ProfileTitleId;
}

export const DEFAULT_AVATAR_CONFIG: UserAvatarConfig = {
  character: 'scholar_owl',
  hat: 'hat_none',
  glasses: 'glasses_none',
  companion_orbit: 'orbit_none',
  pedestal: 'pedestal_wood',
  skin: 'skin_cobalt',
  frame: 'frame_none',
  title: 'title_none',
};

export interface ShopCosmeticItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  description: string;
  rarity: CosmeticRarity;
  priceDiamonds: number;
  unlockLevel?: number;
  isDefaultFree?: boolean;
  swatchHex?: string;
  secondaryHex?: string;
  accentHex?: string;
  titleText?: string;
  frameClass?: string;
}

export const RARITY_META: Record<
  CosmeticRarity,
  { label: string; badgeCls: string; borderCls: string; dotHex: string }
> = {
  common: {
    label: 'Phổ thông',
    badgeCls:
      'border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300',
    borderCls: 'border-zinc-300 dark:border-zinc-700',
    dotHex: '#71717A',
  },
  rare: {
    label: 'Hiếm',
    badgeCls:
      'border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300',
    borderCls: 'border-blue-400/70 dark:border-blue-600/70',
    dotHex: '#2563EB',
  },
  epic: {
    label: 'Sử thi',
    badgeCls:
      'border-indigo-200 dark:border-indigo-800/70 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300',
    borderCls: 'border-indigo-400/70 dark:border-indigo-500/70',
    dotHex: '#4F46E5',
  },
  legendary: {
    label: 'Huyền thoại',
    badgeCls:
      'border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/45 text-amber-800 dark:text-amber-200',
    borderCls: 'border-amber-400/80 dark:border-amber-500/80',
    dotHex: '#D97706',
  },
};

export interface SkinPalette {
  primary: string;
  secondary: string;
  accent: string;
  belly: string;
  emissive: string;
}

export const SKIN_PALETTES: Record<SkinId, SkinPalette> = {
  skin_cobalt: {
    primary: '#2563EB',
    secondary: '#1D4ED8',
    accent: '#60A5FA',
    belly: '#EFF6FF',
    emissive: '#1E40AF',
  },
  skin_emerald: {
    primary: '#059669',
    secondary: '#047857',
    accent: '#34D399',
    belly: '#ECFDF5',
    emissive: '#065F46',
  },
  skin_sunset: {
    primary: '#EA580C',
    secondary: '#C2410C',
    accent: '#FBBF24',
    belly: '#FFF7ED',
    emissive: '#9A3412',
  },
  skin_galaxy: {
    primary: '#3730A3',
    secondary: '#1E1B4B',
    accent: '#38BDF8',
    belly: '#E0E7FF',
    emissive: '#312E81',
  },
  skin_platinum: {
    primary: '#CBD5E1',
    secondary: '#64748B',
    accent: '#38BDF8',
    belly: '#F8FAFC',
    emissive: '#0EA5E9',
  },
};

export const SHOP_COSMETIC_ITEMS: ShopCosmeticItem[] = [
  // --- 3 Base Characters ---
  {
    id: 'scholar_owl',
    slot: 'character',
    name: 'Cú Học Giả (Scholar Owl)',
    description: 'Dáng tròn học thuật, mắt to chớp tự nhiên, cánh vỗ nhẹ khi ăn mừng.',
    rarity: 'common',
    priceDiamonds: 0,
    isDefaultFree: true,
    swatchHex: '#2563EB',
  },
  {
    id: 'crystal_fox',
    slot: 'character',
    name: 'Cáo Tinh Thể (Crystal Fox)',
    description: 'Phong cách tinh thể hiện đại, tai vểnh sắc nét, đuôi vẫy mềm mại. Mở miễn phí ở Lv.5.',
    rarity: 'epic',
    priceDiamonds: 180,
    unlockLevel: 5,
    swatchHex: '#0EA5E9',
  },
  {
    id: 'astro_bot',
    slot: 'character',
    name: 'Phi Hành Gia Tri Thức (Astro Bot)',
    description: 'Robot học thuật tối giản với màn hình mặt đổi biểu cảm. Mở miễn phí ở Lv.10.',
    rarity: 'legendary',
    priceDiamonds: 260,
    unlockLevel: 10,
    swatchHex: '#6366F1',
  },

  // --- Slot 1: Hats ---
  {
    id: 'hat_none',
    slot: 'hat',
    name: 'Không đội mũ',
    description: 'Giữ nguyên dáng đầu tự nhiên của nhân vật.',
    rarity: 'common',
    priceDiamonds: 0,
    isDefaultFree: true,
  },
  {
    id: 'hat_grad_cap',
    slot: 'hat',
    name: 'Mũ Tốt Nghiệp',
    description: 'Mũ cử nhân vuông kèm tua vàng học thuật nổi bật.',
    rarity: 'common',
    priceDiamonds: 60,
    swatchHex: '#18181B',
  },
  {
    id: 'hat_headphones',
    slot: 'hat',
    name: 'Tai Nghe Studio',
    description: 'Tai nghe chụp tai chuyên luyện TOEIC Listening.',
    rarity: 'rare',
    priceDiamonds: 95,
    swatchHex: '#2563EB',
  },
  {
    id: 'hat_wizard',
    slot: 'hat',
    name: 'Mũ Phù Thủy Tri Thức',
    description: 'Mũ chóp nhọn dải vàng sao cho bậc thầy từ vựng.',
    rarity: 'epic',
    priceDiamonds: 150,
    swatchHex: '#3730A3',
  },
  {
    id: 'hat_halo',
    slot: 'hat',
    name: 'Vòng Hào Quang',
    description: 'Vòng ánh sáng vàng lơ lửng phát sáng dịu phía trên đầu.',
    rarity: 'epic',
    priceDiamonds: 210,
    swatchHex: '#FBBF24',
  },
  {
    id: 'hat_royal_crown',
    slot: 'hat',
    name: 'Vương Miện Hoàng Kim',
    description: 'Vương miện đính đá sapphire dành cho nhà vô địch Top 1.',
    rarity: 'legendary',
    priceDiamonds: 360,
    swatchHex: '#F59E0B',
  },

  // --- Slot 2: Glasses ---
  {
    id: 'glasses_none',
    slot: 'glasses',
    name: 'Không đeo kính',
    description: 'Mặt mộc tự nhiên, nhìn rõ biểu cảm mắt.',
    rarity: 'common',
    priceDiamonds: 0,
    isDefaultFree: true,
  },
  {
    id: 'glasses_round',
    slot: 'glasses',
    name: 'Kính Tri Thức Gọng Tròn',
    description: 'Gọng kim loại mảnh chuẩn phong cách học giả.',
    rarity: 'common',
    priceDiamonds: 50,
    swatchHex: '#334155',
  },
  {
    id: 'glasses_monocle',
    slot: 'glasses',
    name: 'Kính Một Mắt Cổ Điển',
    description: 'Kính viền vàng tinh xảo mang chất quý tộc Anh Quốc.',
    rarity: 'rare',
    priceDiamonds: 110,
    swatchHex: '#D97706',
  },
  {
    id: 'glasses_cyber',
    slot: 'glasses',
    name: 'Kính Râm Cyberpunk',
    description: 'Kính visor phát sáng viền cyan tối tân.',
    rarity: 'epic',
    priceDiamonds: 175,
    swatchHex: '#06B6D4',
  },

  // --- Slot 3: Companion Orbit ---
  {
    id: 'orbit_none',
    slot: 'companion_orbit',
    name: 'Không gắn vệ tinh',
    description: 'Không có vật phẩm xoay quanh nhân vật.',
    rarity: 'common',
    priceDiamonds: 0,
    isDefaultFree: true,
  },
  {
    id: 'orbit_book',
    slot: 'companion_orbit',
    name: 'Sách Phép Bay Lơ Lửng',
    description: 'Cuốn từ điển mini xoay nhẹ quanh nhân vật.',
    rarity: 'rare',
    priceDiamonds: 90,
    swatchHex: '#2563EB',
  },
  {
    id: 'orbit_planet',
    slot: 'companion_orbit',
    name: 'Quả Cầu Hành Tinh Mini',
    description: 'Hành tinh có vành đai bay quỹ đạo êm mượt.',
    rarity: 'rare',
    priceDiamonds: 140,
    swatchHex: '#0EA5E9',
  },
  {
    id: 'orbit_star',
    slot: 'companion_orbit',
    name: 'Sao Kim Cương Xoay Quanh',
    description: 'Tinh thể bát diện phát sáng quay quanh quỹ đạo.',
    rarity: 'epic',
    priceDiamonds: 220,
    swatchHex: '#38BDF8',
  },
  {
    id: 'orbit_trophy',
    slot: 'companion_orbit',
    name: 'Cúp Vàng TOEIC',
    description: 'Chiếc cúp vàng lơ lửng biểu tượng cho điểm số đỉnh cao.',
    rarity: 'legendary',
    priceDiamonds: 340,
    swatchHex: '#F59E0B',
  },

  // --- Slot 4: Pedestal ---
  {
    id: 'pedestal_wood',
    slot: 'pedestal',
    name: 'Bệ Gỗ Học Thuật',
    description: 'Bệ gỗ sồi tròn tối giản, chắc chắn.',
    rarity: 'common',
    priceDiamonds: 0,
    isDefaultFree: true,
    swatchHex: '#92400E',
  },
  {
    id: 'pedestal_crystal',
    slot: 'pedestal',
    name: 'Đế Pha Lê Xanh',
    description: 'Khối tinh thể lục giác phản sáng trong suốt.',
    rarity: 'rare',
    priceDiamonds: 100,
    swatchHex: '#0284C7',
  },
  {
    id: 'pedestal_cloud',
    slot: 'pedestal',
    name: 'Bệ Mây Lơ Lửng',
    description: 'Cụm mây mềm bồng bềnh nâng nhẹ nhân vật.',
    rarity: 'epic',
    priceDiamonds: 160,
    swatchHex: '#E2E8F0',
  },
  {
    id: 'pedestal_rune',
    slot: 'pedestal',
    name: 'Vòng Ma Pháp Phát Sáng',
    description: 'Vòng tròn năng lượng đôi xoay chậm phát ánh sáng dịu.',
    rarity: 'legendary',
    priceDiamonds: 280,
    swatchHex: '#3B82F6',
  },

  // --- Slot 5: Skins ---
  {
    id: 'skin_cobalt',
    slot: 'skin',
    name: 'Xanh Cobalt',
    description: 'Bảng màu thương hiệu hiện đại, cân bằng sáng tối.',
    rarity: 'common',
    priceDiamonds: 0,
    isDefaultFree: true,
    swatchHex: '#2563EB',
    secondaryHex: '#60A5FA',
  },
  {
    id: 'skin_emerald',
    slot: 'skin',
    name: 'Ngọc Lục Bảo',
    description: 'Tông xanh ngọc dịu mắt, thanh lịch.',
    rarity: 'common',
    priceDiamonds: 75,
    swatchHex: '#059669',
    secondaryHex: '#34D399',
  },
  {
    id: 'skin_sunset',
    slot: 'skin',
    name: 'Hoàng Hôn',
    description: 'Sắc cam hổ phách ấm áp, giàu năng lượng.',
    rarity: 'rare',
    priceDiamonds: 120,
    swatchHex: '#EA580C',
    secondaryHex: '#FBBF24',
  },
  {
    id: 'skin_galaxy',
    slot: 'skin',
    name: 'Ngân Hà',
    description: 'Xanh đêm vũ trụ điểm nhấn ánh sáng tinh vân.',
    rarity: 'epic',
    priceDiamonds: 195,
    swatchHex: '#3730A3',
    secondaryHex: '#38BDF8',
  },
  {
    id: 'skin_platinum',
    slot: 'skin',
    name: 'Bạch Kim',
    description: 'Bề mặt kim loại bạch kim ánh xanh hiếm có.',
    rarity: 'legendary',
    priceDiamonds: 310,
    swatchHex: '#CBD5E1',
    secondaryHex: '#38BDF8',
  },

  // --- Avatar Frames ---
  {
    id: 'frame_none',
    slot: 'frame',
    name: 'Khung mặc định',
    description: 'Viền tối giản trung tính.',
    rarity: 'common',
    priceDiamonds: 0,
    isDefaultFree: true,
    frameClass: 'ring-1 ring-zinc-300 dark:ring-zinc-700',
  },
  {
    id: 'frame_cobalt',
    slot: 'frame',
    name: 'Khung Viền Cobalt',
    description: 'Viền xanh Cobalt sắc nét trên Cộng đồng & Đấu trường.',
    rarity: 'common',
    priceDiamonds: 60,
    swatchHex: '#2563EB',
    frameClass: 'ring-2 ring-blue-500 ring-offset-2 ring-offset-[var(--g-surface)]',
  },
  {
    id: 'frame_emerald',
    slot: 'frame',
    name: 'Khung Ngọc Lục Bảo',
    description: 'Viền xanh ngọc nổi bật cho học viên kỷ luật.',
    rarity: 'rare',
    priceDiamonds: 90,
    swatchHex: '#059669',
    frameClass: 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-[var(--g-surface)]',
  },
  {
    id: 'frame_gold',
    slot: 'frame',
    name: 'Khung Hào Quang Vàng',
    description: 'Viền vàng hoàng kim sang trọng cho Top BXH.',
    rarity: 'epic',
    priceDiamonds: 180,
    swatchHex: '#D97706',
    frameClass: 'ring-2 ring-amber-500 ring-offset-2 ring-offset-[var(--g-surface)]',
  },
  {
    id: 'frame_prism',
    slot: 'frame',
    name: 'Khung Lăng Kính Huyền Thoại',
    description: 'Viền ánh sáng kép bạch kim — xanh thiên thanh cực hiếm.',
    rarity: 'legendary',
    priceDiamonds: 280,
    swatchHex: '#38BDF8',
    frameClass: 'ring-2 ring-sky-400 shadow-[0_0_0_4px_rgba(37,99,235,0.22)]',
  },

  // --- Profile Titles ---
  {
    id: 'title_none',
    slot: 'title',
    name: 'Không gắn danh hiệu',
    description: 'Chỉ hiển thị tên hiển thị thông thường.',
    rarity: 'common',
    priceDiamonds: 0,
    isDefaultFree: true,
    titleText: '',
  },
  {
    id: 'title_scholar',
    slot: 'title',
    name: 'Danh hiệu: Học giả Chuyên cần',
    description: 'Gắn thẻ danh hiệu cạnh tên trên Hồ sơ & Cộng đồng.',
    rarity: 'common',
    priceDiamonds: 50,
    titleText: 'Học giả Chuyên cần',
  },
  {
    id: 'title_speedster',
    slot: 'title',
    name: 'Danh hiệu: Tia Chớp Từ Vựng',
    description: 'Dành cho cao thủ phản xạ Đấu trường 1vs1.',
    rarity: 'rare',
    priceDiamonds: 110,
    titleText: 'Tia Chớp Từ Vựng',
  },
  {
    id: 'title_toeic_master',
    slot: 'title',
    name: 'Danh hiệu: Chinh phục TOEIC 900+',
    description: 'Khẳng định bản lĩnh luyện đề thực chiến.',
    rarity: 'epic',
    priceDiamonds: 190,
    titleText: 'Chinh phục TOEIC 900+',
  },
  {
    id: 'title_legend',
    slot: 'title',
    name: 'Danh hiệu: Huyền thoại Ngôn ngữ',
    description: 'Danh hiệu tối thượng hiếm có trong hệ sinh thái.',
    rarity: 'legendary',
    priceDiamonds: 300,
    titleText: 'Huyền thoại Ngôn ngữ',
  },
];

export const DEFAULT_OWNED_COSMETIC_IDS: string[] = SHOP_COSMETIC_ITEMS.filter(
  (it) => it.isDefaultFree
).map((it) => it.id);

export function getCosmeticById(id?: string | null): ShopCosmeticItem | undefined {
  if (!id) return undefined;
  return SHOP_COSMETIC_ITEMS.find((i) => i.id === id);
}

export type MysteryCrateId = 'crate_scholar' | 'crate_epic' | 'crate_legendary';

export interface MysteryCrateDef {
  id: MysteryCrateId;
  name: string;
  description: string;
  priceDiamonds: number;
  rarity: CosmeticRarity;
  dropRates: Record<CosmeticRarity, number>; // sum = 100
}

export const MYSTERY_CRATES: MysteryCrateDef[] = [
  {
    id: 'crate_scholar',
    name: 'Rương Học Giả',
    description: 'Mở ngẫu nhiên 1 trang bị 3D, màu sắc, khung hoặc danh hiệu. Trùng hoàn 50% Kim cương.',
    priceDiamonds: 85,
    rarity: 'rare',
    dropRates: { common: 55, rare: 32, epic: 11, legendary: 2 },
  },
  {
    id: 'crate_epic',
    name: 'Rương Sử Thi',
    description: 'Cam kết từ cấp Hiếm trở lên, tỉ lệ cao rơi trang bị Sử thi & Huyền thoại.',
    priceDiamonds: 170,
    rarity: 'epic',
    dropRates: { common: 0, rare: 45, epic: 42, legendary: 13 },
  },
  {
    id: 'crate_legendary',
    name: 'Rương Huyền Thoại',
    description: 'Chỉ chứa vật phẩm Sử thi & Huyền thoại (Vương miện, Cúp Vàng, Vòng Ma Pháp...).',
    priceDiamonds: 320,
    rarity: 'legendary',
    dropRates: { common: 0, rare: 0, epic: 55, legendary: 45 },
  },
];

export interface CrateOpenResult {
  crateId: MysteryCrateId;
  item: ShopCosmeticItem;
  isDuplicate: boolean;
  refundDiamonds: number;
}
