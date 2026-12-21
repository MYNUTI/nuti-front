import axios from "axios";
import { describe, expect, it } from "vitest";
import {
  fetchAlternatives,
  fetchCompare,
  fetchProductByBarcode,
  fetchProductDetail,
  postBarcodePick,
} from "@/lib/product/api";
import { mockAdapter, success } from "@/test/http";
import { productCardDto, productResultDto } from "@/test/product";

function http(data: unknown) {
  const mock = mockAdapter(() => success(data));
  return { http: axios.create({ adapter: mock.adapter }), ...mock };
}

describe("상품 API", () => {
  it("바코드 고르기는 숫자 제품 번호와 종류를 보낸다", async () => {
    const { http: client, requests } = http({
      barcode: "8801062633029",
      productId: 7,
      linked: false,
      message: "알려 줘서 고마워요. 확인되면 다음부터 바로 나와요.",
    });

    await expect(
      postBarcodePick(client, "08801062633029", {
        productId: "7",
        kind: "CONFIRM",
      }),
    ).resolves.toMatchObject({ productId: 7, linked: false });
    expect(requests[0].url).toBe("/products/barcode/08801062633029/picks");
    expect(JSON.parse(requests[0].data)).toEqual({
      productId: 7,
      kind: "CONFIRM",
    });
  });

  it("바코드 조회는 경로에 바코드를 넣고 화면 모델로 바꾼다", async () => {
    const { http: client, requests } = http({
      outcome: "RESULT",
      barcode: "8801062633029",
      result: productResultDto(),
      candidates: null,
    });

    await expect(
      fetchProductByBarcode(client, "08801062633029"),
    ).resolves.toMatchObject({ outcome: "RESULT", product: { id: "7" } });
    expect(requests[0].url).toBe("/products/barcode/08801062633029");
  });

  it("상세 조회는 path 값을 인코딩하고 source를 줄 때만 query로 보낸다", async () => {
    const { http: client, requests } = http(productResultDto());

    await expect(fetchProductDetail(client, "7/../x")).resolves.toMatchObject({
      id: "7",
    });
    await fetchProductDetail(client, "7", { source: "SEARCH" });
    expect(requests[0].url).toBe("/products/7%2F..%2Fx");
    expect(client.getUri(requests[0])).toBe("/products/7%2F..%2Fx");
    expect(client.getUri(requests[1])).toBe("/products/7?source=SEARCH");
  });

  it("더 맞는 제품은 목표·페이지를 query로 보낸다", async () => {
    const { http: client, requests } = http({
      current: productCardDto(),
      goal: "MUSCLE_GAIN",
      kcalBand: 2000,
      total: 0,
      page: 0,
      size: 20,
      hasNext: false,
      items: [],
    });

    await expect(
      fetchAlternatives(client, "7", {
        goal: "MUSCLE_GAIN",
        page: 0,
        size: 20,
      }),
    ).resolves.toMatchObject({ current: { id: "7" }, items: [] });
    expect(client.getUri(requests[0])).toBe(
      "/products/7/alternatives?goal=MUSCLE_GAIN&page=0&size=20",
    );
  });
});

describe("제품 비교 API", () => {
  it("ID를 쉼표로 이어 목표와 함께 보내고 카드를 화면 모양으로 바꾼다", async () => {
    const { http: client, requests } = http({
      goal: "MUSCLE_GAIN",
      kcalBand: 2000,
      items: [
        {
          product: productCardDto({ productId: 3 }),
          category: { code: "0101", name: "단백질바" },
          serving: { text: "1개(40g)", amount: 40, unit: "g" },
          basis: "100g",
          nutrients: [],
        },
        {
          product: productCardDto({ productId: 7 }),
          serving: null,
          basis: "100mL",
          nutrients: [],
        },
      ],
      missingIds: [9],
    });

    await expect(
      fetchCompare(client, { ids: ["3", "7", "9"], goal: "MUSCLE_GAIN" }),
    ).resolves.toMatchObject({
      items: [
        {
          product: { id: "3" },
          category: { code: "0101" },
          serving: { amount: 40 },
          basis: "100g",
        },
        // 분류 필드가 없는 응답(배포 전 서버)은 null
        { product: { id: "7" }, category: null, serving: null, basis: "100mL" },
      ],
      // 없어진 제품은 비교함 ID(글자)로 바꿔 알려 준다
      missingIds: ["9"],
    });
    expect(client.getUri(requests[0])).toBe(
      "/products/compare?ids=3,7,9&goal=MUSCLE_GAIN",
    );
  });
});
