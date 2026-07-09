export type Product = {
    id: string;
    name: string;
    unit: string;
    price: number;
    oldPrice?: number;
    image: string;
    category: string;
    tag?: string;
};

export const categoryMenu = [
    "Khuyen mai soc",
    "Thit, ca, trung, hai san",
    "Rau, cu, nam, trai cay",
    "Dau an, gia vi, cham",
    "Gao, bot, do kho",
    "Sua cac loai",
    "Mi, mien, chao, pho",
];

export const products: Product[] = [
    {
        id: "thit-bo-cao-cap",
        name: "Premium Grass-Fed Beef",
        unit: "500g / Pack",
        price: 245000,
        image: "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=900&q=80",
        category: "Thit, ca, trung, hai san",
        tag: "Fresh today",
    },
    {
        id: "ca-hoi-atlantic",
        name: "Fresh Atlantic Salmon",
        unit: "250g / Piece",
        price: 189000,
        image: "https://images.unsplash.com/photo-1544943910-4c1dc44aab44?w=900&q=80",
        category: "Thit, ca, trung, hai san",
        tag: "Deal of day",
    },
    {
        id: "ca-rot-da-lat",
        name: "Organic Dalat Carrots",
        unit: "1kg / Bundle",
        price: 35000,
        image: "https://images.unsplash.com/photo-1447175008436-054170c2e979?w=900&q=80",
        category: "Rau, cu, nam, trai cay",
    },
    {
        id: "xoai-huu-co",
        name: "Honey Mango Special",
        unit: "Each",
        price: 42000,
        image: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=900&q=80",
        category: "Rau, cu, nam, trai cay",
    },
    {
        id: "sua-tuoi-nguyen-chat",
        name: "Organic Hokkaido Whole Milk",
        unit: "1L / Bottle",
        price: 85000,
        oldPrice: 98000,
        image: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=900&q=80",
        category: "Sua cac loai",
    },
    {
        id: "trung-ga-ta",
        name: "Free-Range Farm Eggs",
        unit: "10 eggs / Box",
        price: 68000,
        image: "https://images.unsplash.com/photo-1506976785307-8732e854ad03?w=900&q=80",
        category: "Thit, ca, trung, hai san",
    },
];

export const adminStats = [
    { label: "Tong doanh thu", value: "4.2 ty", delta: "+8.2%" },
    { label: "Don hang hom nay", value: "324", delta: "+26" },
    { label: "Lo hang can xu ly", value: "17", delta: "-3" },
    { label: "Nguoi dung moi", value: "58", delta: "+11" },
];

export const branchRows = [
    ["BR-01", "Chi nhanh Quan 1", "Quan 1, TP.HCM", "Hoat dong", "09:00 - 22:00"],
    ["BR-02", "Chi nhanh Thu Duc", "TP Thu Duc, TP.HCM", "Hoat dong", "08:00 - 22:00"],
    ["BR-03", "Chi nhanh Da Nang", "Hai Chau, Da Nang", "Tam dong", "09:00 - 21:00"],
];

export const userRows = [
    ["U-109", "Le Thi Lan", "Khach hang", "lan@gmail.com", "Hoat dong"],
    ["U-223", "Tran Nam", "Nhan vien", "nam@organicfresh.vn", "Hoat dong"],
    ["U-331", "Pham Thuy", "Quan ly", "thuy@organicfresh.vn", "Khoa"],
];

export const batchRows = [
    ["B-1802", "Ca hoi Atlantic", "Chi nhanh Quan 1", "120", "Con han"],
    ["B-1803", "Sua tuoi nguyen chat", "Chi nhanh Thu Duc", "89", "Sap het han"],
    ["B-1804", "Ca rot Da Lat", "Chi nhanh Da Nang", "300", "Con han"],
];

export const orderRows = [
    ["ORD-9901", "Le Thi Lan", "Chi nhanh Quan 1", "425000", "Dang giao"],
    ["ORD-9902", "Nguyen Bao", "Chi nhanh Thu Duc", "215000", "Da giao"],
    ["ORD-9903", "Hoang Vy", "Chi nhanh Da Nang", "789000", "Cho xu ly"],
];

export const toVnd = (value: number) => `${value.toLocaleString("vi-VN")}d`;
