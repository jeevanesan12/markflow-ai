import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Alert } from "../../components/common/Alert";
import { BrandMark } from "../../components/common/BrandMark";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { useAuth } from "../../hooks/useAuth";
import { UserRole } from "../../types";
import { extractApiErrorMessage } from "../../utils/formatters";

export const RegisterPage: React.FC = () => {
  const { isAuthenticated, isLoading, register } = useAuth();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("ADMIN");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        workspaceName: workspaceName.trim(),
        email: email.trim(),
        password,
        role
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(extractApiErrorMessage(err, "Registration failed"));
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
          to="/login"
          className="text-xs font-medium text-ink-700 hover:text-terracotta-500"
        >
          Sign in →
        </Link>
      </div>

      <div className="mx-auto my-6 w-full max-w-md space-y-6">
        <Card className="p-7 shadow-[0_16px_48px_rgba(24,24,27,0.06)]">
          <div className="mb-6 text-center">
            <h1 className="font-serif text-2xl font-normal tracking-tight text-ink-900">
              Create your{" "}
              <span className="text-terracotta-500">MARKFLOW AI</span> workspace
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              Set up your isolated marketing workspace and Brand DNA hub.
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {error ? <Alert type="error" message={error} /> : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="First Name"
                name="firstName"
                placeholder="Avery"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
              <Input
                label="Last Name"
                name="lastName"
                placeholder="Morgan"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
            </div>

            <Input
              label="Workspace / Agency Name"
              name="workspaceName"
              placeholder="Apex Marketing Studio"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              required
            />

            <Input
              label="Work Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="avery@agency.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <div className="space-y-1.5">
              <label
                htmlFor="role"
                className="block text-xs font-medium text-ink-700"
              >
                Workspace Role
              </label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-terracotta-500 focus:outline-none focus:ring-2 focus:ring-terracotta-500/20"
              >
                <option value="ADMIN">Admin (Full Workspace Control)</option>
                <option value="MARKETING_MANAGER">Marketing Manager</option>
                <option value="CONTENT_CREATOR">Content Creator</option>
              </select>
            </div>

            <Button
              type="submit"
              variant="accent"
              className="w-full"
              size="lg"
              isLoading={submitting}
            >
              Create account & workspace
            </Button>
          </form>

          <div className="mt-5 border-t border-hairline pt-4 text-center text-xs text-ink-500">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-terracotta-500 hover:text-terracotta-600"
            >
              Sign in
            </Link>
          </div>
        </Card>
      </div>

      <p className="text-center text-xs text-ink-500">
        Start for free. No credit card required.
      </p>
    </div>
  );
};
