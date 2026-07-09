"use client";

import { useEffect, useRef, useState } from "react";
import AdminPageHeader from "@/components/ui/admin-page-header";
import { Camera, CircleAlert, Eye, EyeOff, Lock, Save, UserRound } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { getBranches, getUser, resetStaffPassword, updateUser } from "@/lib/api";
import type { Branch } from "@/lib/types";
import { useAppToast } from "@/components/ui/toast-provider";

type EditFormState = {
    name: string;
    phone: string;
    email: string;
    birthDay: string;
    gender: "Male" | "Female" | "Other";
    role: "staff" | "manager";
    password: string;
    branch_id: string;
    isActive: boolean;
};

function toDateInputValue(value?: string | null) {
    if (!value) return "";
    const trimmed = String(value).trim();
    if (!trimmed) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return "";
    return parsed.toISOString().slice(0, 10);
}

export default function EditUserPage() {
    const params = useParams<{ id: string }>();
    const id = params?.id ?? "";
    const router = useRouter();
    const { showToast } = useAppToast();
    const avatarInputRef = useRef<HTMLInputElement | null>(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);
    const [formData, setFormData] = useState<EditFormState>({
        name: "",
        phone: "",
        email: "",
        birthDay: "",
        gender: "Male",
        role: "staff",
        password: "",
        branch_id: "",
        isActive: true,
    });

    useEffect(() => {
        if (!avatarFile) return;

        const previewUrl = URL.createObjectURL(avatarFile);
        setAvatarPreviewUrl(previewUrl);

        return () => {
            URL.revokeObjectURL(previewUrl);
        };
    }, [avatarFile]);

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                setErrorMessage(null);

                const [userResponse, branchResponse] = await Promise.all([getUser(id), getBranches(1, 200)]);

                const user = userResponse.data;

                setBranches(branchResponse.data);
                setAvatarPreviewUrl(user.avatar ?? null);
                setFormData({
                    name: user.name,
                    phone: user.phone,
                    email: user.email,
                    birthDay: toDateInputValue(user.birthDay),
                    gender: user.gender ?? "Male",
                    role: user.role === "manager" ? "manager" : "staff",
                    password: "",
                    branch_id: user.branch?.branch_id ?? branchResponse.data[0]?.branch_id ?? "",
                    isActive: user.isActive,
                });
            } catch (error) {
                console.error("Failed to load user", error);
                setErrorMessage("Could not load user data.");
                showToast("Could not load user", "error");
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            loadData();
        }
    }, [id, showToast]);

    const handleSelectAvatar = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const maxSizeInBytes = 2 * 1024 * 1024;
        if (file.size > maxSizeInBytes) {
            showToast("Image size must be 2MB or less", "error");
            event.target.value = "";
            return;
        }

        if (!['image/jpeg', 'image/png'].includes(file.type)) {
            showToast("Only JPG and PNG are supported", "error");
            event.target.value = "";
            return;
        }

        setAvatarFile(file);
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!formData.name || !formData.phone || !formData.email) {
            setErrorMessage("Please fill in required personal information fields.");
            showToast("Please fill in required fields", "error");
            return;
        }

        if (!formData.branch_id) {
            setErrorMessage("Please choose a branch.");
            showToast("Please fill in required fields", "error");
            return;
        }

        try {
            setSaving(true);
            setErrorMessage(null);

            await updateUser({
                user_id: id,
                name: formData.name,
                phone: formData.phone,
                email: formData.email,
                birthDay: formData.birthDay || undefined,
                gender: formData.gender,
                role: formData.role,
                branchId: formData.branch_id,
                isActive: formData.isActive,
                avatar: avatarPreviewUrl ?? undefined,
                file: avatarFile ?? undefined,
            });

            showToast("User updated successfully", "success");
            router.push(`/admin/users/${id}`);
        } catch (error) {
            console.error("Failed to update user", error);
            setErrorMessage("Could not update user. Please try again.");
            showToast("Could not update user", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleSavePassword = async () => {
        const nextPassword = formData.password.trim();
        if (!isChangingPassword) {
            showToast("Hãy bật Change Password trước khi lưu mật khẩu.", "error");
            return;
        }

        if (!formData.email) {
            showToast("Không có email để reset mật khẩu.", "error");
            return;
        }

        if (!nextPassword) {
            showToast("Vui lòng nhập mật khẩu mới.", "error");
            return;
        }

        try {
            setSavingPassword(true);
            await resetStaffPassword({
                email: formData.email,
                newPassword: nextPassword,
            });

            showToast("Password updated successfully", "success");
        } catch (error) {
            console.error("Failed to reset password", error);
            showToast("Could not update password", "error");
        } finally {
            setSavingPassword(false);
        }
    };

    if (loading) {
        return <div className="py-8 text-center text-ink-soft">Loading user form...</div>;
    }

    return (
        <form className="space-y-5" onSubmit={handleSubmit}>
            <AdminPageHeader
                eyebrow="Quản lý người dùng > Chỉnh sửa người dùng"
                title={`Chỉnh sửa người dùng ${id}`}
                description="Cập nhật thông tin nhân viên, quyền truy cập tài khoản và phân công chi nhánh."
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
                                value={formData.name}
                                onChange={(event) => setFormData((prev) => ({ ...prev, name: event.target.value }))}
                            />
                        </label>
                        <div className="grid gap-4 md:grid-cols-2">
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-ink">Số điện thoại</span>
                                <input
                                    className="input"
                                    value={formData.phone}
                                    onChange={(event) => setFormData((prev) => ({ ...prev, phone: event.target.value }))}
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-semibold text-ink">Địa chỉ email</span>
                                <input
                                    className="input"
                                    type="email"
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

            <article className="card p-5">
                <div className="mb-4 flex items-center justify-between gap-3 border-b border-line pb-3">
                    <div className="flex items-center gap-2">
                        <Lock className="h-4 w-4 text-brand" />
                        <h2 className="text-2xl font-bold text-ink">Đổi mật khẩu</h2>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            className="btn-outline inline-flex items-center gap-1.5"
                            onClick={() => setIsChangingPassword((prev) => !prev)}
                        >
                            {isChangingPassword ? "Hủy đổi" : "Đổi mật khẩu"}
                        </button>
                        <button
                            type="button"
                            className="btn-primary inline-flex items-center gap-1.5"
                            onClick={handleSavePassword}
                            disabled={savingPassword || !isChangingPassword || !formData.password.trim()}
                        >
                            <Save className="h-4 w-4" />
                            {savingPassword ? "Đang lưu..." : "Lưu mật khẩu"}
                        </button>
                    </div>
                </div>

                {isChangingPassword ? (
                    <div className="grid gap-4 md:grid-cols-2">
                        <label>
                            <span className="mb-1.5 block text-sm font-semibold text-ink">Mật khẩu mới</span>
                            <div className="relative">
                                <input
                                    className="input pr-11"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Nhập mật khẩu mới"
                                    value={formData.password}
                                    onChange={(event) => setFormData((prev) => ({ ...prev, password: event.target.value }))}
                                />
                                <button
                                    type="button"
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft transition hover:text-ink"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </label>
                        <div className="rounded-xl border border-[#d8ebdc] bg-[#f2fbf4] px-4 py-3 text-sm text-brand">
                            Mật khẩu chỉ được cập nhật khi phần này được lưu.
                        </div>
                    </div>
                ) : (
                    <div className="rounded-xl border border-line bg-[#fafafa] px-4 py-3 text-sm text-ink-soft">
                        Mật khẩu không thay đổi. Nhấn Đổi mật khẩu để cập nhật.
                    </div>
                )}
            </article>

            <div className="grid gap-4 lg:grid-cols-[2.2fr_1.05fr]">
                <article className="card p-5">
                    <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
                        <Lock className="h-4 w-4 text-brand" />
                        <h2 className="text-2xl font-bold text-ink">Tài khoản & Quyền hạn</h2>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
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
                            <span className="mb-1.5 block text-sm font-semibold text-ink">Chi nhánh được gán</span>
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
                        <label>
                            <span className="mb-1.5 block text-sm font-semibold text-ink">Trạng thái tài khoản</span>
                            <select
                                className="input bg-[#f7f7f6]"
                                value={formData.isActive ? "active" : "inactive"}
                                onChange={(event) => setFormData((prev) => ({ ...prev, isActive: event.target.value === "active" }))}
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </label>
                    </div>
                </article>

                <article className="card border border-[#f3c8d5] bg-[#fff4f7] p-5">
                    <div className="flex items-start gap-2">
                        <CircleAlert className="mt-0.5 h-4 w-4 text-[#c13473]" />
                        <div>
                            <h3 className="text-sm font-bold text-[#8d2450]">Editing Tip</h3>
                            <p className="mt-1 text-xs leading-5 text-[#8d2450]">
                                Leave the password field blank if you do not want to change it. Updating the avatar will replace the current profile image.
                            </p>
                        </div>
                    </div>
                </article>
            </div>

            <div className="flex items-center justify-between border-t border-line pt-5">
                <p className="text-xs text-ink-soft">Fields marked with <span className="text-rose">*</span> are mandatory.</p>
                <div className="flex justify-end gap-3">
                    <Link href={`/admin/users/${id}`} className="btn-outline">Cancel</Link>
                    <button type="submit" className="btn-primary inline-flex items-center gap-1.5" disabled={saving}>
                        <Save className="h-4 w-4" />
                        {saving ? "Saving..." : "Save Changes"}
                    </button>
                </div>
            </div>
        </form>
    );
}
