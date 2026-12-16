import React, { useCallback, useEffect, useState } from "react";
import { Dna, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { Alert } from "../../components/common/Alert";
import { Badge } from "../../components/common/Badge";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { EmptyState } from "../../components/common/EmptyState";
import { BrandDnaForm } from "../../components/forms/BrandDnaForm";
import { AppLayout } from "../../components/layout/AppLayout";
import { useAuth } from "../../hooks/useAuth";
import {
  createBrandRequest,
  deleteBrandRequest,
  listBrandsRequest,
  updateBrandRequest
} from "../../services/brand.service";
import { BrandProfile, BrandProfilePayload } from "../../types";
import {
  extractApiErrorMessage,
  formatShortDate
} from "../../utils/formatters";

export const BrandDnaPage: React.FC = () => {
  const { user } = useAuth();
  const canDelete =
    user?.role === "ADMIN" || user?.role === "MARKETING_MANAGER";

  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<BrandProfile | null>(null);
  const [mode, setMode] = useState<"view" | "create" | "edit">("view");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadBrands = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listBrandsRequest();
      setBrands(items);
      if (items.length > 0) {
        setSelectedBrand((prev) => {
          if (prev) {
            const refreshed = items.find((b) => b._id === prev._id);
            if (refreshed) return refreshed;
          }
          return items[0];
        });
      } else {
        setSelectedBrand(null);
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to load brand profiles"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBrands();
  }, [loadBrands]);

  const handleCreateOrUpdate = async (payload: BrandProfilePayload) => {
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);
    try {
      if (mode === "edit" && selectedBrand) {
        const updated = await updateBrandRequest(selectedBrand._id, payload);
        setBrands((prev) =>
          prev.map((b) => (b._id === updated._id ? updated : b))
        );
        setSelectedBrand(updated);
        setSuccessMessage("Brand DNA profile updated successfully.");
      } else {
        const created = await createBrandRequest(payload);
        setBrands((prev) => [created, ...prev]);
        setSelectedBrand(created);
        setSuccessMessage("Brand DNA profile created successfully.");
      }
      setMode("view");
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to save brand profile"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (brand: BrandProfile) => {
    if (
      !window.confirm(
        `Delete Brand DNA profile "${brand.brandName}"? This cannot be undone.`
      )
    ) {
      return;
    }
    setError(null);
    setSuccessMessage(null);
    try {
      await deleteBrandRequest(brand._id);
      const remaining = brands.filter((b) => b._id !== brand._id);
      setBrands(remaining);
      setSelectedBrand(remaining[0] || null);
      setMode("view");
      setSuccessMessage("Brand DNA profile deleted.");
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to delete brand profile"));
    }
  };

  return (
    <AppLayout title="Brand DNA Engine">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif text-xl font-normal text-ink-900">
              Workspace Brand Profiles
            </h2>
            <p className="text-sm text-ink-500">
              Centralize brand voice, target audience, offerings, and compliance
              guardrails.
            </p>
          </div>
          {mode === "view" ? (
            <Button
              onClick={() => {
                setError(null);
                setSuccessMessage(null);
                setMode("create");
              }}
            >
              <Plus className="h-4 w-4" />
              New Brand Profile
            </Button>
          ) : null}
        </div>

        {successMessage ? (
          <Alert type="success" message={successMessage} />
        ) : null}
        {error && mode === "view" ? <Alert type="error" message={error} /> : null}

        {loading ? (
          <Card className="py-12 text-center text-sm text-ink-500">
            Loading workspace Brand DNA profiles...
          </Card>
        ) : mode === "create" || mode === "edit" ? (
          <Card>
            <div className="mb-5">
              <h3 className="font-serif text-lg font-medium text-ink-900">
                {mode === "edit"
                  ? `Edit Brand DNA — ${selectedBrand?.brandName}`
                  : "Create Brand DNA Profile"}
              </h3>
              <p className="text-xs text-ink-500">
                All fields are scoped to your current workspace.
              </p>
            </div>
            <BrandDnaForm
              initialData={mode === "edit" ? selectedBrand : null}
              onSubmit={handleCreateOrUpdate}
              onCancel={() => {
                setError(null);
                setMode("view");
              }}
              isSubmitting={submitting}
              serverError={error}
            />
          </Card>
        ) : brands.length === 0 ? (
          <EmptyState
            icon={Dna}
            title="No Brand DNA profiles yet"
            description="Create your first Brand DNA profile to capture brand voice, target audience, products, and hashtag rules for your workspace."
            action={
              <Button variant="accent" onClick={() => setMode("create")}>
                <Plus className="h-4 w-4" />
                Create First Brand Profile
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-4">
              {brands.map((brand) => {
                const isSelected = selectedBrand?._id === brand._id;
                return (
                  <button
                    key={brand._id}
                    type="button"
                    onClick={() => {
                      setSelectedBrand(brand);
                      setSuccessMessage(null);
                    }}
                    className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                      isSelected
                        ? "border-terracotta-200 bg-peach/70 shadow-sm"
                        : "border-hairline bg-white hover:bg-ivory"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-ink-900">
                        {brand.brandName}
                      </p>
                      <Badge variant={isSelected ? "accent" : "default"}>
                        {brand.industry}
                      </Badge>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-ink-500">
                      {brand.brandDescription}
                    </p>
                  </button>
                );
              })}
            </div>

            {selectedBrand ? (
              <Card className="space-y-5 lg:col-span-8">
                <div className="flex flex-col justify-between gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-xl font-medium text-ink-900">
                        {selectedBrand.brandName}
                      </h3>
                      <Badge variant="accent">{selectedBrand.industry}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-500">
                      Updated {formatShortDate(selectedBrand.updatedAt)}
                      {selectedBrand.brandWebsite ? (
                        <>
                          {" • "}
                          <a
                            href={selectedBrand.brandWebsite}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-terracotta-500 hover:underline"
                          >
                            {selectedBrand.brandWebsite}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setError(null);
                        setSuccessMessage(null);
                        setMode("edit");
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    {canDelete ? (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => void handleDelete(selectedBrand)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                      Communication Tone
                    </p>
                    <p className="mt-1 text-sm text-ink-700">
                      {selectedBrand.communicationTone}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                      Preferred Writing Style
                    </p>
                    <p className="mt-1 text-sm text-ink-700">
                      {selectedBrand.preferredWritingStyle}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                    Brand Description
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-700">
                    {selectedBrand.brandDescription}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                    Target Audience
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-700">
                    {selectedBrand.targetAudience}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <ChipGroup
                    label="Brand Personality"
                    items={selectedBrand.brandPersonality}
                    variant="accent"
                  />
                  <ChipGroup
                    label="Products & Services"
                    items={selectedBrand.productsAndServices}
                    variant="default"
                  />
                  <ChipGroup
                    label="Preferred Hashtags"
                    items={selectedBrand.preferredHashtags}
                    variant="success"
                  />
                  <ChipGroup
                    label="Prohibited Hashtags"
                    items={selectedBrand.prohibitedHashtags}
                    variant="danger"
                  />
                </div>

                <ChipGroup
                  label="Words to Avoid"
                  items={selectedBrand.wordsToAvoid}
                  variant="danger"
                />
              </Card>
            ) : null}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

const ChipGroup: React.FC<{
  label: string;
  items: string[];
  variant: "default" | "accent" | "success" | "danger";
}> = ({ label, items, variant }) => (
  <div>
    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-500">
      {label}
    </p>
    {items.length > 0 ? (
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <Badge key={item} variant={variant}>
            {item}
          </Badge>
        ))}
      </div>
    ) : (
      <p className="text-xs text-ink-400">None specified</p>
    )}
  </div>
);
