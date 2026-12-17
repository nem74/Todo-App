import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router-dom";
import { Check, Eye, EyeOff, ListChecks, Lock, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext.tsx";
import { ApiError } from "../lib/api.ts";
import { inputClass, primaryBtn } from "../lib/ui";

type Mode = "login" | "signup";
type FormValues = { email: string; password: string };

function makeSchema(mode: Mode) {
  const password =
    mode === "signup"
      ? z.string().min(1, "Password is required").min(8, "Password must be at least 8 characters")
      : z.string().min(1, "Password is required");

  return z.object({
    email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
    password,
  });
}

export default function AuthPage({ mode }: { mode: Mode }) {
  const { login, signup } = useAuth();
  const isLogin = mode === "login";
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(makeSchema(mode)) });

  const onSubmit = async (values: FormValues) => {
    try {
      await (isLogin ? login : signup)(values.email, values.password);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) {
          for (const [key, message] of Object.entries(err.fields)) {
            setError(key as keyof FormValues, { message });
          }
        } else {
          setError("root.serverError", { message: err.message });
        }
      } else {
        setError("root.serverError", { message: "Could not reach the server. Try again." });
      }
    }
  };

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-teal-deep p-12 text-white md:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border-[28px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-sun/10" />

        <div className="relative flex items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-sun text-teal-deep">
            <ListChecks size={22} />
          </span>
          <span className="text-xl font-semibold">Taskly</span>
        </div>

        <div className="relative">
          <h1 className="text-4xl font-semibold leading-tight">
            Let's become more <span className="text-sun">Productive</span>
          </h1>
          <p className="mt-4 max-w-sm text-white/70">
            Keep every list in one place and tick things off as you go.
          </p>

          <div className="mt-10 max-w-xs space-y-3">
            <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-sun text-teal-deep">
                <Check size={14} />
              </span>
              <span className="text-sm text-white/50 line-through">Plan the week</span>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4">
              <span className="h-6 w-6 rounded-full border-2 border-white/40" />
              <span className="text-sm">Finish the report</span>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-peach p-4 text-teal-deep">
              <span className="h-6 w-6 rounded-full border-2 border-teal-deep/40" />
              <span className="text-sm font-medium">Call the client</span>
            </div>
          </div>
        </div>

        <p className="relative text-sm text-white/40">Simple lists. Done properly.</p>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center p-5">
        <div className="w-full max-w-sm">
          <div className="mb-6 md:hidden">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-sun text-teal-deep">
                <ListChecks size={20} />
              </span>
              <span className="text-xl font-semibold text-teal-deep">Taskly</span>
            </div>
            <h1 className="mt-6 text-2xl font-semibold leading-tight">
              Let's become more <span className="text-sun">Productive</span>
            </h1>
          </div>

          <div className="rounded-3xl bg-white p-7 shadow-sm">
            <h2 className="text-2xl font-semibold">{isLogin ? "Welcome back" : "Create your account"}</h2>
            <p className="mt-1 text-sm text-ink/60">
              {isLogin ? "Log in to see your lists." : "Sign up to start your first list."}
            </p>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium">
                  Email
                </label>
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/40" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className={`${inputClass} pl-11`}
                    aria-invalid={!!errors.email}
                    {...register("email")}
                  />
                </div>
                {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>}
              </div>

              <div>
                <label htmlFor="password" className="mb-1 block text-sm font-medium">
                  Password
                </label>
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/40" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    placeholder={isLogin ? "Your password" : "At least 8 characters"}
                    className={`${inputClass} pl-11 pr-12`}
                    aria-invalid={!!errors.password}
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink/50 hover:bg-teal-deep/10"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>}
              </div>

              {errors.root?.serverError && (
                <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errors.root.serverError.message}
                </p>
              )}

              <button type="submit" disabled={isSubmitting} className={`${primaryBtn} w-full`}>
                {isSubmitting ? "Please wait…" : isLogin ? "Log in" : "Sign up"}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-ink/60">
            {isLogin ? "New here? " : "Already have an account? "}
            <Link to={isLogin ? "/signup" : "/login"} className="font-semibold text-teal-deep underline">
              {isLogin ? "Create an account" : "Log in"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}