"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Clock3, CreditCard, MapPin, Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";

import { useAppToast } from "@/components/ui/toast-provider";
import { clearAuthSession, createOrder, createOrderItem, createPayment, deleteCartItem, getAddresses, getBranches, getCart, getProfile, updateAddress, updateCartItemQuantity, getInventories } from "@/lib/api";
import { toVnd } from "@/lib/format";
import type { Address, Branch, CartWithItems, Product } from "@/lib/types";

type CartItemView = {
    cart_item_id: string;
    cart_id: string;
    product_id: string;
    quantity: number;
    product: Product;
};

// Augment cart item view with optional unit info returned from backend
type CartItemViewWithUnit = CartItemView & {
    unit_id?: string;
    unit_name?: string;
    unit_price?: number;
    unit_convertValueBaseUnit?: number;
};

const DELIVERY_TIME_SLOTS = Array.from({ length: 16 }, (_, idx) => {
    const startHour = 7 + idx;
    const endHour = startHour + 1;
    return {
        start: `${String(startHour).padStart(2, "0")}:00`,
        end: `${String(endHour).padStart(2, "0")}:00`,
    };
});

function formatDateDDMMYYYY(value: Date) {
    const day = String(value.getDate()).padStart(2, "0");
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const year = value.getFullYear();
    return `${day}/${month}/${year}`;
}

function toHourMinute(value: string) {
    return value.startsWith("0") ? value.slice(1) : value;
}

function normalizeAddressPart(value: string | null | undefined) {
    return (value ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[.,/\\()\-]/g, " ")
        .replace(/\b(tp|thanh pho|thanh pho trung uong|quan|huyen|phuong|xa|thi tran|thi xa)\b/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function getApproxDistanceKm(branch: Branch, deliveryAddress: Address | null): number | null {
    if (!deliveryAddress) return null;

    const branchCity = normalizeAddressPart(branch.city);
    const deliveryCity = normalizeAddressPart(deliveryAddress.city);
    const branchDistrict = normalizeAddressPart(branch.district);
    const deliveryDistrict = normalizeAddressPart(deliveryAddress.district);
    const branchWard = normalizeAddressPart(branch.ward);
    const deliveryWard = normalizeAddressPart(deliveryAddress.ward);

    const sameWard = Boolean(branchWard && deliveryWard && branchWard === deliveryWard);
    const sameDistrict = Boolean(branchDistrict && deliveryDistrict && branchDistrict === deliveryDistrict);
    const sameCity = Boolean(branchCity && deliveryCity && branchCity === deliveryCity);

    if (sameWard) return 0.8;
    if (sameDistrict) return 1.8;
    if (sameCity) return 7.5;

    const cityDistanceMap: Array<{ keyword: string; distance: number }> = [
        { keyword: "da nang", distance: 18 },
        { keyword: "hcm", distance: 22 },
        { keyword: "ho chi minh", distance: 22 },
        { keyword: "ha noi", distance: 24 },
        { keyword: "hai phong", distance: 23 },
        { keyword: "can tho", distance: 21 },
        { keyword: "binh duong", distance: 19 },
        { keyword: "dong nai", distance: 19 },
    ];

    const matchedCity = cityDistanceMap.find(
        (entry) => branchCity.includes(entry.keyword) || deliveryCity.includes(entry.keyword)
    );

    return matchedCity?.distance ?? 18.0;
}

function formatApproxDistanceKm(distanceKm: number | null): string {
    if (distanceKm === null) return "Chưa có địa chỉ";
    return `>${distanceKm.toFixed(distanceKm < 10 ? 1 : 0)} km`;
}

export default function CartPage() {
    const router = useRouter();
    const { showToast } = useAppToast();
    const [cartItems, setCartItems] = useState<CartItemViewWithUnit[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [deliveryAddress, setDeliveryAddress] = useState<Address | null>(null);
    const [deliveryName, setDeliveryName] = useState("");
    const [deliveryPhone, setDeliveryPhone] = useState("");
    const [profileName, setProfileName] = useState("");
    const [profilePhoneNumber, setProfilePhoneNumber] = useState("");
    const [checkoutMode, setCheckoutMode] = useState<"delivery" | "pickup">("delivery");
    const [addressPickerOpen, setAddressPickerOpen] = useState(false);
    const [pendingDefaultAddressId, setPendingDefaultAddressId] = useState<string | null>(null);
    const [settingDefaultAddress, setSettingDefaultAddress] = useState(false);
    const [removingCartItemId, setRemovingCartItemId] = useState<string | null>(null);
    const [placingOrder, setPlacingOrder] = useState(false);
    const [deliveryDay, setDeliveryDay] = useState<"today" | "tomorrow">("today");
    const [selectedDeliverySlot, setSelectedDeliverySlot] = useState<string>(`${DELIVERY_TIME_SLOTS[0].start}-${DELIVERY_TIME_SLOTS[0].end}`);
    const [deliveryTimePickerOpen, setDeliveryTimePickerOpen] = useState(true);
    const [selectedCartItemIds, setSelectedCartItemIds] = useState<string[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
    const [branchPickerOpen, setBranchPickerOpen] = useState(false);
    const [loadingBranches, setLoadingBranches] = useState(false);
    const [outOfStockItems, setOutOfStockItems] = useState<Array<{
        productName: string;
        required: number;
        available: number | null;
        unit: string;
        reason: "inactive" | "out_of_stock" | "inventory_unavailable";
        cart_item_id?: string;
    }>>([]);

    const syncFromServerCart = (serverCart: CartWithItems) => {
        setCartItems(serverCart.items as CartItemViewWithUnit[]);
    };

    useEffect(() => {
        const fetchCart = async () => {
            try {
                setLoading(true);
                const profileRes = await getProfile();
                const profile = profileRes.data;
                setCurrentUserId(profile.user_id);
                setProfileName(profile.name ?? "");
                setProfilePhoneNumber(profile.phone ?? "");
                setDeliveryName(profile.name ?? "");
                setDeliveryPhone(profile.phone ?? "");

                const [cartRes, addressesRes, branchesRes] = await Promise.all([
                    getCart(profile.user_id),
                    getAddresses(profile.user_id),
                    getBranches(1, 100),
                ]);

                syncFromServerCart(cartRes.data);

                const loadedAddresses = addressesRes.data;
                setAddresses(loadedAddresses);
                const defaultAddress = loadedAddresses.find((item) => item.is_default) ?? loadedAddresses[0] ?? null;
                setDeliveryAddress(defaultAddress);
                setPendingDefaultAddressId(defaultAddress?.address_id ?? null);
                if (defaultAddress?.receiver_name) setDeliveryName(defaultAddress.receiver_name);
                if (defaultAddress?.phone) setDeliveryPhone(defaultAddress.phone);

                const loadedBranches = (branchesRes.data ?? []).filter((branch) => branch.isActive);
                setBranches(loadedBranches);
                if (loadedBranches.length > 0) {
                    setSelectedBranchId((prev) => {
                        if (prev && loadedBranches.some((branch) => branch.branch_id === prev)) {
                            return prev;
                        }
                        return loadedBranches[0].branch_id;
                    });
                } else {
                    setSelectedBranchId(null);
                }
            } catch (error) {
                console.error("Failed to fetch cart:", error);
                clearAuthSession();
                router.replace("/login");
            } finally {
                setLoading(false);
            }
        };

        void fetchCart();
    }, [router]);

    useEffect(() => {
        const itemIds = cartItems.map((item) => item.cart_item_id);
        const itemIdSet = new Set(itemIds);

        setSelectedCartItemIds((prev) => {
            const next = prev.filter((id) => itemIdSet.has(id));
            if (next.length === 0 && itemIds.length > 0) {
                return itemIds;
            }
            return next;
        });
    }, [cartItems]);

    const syncItemQuantity = async (cartItemId: string, nextQuantity: number) => {
        const previousItems = cartItems;
        const normalizedQuantity = Math.max(1, nextQuantity);

        // Optimistic update for snappy UX.
        setCartItems((prev) =>
            prev.map((item) =>
                item.cart_item_id === cartItemId ? { ...item, quantity: normalizedQuantity } : item
            )
        );

        try {
            if (!currentUserId) {
                throw new Error("Missing authenticated user id for cart sync");
            }

            const response = await updateCartItemQuantity(currentUserId, cartItemId, normalizedQuantity);
            syncFromServerCart(response.data);
        } catch (error) {
            console.error("Failed to sync cart item quantity:", error);
            setCartItems(previousItems);
        }
    };

    const decreaseItemQuantity = (item: CartItemView) => {
        void syncItemQuantity(item.cart_item_id, item.quantity - 1);
    };

    const increaseItemQuantity = (item: CartItemView) => {
        void syncItemQuantity(item.cart_item_id, item.quantity + 1);
    };

    const confirmDefaultAddress = async () => {
        if (!currentUserId || !pendingDefaultAddressId) return;

        const selectedAddress = addresses.find((item) => item.address_id === pendingDefaultAddressId);
        if (!selectedAddress) return;
        if (selectedAddress.is_default) {
            setAddressPickerOpen(false);
            return;
        }

        try {
            setSettingDefaultAddress(true);
            await updateAddress(selectedAddress.address_id, {
                user_id: currentUserId,
                receiver_name: selectedAddress.receiver_name,
                phone: selectedAddress.phone,
                address_line: selectedAddress.address_line,
                ward: selectedAddress.ward,
                district: selectedAddress.district,
                city: selectedAddress.city,
                is_default: true,
            });

            const addressesRes = await getAddresses(currentUserId);
            const loadedAddresses = addressesRes.data;
            setAddresses(loadedAddresses);
            const nextDefault = loadedAddresses.find((item) => item.is_default) ?? loadedAddresses[0] ?? null;
            setDeliveryAddress(nextDefault);
            setPendingDefaultAddressId(nextDefault?.address_id ?? null);
            if (nextDefault?.receiver_name) setDeliveryName(nextDefault.receiver_name);
            if (nextDefault?.phone) setDeliveryPhone(nextDefault.phone);
            setAddressPickerOpen(false);
        } catch (error) {
            console.error("Failed to set default address in cart:", error);
        } finally {
            setSettingDefaultAddress(false);
        }
    };

    const removeCartItem = async (cartItemId: string) => {
        if (!currentUserId) return;

        try {
            setRemovingCartItemId(cartItemId);
            const response = await deleteCartItem(currentUserId, cartItemId);
            syncFromServerCart(response.data);
        } catch (error) {
            console.error("Failed to remove cart item:", error);
        } finally {
            setRemovingCartItemId(null);
        }
    };

    const selectedCartItems = useMemo(() => {
        const selectedSet = new Set(selectedCartItemIds);
        return (cartItems as CartItemViewWithUnit[]).filter((item) => selectedSet.has(item.cart_item_id));
    }, [cartItems, selectedCartItemIds]);

    const subtotal = useMemo(
        () => selectedCartItems.reduce((sum, item) => {
            const price = (item as CartItemViewWithUnit).unit_price ?? item.product.price;
            return sum + price * item.quantity;
        }, 0),
        [selectedCartItems]
    );
    const total = subtotal;
    const isAllSelected = cartItems.length > 0 && selectedCartItemIds.length === cartItems.length;
    const deliveryAddressLine = deliveryAddress
        ? [deliveryAddress.address_line, deliveryAddress.ward, deliveryAddress.district, deliveryAddress.city].filter(Boolean).join(", ")
        : "Bạn chưa có địa chỉ mặc định. Vui lòng thêm địa chỉ trong trang Profile.";

    const selectedBranchLine = useMemo(() => {
        const branch = branches.find((item) => item.branch_id === selectedBranchId);
        return branch
            ? [branch.street, branch.ward, branch.district, branch.city].filter(Boolean).join(", ")
            : "Chưa chọn cửa hàng";
    }, [branches, selectedBranchId]);

    const selectedDeliveryDate = useMemo(() => {
        const now = new Date();
        const target = new Date(now);
        if (deliveryDay === "tomorrow") {
            target.setDate(now.getDate() + 1);
        }
        return target;
    }, [deliveryDay]);

    const deliveryTimeValue = useMemo(() => {
        const [start = "", end = ""] = selectedDeliverySlot.split("-");
        const dateLabel = formatDateDDMMYYYY(selectedDeliveryDate);
        return `${toHourMinute(start)} ${dateLabel} - ${toHourMinute(end)} ${dateLabel}`;
    }, [selectedDeliveryDate, selectedDeliverySlot]);

    const onPlaceOrder = async () => {
        if (placingOrder) return;

        if (!currentUserId) {
            showToast("Vui lòng đăng nhập lại để đặt hàng.", "error");
            router.push("/login");
            return;
        }

        if (cartItems.length === 0) {
            showToast("Giỏ hàng đang trống.", "info");
            return;
        }

        if (selectedCartItems.length === 0) {
            showToast("Vui lòng chọn ít nhất 1 sản phẩm để đặt hàng.", "info");
            return;
        }

        if (checkoutMode === "delivery" && !deliveryAddress) {
            showToast("Vui lòng chọn địa chỉ giao hàng.", "error");
            return;
        }

        if (!selectedDeliverySlot) {
            showToast("Vui lòng chọn khung giờ giao hàng.", "error");
            return;
        }

        try {
            setPlacingOrder(true);

            // Validate selected branch
            if (!selectedBranchId) {
                showToast("Vui lòng chọn chi nhánh giao hàng.", "error");
                setPlacingOrder(false);
                return;
            }

            // Check inventory in strict order: active status first, then remaining quantity.
            const outOfStock: Array<{
                productName: string;
                required: number;
                available: number | null;
                unit: string;
                reason: "inactive" | "out_of_stock" | "inventory_unavailable";
                cart_item_id?: string;
            }> = [];
            setOutOfStockItems([]);
            await Promise.all(
                selectedCartItems.map(async (item) => {
                    try {
                        const invResp = await getInventories(1, 1, item.product_id, selectedBranchId);
                        const inventory = invResp.data?.[0];

                        // Missing inventory record is treated as unavailable inventory.
                        if (!inventory) {
                            outOfStock.push({
                                productName: item.product.name,
                                required: item.quantity * (item.unit_convertValueBaseUnit ?? 1),
                                available: null,
                                unit: item.product.baseUnit ?? "Unit",
                                reason: "inventory_unavailable",
                                cart_item_id: item.cart_item_id,
                            });
                            return;
                        }

                        // Step 1: inventory must be active.
                        if (inventory.isActive !== "y") {
                            outOfStock.push({
                                productName: item.product.name,
                                required: item.quantity * (item.unit_convertValueBaseUnit ?? 1),
                                available: Number(inventory.quantity ?? 0),
                                unit: item.product.baseUnit ?? "Unit",
                                reason: "inactive",
                                cart_item_id: item.cart_item_id,
                            });
                            return;
                        }

                        // Step 2: check remaining quantity after active check passes.
                        const available = Number(inventory.quantity ?? 0);

                        // Convert quantity to baseUnit for comparison
                        const convertFactor = item.unit_convertValueBaseUnit ?? 1;
                        const requiredInBaseUnit = item.quantity * convertFactor;

                        if (available < requiredInBaseUnit) {
                            outOfStock.push({
                                productName: item.product.name,
                                required: requiredInBaseUnit,
                                available,
                                unit: item.product.baseUnit ?? "Unit",
                                reason: "out_of_stock",
                                cart_item_id: item.cart_item_id,
                            });
                        }
                    } catch (err) {
                        console.error("Inventory check failed for", item.product_id, err);
                        // treat as unavailable if API fails
                        outOfStock.push({
                            productName: item.product.name,
                            required: item.quantity * (item.unit_convertValueBaseUnit ?? 1),
                            available: null,
                            unit: item.product.baseUnit ?? "Unit",
                            reason: "inventory_unavailable",
                            cart_item_id: item.cart_item_id,
                        });
                    }
                })
            );


            if (outOfStock.length > 0) {
                // Save to state and show a single friendly notification
                setOutOfStockItems(outOfStock);
                showToast("Có sản phẩm ở trạng thái inactive hoặc không đủ tồn kho tại chi nhánh đã chọn.", "error");
                setPlacingOrder(false);
                return;
            }

            const orderAddress = checkoutMode === "pickup" ? "nhận tại cửa hàng" : deliveryAddressLine;
            const orderPhone = checkoutMode === "pickup" ? profilePhoneNumber || deliveryPhone || deliveryAddress?.phone : deliveryPhone || deliveryAddress?.phone;
            const orderReceiver = checkoutMode === "pickup" ? profileName || deliveryName || deliveryAddress?.receiver_name : deliveryName || deliveryAddress?.receiver_name;

            if (!orderPhone || !orderReceiver) {
                showToast("Vui lòng cập nhật đầy đủ tên người nhận và số điện thoại.", "error");
                setPlacingOrder(false);
                return;
            }

            const orderRes = await createOrder({
                user_id: currentUserId,
                total_price: total,
                status: "pending",
                address: orderAddress,
                phone: orderPhone,
                receiver_name: orderReceiver,
                deliveryTime: deliveryTimeValue,
                note: checkoutMode === "pickup" ? "Nhan tai cua hang" : "Order from web cart",
                branch_id: selectedBranchId,
            });

            const orderId = orderRes.data.order_id;

            await Promise.all(
                selectedCartItems.map((item) =>
                    createOrderItem({
                        order_id: orderId,
                        product_id: item.product_id,
                        quantity: item.quantity,
                        price: (item as any).unit_price ?? item.product.price,
                        unit_id: (item as any).unit_id,
                    })
                )
            );

            await createPayment({
                order_id: orderId,
                method: "cod",
                status: "pending",
                amount: total,
            });

            await Promise.allSettled(
                selectedCartItems.map((item) => deleteCartItem(currentUserId, item.cart_item_id))
            );

            setCartItems([]);
            showToast("Đặt hàng thành công.", "success");
            router.push(`/order-success?orderId=${encodeURIComponent(orderId)}`);
        } catch (error) {
            console.error("Failed to place order:", error);
            showToast("Không thể đặt hàng. Vui lòng thử lại.", "error");
        } finally {
            setPlacingOrder(false);
        }
    };

    return (
        <section className="space-y-6 pb-8">
            <div className="mx-auto max-w-210 space-y-4">
                <div className="flex items-center justify-center gap-3">
                    <button
                        className={`min-w-40 rounded-lg px-5 py-2 text-sm font-semibold transition ${checkoutMode === "delivery" ? "border border-[#d9e2d7] bg-[#f3f8f2] text-brand" : "border border-line bg-white text-ink-soft"}`}
                        onClick={() => setCheckoutMode("delivery")}
                    >
                        Giao hàng tận nhà
                    </button>
                    <button
                        className={`min-w-40 rounded-lg px-5 py-2 text-sm font-semibold transition ${checkoutMode === "pickup" ? "border border-[#d9e2d7] bg-[#f3f8f2] text-brand" : "border border-line bg-white text-ink-soft"}`}
                        onClick={() => {
                            setCheckoutMode("pickup");
                            setAddressPickerOpen(false);
                        }}
                    >
                        Nhận tại cửa hàng
                    </button>
                </div>

                <article className="card rounded-xl p-5">
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                            <p className="flex items-center gap-2 text-lg font-bold text-ink">
                                <MapPin className="h-4 w-4 text-brand" />
                                {checkoutMode === "delivery" ? "Thông tin giao hàng" : "Thông tin nhận tại cửa hàng"}
                            </p>
                            <p className="text-base font-semibold text-ink">
                                {(checkoutMode === "delivery" ? deliveryName : profileName) || "Chưa cập nhật"} - {(checkoutMode === "delivery" ? deliveryPhone : profilePhoneNumber) || "Chưa cập nhật"}
                            </p>
                            <p className="text-sm text-ink-soft">{checkoutMode === "delivery" ? deliveryAddressLine : selectedBranchLine}</p>
                        </div>
                        {checkoutMode === "delivery" ? (
                            <button
                                className="text-sm font-semibold text-brand"
                                onClick={() => {
                                    setAddressPickerOpen((prev) => !prev);
                                    if (!pendingDefaultAddressId && deliveryAddress?.address_id) {
                                        setPendingDefaultAddressId(deliveryAddress.address_id);
                                    }
                                }}
                            >
                                {addressPickerOpen ? "Đóng" : "Thay đổi"}
                            </button>
                        ) : null}
                    </div>
                    {checkoutMode === "delivery" && addressPickerOpen ? (
                        <div className="mt-3 space-y-2 rounded-lg border border-line bg-[#fafcf9] p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Chọn địa chỉ giao hàng mặc định</p>
                            <div className="max-h-44 space-y-1 overflow-auto">
                                {addresses.map((address) => {
                                    const selected = pendingDefaultAddressId === address.address_id;
                                    const line = [address.address_line, address.ward, address.district, address.city].filter(Boolean).join(", ");
                                    return (
                                        <button
                                            key={address.address_id}
                                            type="button"
                                            className={`w-full rounded-lg border px-3 py-2 text-left ${selected ? "border-brand bg-[#edf8ef]" : "border-line bg-white"}`}
                                            onClick={() => setPendingDefaultAddressId(address.address_id)}
                                        >
                                            <p className="text-sm font-semibold text-ink">{address.receiver_name} - {address.phone}</p>
                                            <p className="text-xs text-ink-soft">{line}</p>
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink-soft"
                                    onClick={() => setAddressPickerOpen(false)}
                                >
                                    Hủy
                                </button>
                                <button
                                    type="button"
                                    className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                                    onClick={() => void confirmDefaultAddress()}
                                    disabled={!pendingDefaultAddressId || settingDefaultAddress}
                                >
                                    {settingDefaultAddress ? "Đang cập nhật..." : "Xác nhận mặc định"}
                                </button>
                            </div>
                        </div>
                    ) : null}
                    <div className="mt-4 border-t border-line pt-3">
                        <button
                            className="inline-flex items-center gap-2 rounded-lg bg-[#fff8f2] px-3 py-1.5 text-xs font-semibold text-[#b56a1f]"
                            onClick={() => setBranchPickerOpen((prev) => !prev)}
                        >
                            {checkoutMode === "delivery" ? "Chi nhánh giao hàng:" : "Nhận tại:"} {selectedBranchId && branches.length > 0
                                ? branches.find(b => b.branch_id === selectedBranchId)?.name ?? "Chọn chi nhánh"
                                : "Chọn chi nhánh"}
                            <ChevronDown className="h-3.5 w-3.5" />
                        </button>

                        {branchPickerOpen ? (
                            <div className="mt-2 space-y-2 rounded-lg border border-line bg-[#fafcf9] p-3">
                                <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Chọn chi nhánh giao hàng</p>
                                <div className="max-h-64 space-y-2 overflow-auto">
                                    {branches.length === 0 ? (
                                        <p className="text-xs text-ink-soft">Không có chi nhánh đang hoạt động để giao hàng.</p>
                                    ) : (
                                        branches.map((branch) => {
                                            const selected = selectedBranchId === branch.branch_id;
                                            const address = [branch.street, branch.ward, branch.district, branch.city]
                                                .filter(Boolean)
                                                .join(", ");
                                            const distanceKm = getApproxDistanceKm(branch, deliveryAddress);
                                            const distanceLabel = formatApproxDistanceKm(distanceKm);

                                            return (
                                                <label
                                                    key={branch.branch_id}
                                                    className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 ${selected ? "border-brand bg-[#edf8ef]" : "border-line bg-white"
                                                        }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={selected}
                                                        onChange={() => setSelectedBranchId(branch.branch_id)}
                                                        className="mt-1 h-4 w-4 shrink-0 accent-brand"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm font-semibold text-ink">{branch.name}</p>
                                                        <p className="text-xs text-ink-soft">{address}</p>
                                                        <span className={`mt-1 inline-flex text-xs font-semibold ${distanceKm === null
                                                            ? "text-ink-soft"
                                                            : distanceKm <= 3
                                                                ? "text-green-600"
                                                                : distanceKm <= 10
                                                                    ? "text-blue-600"
                                                                    : "text-orange-600"
                                                            }`}>
                                                            Khoảng cách: {distanceLabel}
                                                        </span>
                                                    </div>
                                                </label>
                                            );
                                        })
                                    )}
                                </div>
                                <div className="flex justify-end gap-2">
                                    <button
                                        type="button"
                                        className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink-soft"
                                        onClick={() => setBranchPickerOpen(false)}
                                    >
                                        Đóng
                                    </button>
                                </div>
                            </div>
                        ) : null}
                    </div>
                </article>

                <article className="card rounded-xl p-4">
                    <button className="flex w-full items-center justify-between text-left" onClick={() => setDeliveryTimePickerOpen((prev) => !prev)}>
                        <span className="flex items-center gap-2 text-base font-semibold text-ink">
                            <Clock3 className="h-4 w-4 text-ink-soft" />
                            {checkoutMode === "delivery" ? "Chọn thời gian giao hàng" : "Chọn thời gian nhận hàng"}
                        </span>
                        <ChevronDown className="h-4 w-4 text-ink-soft" />
                    </button>

                    {deliveryTimePickerOpen ? (
                        <div className="mt-3 space-y-3">
                            <p className="text-sm text-ink-soft">Tùy chọn khung giờ nhận hàng</p>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    className={`rounded-lg border px-3 py-2 text-sm font-semibold ${deliveryDay === "today" ? "border-brand bg-[#eef9f0] text-brand" : "border-line bg-white text-ink-soft"}`}
                                    onClick={() => setDeliveryDay("today")}
                                >
                                    Hôm nay ({formatDateDDMMYYYY(new Date()).slice(0, 5)})
                                </button>
                                <button
                                    type="button"
                                    className={`rounded-lg border px-3 py-2 text-sm font-semibold ${deliveryDay === "tomorrow" ? "border-brand bg-[#eef9f0] text-brand" : "border-line bg-white text-ink-soft"}`}
                                    onClick={() => setDeliveryDay("tomorrow")}
                                >
                                    Ngày mai ({formatDateDDMMYYYY(new Date(Date.now() + 24 * 60 * 60 * 1000)).slice(0, 5)})
                                </button>
                            </div>

                            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                                {DELIVERY_TIME_SLOTS.map((slot) => {
                                    const slotValue = `${slot.start}-${slot.end}`;
                                    const checked = selectedDeliverySlot === slotValue;
                                    return (
                                        <label key={slotValue} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 ${checked ? "border-brand bg-[#f4fbf5]" : "border-line bg-white"}`}>
                                            <input
                                                type="radio"
                                                name="delivery-slot"
                                                checked={checked}
                                                onChange={() => setSelectedDeliverySlot(slotValue)}
                                                className="h-4 w-4 accent-brand"
                                            />
                                            <span className="text-sm text-ink">Từ {toHourMinute(slot.start)} - {toHourMinute(slot.end)}</span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    ) : null}
                </article>

                <section>
                    <h2 className="mb-3 text-[28px] font-extrabold leading-tight text-ink">Sản phẩm đã chọn</h2>
                    {outOfStockItems.length > 0 ? (
                        <div className="mb-4 rounded-lg border border-danger bg-[#fff1f1] p-3 text-sm text-ink-soft">
                            <p className="mb-2 font-semibold text-danger">Một số sản phẩm hiện không đủ tồn kho ở chi nhánh đã chọn:</p>
                            <ul className="space-y-1">
                                {outOfStockItems.map((it, idx) => (
                                    <li key={it.productName + idx} className="text-sm text-danger">
                                        {it.reason === "inactive"
                                            ? `${it.productName}: Inventory của chi nhánh hiện đang Inactive.`
                                            : it.reason === "inventory_unavailable"
                                                ? `${it.productName}: Không thể kiểm tra inventory của chi nhánh.`
                                                : `${it.productName}: Yêu cầu ${it.required} ${it.unit} — Còn ${it.available} ${it.unit}.`}
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-2 text-xs text-ink-soft">Lưu ý: Chỉ khi inventory của chi nhánh đang Active và đủ số lượng thì mới có thể đặt hàng.</p>
                        </div>
                    ) : null}
                    <div className="mb-2 flex items-center justify-between">
                        <label className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                            <input
                                type="checkbox"
                                className="h-4 w-4 accent-brand"
                                checked={isAllSelected}
                                onChange={(event) => {
                                    if (event.target.checked) {
                                        setSelectedCartItemIds(cartItems.map((item) => item.cart_item_id));
                                    } else {
                                        setSelectedCartItemIds([]);
                                    }
                                }}
                                disabled={loading || cartItems.length === 0}
                            />
                            Chọn tất cả
                        </label>
                        <span className="text-xs text-ink-soft">Đã chọn {selectedCartItemIds.length}/{cartItems.length}</span>
                    </div>
                    <div className="space-y-3">
                        {loading ? (
                            <article className="card rounded-xl p-4 text-sm text-ink-soft">Loading cart items...</article>
                        ) : (
                            cartItems.map((item) => {
                                const isSelected = selectedCartItemIds.includes(item.cart_item_id);

                                return (
                                    <article
                                        key={item.cart_item_id}
                                        className={`card rounded-xl p-3 transition ${isSelected ? "border-2 border-[#1b8f4b] bg-[#f4fbf5] shadow-[0_10px_24px_rgba(15,122,56,0.18)]" : "border-line bg-white opacity-85"}`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="checkbox"
                                                className="h-4 w-4 shrink-0 accent-brand"
                                                checked={isSelected}
                                                onChange={(event) => {
                                                    if (event.target.checked) {
                                                        setSelectedCartItemIds((prev) => (prev.includes(item.cart_item_id) ? prev : [...prev, item.cart_item_id]));
                                                    } else {
                                                        setSelectedCartItemIds((prev) => prev.filter((id) => id !== item.cart_item_id));
                                                    }
                                                }}
                                                aria-label={`Chọn sản phẩm ${item.product.name}`}
                                            />
                                            <div
                                                className="h-20 w-20 shrink-0 rounded-lg border border-line bg-cover bg-center"
                                                style={{ backgroundImage: `url(${item.product.url_image})` }}
                                            />
                                            <div className="min-w-0 flex-1">
                                                <h3 className="line-clamp-1 text-sm font-semibold text-ink">{item.product.name}</h3>
                                                <div className="mt-1 flex items-end gap-2">
                                                    <p className="text-2xl font-extrabold leading-none text-brand">{toVnd(item.unit_price ?? item.product.price)}</p>
                                                </div>
                                                <div className="mt-1 text-xs text-ink-soft">
                                                    {item.unit_name ? (
                                                        <span>{item.unit_name}</span>
                                                    ) : (
                                                        <span>{item.product.baseUnit ?? "Unit"}</span>
                                                    )}
                                                </div>
                                                <span className="mt-2 inline-flex rounded-md bg-[#fff2de] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#8e5a22]">
                                                    Freshness Badge
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-2 rounded-full border border-line px-2 py-1">
                                                <button
                                                    aria-label="Decrease"
                                                    className="text-ink-soft hover:text-ink"
                                                    onClick={() => decreaseItemQuantity(item)}
                                                >
                                                    <Minus className="h-3.5 w-3.5" />
                                                </button>
                                                <span className="w-4 text-center text-sm font-semibold text-ink">{item.quantity}</span>
                                                <button
                                                    aria-label="Increase"
                                                    className="text-brand hover:text-brand-dark"
                                                    onClick={() => increaseItemQuantity(item)}
                                                >
                                                    <Plus className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                            <button
                                                type="button"
                                                className="ml-2 text-xs font-semibold text-danger hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                                                onClick={() => void removeCartItem(item.cart_item_id)}
                                                disabled={removingCartItemId === item.cart_item_id}
                                            >
                                                {removingCartItemId === item.cart_item_id ? "Đang xóa..." : "Xóa"}
                                            </button>
                                        </div>
                                    </article>
                                );
                            })
                        )}
                    </div>
                </section>

                <article className="card rounded-xl p-5">
                    <dl className="space-y-2 text-sm text-ink-soft">
                        <div className="flex items-center justify-between">
                            <dt>Tiền hàng</dt>
                            <dd className="font-semibold text-ink">{toVnd(subtotal)}</dd>
                        </div>
                        <div className="flex items-center justify-between">
                            <dt>Phí giao hàng</dt>
                            <dd className="font-semibold text-brand">Miễn phí</dd>
                        </div>
                        <div className="flex items-center justify-between border-t border-dashed border-line pt-2">
                            <dt>Phí mua hàng</dt>
                            <dd className="font-semibold text-brand">Chọn voucher</dd>
                        </div>
                    </dl>
                </article>

                <article className="card rounded-xl p-4">
                    <button className="flex w-full items-center justify-between text-left">
                        <span className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4 text-ink-soft" />
                            <span>
                                <p className="text-xs uppercase tracking-wide text-ink-soft">Phương thức thanh toán</p>
                                <p className="text-base font-semibold text-ink">Thanh toán chuyển khoản hoặc nhận hàng rồi mới trả tiền</p>
                            </span>
                        </span>
                        <ChevronRight className="h-4 w-4 text-ink-soft" />
                    </button>
                </article>
            </div>

            <div className="border-y border-line bg-white py-4">
                <div className="mx-auto flex w-full max-w-210 items-center justify-between gap-4">
                    <div>
                        <p className="text-xs uppercase tracking-wide text-ink-soft">Tổng tiền</p>
                        <p className="text-4xl font-extrabold leading-none text-brand">{toVnd(total)}</p>
                    </div>
                    <button
                        type="button"
                        className="btn-primary min-w-52 rounded-xl px-10 py-3 text-base font-bold disabled:cursor-not-allowed disabled:opacity-60"
                        onClick={() => void onPlaceOrder()}
                        disabled={placingOrder || loading || cartItems.length === 0 || selectedCartItemIds.length === 0}
                    >
                        {placingOrder ? "Đang đặt hàng..." : "Đặt hàng"}
                    </button>
                </div>
            </div>
        </section>
    );
}
