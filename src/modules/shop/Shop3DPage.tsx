import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Award,
  Box,
  Check,
  CheckCircle2,
  Crown,
  Eye,
  Gift,
  Glasses,
  Layers,
  Loader2,
  Orbit,
  Palette,
  RotateCcw,
  Save,
  Shield,
  Shirt,
  Snowflake,
  Sparkles,
  Store,
  User,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useGamification } from '../../context/GamificationContext';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { Avatar3DStage } from '../avatar3d/Avatar3DStage';
import { DiamondIcon } from '../../components/GamificationStatusWidgets';
import { INVENTORY_CATALOG, INVENTORY_ORDER, InventoryItemId } from '../../types/gamification';
import {
  CosmeticSlot,
  CrateOpenResult,
  getCosmeticById,
  MYSTERY_CRATES,
  MysteryCrateId,
  RARITY_META,
  SHOP_COSMETIC_ITEMS,
  ShopCosmeticItem,
  UserAvatarConfig,
} from '../../types/avatar3d';

type ShopMainTab = 'cosmetics' | 'consumables' | 'frames_titles' | 'crates' | 'wardrobe';
type CosmeticSubSlot = 'character' | 'hat' | 'glasses' | 'companion_orbit' | 'pedestal' | 'skin';

const COSMETIC_SLOT_TABS: { id: CosmeticSubSlot; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'character', label: 'Nhân vật', icon: User },
  { id: 'hat', label: 'Đội đầu', icon: Crown },
  { id: 'glasses', label: 'Kính & Mặt', icon: Glasses },
  { id: 'companion_orbit', label: 'Vệ tinh', icon: Orbit },
  { id: 'pedestal', label: 'Bệ đứng', icon: Layers },
  { id: 'skin', label: 'Màu sắc', icon: Palette },
];

function renderConsumableIcon(id: InventoryItemId) {
  if (id === 'streak_freeze') return <Snowflake className="h-5 w-5" />;
  if (id === 'xp_boost_2x') return <Zap className="h-5 w-5" />;
  if (id === 'rain_shield') return <Shield className="h-5 w-5" />;
  return <Sparkles className="h-5 w-5" />;
}

export const Shop3DPage: React.FC = () => {
  const { user } = useAuth();
  const {
    diamonds,
    levelInfo,
    inventory,
    crateInventory,
    ownedCosmetics,
    avatarConfig,
    buyInventoryItem,
    activateXpBoost,
    purchaseCosmetic,
    openMysteryCrate,
    saveUserAvatarConfig,
  } = useGamification();

  const [mainTab, setMainTab] = useState<ShopMainTab>('cosmetics');
  const [slotFilter, setSlotFilter] = useState<CosmeticSubSlot>('hat');
  const [previewConfig, setPreviewConfig] = useState<UserAvatarConfig>(avatarConfig);
  const [celebrateTick, setCelebrateTick] = useState(0);
  const [savingLook, setSavingLook] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Mystery Crate modal animation state
  const [crateModalOpen, setCrateModalOpen] = useState(false);
  const [crateRolling, setCrateRolling] = useState(false);
  const [crateResult, setCrateResult] = useState<CrateOpenResult | null>(null);

  useBodyScrollLock(crateModalOpen);

  useEffect(() => {
    setPreviewConfig(avatarConfig);
  }, [avatarConfig]);

  const showNotice = (ok: boolean, text: string) => {
    setNotice({ ok, text });
    window.setTimeout(() => {
      setNotice((cur) => (cur?.text === text ? null : cur));
    }, 3400);
  };

  const ownedSet = useMemo(() => new Set(ownedCosmetics), [ownedCosmetics]);

  const unownedInPreview = useMemo(() => {
    const slots: CosmeticSlot[] = [
      'character',
      'hat',
      'glasses',
      'companion_orbit',
      'pedestal',
      'skin',
      'frame',
      'title',
    ];
    return slots
      .map((s) => previewConfig[s])
      .filter((id) => id && !ownedSet.has(id))
      .map((id) => getCosmeticById(id))
      .filter((x): x is ShopCosmeticItem => Boolean(x));
  }, [previewConfig, ownedSet]);

  const hasUnsavedOwnedChanges = useMemo(() => {
    return JSON.stringify(previewConfig) !== JSON.stringify(avatarConfig);
  }, [previewConfig, avatarConfig]);

  const handlePreviewItem = (item: ShopCosmeticItem) => {
    setPreviewConfig((prev) => ({
      ...prev,
      [item.slot]: item.id,
    }));
    setCelebrateTick((n) => n + 1);
  };

  const handleBuyCosmetic = (item: ShopCosmeticItem) => {
    const res = purchaseCosmetic(item.id);
    showNotice(res.ok, res.message);
    if (res.ok) {
      setPreviewConfig((prev) => ({ ...prev, [item.slot]: item.id }));
      setCelebrateTick((n) => n + 1);
    }
  };

  const handleSaveAppearance = async () => {
    if (unownedInPreview.length > 0) {
      showNotice(
        false,
        `Bạn đang mặc thử ${unownedInPreview.length} món chưa sở hữu (${unownedInPreview
          .map((i) => i.name)
          .join(', ')}). Hãy mua hoặc bấm Đặt lại trước khi lưu.`
      );
      return;
    }
    setSavingLook(true);
    const res = await saveUserAvatarConfig(previewConfig);
    setSavingLook(false);
    showNotice(res.ok, res.message);
    if (res.ok) setCelebrateTick((n) => n + 1);
  };

  const handleOpenCrate = (crateId: MysteryCrateId, useOwned: boolean) => {
    const res = openMysteryCrate(crateId, useOwned);
    if (!res.ok || !res.result) {
      showNotice(false, res.message);
      return;
    }
    setCrateResult(null);
    setCrateRolling(true);
    setCrateModalOpen(true);
    window.setTimeout(() => {
      setCrateRolling(false);
      setCrateResult(res.result || null);
      setCelebrateTick((n) => n + 1);
    }, 850);
  };

  const filteredCosmetics = useMemo(
    () => SHOP_COSMETIC_ITEMS.filter((i) => i.slot === slotFilter),
    [slotFilter]
  );

  const framesAndTitles = useMemo(
    () => SHOP_COSMETIC_ITEMS.filter((i) => i.slot === 'frame' || i.slot === 'title'),
    []
  );

  const wardrobeItems = useMemo(
    () => SHOP_COSMETIC_ITEMS.filter((i) => ownedSet.has(i.id)),
    [ownedSet]
  );

  const previewFrame = getCosmeticById(previewConfig.frame);
  const previewTitle = getCosmeticById(previewConfig.title);
  const previewCharacter = getCosmeticById(previewConfig.character);

  const renderCosmeticCard = (item: ShopCosmeticItem, isWardrobe = false) => {
    const owned = ownedSet.has(item.id);
    const equippedInPreview = previewConfig[item.slot] === item.id;
    const rarity = RARITY_META[item.rarity];
    const canAfford = diamonds >= item.priceDiamonds;

    return (
      <div
        key={item.id}
        data-shop-item-card={item.id}
        className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
          equippedInPreview
            ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/20'
            : 'border-[var(--border)] bg-[var(--g-surface)] hover:border-[var(--border-strong)]'
        }`}
      >
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {item.swatchHex && (
                <span
                  className="h-5 w-5 shrink-0 rounded-md border border-black/10 dark:border-white/15"
                  style={{ backgroundColor: item.swatchHex }}
                />
              )}
              <h3 className="text-xs sm:text-sm font-bold text-[var(--ink)] truncate">
                {item.name}
              </h3>
            </div>
            <span
              className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${rarity.badgeCls}`}
            >
              {rarity.label}
            </span>
          </div>

          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">{item.description}</p>

          {item.slot === 'title' && item.titleText && (
            <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/35 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
              <Award className="h-3 w-3" />
              {item.titleText}
            </span>
          )}

          {item.unlockLevel && !owned && (
            <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
              Hoặc mở khóa miễn phí khi đạt Lv.{item.unlockLevel} (hiện tại Lv.{levelInfo.level})
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--border)]">
          <button
            type="button"
            data-preview-item-btn={item.id}
            onClick={() => handlePreviewItem(item)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              equippedInPreview
                ? 'border-blue-600 bg-blue-600 text-white dark:text-white'
                : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)] hover:border-blue-500 hover:text-[var(--ink)]'
            }`}
          >
            {equippedInPreview ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{owned ? 'Đang mặc' : 'Đang thử'}</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                <span>{owned || isWardrobe ? 'Mặc ngay' : 'Mặc thử'}</span>
              </>
            )}
          </button>

          {owned ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Đã sở hữu
            </span>
          ) : (
            <button
              type="button"
              data-buy-cosmetic-btn={item.id}
              disabled={!canAfford}
              onClick={() => handleBuyCosmetic(item)}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-45 px-3 py-1.5 text-xs font-semibold text-white dark:text-white transition tabular-nums"
            >
              <span>Mua ·</span>
              <DiamondIcon className="h-3.5 w-3.5" />
              <span>{item.priceDiamonds}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div data-shop-3d-page="true" className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Store className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[var(--ink)]">
              Cửa hàng &amp; Phòng thay đồ 3D
            </h1>
          </div>
          <p className="text-sm text-[var(--ink-muted)]">
            Mặc thử trực tiếp trang bị lên nhân vật 3D, mở Rương Bí Ẩn và đồng bộ diện mạo lên Hồ sơ &amp; Đấu trường 1vs1.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            data-shop-diamond-balance="true"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--g-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink)] tabular-nums"
          >
            <DiamondIcon className="h-4 w-4" />
            <span>{diamonds.toLocaleString('vi-VN')} Kim cương</span>
          </div>
          <Link
            to={`/profile/${user?.id || 'me'}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--g-surface)] hover:border-blue-500 px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition"
          >
            Xem Hồ sơ
          </Link>
        </div>
      </header>

      {/* Notice Banner */}
      {notice && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center gap-2 ${
            notice.ok
              ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-200'
              : 'border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-200'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* 2-Column Responsive Grid: Left Sticky 3D Stage | Right Shop Catalog */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: STICKY 3D STAGE */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-4 space-y-4">
            <Avatar3DStage
              config={previewConfig}
              heightClass="h-72 sm:h-80"
              celebrateTrigger={celebrateTick}
              label={previewCharacter?.name}
            />

            {/* Live Preview Summary Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white ${
                    previewFrame?.frameClass || ''
                  }`}
                >
                  {(user?.email?.[0] || 'H').toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--ink)] truncate">
                    {previewCharacter?.name}
                  </p>
                  {previewTitle?.titleText ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                      <Award className="h-3 w-3" />
                      {previewTitle.titleText}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[var(--ink-muted)]">
                      Lv.{levelInfo.level} · {ownedCosmetics.length} vật phẩm sở hữu
                    </span>
                  )}
                </div>
              </div>

              {unownedInPreview.length > 0 && (
                <span className="rounded-md border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/35 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200">
                  Mặc thử {unownedInPreview.length} món
                </span>
              )}
            </div>

            {/* Active 5-slot readout */}
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {(
                [
                  ['Đội đầu', previewConfig.hat],
                  ['Kính', previewConfig.glasses],
                  ['Vệ tinh', previewConfig.companion_orbit],
                  ['Bệ đứng', previewConfig.pedestal],
                ] as const
              ).map(([lbl, itemId]) => (
                <div
                  key={lbl}
                  className="rounded-lg border border-[var(--border)] bg-[var(--g-main)] px-2.5 py-1.5 flex items-center justify-between gap-1.5"
                >
                  <span className="text-[var(--ink-muted)] shrink-0">{lbl}:</span>
                  <span className="font-semibold text-[var(--ink)] truncate">
                    {getCosmeticById(itemId)?.name || 'Mặc định'}
                  </span>
                </div>
              ))}
            </div>

            {/* Save / Reset Buttons */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                data-save-avatar-btn="true"
                disabled={savingLook || unownedInPreview.length > 0}
                onClick={() => void handleSaveAppearance()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 px-4 py-2.5 text-xs font-semibold text-white dark:text-white transition"
              >
                {savingLook ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>Lưu diện mạo</span>
              </button>

              {hasUnsavedOwnedChanges && (
                <button
                  type="button"
                  onClick={() => setPreviewConfig(avatarConfig)}
                  title="Đặt lại về đồ đang lưu"
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 px-3 py-2.5 text-xs font-semibold text-[var(--ink-2)] transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Đặt lại</span>
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: SHOP CATALOG, CRATES & WARDROBE */}
        <section className="lg:col-span-7 space-y-4 min-w-0">
          {/* Main Shop Tabs */}
          <div className="flex items-center gap-1 border-b border-[var(--border)] overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'cosmetics', label: 'Trang bị 3D', icon: Sparkles },
                { id: 'crates', label: 'Rương Bí Ẩn', icon: Box },
                { id: 'frames_titles', label: 'Khung & Danh hiệu', icon: Award },
                { id: 'consumables', label: 'Thẻ vật phẩm', icon: Zap },
                { id: 'wardrobe', label: 'Tủ đồ của tôi', icon: Shirt },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-shop-tab={t.id}
                  onClick={() => setMainTab(t.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs sm:text-sm font-semibold transition ${
                    mainTab === t.id
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: 3D COSMETICS */}
          {mainTab === 'cosmetics' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {COSMETIC_SLOT_TABS.map((s) => {
                  const Icon = s.icon;
                  const active = slotFilter === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      data-shop-slot-filter={s.id}
                      onClick={() => setSlotFilter(s.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-blue-600 bg-blue-600 text-white dark:text-white'
                          : 'border-[var(--border)] bg-[var(--g-surface)] text-[var(--ink-2)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{s.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {filteredCosmetics.map((item) => renderCosmeticCard(item))}
              </div>
            </div>
          )}

          {/* TAB 2: MYSTERY CRATES */}
          {mainTab === 'crates' && (
            <div className="space-y-4" data-mystery-crates-section="true">
              <div className="grid grid-cols-1 gap-4">
                {MYSTERY_CRATES.map((crate) => {
                  const rarity = RARITY_META[crate.rarity];
                  const ownedQty = crateInventory[crate.id] || 0;
                  const canAfford = diamonds >= crate.priceDiamonds;
                  return (
                    <div
                      key={crate.id}
                      data-crate-card={crate.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/35 text-blue-600 dark:text-blue-400">
                            <Box className="h-6 w-6" />
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-sm font-bold text-[var(--ink)]">{crate.name}</h3>
                              <span
                                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${rarity.badgeCls}`}
                              >
                                {rarity.label}
                              </span>
                              {ownedQty > 0 && (
                                <span className="rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                  Có sẵn: {ownedQty} rương
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                              {crate.description}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Transparent Drop Rates */}
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--g-main)] p-3 space-y-1.5">
                        <p className="text-[11px] font-semibold text-[var(--ink-2)]">
                          Tỉ lệ rơi công khai (trùng vật phẩm tự hoàn 50% Kim cương):
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] tabular-nums">
                          {(['common', 'rare', 'epic', 'legendary'] as const).map((rKey) => (
                            <div
                              key={rKey}
                              className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--g-surface)] px-2 py-1"
                            >
                              <span className="text-[var(--ink-muted)]">
                                {RARITY_META[rKey].label}
                              </span>
                              <strong className="text-[var(--ink)]">{crate.dropRates[rKey]}%</strong>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {ownedQty > 0 && (
                          <button
                            type="button"
                            data-open-owned-crate-btn={crate.id}
                            onClick={() => handleOpenCrate(crate.id, true)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition"
                          >
                            <Gift className="h-3.5 w-3.5" />
                            <span>Mở rương đang có ({ownedQty})</span>
                          </button>
                        )}
                        <button
                          type="button"
                          data-buy-open-crate-btn={crate.id}
                          disabled={!canAfford}
                          onClick={() => handleOpenCrate(crate.id, false)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 px-4 py-2 text-xs font-semibold text-white dark:text-white transition tabular-nums"
                        >
                          <Box className="h-3.5 w-3.5" />
                          <span>Mua &amp; Mở ·</span>
                          <DiamondIcon className="h-3.5 w-3.5" />
                          <span>{crate.priceDiamonds}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: FRAMES & TITLES */}
          {mainTab === 'frames_titles' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {framesAndTitles.map((item) => renderCosmeticCard(item))}
            </div>
          )}

          {/* TAB 4: POWER-UP CONSUMABLES */}
          {mainTab === 'consumables' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {INVENTORY_ORDER.map((id) => {
                const def = INVENTORY_CATALOG[id];
                const owned = inventory[id] || 0;
                const canAfford = diamonds >= def.priceDiamonds;
                return (
                  <div
                    key={id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-4 flex flex-col justify-between gap-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${def.accentClass}`}
                      >
                        {renderConsumableIcon(id)}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs sm:text-sm font-bold text-[var(--ink)]">
                            {def.name}
                          </h3>
                          <span className="text-[11px] font-bold text-[var(--ink-muted)] tabular-nums">
                            x{owned}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                          {def.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border)]">
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          const res = buyInventoryItem(id);
                          showNotice(res.ok, res.message);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-45 px-3 py-1.5 text-xs font-semibold text-white transition tabular-nums"
                      >
                        <span>Mua ·</span>
                        <DiamondIcon className="h-3.5 w-3.5" />
                        <span>{def.priceDiamonds}</span>
                      </button>

                      {id === 'xp_boost_2x' && owned > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = activateXpBoost();
                            showNotice(res.ok, res.message);
                          }}
                          className="rounded-lg border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition"
                        >
                          Kích hoạt
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 5: MY WARDROBE */}
          {mainTab === 'wardrobe' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--g-surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[var(--ink-2)]">
                  Đang sở hữu <strong className="text-[var(--ink)]">{wardrobeItems.length}</strong>{' '}
                  vật phẩm &amp; nhân vật 3D. Bấm chọn để mặc rồi nhấn <strong>Lưu diện mạo</strong>.
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {wardrobeItems.map((item) => renderCosmeticCard(item, true))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* MYSTERY CRATE OPENING MODAL */}
      {crateModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[85] flex items-center justify-center bg-zinc-950/70 backdrop-blur-[2px] p-4 overscroll-none"
            onClick={() => {
              if (!crateRolling) setCrateModalOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Kết quả mở Rương Bí Ẩn"
              data-crate-reveal-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-6 text-center shadow-2xl space-y-4"
            >
              {crateRolling ? (
                <div className="py-8 space-y-4">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-500/40 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 animate-bounce">
                    <Box className="h-8 w-8" />
                  </div>
                  <p className="text-sm font-bold text-[var(--ink)]">
                    Đang mở Rương Bí Ẩn...
                  </p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Hệ thống đang xác thực phần thưởng của bạn
                  </p>
                </div>
              ) : crateResult ? (
                <>
                  <div className="flex justify-end -mb-2">
                    <button
                      type="button"
                      onClick={() => setCrateModalOpen(false)}
                      aria-label="Đóng"
                      className="text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/35 text-amber-600 dark:text-amber-400">
                    <Sparkles className="h-8 w-8" />
                  </div>

                  <div className="space-y-1.5">
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                        RARITY_META[crateResult.item.rarity].badgeCls
                      }`}
                    >
                      {RARITY_META[crateResult.item.rarity].label}
                    </span>
                    <h3
                      data-crate-reward-name="true"
                      className="text-lg font-bold text-[var(--ink)]"
                    >
                      {crateResult.item.name}
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                      {crateResult.item.description}
                    </p>
                  </div>

                  {crateResult.isDuplicate && (
                    <div className="rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/35 px-3 py-2 text-xs font-semibold text-sky-700 dark:text-sky-300 flex items-center justify-center gap-1.5 tabular-nums">
                      <span>Vật phẩm đã sở hữu — Hoàn lại</span>
                      <DiamondIcon className="h-3.5 w-3.5" />
                      <span>+{crateResult.refundDiamonds}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        handlePreviewItem(crateResult.item);
                        setCrateModalOpen(false);
                      }}
                      className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white transition"
                    >
                      Mặc lên nhân vật 3D
                    </button>
                    <button
                      type="button"
                      onClick={() => setCrateModalOpen(false)}
                      className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-2)]"
                    >
                      Đóng
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default Shop3DPage;
