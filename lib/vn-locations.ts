import { getProvinces, getWardsByProvinceCode } from "sub-vn";

export type VietnamProvince = {
    code: number;
    name: string;
};

export type VietnamWard = {
    code: number;
    name: string;
    districtName: string;
};

const provinces = getProvinces().map((item) => ({
    code: Number(item.code),
    name: item.name,
}));

const wardsByProvinceCode = new Map<number, VietnamWard[]>();

for (const province of provinces) {
    const wards = getWardsByProvinceCode(String(province.code).padStart(2, "0")).map((ward) => ({
        code: Number(ward.code),
        name: [ward.unit, ward.name].filter(Boolean).join(" "),
        districtName: [ward.district_name].filter(Boolean).join(" "),
    }));

    wardsByProvinceCode.set(province.code, wards);
}

export function getVietnamProvinces(): VietnamProvince[] {
    return provinces;
}

export function getVietnamWardsByProvinceCode(provinceCode: number): VietnamWard[] {
    return wardsByProvinceCode.get(provinceCode) ?? [];
}

function normalizeText(value: string) {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

export function findProvinceCodeByName(cityName: string): number | null {
    const normalizedTarget = normalizeText(cityName);
    if (!normalizedTarget) return null;

    const exact = provinces.find((item) => normalizeText(item.name) === normalizedTarget);
    if (exact) return exact.code;

    const inclusive = provinces.find((item) => {
        const normalizedProvince = normalizeText(item.name);
        return normalizedProvince.includes(normalizedTarget) || normalizedTarget.includes(normalizedProvince);
    });

    return inclusive?.code ?? null;
}

export function findWardCodeByName(provinceCode: number, wardName: string): number | null {
    const wards = getVietnamWardsByProvinceCode(provinceCode);
    const normalizedTarget = normalizeText(wardName);
    if (!normalizedTarget) return null;

    const exact = wards.find((item) => normalizeText(item.name) === normalizedTarget);
    if (exact) return exact.code;

    const inclusive = wards.find((item) => {
        const normalizedWard = normalizeText(item.name);
        return normalizedWard.includes(normalizedTarget) || normalizedTarget.includes(normalizedWard);
    });

    return inclusive?.code ?? null;
}
