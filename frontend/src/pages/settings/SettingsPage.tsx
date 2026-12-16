import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Activity,
  Building2,
  Globe,
  Link2,
  Shield,
  Unlink,
  UserCheck
} from "lucide-react";
import { Alert } from "../../components/common/Alert";
import { Badge } from "../../components/common/Badge";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { AppLayout } from "../../components/layout/AppLayout";
import { useAuth } from "../../hooks/useAuth";
import { getHealthRequest } from "../../services/auth.service";
import {
  connectWordPressRequest,
  disconnectIntegrationRequest,
  listIntegrationsRequest,
  startLinkedInConnectRequest,
  testLinkedInRequest,
  testSavedWordPressRequest,
  testWordPressRequest
} from "../../services/integration.service";
import { ConnectedIntegrationItem, HealthStatus } from "../../types";
import {
  extractApiErrorMessage,
  formatRoleLabel,
  formatShortDate
} from "../../utils/formatters";

const connectionBadgeVariant = (
  status?: string
): "default" | "success" | "warning" | "danger" => {
  if (status === "CONNECTED") return "success";
  if (status === "EXPIRED") return "warning";
  if (status === "ERROR") return "danger";
  return "default";
};

export const SettingsPage: React.FC = () => {
  const { user, workspace } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const canManageIntegrations =
    user?.role === "ADMIN" || user?.role === "MARKETING_MANAGER";

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState(false);

  const [integrations, setIntegrations] = useState<ConnectedIntegrationItem[]>(
    []
  );
  const [wpSiteUrl, setWpSiteUrl] = useState("");
  const [wpUsername, setWpUsername] = useState("");
  const [wpAppPassword, setWpAppPassword] = useState("");

  const [integrationLoading, setIntegrationLoading] = useState(false);
  const [integrationError, setIntegrationError] = useState<string | null>(null);
  const [integrationSuccess, setIntegrationSuccess] = useState<string | null>(
    null
  );

  const loadIntegrations = useCallback(async () => {
    try {
      const items = await listIntegrationsRequest();
      setIntegrations(items);
      const wp = items.find((i) => i.provider === "WORDPRESS");
      if (wp && wp.connectionStatus !== "DISCONNECTED") {
        setWpSiteUrl(wp.siteUrl || "");
        setWpUsername(wp.username || "");
      }
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    const liSuccess = searchParams.get("linkedin");
    const liError = searchParams.get("linkedin_error");
    if (liSuccess === "connected") {
      setIntegrationSuccess("LinkedIn account connected successfully.");
      searchParams.delete("linkedin");
      setSearchParams(searchParams, { replace: true });
    } else if (liError) {
      setIntegrationError(liError);
      searchParams.delete("linkedin_error");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    const checkHealth = async () => {
      try {
        const data = await getHealthRequest();
        if (active) setHealth(data);
      } catch {
        if (active) setHealthError(true);
      }
    };
    void checkHealth();
    void loadIntegrations();
    return () => {
      active = false;
    };
  }, [loadIntegrations]);

  const linkedIn = integrations.find((i) => i.provider === "LINKEDIN");
  const wordPress = integrations.find((i) => i.provider === "WORDPRESS");

  const handleConnectLinkedIn = async () => {
    setIntegrationLoading(true);
    setIntegrationError(null);
    setIntegrationSuccess(null);
    try {
      const url = await startLinkedInConnectRequest();
      window.location.href = url;
    } catch (err) {
      setIntegrationError(
        extractApiErrorMessage(err, "Failed to initiate LinkedIn OAuth")
      );
      setIntegrationLoading(false);
    }
  };

  const handleTestLinkedIn = async () => {
    setIntegrationLoading(true);
    setIntegrationError(null);
    setIntegrationSuccess(null);
    try {
      const res = await testLinkedInRequest();
      if (res.validation.connected) {
        setIntegrationSuccess(res.validation.details);
      } else {
        setIntegrationError(res.validation.details);
      }
      await loadIntegrations();
    } catch (err) {
      setIntegrationError(
        extractApiErrorMessage(err, "LinkedIn validation failed")
      );
    } finally {
      setIntegrationLoading(false);
    }
  };

  const handleTestWordPressInput = async () => {
    setIntegrationLoading(true);
    setIntegrationError(null);
    setIntegrationSuccess(null);
    try {
      const res = await testWordPressRequest({
        siteUrl: wpSiteUrl.trim(),
        username: wpUsername.trim(),
        applicationPassword: wpAppPassword.trim()
      });
      setIntegrationSuccess(
        `Verified connection to "${res.siteInfo.siteName}" as ${res.siteInfo.authenticatedUser.name}.`
      );
    } catch (err) {
      setIntegrationError(
        extractApiErrorMessage(err, "WordPress connection test failed")
      );
    } finally {
      setIntegrationLoading(false);
    }
  };

  const handleSaveWordPress = async (e: React.FormEvent) => {
    e.preventDefault();
    setIntegrationLoading(true);
    setIntegrationError(null);
    setIntegrationSuccess(null);
    try {
      const res = await connectWordPressRequest({
        siteUrl: wpSiteUrl.trim(),
        username: wpUsername.trim(),
        applicationPassword: wpAppPassword.trim()
      });
      setWpAppPassword("");
      setIntegrationSuccess(
        `Connected WordPress site "${res.siteInfo.siteName}". Application Password encrypted and stored securely.`
      );
      await loadIntegrations();
    } catch (err) {
      setIntegrationError(
        extractApiErrorMessage(err, "Failed to save WordPress integration")
      );
    } finally {
      setIntegrationLoading(false);
    }
  };

  const handleTestSavedWordPress = async () => {
    setIntegrationLoading(true);
    setIntegrationError(null);
    setIntegrationSuccess(null);
    try {
      const res = await testSavedWordPressRequest();
      if (res.validation.connected) {
        setIntegrationSuccess(res.validation.details);
      } else {
        setIntegrationError(res.validation.details);
      }
      await loadIntegrations();
    } catch (err) {
      setIntegrationError(
        extractApiErrorMessage(err, "WordPress check failed")
      );
    } finally {
      setIntegrationLoading(false);
    }
  };

  const handleDisconnect = async (provider: "LINKEDIN" | "WORDPRESS") => {
    if (!window.confirm(`Disconnect ${provider} from this workspace?`)) return;
    setIntegrationLoading(true);
    setIntegrationError(null);
    setIntegrationSuccess(null);
    try {
      await disconnectIntegrationRequest(provider);
      if (provider === "WORDPRESS") {
        setWpAppPassword("");
      }
      setIntegrationSuccess(`${provider} integration disconnected.`);
      await loadIntegrations();
    } catch (err) {
      setIntegrationError(
        extractApiErrorMessage(err, `Failed to disconnect ${provider}`)
      );
    } finally {
      setIntegrationLoading(false);
    }
  };

  return (
    <AppLayout title="Settings">
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-hairline pb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-peach text-terracotta-500">
                <UserCheck className="h-4 w-4" />
              </div>
              <h2 className="font-serif text-base font-medium text-ink-900">
                Account Profile
              </h2>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Full Name</dt>
                <dd className="font-semibold text-ink-900">
                  {user?.firstName} {user?.lastName}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Email</dt>
                <dd className="text-ink-700">{user?.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Role</dt>
                <dd>
                  {user ? (
                    <Badge variant="accent">{formatRoleLabel(user.role)}</Badge>
                  ) : null}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Member Since</dt>
                <dd className="text-ink-700">
                  {formatShortDate(user?.createdAt)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-hairline pb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-peach text-terracotta-500">
                <Building2 className="h-4 w-4" />
              </div>
              <h2 className="font-serif text-base font-medium text-ink-900">
                Workspace Configuration
              </h2>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Workspace Name</dt>
                <dd className="font-semibold text-ink-900">
                  {workspace?.name || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Slug</dt>
                <dd className="font-mono text-xs text-ink-600">
                  {workspace?.slug || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Plan Tier</dt>
                <dd>
                  <Badge>{workspace?.plan || "FREE"}</Badge>
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Default Timezone</dt>
                <dd className="text-ink-700">
                  {workspace?.settings?.defaultTimezone || "UTC"}
                </dd>
              </div>
            </dl>
          </Card>
        </div>

        {/* External Platform Integrations */}
        <div className="space-y-4">
          {integrationError ? (
            <Alert type="error" message={integrationError} />
          ) : null}
          {integrationSuccess ? (
            <Alert type="success" message={integrationSuccess} />
          ) : null}

          <div className="grid gap-6 md:grid-cols-2">
            {/* LinkedIn OAuth Card */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-peach text-terracotta-500">
                    <Link2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="font-serif text-base font-medium text-ink-900">
                      LinkedIn Integration
                    </h2>
                    <p className="text-xs text-ink-500">
                      OAuth 2.0 & REST Posts API
                    </p>
                  </div>
                </div>
                <Badge
                  variant={connectionBadgeVariant(linkedIn?.connectionStatus)}
                >
                  {linkedIn?.connectionStatus || "NOT CONNECTED"}
                </Badge>
              </div>

              {linkedIn && linkedIn.connectionStatus !== "DISCONNECTED" ? (
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-500">Connected Member</dt>
                    <dd className="font-semibold text-ink-900">
                      {linkedIn.accountName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-500">Scopes</dt>
                    <dd className="font-mono text-ink-700">
                      {linkedIn.grantedScopes.join(", ") || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-500">Last Validated</dt>
                    <dd className="text-ink-700">
                      {formatShortDate(linkedIn.lastValidatedAt)}
                    </dd>
                  </div>
                  {linkedIn.lastError ? (
                    <p className="text-red-700">{linkedIn.lastError}</p>
                  ) : null}
                </dl>
              ) : (
                <p className="text-xs text-ink-500">
                  Connect your LinkedIn member account via OAuth 2.0 (`openid`,
                  `profile`, `w_member_social`) to publish approved social posts.
                </p>
              )}

              {canManageIntegrations ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    variant="accent"
                    size="sm"
                    isLoading={integrationLoading}
                    onClick={() => void handleConnectLinkedIn()}
                  >
                    {linkedIn?.connectionStatus === "CONNECTED"
                      ? "Reconnect LinkedIn"
                      : "Connect LinkedIn"}
                  </Button>
                  {linkedIn && linkedIn.connectionStatus !== "DISCONNECTED" ? (
                    <>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        isLoading={integrationLoading}
                        onClick={() => void handleTestLinkedIn()}
                      >
                        Test Connection
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        isLoading={integrationLoading}
                        onClick={() => void handleDisconnect("LINKEDIN")}
                      >
                        <Unlink className="h-3.5 w-3.5" />
                        Disconnect
                      </Button>
                    </>
                  ) : null}
                </div>
              ) : (
                <p className="text-xs text-ink-400">
                  Only Admins or Marketing Managers can modify workspace
                  integrations.
                </p>
              )}
            </Card>

            {/* WordPress Application Password Card */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-peach text-terracotta-500">
                    <Globe className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="font-serif text-base font-medium text-ink-900">
                      WordPress Integration
                    </h2>
                    <p className="text-xs text-ink-500">
                      REST API + Application Password
                    </p>
                  </div>
                </div>
                <Badge
                  variant={connectionBadgeVariant(wordPress?.connectionStatus)}
                >
                  {wordPress?.connectionStatus || "NOT CONNECTED"}
                </Badge>
              </div>

              {wordPress && wordPress.connectionStatus === "CONNECTED" ? (
                <p className="text-xs text-ink-600">
                  Connected to{" "}
                  <span className="font-semibold text-ink-900">
                    {wordPress.accountName}
                  </span>{" "}
                  ({wordPress.siteUrl}) • User:{" "}
                  <span className="font-medium">{wordPress.username}</span>
                </p>
              ) : null}

              {canManageIntegrations ? (
                <form
                  onSubmit={(e) => void handleSaveWordPress(e)}
                  className="space-y-3"
                >
                  <Input
                    label="WordPress Site URL (HTTPS)"
                    type="url"
                    placeholder="https://blog.yourdomain.com"
                    value={wpSiteUrl}
                    onChange={(e) => setWpSiteUrl(e.target.value)}
                    required
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="WordPress Username"
                      placeholder="editor_username"
                      value={wpUsername}
                      onChange={(e) => setWpUsername(e.target.value)}
                      required
                    />
                    <Input
                      label="Application Password"
                      type="password"
                      placeholder={
                        wordPress?.connectionStatus === "CONNECTED"
                          ? "Enter new password to rotate"
                          : "xxxx xxxx xxxx xxxx"
                      }
                      value={wpAppPassword}
                      onChange={(e) => setWpAppPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      isLoading={integrationLoading}
                      disabled={
                        !wpSiteUrl.trim() ||
                        !wpUsername.trim() ||
                        !wpAppPassword.trim()
                      }
                      onClick={() => void handleTestWordPressInput()}
                    >
                      Test Connection
                    </Button>
                    <Button
                      type="submit"
                      variant="accent"
                      size="sm"
                      isLoading={integrationLoading}
                    >
                      Save Connection
                    </Button>
                    {wordPress &&
                    wordPress.connectionStatus !== "DISCONNECTED" ? (
                      <>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          isLoading={integrationLoading}
                          onClick={() => void handleTestSavedWordPress()}
                        >
                          Verify Saved
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          isLoading={integrationLoading}
                          onClick={() => void handleDisconnect("WORDPRESS")}
                        >
                          <Unlink className="h-3.5 w-3.5" />
                          Disconnect
                        </Button>
                      </>
                    ) : null}
                  </div>
                </form>
              ) : (
                <p className="text-xs text-ink-400">
                  Only Admins or Marketing Managers can configure WordPress
                  credentials.
                </p>
              )}
            </Card>
          </div>
        </div>

        <Card className="space-y-4">
          <div className="flex items-center gap-2.5 border-b border-hairline pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-peach text-terracotta-500">
              <Shield className="h-4 w-4" />
            </div>
            <h2 className="font-serif text-base font-medium text-ink-900">
              Role-Based Access Control (RBAC) Matrix
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-ink-500">
                  <th className="py-2 pr-4 font-semibold">Role</th>
                  <th className="py-2 pr-4 font-semibold">Brand DNA</th>
                  <th className="py-2 pr-4 font-semibold">Approvals & Publishing</th>
                  <th className="py-2 font-semibold">Workspace Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-ink-700">
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-ink-900">ADMIN</td>
                  <td className="py-2.5 pr-4">Create, Read, Update, Delete</td>
                  <td className="py-2.5 pr-4">Approve, Publish & Connect Integrations</td>
                  <td className="py-2.5">Manage users & settings</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-ink-900">MARKETING_MANAGER</td>
                  <td className="py-2.5 pr-4">Create, Read, Update, Delete</td>
                  <td className="py-2.5 pr-4">Review, Approve, Schedule & Publish</td>
                  <td className="py-2.5">Manage campaigns & integrations</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-ink-900">CONTENT_CREATOR</td>
                  <td className="py-2.5 pr-4">Create, Read, Update</td>
                  <td className="py-2.5 pr-4">Submit for approval</td>
                  <td className="py-2.5">Draft & edit own content</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-peach text-terracotta-500">
                <Activity className="h-4 w-4" />
              </div>
              <h2 className="font-serif text-base font-medium text-ink-900">
                Backend & Database Connectivity
              </h2>
            </div>
            {health ? (
              <Badge variant={health.status === "ok" ? "success" : "warning"}>
                {health.status.toUpperCase()}
              </Badge>
            ) : healthError ? (
              <Badge variant="danger">UNREACHABLE</Badge>
            ) : (
              <Badge>CHECKING</Badge>
            )}
          </div>
          {health ? (
            <p className="text-xs text-ink-500">
              API: <span className="font-medium text-ink-900">{health.api}</span>{" "}
              • Database:{" "}
              <span className="font-medium text-ink-900">{health.database}</span>{" "}
              • Environment:{" "}
              <span className="font-medium text-ink-900">
                {health.environment}
              </span>
            </p>
          ) : null}
        </Card>
      </div>
    </AppLayout>
  );
};
