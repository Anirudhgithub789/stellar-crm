import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Magnetic } from "@/components/app/motion";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Mail, Lock, User, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { apiError } from "@/services/api";

export const Route = createFileRoute("/auth/register")({
  head: () => ({ meta: [{ title: "Create account — PulseCRM" }] }),
  component: RegisterPage,
});

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "Enter your full name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email";
    if (!/^[+\d][\d\s-]{6,}$/.test(form.phone)) e.phone = "Enter a valid phone number";
    if (form.password.length < 8) e.password = "At least 8 characters";
    if (form.password !== form.confirm) e.confirm = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      toast.success("Account created — welcome!");
      navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error(apiError(err, "Could not create account"));
    } finally {
      setLoading(false);
    }
  };

  const field = (
    id: keyof typeof form,
    label: string,
    type: string,
    Icon: React.ComponentType<{ className?: string }>,
    placeholder: string,
    autoComplete?: string,
  ) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={id}
          name={id}
          type={type}
          aria-invalid={!!errors[id] || undefined}
          aria-describedby={errors[id] ? `${id}-error` : undefined}
          spellCheck={type === "email" ? false : undefined}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={form[id]}
          onChange={set(id)}
          className="h-11 pl-10"
        />
      </div>
      {errors[id] && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {errors[id]}
        </p>
      )}
    </div>
  );

  return (
    <div>
      <h1 className="font-display text-3xl font-medium tracking-tight">Create your account</h1>
      <p className="mt-2 text-sm text-muted-foreground">Join your team&apos;s CRM workspace.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
        {field("name", "Full name", "text", User, "Jane Cooper", "name")}
        {field("email", "Work email", "email", Mail, "you@company.com", "email")}
        {field("phone", "Phone", "tel", Phone, "+1 555 123 4567", "tel")}
        {field("password", "Password", "password", Lock, "At least 8 characters", "new-password")}
        {field("confirm", "Confirm password", "password", Lock, "Repeat password", "new-password")}

        <Magnetic className="flex w-full" strength={0.08}>
          <Button
            type="submit"
            disabled={loading}
            className="h-11 w-full bg-primary text-primary-foreground shadow-soft"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create account"}
          </Button>
        </Magnetic>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/auth/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
