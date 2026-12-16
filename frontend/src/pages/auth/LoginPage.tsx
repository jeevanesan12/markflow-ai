import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Alert } from "../../components/common/Alert";
import { BrandMark } from "../../components/common/BrandMark";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { useAuth } from "../../hooks/useAuth";
import { extractApiErrorMessage } from "../../utils/formatters";

export const LoginPage: React.FC = () => {
  const { isAuthenticated, isLoading, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(extractApiErrorMessage(err, "Invalid email or password"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-editorial-showcase flex min-h-screen flex-col justify-between px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link to="/" className="focus:outline-none">
          <BrandMark />
        </Link>
        <Link
          to="/register"
          className="text-xs font-medium text-ink-700 hover:text-terracotta-500"
        >
          Create workspace →
        </Link>
      </div>

      <div className="mx-auto my-8 w-full max-w-md space-y-6">
        <Card className="p-7 shadow-[0_16px_48px_rgba(24,24,27,0.06)]">
          <div className="mb-6 text-center">
            <h1 className="font-serif text-2xl font-normal tracking-tight text-ink-900">
              Welcome to <span className="text-terracotta-500">MARKFLOW AI</span>
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              Sign in to your workspace
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {error ? <Alert type="error" message={error} /> : null}

            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@agency.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button
              type="submit"
              variant="accent"
              className="w-full"
              size="lg"
              isLoading={submitting}
            >
              Sign in
            </Button>
          </form>

          <div className="mt-5 border-t border-hairline pt-4 text-center text-xs text-ink-500">
            New to MARKFLOW AI?{" "}
            <Link
              to="/register"
              className="font-semibold text-terracotta-500 hover:text-terracotta-600"
            >
              Create a workspace account
            </Link>
          </div>
        </Card>
      </div>

      <p className="text-center text-xs text-ink-500">
        One brief. Every channel. One intelligent workflow.
      </p>
    </div>
  );
};
