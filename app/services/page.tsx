"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import CategoryFilter, { ALL, EVENT_FILTER } from "@/components/services/CategoryFilter";
import ServiceCard from "@/components/services/ServiceCard";
import CartSummaryBar from "@/components/services/CartSummaryBar";
import { useServiceCatalog } from "@/lib/useServices";
import { isVideoUrl, sortServicesForDisplay } from "@/lib/services";
import { useSiteData, getBannerImage, getMenuLabel } from "@/lib/useSiteData";
import { useLocale, useT } from "@/lib/i18n";
import BannerImage from "@/components/BannerImage";
import { stripImagePosition, getImageCropStyle } from "@/lib/imagePosition";
import EventImage from "@/components/EventImage";
import EventEndedOverlay from "@/components/EventEndedOverlay";
import { formatEventPeriod, isEventEnded, isEventHidden } from "@/lib/date";

const BLUR_PLACEHOLDER =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMSIgaGVpZ2h0PSIxIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IiMyQzI2MjAiLz48L3N2Zz4=";
const FALLBACK_IMAGE = "/gowoonbit.jpg";

const GRID = "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5";

function SkeletonGrid() {
  return (
    <div className={GRID} aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="bg-surface border border-line rounded overflow-hidden">
          <div className="bg-bg-alt animate-pulse" style={{ aspectRatio: "16 / 10" }} />
          <div className="p-4 space-y-2">
            <div className="h-4 bg-bg-alt rounded animate-pulse w-3/4" />
            <div className="h-3 bg-bg-alt rounded animate-pulse w-full" />
            <div className="h-5 bg-bg-alt rounded animate-pulse w-1/2 mt-4" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ServicesPage() {
  return (
    <Suspense fallback={null}>
      <ServicesPageInner />
    </Suspense>
  );
}

function ServicesPageInner() {
  const { menus, heroSlides, clinicInfo, events, eventEndedHide } = useSiteData();
  const { categories, subcategories, services, loading, error, reload } = useServiceCatalog();
  const { locale } = useLocale();
  const t = useT();
  const searchParams = useSearchParams();

  const [activeCategory, setActiveCategory] = useState<string>(ALL);

  // 시술 상세 페이지의 "다른 카테고리 보기" 링크(/services?category=xxx)로
  // 들어왔을 때 해당 카테고리를 자동으로 선택한다.
  useEffect(() => {
    const category = searchParams.get("category");
    if (category) setActiveCategory(category);
  }, [searchParams]);

  const banner = getBannerImage(menus, "/services", heroSlides[0]?.image);
  const fallbackImage = clinicInfo.defaultImage || FALLBACK_IMAGE;

  const hasEventServices = useMemo(
    () => services.some((s) => (s.eventIds ?? []).length > 0),
    [services]
  );

  // 이벤트 목록 페이지와 같은 기준으로 방문자에게 보이는 이벤트만 탭에 노출한다
  const visibleEvents = useMemo(
    () => events.filter((e) => !isEventHidden(e, eventEndedHide)),
    [events, eventEndedHide]
  );
  const showEventTab = hasEventServices || visibleEvents.length > 0;
  const isEventTab = activeCategory === EVENT_FILTER && showEventTab;

  const visible = useMemo(() => {
    const ordered = sortServicesForDisplay({ categories, subcategories, services });
    if (activeCategory === ALL) return ordered;
    if (activeCategory === EVENT_FILTER) {
      return ordered.filter((s) => (s.eventIds ?? []).length > 0);
    }

    const childIds = new Set(
      subcategories.filter((s) => s.categoryId === activeCategory).map((s) => s.id)
    );
    return ordered.filter((s) => childIds.has(s.subcategoryId));
  }, [categories, subcategories, services, activeCategory]);

  return (
    <>
      <section
        className="relative pt-32 pb-10 md:pt-44 md:pb-14 overflow-hidden"
        style={{ background: "linear-gradient(135deg, #2C2620 0%, #4A3A2E 100%)" }}
      >
        {banner && (
          <div className="absolute inset-0 opacity-30">
            {/* 배너는 제목 뒤에 깔리는 배경이라 동영상이어도 조작 UI 없이
                소리 없이 반복 재생한다 — 메인 히어로와 같은 방식 */}
            {isVideoUrl(banner) ? (
              <video
                // 동영상 URL이 바뀔 때 이전 재생 상태가 남지 않도록 key로 강제 재마운트
                key={banner}
                src={stripImagePosition(banner)}
                muted
                autoPlay
                loop
                playsInline
                className="absolute inset-0 w-full h-full object-cover"
                style={{ ...getImageCropStyle(banner) }}
              />
            ) : (
              <BannerImage
                src={stripImagePosition(banner)}
                alt="고운빛한의원 시술 안내"
                fill
                className="object-cover"
                style={{ ...getImageCropStyle(banner) }}
                sizes="100vw"
                quality={75}
                placeholder="blur"
                blurDataURL={BLUR_PLACEHOLDER}
              />
            )}
          </div>
        )}
        <div className="container-default relative text-ink-inverse">
          <span
            className="text-xs font-semibold uppercase opacity-70 mb-4 block"
            style={{ letterSpacing: "0.2em" }}
          >
            Treatments &amp; Pricing
          </span>
          <h1
            className="font-display"
            style={{
              fontSize: "clamp(2rem, 5vw, 3.5rem)",
              fontWeight: 600,
              letterSpacing: "-0.04em",
              lineHeight: 1.15,
            }}
          >
            {getMenuLabel(menus, "/services", t("services.title"))}
          </h1>
        </div>
      </section>

      <section className="pt-8 md:pt-12 pb-28">
        <div className="container-default grid grid-cols-1 md:grid-cols-[220px_1fr] gap-8 lg:gap-12 items-start">
          <div className="md:sticky md:top-28">
            <CategoryFilter
              categories={categories}
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
              locale={locale}
              t={t}
              hasEventServices={showEventTab}
            />
          </div>

          <div>
            {isEventTab && visibleEvents.length > 0 && (
              <div className={`${GRID} ${visible.length > 0 ? "mb-12 pb-12 border-b border-line" : ""}`}>
                {visibleEvents.map((event) => {
                  const ended = isEventEnded(event);
                  return (
                    <Link key={event.id} href={`/events/${event.id}`} className="group block">
                      <EventImage
                        ratio={16 / 9}
                        wrapperClassName="overflow-hidden rounded mb-4 bg-bg-alt"
                        className={`transition-transform duration-700 ease-out group-hover:scale-[1.04] ${ended ? "grayscale" : ""}`}
                        src={event.image || fallbackImage}
                        mobileSrc={event.mobileImage || undefined}
                        alt={event.title}
                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                        quality={75}
                        placeholder="blur"
                        blurDataURL={BLUR_PLACEHOLDER}
                      >
                        {ended && <EventEndedOverlay />}
                      </EventImage>
                      <div
                        className="text-xs font-semibold uppercase text-ink-muted mb-2 flex items-center gap-2"
                        style={{ letterSpacing: "0.15em" }}
                      >
                        {formatEventPeriod(event, t)}
                        {ended && (
                          <span className="text-[0.7rem] font-semibold px-2.5 py-0.5 rounded-full bg-ink text-ink-inverse normal-case" style={{ letterSpacing: 0 }}>
                            {t("events.ended")}
                          </span>
                        )}
                      </div>
                      <h2
                        className={`font-display group-hover:text-accent transition-colors ${ended ? "opacity-60" : ""}`}
                        style={{ fontSize: "1.25rem", fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.35 }}
                      >
                        {event.title} {event.subtitle}
                      </h2>
                    </Link>
                  );
                })}
              </div>
            )}

            {loading ? (
              <>
                <p className="sr-only">{t("services.loading")}</p>
                <SkeletonGrid />
              </>
            ) : error ? (
              <div className="text-center py-20">
                <p className="text-ink-muted mb-5">{t("services.error")}</p>
                <button
                  type="button"
                  onClick={reload}
                  className="px-5 min-h-[2.75rem] rounded-full border border-line text-sm font-medium hover:border-accent hover:text-accent transition-colors"
                  style={{ letterSpacing: "-0.02em" }}
                >
                  {t("services.retry")}
                </button>
              </div>
            ) : visible.length === 0 ? (
              // 이벤트 탭에서 이벤트 카드가 이미 보이면 "시술 없음" 문구는 생략
              isEventTab && visibleEvents.length > 0 ? null : (
                <div className="text-center py-20 text-ink-muted">
                  {services.length === 0 ? t("services.empty") : t("services.emptyFiltered")}
                </div>
              )
            ) : (
              <div className={GRID}>
                {visible.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    locale={locale}
                    fallbackImage={fallbackImage}
                    t={t}
                  />
                ))}
              </div>
            )}

            {!loading && !error && visible.length > 0 && (
              <p
                className="mt-8 pt-6 border-t border-line text-xs text-ink-muted"
                style={{ lineHeight: 1.8, letterSpacing: "-0.01em" }}
              >
                {t("services.priceNotice")}
              </p>
            )}
          </div>
        </div>
      </section>

      <CartSummaryBar t={t} />
    </>
  );
}
