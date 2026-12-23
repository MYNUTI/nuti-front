"use client";

import { useId, useState } from "react";

import { Chip } from "@/components/common/chip";
import { SectionHeader } from "@/components/common/section-header";
import { IconChevronDown } from "@/components/icons";
import { cn } from "@/lib/utils";

import type { NutrientValue, ProductResult } from "./model";

/*
 * 3-2 영양성분. 처음에는 주요 성분만, 「영양성분 자세히 보기」로 펼친다(3-2 영양성분 펼침).
 * 펼치면 기준 전환 칩 [100g당] [1회 제공량]이 보이고 표의 숫자·평가 말·막대가 그 기준으로 바뀐다.
 * 디자인 메모: 기본은 늘 100g당, 접으면 100g당으로 돌아온다. 위 이유 칩·점수는 전환과 상관없이 100g 기준.
 * 값 · % · 적은 편/보통/많은 편은 기준마다 서버가 계산해 준 값을 그대로 쓴다. %의 기준은 서버 `dailyBasis`다 —
 * 내 몸에 맞춘 사람은 「내 하루 기준의 n%」, 그 밖은 「1일 기준치의 n%」(RSLT_005 · CORE_008 11-30).
 */

export function formatNutrient(value: number, unit: string) {
  // kcal·mg은 정수, g은 소수 첫째 자리(0이면 뗀다), 천 단위 쉼표(⑩ 공통 규칙 「숫자」)
  const rounded =
    unit === "g" ? Math.round(value * 10) / 10 : Math.round(value);
  return `${rounded.toLocaleString("ko-KR", { maximumFractionDigits: 1 })}${unit}`;
}

type Basis = "per100" | "serving";

export function NutritionSection({
  nutrition,
  daily,
  onExpand,
}: {
  nutrition: ProductResult["nutrition"];
  daily: ProductResult["daily"];
  onExpand: () => void;
}) {
  const moreId = useId();
  const [open, setOpen] = useState(false);
  const [basis, setBasis] = useState<Basis>("per100");
  const { unit, serving } = nutrition;
  const per100Label = `100${unit}당`;

  const shown = basis === "serving" && serving ? "serving" : "per100";
  const calories = [...nutrition.main, ...nutrition.more].find(
    (n) => n.key === "CALORIES",
  )?.perServing?.value;
  // 【최종】 메모: 한 개 용량이 100g(100mL)과 다를 때만 붙인다
  const servingNote =
    serving && serving.amount !== 100 && calories != null
      ? `${serving.label}(${serving.amount}${unit})는 ${formatNutrient(calories, "kcal")}`
      : null;

  return (
    <section>
      <SectionHeader
        title="영양성분"
        description={[per100Label, servingNote].filter(Boolean).join(" · ")}
      />
      {open && serving && (
        <div
          role="group"
          aria-label="영양성분 기준"
          className="flex gap-2 px-5 pt-1 pb-2"
        >
          <Chip
            selected={basis === "per100"}
            onClick={() => setBasis("per100")}
          >
            {per100Label}
          </Chip>
          <Chip
            selected={basis === "serving"}
            onClick={() => setBasis("serving")}
          >
            1회 제공량({serving.amount}
            {unit})
          </Chip>
        </div>
      )}
      {nutrition.main.map((n) => (
        <Nutrient
          key={n.key}
          nutrient={n}
          basis={shown}
          percentLabel={daily.percentLabel}
        />
      ))}
      <div id={moreId}>
        {open && (
          <>
            {nutrition.more.map((n) => (
              <Nutrient
                key={n.key}
                nutrient={n}
                basis={shown}
                percentLabel={daily.percentLabel}
              />
            ))}
            {/* 디자인 메모(11-04): 기준치 설명은 펼친 영양성분 안에만 */}
            <p
              className={cn(
                "px-5 pt-1 pb-4 text-caption break-keep text-text-sub",
                // 내 하루 기준의 칼로리는 몸 정보로 계산한 값이라 화면 기록(PostHog)에서 가린다
                daily.mine && "ph-mask",
              )}
            >
              {daily.compareNote}
            </p>
          </>
        )}
      </div>
      {nutrition.more.length > 0 && (
        // 펼치기·접기는 같은 버튼이라 눌러도 포커스가 그 자리에 남는다
        <button
          type="button"
          aria-expanded={open}
          aria-controls={moreId}
          className={cn(
            // RSLT_005: 「접기」도 「영양성분 자세히 보기」와 같은 파랑
            "flex items-center gap-1 px-5 py-3 text-body2-medium text-accent-blue-text",
          )}
          onClick={() => {
            // 디자인 메모: 접으면 100g당으로 돌아온다
            if (open) setBasis("per100");
            else onExpand();
            setOpen(!open);
          }}
        >
          {open ? "접기" : "영양성분 자세히 보기"}
          <IconChevronDown className={cn("size-4", open && "rotate-180")} />
        </button>
      )}
    </section>
  );
}

function Nutrient({
  nutrient,
  basis,
  percentLabel,
}: {
  nutrient: NutrientValue;
  basis: Basis;
  /** 「1일 기준치」 | 「내 하루 기준」 */
  percentLabel: string;
}) {
  const { key, label, unit } = nutrient;
  const amount = basis === "serving" ? nutrient.perServing : nutrient.per100;
  const value = amount?.value ?? null;
  const percent = value === null ? null : (amount?.dvPercent ?? null);

  const note =
    value === null
      ? // 1회 제공량 기준에서 그 성분만 값이 없으면 100g당 값을 섞지 않고 알린다(CORE_003 · RSLT_005 12-18)
        basis === "serving" && nutrient.per100?.value != null
        ? "1회 제공량 값이 없어요"
        : // 표시가 없으면 0으로 계산하는 성분은 식이섬유뿐이다. 다른 성분의 문구는 디자인에 없어 임시(UI 플랜 「남은 질문」 9)
          key === "DIETARY_FIBER"
          ? "표시가 없어 0으로 계산했어요"
          : "표시가 없는 성분이에요"
      : percent === null
        ? "1일 기준치가 없는 성분이에요"
        : amount?.levelLabel
          ? `${amount.levelLabel} (${percentLabel}의 ${percent}%)`
          : `${percentLabel}의 ${percent}%`;

  return (
    <div className="flex flex-col gap-1.5 px-5 py-2">
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-body1-medium text-text-strong">{label}</p>
          <p className="text-body2 text-text-sub">{note}</p>
        </div>
        <p className="text-body1-medium text-text-strong">
          {value === null ? "표시 없음" : formatNutrient(value, unit)}
        </p>
      </div>
      {percent !== null && (
        // 디자인 메모: 막대는 한 색. 좋음·걸림은 이유 칩으로만 보인다
        <div
          aria-hidden
          className="h-1.5 overflow-hidden rounded-[3px] bg-bg-band"
        >
          <div
            className="h-full rounded-[3px] bg-text-sub"
            style={{ width: `${Math.min(percent, 100)}%` }}
          />
        </div>
      )}
    </div>
  );
}
