import React, { useEffect, useState } from "react";
import { BrandProfile, BrandProfilePayload } from "../../types";
import { Alert } from "../common/Alert";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { TagInput } from "../common/TagInput";
import { Textarea } from "../common/Textarea";

interface BrandDnaFormProps {
  initialData?: BrandProfile | null;
  onSubmit: (payload: BrandProfilePayload) => Promise<void>;
  onCancel?: () => void;
  isSubmitting: boolean;
  serverError?: string | null;
}

const emptyFormState: BrandProfilePayload = {
  brandName: "",
  industry: "",
  brandDescription: "",
  targetAudience: "",
  brandPersonality: [],
  communicationTone: "",
  preferredWritingStyle: "",
  productsAndServices: [],
  preferredHashtags: [],
  prohibitedHashtags: [],
  wordsToAvoid: [],
  brandWebsite: ""
};

export const BrandDnaForm: React.FC<BrandDnaFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isSubmitting,
  serverError
}) => {
  const [form, setForm] = useState<BrandProfilePayload>(emptyFormState);
  const [clientError, setClientError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setForm({
        brandName: initialData.brandName || "",
        industry: initialData.industry || "",
        brandDescription: initialData.brandDescription || "",
        targetAudience: initialData.targetAudience || "",
        brandPersonality: initialData.brandPersonality || [],
        communicationTone: initialData.communicationTone || "",
        preferredWritingStyle: initialData.preferredWritingStyle || "",
        productsAndServices: initialData.productsAndServices || [],
        preferredHashtags: initialData.preferredHashtags || [],
        prohibitedHashtags: initialData.prohibitedHashtags || [],
        wordsToAvoid: initialData.wordsToAvoid || [],
        brandWebsite: initialData.brandWebsite || ""
      });
    } else {
      setForm(emptyFormState);
    }
    setClientError(null);
  }, [initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClientError(null);

    if (form.brandName.trim().length < 2) {
      setClientError("Brand name must be at least 2 characters.");
      return;
    }
    if (form.industry.trim().length < 2) {
      setClientError("Industry must be at least 2 characters.");
      return;
    }
    if (form.brandDescription.trim().length < 10) {
      setClientError("Brand description must be at least 10 characters.");
      return;
    }
    if (form.targetAudience.trim().length < 3) {
      setClientError("Target audience must be at least 3 characters.");
      return;
    }
    if (form.communicationTone.trim().length < 2) {
      setClientError("Communication tone is required.");
      return;
    }
    if (form.preferredWritingStyle.trim().length < 2) {
      setClientError("Preferred writing style is required.");
      return;
    }

    await onSubmit({
      ...form,
      brandName: form.brandName.trim(),
      industry: form.industry.trim(),
      brandDescription: form.brandDescription.trim(),
      targetAudience: form.targetAudience.trim(),
      communicationTone: form.communicationTone.trim(),
      preferredWritingStyle: form.preferredWritingStyle.trim(),
      brandWebsite: form.brandWebsite?.trim() || ""
    });
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      {clientError ? <Alert type="error" message={clientError} /> : null}
      {serverError ? <Alert type="error" message={serverError} /> : null}

      <div className="space-y-4">
        <h3 className="border-b border-hairline pb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
          Core Brand Identity
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Brand Name *"
            name="brandName"
            placeholder="e.g. NovaCloud Analytics"
            value={form.brandName}
            onChange={(e) => setForm({ ...form, brandName: e.target.value })}
            required
          />
          <Input
            label="Industry *"
            name="industry"
            placeholder="e.g. B2B SaaS & Cloud Intelligence"
            value={form.industry}
            onChange={(e) => setForm({ ...form, industry: e.target.value })}
            required
          />
        </div>

        <Input
          label="Brand Website"
          name="brandWebsite"
          type="url"
          placeholder="https://example.com"
          value={form.brandWebsite}
          onChange={(e) => setForm({ ...form, brandWebsite: e.target.value })}
        />

        <Textarea
          label="Brand Description *"
          name="brandDescription"
          rows={3}
          placeholder="Describe your company's core value proposition, positioning, and mission..."
          value={form.brandDescription}
          onChange={(e) =>
            setForm({ ...form, brandDescription: e.target.value })
          }
          required
        />

        <Textarea
          label="Target Audience *"
          name="targetAudience"
          rows={2}
          placeholder="e.g. VP of Engineering, DevOps Leads, and SaaS Founders (50-500 employees)"
          value={form.targetAudience}
          onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
          required
        />
      </div>

      <div className="space-y-4">
        <h3 className="border-b border-hairline pb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
          Voice, Tone & Offerings
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Communication Tone *"
            name="communicationTone"
            placeholder="e.g. Confident, concise, technically credible"
            value={form.communicationTone}
            onChange={(e) =>
              setForm({ ...form, communicationTone: e.target.value })
            }
            required
          />
          <Input
            label="Preferred Writing Style *"
            name="preferredWritingStyle"
            placeholder="e.g. Short paragraphs, concrete metrics, active voice"
            value={form.preferredWritingStyle}
            onChange={(e) =>
              setForm({ ...form, preferredWritingStyle: e.target.value })
            }
            required
          />
        </div>

        <TagInput
          label="Brand Personality Traits"
          values={form.brandPersonality}
          onChange={(next) => setForm({ ...form, brandPersonality: next })}
          placeholder="e.g. Authoritative, Pragmatic (press Enter)"
        />

        <TagInput
          label="Products & Services"
          values={form.productsAndServices}
          onChange={(next) => setForm({ ...form, productsAndServices: next })}
          placeholder="e.g. Real-time Telemetry Pipeline (press Enter)"
        />
      </div>

      <div className="space-y-4">
        <h3 className="border-b border-hairline pb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
          Guardrails & Hashtag Governance
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <TagInput
            label="Preferred Hashtags"
            values={form.preferredHashtags}
            onChange={(next) => setForm({ ...form, preferredHashtags: next })}
            placeholder="e.g. #CloudObservability"
          />
          <TagInput
            label="Prohibited Hashtags"
            values={form.prohibitedHashtags}
            onChange={(next) => setForm({ ...form, prohibitedHashtags: next })}
            placeholder="e.g. #HustleCulture"
            chipVariant="danger"
          />
        </div>

        <TagInput
          label="Words to Avoid"
          values={form.wordsToAvoid}
          onChange={(next) => setForm({ ...form, wordsToAvoid: next })}
          placeholder="e.g. synergy, disruptive, cheap"
          chipVariant="danger"
        />
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-hairline pt-4">
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" variant="accent" isLoading={isSubmitting}>
          {initialData ? "Save Brand DNA Changes" : "Create Brand DNA Profile"}
        </Button>
      </div>
    </form>
  );
};
