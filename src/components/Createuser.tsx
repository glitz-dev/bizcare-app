import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Users, UserRound, Mail, Lock, Eye, EyeOff, ShieldCheck, Check, X, Save, RotateCcw,
} from "lucide-react";
import { PageHeader } from "../common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { AppDispatch, RootState } from "@/store";
import { fetchUserById, fetchUserRoles, saveUser } from "../store/features/user-details/userSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface UserRow {
  id: number;
  userName: string;
  firstName: string;
  lastName: string;
  email: string;
  status: string; // "Active" | "Inactive"
  roleIds: number[]; // ids of the roles currently mapped to the user
}

interface CreateUserProps {
  editUser?: UserRow | null;
  onBack: () => void;
}

interface FormState {
  userName: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  status: "A" | "D";
}

type FormErrors = Partial<Record<keyof FormState | "roles", string>>;

const EMPTY_FORM: FormState = {
  userName: "",
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  confirmPassword: "",
  status: "A",
};

const LABEL_CLASS = "text-[11px] font-semibold text-slate-500 uppercase tracking-wider";

// ─── Password strength ────────────────────────────────────────────────────────
const STRENGTH_LEVELS = [
  { label: "Too short", bar: "bg-slate-200", text: "text-slate-400" },
  { label: "Weak", bar: "bg-red-500", text: "text-red-500" },
  { label: "Fair", bar: "bg-amber-500", text: "text-amber-600" },
  { label: "Good", bar: "bg-blue-500", text: "text-blue-600" },
  { label: "Strong", bar: "bg-emerald-500", text: "text-emerald-600" },
];

const getPasswordChecks = (pwd: string) => [
  { label: "At least 8 characters", ok: pwd.length >= 8 },
  { label: "Upper & lower case letters", ok: /[a-z]/.test(pwd) && /[A-Z]/.test(pwd) },
  { label: "A number", ok: /\d/.test(pwd) },
  { label: "A special character", ok: /[^A-Za-z0-9]/.test(pwd) },
];

// ─── Building blocks ──────────────────────────────────────────────────────────
const SectionCard = ({
  icon,
  title,
  description,
  badge,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
    <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-slate-50/60">
      <div className="w-8 h-8 rounded-lg bg-[#004687]/10 text-[#004687] flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-bold text-slate-700 truncate">{title}</h2>
        <p className="text-[11px] text-slate-400 truncate">{description}</p>
      </div>
      {badge}
    </div>
    <div className="p-5">{children}</div>
  </div>
);

const Field = ({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) => (
  <div className="space-y-1.5">
    <label className={LABEL_CLASS}>
      {label}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
    {children}
    {error && <p className="text-[11px] text-red-500">{error}</p>}
  </div>
);

const IconInput = ({
  icon,
  error,
  right,
  className,
  ...props
}: React.ComponentProps<typeof Input> & {
  icon: React.ReactNode;
  error?: string;
  right?: React.ReactNode;
}) => (
  <div className="relative">
    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
      {icon}
    </span>
    <Input
      {...props}
      className={cn(
        "h-9 pl-9 text-sm border-slate-200 focus-visible:ring-1 focus-visible:ring-[#004687]/30",
        right && "pr-9",
        error && "border-red-300 focus-visible:ring-red-200",
        className
      )}
    />
    {right && <span className="absolute right-2 top-1/2 -translate-y-1/2">{right}</span>}
  </div>
);

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function CreateUser({ editUser = null, onBack }: CreateUserProps) {
  const isEdit = !!editUser;

  const dispatch = useDispatch<AppDispatch>();
  const { userRoleList, userRoleListLoading, userRoleListError, selectedUserLoading, saveUserLoading } = useSelector(
    (state: RootState) => state.user
  );

  useEffect(() => {
    dispatch(fetchUserRoles());
  }, [dispatch]);

  const roleOptions = useMemo(
    () =>
      userRoleList
        .filter((r: any) => r.Status === "A")
        .map((r: any) => ({ id: r.UserRoleId, name: r.UserRoleName })),
    [userRoleList]
  );

  const [form, setForm] = useState<FormState>(
    editUser
      ? {
          ...EMPTY_FORM,
          userName: editUser.userName,
          firstName: editUser.firstName,
          lastName: editUser.lastName,
          email: editUser.email,
          status: editUser.status === "Inactive" ? "D" : "A",
        }
      : EMPTY_FORM
  );
  const [selectedRoles, setSelectedRoles] = useState<number[]>(editUser?.roleIds ?? []);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Edit: load the full user and prefill the form (password stays blank)
  const editUserId = editUser?.id;
  useEffect(() => {
    if (editUserId === undefined) return;
    let cancelled = false;
    dispatch(fetchUserById({ userId: editUserId }))
      .unwrap()
      .then((u) => {
        if (cancelled || !u) return;
        setForm((prev) => ({
          ...prev,
          userName: u.UserName,
          firstName: u.FirstName,
          lastName: u.LastName ?? "",
          email: u.EmailId ?? "",
          status: u.Status === "D" ? "D" : "A",
        }));
        setSelectedRoles(
          (u.LstUserRoleMapping ?? []).filter((m) => m.Status === "A").map((m) => m.UserRoleId)
        );
      })
      .catch((err) => {
        if (!cancelled) setSubmitError(typeof err === "string" ? err : "Failed to load user");
      });
    return () => {
      cancelled = true;
    };
  }, [dispatch, editUserId]);

  const checks = useMemo(() => getPasswordChecks(form.password), [form.password]);
  const strength = form.password ? checks.filter((c) => c.ok).length : 0;

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const toggleRole = (id: number) => {
    setSelectedRoles((prev) => (prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]));
    setErrors((prev) => ({ ...prev, roles: undefined }));
  };

  const validate = (): boolean => {
    const next: FormErrors = {};
    if (!form.userName.trim()) next.userName = "Username is required";
    if (!form.firstName.trim()) next.firstName = "First name is required";
    if (!form.email.trim()) next.email = "Email is required";
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Enter a valid email";
    // password is mandatory only when creating; on edit, blank means "keep current"
    if (!isEdit && !form.password) next.password = "Password is required";
    if (form.password && form.password !== form.confirmPassword)
      next.confirmPassword = "Passwords do not match";
    if (selectedRoles.length === 0) next.roles = "Select at least one role";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitError(null);
    try {
      await dispatch(
        saveUser({
          userId: editUser?.id ?? 0,
          userName: form.userName.trim(),
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          emailId: form.email.trim(),
          password: form.password,
          passwordConfirm: form.confirmPassword,
          status: form.status,
          userRoleIds: selectedRoles,
          changePassword: !!form.password,
        })
      ).unwrap();
      onBack();
    } catch (err) {
      setSubmitError(typeof err === "string" ? err : "Failed to save user");
    }
  };

  const handleClear = () => {
    setForm(EMPTY_FORM);
    setSelectedRoles([]);
    setErrors({});
  };

  const eyeButton = (visible: boolean, toggle: () => void, label: string) => (
    <button
      type="button"
      aria-label={label}
      onClick={toggle}
      className="h-6 w-6 flex items-center justify-center rounded text-slate-400 hover:text-slate-700 cursor-pointer"
    >
      {visible ? <EyeOff size={14} /> : <Eye size={14} />}
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="User"
        subtitle={isEdit ? "Edit User" : "Create User"}
        icon={<Users size={16} className="text-white" />}
        createButtonLabel="User Details"
        onCreateClick={onBack}
      />

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 items-start">
          {/* ── Left (2/3): account + security ────────────────────────── */}
          <div className="lg:col-span-2 space-y-4">
            <SectionCard
              icon={<UserRound size={16} />}
              title="Account Details"
              description="Who this user is and how they sign in"
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <Field label="Username" required error={errors.userName}>
                    <IconInput
                      icon={<UserRound size={14} />}
                      placeholder="Username"
                      value={form.userName}
                      error={errors.userName}
                      onChange={(e) => setField("userName", e.target.value)}
                    />
                  </Field>
                </div>

                <Field label="First Name" required error={errors.firstName}>
                  <IconInput
                    icon={<UserRound size={14} />}
                    placeholder="First name"
                    value={form.firstName}
                    error={errors.firstName}
                    onChange={(e) => setField("firstName", e.target.value)}
                  />
                </Field>

                <Field label="Last Name">
                  <IconInput
                    icon={<UserRound size={14} />}
                    placeholder="Last name"
                    value={form.lastName}
                    onChange={(e) => setField("lastName", e.target.value)}
                  />
                </Field>

                <div className="md:col-span-2">
                  <Field label="Email Id" required error={errors.email}>
                    <IconInput
                      icon={<Mail size={14} />}
                      type="email"
                      placeholder="name@company.com"
                      value={form.email}
                      error={errors.email}
                      onChange={(e) => setField("email", e.target.value)}
                    />
                  </Field>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              icon={<Lock size={16} />}
              title="Security"
              description={isEdit ? "Leave blank to keep the current password" : "Set the user's password"}
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Password" required={!isEdit} error={errors.password}>
                  <IconInput
                    icon={<Lock size={14} />}
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    autoComplete="new-password"
                    value={form.password}
                    error={errors.password}
                    onChange={(e) => setField("password", e.target.value)}
                    right={eyeButton(showPassword, () => setShowPassword((v) => !v), "Toggle password visibility")}
                  />
                </Field>

                <Field label="Confirm Password" required={!isEdit} error={errors.confirmPassword}>
                  <IconInput
                    icon={<Lock size={14} />}
                    type={showConfirm ? "text" : "password"}
                    placeholder="Confirm password"
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    error={errors.confirmPassword}
                    onChange={(e) => setField("confirmPassword", e.target.value)}
                    right={eyeButton(showConfirm, () => setShowConfirm((v) => !v), "Toggle confirm password visibility")}
                  />
                </Field>
              </div>

              {/* Strength meter + requirements */}
              <div className="mt-5 rounded-lg bg-slate-50 border border-slate-100 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className={LABEL_CLASS}>Password Strength</span>
                  {form.password && (
                    <span className={cn("text-[11px] font-semibold", STRENGTH_LEVELS[strength].text)}>
                      {STRENGTH_LEVELS[strength].label}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={cn(
                        "h-1.5 rounded-full transition-colors",
                        form.password && strength >= step ? STRENGTH_LEVELS[strength].bar : "bg-slate-200"
                      )}
                    />
                  ))}
                </div>
                <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {checks.map((c) => (
                    <li
                      key={c.label}
                      className={cn(
                        "flex items-center gap-2 text-[11px]",
                        c.ok ? "text-emerald-600" : "text-slate-400"
                      )}
                    >
                      <span
                        className={cn(
                          "w-4 h-4 rounded-full flex items-center justify-center shrink-0",
                          c.ok ? "bg-emerald-100" : "bg-slate-200"
                        )}
                      >
                        {c.ok ? <Check size={10} /> : <X size={10} />}
                      </span>
                      {c.label}
                    </li>
                  ))}
                </ul>
              </div>
            </SectionCard>
          </div>

          {/* ── Right (1/3): status + roles ───────────────────────────── */}
          <div className="space-y-4">
            <SectionCard
              icon={<Check size={16} />}
              title="Status"
              description="Whether the user can sign in"
            >
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                {(
                  [
                    { value: "A", label: "Active" },
                    { value: "D", label: "Inactive" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setField("status", opt.value)}
                    className={cn(
                      "h-8 rounded-md text-xs font-semibold transition-colors cursor-pointer",
                      form.status === opt.value
                        ? opt.value === "A"
                          ? "bg-white text-emerald-600 shadow-sm"
                          : "bg-white text-red-500 shadow-sm"
                        : "text-slate-500 hover:text-slate-700"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </SectionCard>

            <SectionCard
              icon={<ShieldCheck size={16} />}
              title="User Roles"
              description="Choose what this user can access"
              badge={
                <span className="px-2 py-0.5 rounded-full bg-[#004687]/10 text-[#004687] text-[10px] font-bold">
                  {selectedRoles.length} selected
                </span>
              }
            >
              <div className="space-y-2">
                {userRoleListLoading && <p className="text-xs text-slate-400">Loading roles…</p>}
                {userRoleListError && <p className="text-xs text-red-500">{userRoleListError}</p>}
                {!userRoleListLoading && !userRoleListError && roleOptions.length === 0 && (
                  <p className="text-xs text-slate-400">No roles available</p>
                )}
                {roleOptions.map((role: { id: number; name: string }) => {
                  const selected = selectedRoles.includes(role.id);
                  return (
                    <button
                      key={role.id}
                      type="button"
                      role="checkbox"
                      aria-checked={selected}
                      onClick={() => toggleRole(role.id)}
                      className={cn(
                        "w-full flex items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer",
                        selected
                          ? "border-[#004687] bg-blue-50 text-[#004687]"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                      )}
                    >
                      <span
                        className={cn(
                          "w-4 h-4 rounded border flex items-center justify-center shrink-0",
                          selected ? "bg-[#004687] border-[#004687] text-white" : "border-slate-300 bg-white"
                        )}
                      >
                        {selected && <Check size={11} />}
                      </span>
                      {role.name}
                    </button>
                  );
                })}
              </div>
              {errors.roles && <p className="mt-2 text-[11px] text-red-500">{errors.roles}</p>}
            </SectionCard>
          </div>
        </div>

        {/* ── Actions ─────────────────────────────────────────────────── */}
        <div className="sticky bottom-0 flex items-center justify-end gap-2 bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3">
          {submitError && <p className="mr-auto text-xs text-red-500">{submitError}</p>}
          <Button
            type="button"
            variant="outline"
            onClick={handleClear}
            disabled={saveUserLoading}
            className="h-8 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <RotateCcw size={13} />
            Clear
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={saveUserLoading || selectedUserLoading}
            className="h-8 px-4 text-xs font-semibold gap-1.5 bg-[#004687] text-white hover:bg-[#003a70] cursor-pointer"
          >
            <Save size={13} />
            {saveUserLoading ? "Saving…" : isEdit ? "Update" : "Submit"}
          </Button>
        </div>
      </div>
    </div>
  );
}
