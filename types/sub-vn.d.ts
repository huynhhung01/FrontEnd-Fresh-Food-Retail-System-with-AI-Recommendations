declare module "sub-vn" {
    export type SubVnProvince = {
        code: string;
        name: string;
        unit?: string;
    };

    export type SubVnWard = {
        code: string;
        name: string;
        unit?: string;
        district_code?: string;
        district_name?: string;
        province_code?: string;
        province_name?: string;
        full_name?: string;
    };

    export function getProvinces(): SubVnProvince[];
    export function getWardsByProvinceCode(provinceCode: string): SubVnWard[];
}
