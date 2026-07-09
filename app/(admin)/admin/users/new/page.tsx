"use client";

import { useEffect, useRef, useState } from "react";
import AdminPageHeader from "@/components/ui/admin-page-header";
import { Camera, CircleAlert, Lock, Save, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { createUser, getBranches } from "@/lib/api";
import type { Branch } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";

export default function NewUserPage() {
    const router = useRouter();
    const { showToast } = useAppToast();
    const avatarInputRef = useRef<HTMLInputElement | null>(null);

    const [branches, setBranches] = useState<Branch[]>([]);
    const [saving, setSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        name: "",
        phone: "",
        email: "",
        birthDay: "",
        gender: "Male" as "Male" | "Female" | "Other",
        role: "staff" as "staff" | "manager",
        initialPassword: "",
        branch_id: "",
        isActive: true,
    });

    useEffect(() => {
        const loadBranches = async () => {
            try {
                const response = await getBranches(1, 200);
                setBranches(response.data);
                setFormData((prev) => ({
                    ...prev,
                    branch_id: prev.branch_id || response.data[0]?.branch_id || "",
                }));
            } catch (error) {
                console.error("Failed to load branches", error);
                showToast("Could not load branches", "error");
            }
        };

        void loadBranches();
    }, [showToast]);

    useEffect(() => {
        if (!avatarFile) {
            setAvatarPreviewUrl(null);
            return;
        }

        const previewUrl = URL.createObjectURL(avatarFile);
        setAvatarPreviewUrl(previewUrl);

        return () => {
            URL.revokeObjectURL(previewUrl);
        };
    }, [avatarFile]);

    const handleSelectAvatar = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const maxSizeInBytes = 2 * 1024 * 1024;
        if (file.size > maxSizeInBytes) {
            showToast("Image size must be 2MB or less", "error");
            event.target.value = "";
            return;
        }

        if (!["image/jpeg", "image/png"].includes(file.type)) {
            showToast("Only JPG and PNG are supported", "error");
            event.target.value = "";
            return;
        }

        setAvatarFile(file);
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!formData.name || !formData.phone || !formData.email || !formData.initialPassword || !formData.branch_id) {
            setErrorMessage("Please fill in all required fields.");
            showToast("Please fill in required fields", "error");
            return;
        }

        try {
            setSaving(true);
            setErrorMessage(null);
            const response = await createUser({
                name: formData.name,
                phone: formData.phone,
                email: formData.email,
                address: "",
                passWord: formData.initialPassword,
                birthDay: formData.birthDay || undefined,
                gender: formData.gender,
                role: formData.role,
                branchId: formData.branch_id,
                isActive: formData.isActive,
                file: avatarFile ?? undefined,
            });

            showToast("User created successfully", "success");
            router.push(`/admin/users/${response.data.user_id}`);
        } catch (error) {
            console.error("Failed to create user", error);
            setErrorMessage("Could not create user. Please try again.");
            showToast("Could not create user", "error");
        } finally {
            setSaving(false);
        }
    };

    return (
        <form className="space-y-5" onSubmit={handleSubmit}>
            <AdminPageHeader
                eyebrow="Quản lý người dùng > Thêm nhân viên mới"
                title="Tạo tài khoản nhân viên"
                description="Thêm thành viên mới vào mạng lưới GreenMart."
            />

            {errorMessage ? (
                <div className="rounded-xl border border-[#f3c8d5] bg-[#fff4f7] px-4 py-3 text-sm text-[#8d2450]">{errorMessage}</div>
            ) : null}

            <div className="grid gap-4 lg:grid-cols-[2.2fr_1.05fr]">
                <article className="card p-5">
                    <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
                        <UserRound className="h-4 w-4 text-brand" />
                        <h2 className="text-2xl font-bold text-ink">Thông tin cá nhân</h2>
                    </div>
                    <div className="space-y-4">
                        <label className="block">
                            <span className="mb-1.5 block text-sm font-semibold text-ink">Họ và tên</span>
                            <input
                                className="input"
                                placeholder="e.g. Jonathan Appleseed"
                                value={formData.name}
                                onChange={(event) => setFormData((prev) => ({ ...prev, name: event.target.value }))}
                            />
                        </label>
                        <div className="grid gap-4 md:grid-cols-2">
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-ink">Số điện thoại</span>
                                <input
                                    className="input"
                                    placeholder="+1 (555) 000-0000"
                                    value={formData.phone}
                                    onChange={(event) => setFormData((prev) => ({ ...prev, phone: event.target.value }))}
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-ink">Địa chỉ email</span>
                                <input
                                    className="input"
                                    type="email"
                                    placeholder="j.appleseed@livingledger.com"
                                    value={formData.email}
                                    onChange={(event) => setFormData((prev) => ({ ...prev, email: event.target.value }))}
                                />
                            </label>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-ink">Ngày sinh</span>
                                <input
                                    className="input"
                                    type="date"
                                    value={formData.birthDay}
                                    onChange={(event) => setFormData((prev) => ({ ...prev, birthDay: event.target.value }))}
                                />
                            </label>
                            <label>
                                <span className="mb-1.5 block text-sm font-semibold text-ink">Giới tính</span>
                                <select
                                    className="input bg-[#f7f7f6]"
                                    value={formData.gender}
                                    onChange={(event) => setFormData((prev) => ({ ...prev, gender: event.target.value as "Male" | "Female" | "Other" }))}
                                >
                                    <option value="Male">Nam</option>
                                    <option value="Female">Nữ</option>
                                    <option value="Other">Khác</option>
                                </select>
                            </label>
                        </div>
                    </div>
                </article>

                <article className="card p-5">
                    <h2 className="mb-4 text-[12px] font-bold uppercase tracking-[0.14em] text-ink-soft">Ảnh đại diện</h2>
                    <div className="mx-auto flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border border-line bg-[#f7f7f6] text-ink-soft">
                        {avatarPreviewUrl ? (
                            <img src={avatarPreviewUrl} alt="Profile preview" className="h-full w-full object-cover" />
                        ) : (
                            <Camera className="h-9 w-9" />
                        )}
                    </div>
                    <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/png,image/jpeg"
                        className="hidden"
                        onChange={handleSelectAvatar}
                    />
                    <button
                        type="button"
                        className="mt-4 w-full rounded-xl border-2 border-brand px-4 py-2 text-sm font-semibold text-brand"
                        onClick={() => avatarInputRef.current?.click()}
                    >
                        Tải lên ảnh
                    </button>
                    <p className="mt-3 text-center text-xs text-ink-soft">Định dạng được chấp nhận: JPG, PNG. Kích thước tối đa 2MB.</p>
                </article>
            </div>

            <div className="grid gap-4 lg:grid-cols-[2.2fr_1.05fr]">
                <article className="card p-5">
                    <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
                        <Lock className="h-4 w-4 text-brand" />
                        <h2 className="text-2xl font-bold text-ink">Tài khoản & Quyền hạn</h2>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                        <label>
                            <span className="mb-1.5 block text-sm font-semibold text-ink">Mật khẩu ban đầu</span>
                            <input
                                className="input"
                                type="password"
                                placeholder="********"
                                value={formData.initialPassword}
                                onChange={(event) => setFormData((prev) => ({ ...prev, initialPassword: event.target.value }))}
                            />
                        </label>
                        <label>
                            <span className="mb-1.5 block text-sm font-semibold text-ink">Vai trò hệ thống</span>
                            <select
                                className="input bg-[#f7f7f6]"
                                value={formData.role}
                                onChange={(event) => setFormData((prev) => ({ ...prev, role: event.target.value as "staff" | "manager" }))}
                            >
                                <option value="staff">Staff</option>
                                <option value="manager">Manager</option>
                            </select>
                        </label>
                        <label>
                            <span className="mb-1.5 block text-sm font-semibold text-ink">Nhân viên chi nhánh</span>
                            <select
                                className="input bg-[#f7f7f6]"
                                value={formData.branch_id}
                                onChange={(event) => setFormData((prev) => ({ ...prev, branch_id: event.target.value }))}
                            >
                                {branches.map((branch) => (
                                    <option key={branch.branch_id} value={branch.branch_id}>
                                        {branch.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>
                </article>

                <article className="card border border-[#f3c8d5] bg-[#fff4f7] p-5">
                    <div className="flex items-start gap-2">
                        <CircleAlert className="mt-0.5 h-4 w-4 text-[#c13473]" />
                        <div>
                            <h3 className="text-sm font-bold text-[#8d2450]">Onboarding Tip</h3>
                            <p className="mt-1 text-xs leading-5 text-[#8d2450]">
                                Ensure the staff role matches their functional duties. Managers have access to branch
                                inventory logs, while staff can only process local orders.
                            </p>
                        </div>
                    </div>
                </article>
            </div>

            <div className="flex items-center justify-between border-t border-line pt-5">
                <p className="text-xs text-ink-soft">Fields marked with <span className="text-rose">*</span> are mandatory.</p>
                <div className="flex justify-end gap-3">
                    <Link href="/admin/users" className="btn-outline">Cancel</Link>
                    <button type="submit" className="btn-primary inline-flex items-center gap-1.5" disabled={saving}>
                        <Save className="h-4 w-4" />
                        {saving ? "Saving..." : "Save & Add"}
                    </button>
                </div>
            </div>
        </form>
    );
}
