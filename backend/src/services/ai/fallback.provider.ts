import {
  BlogGenerateInput,
  BlogGenerateOutput,
  BrandDnaContext,
  CampaignGenerateInput,
  CampaignGenerateOutput,
  HashtagGenerateInput,
  HashtagGenerateOutput,
  LocalizeInput,
  LocalizeOutput,
  RepurposeInput,
  RepurposeOutput,
  SeoAnalyzeInput,
  SeoAnalyzeOutput,
  SocialGenerateInput,
  SocialGenerateOutput
} from "./types";

const toHashtag = (raw: string): string => {
  const cleaned = raw.replace(/[^a-zA-Z0-9]/g, "");
  return cleaned ? `#${cleaned}` : "";
};

const normalizeList = (items: string[]): string[] =>
  Array.from(new Set(items.map((x) => x.trim()).filter(Boolean)));

const filterHashtags = (
  candidates: string[],
  prohibited: string[]
): { allowed: string[]; filteredCount: number } => {
  const prohibitedSet = new Set(
    prohibited.map((h) => h.toLowerCase().replace(/^#/, ""))
  );
  const allowed: string[] = [];
  let filteredCount = 0;

  for (const tag of normalizeList(candidates)) {
    const formatted = tag.startsWith("#") ? tag : `#${tag}`;
    const key = formatted.slice(1).toLowerCase();
    if (prohibitedSet.has(key)) {
      filteredCount += 1;
      continue;
    }
    allowed.push(formatted);
  }
  return { allowed, filteredCount };
};

export const fallbackGenerateCampaign = (
  brand: BrandDnaContext,
  input: CampaignGenerateInput
): CampaignGenerateOutput => {
  const seedKeywords = normalizeList([
    ...input.keywords,
    input.productOrService,
    brand.industry,
    brand.brandName
  ]).slice(0, 6);

  return {
    concept: `[Fallback Strategy] Position ${brand.brandName}'s ${input.productOrService} around "${input.objective}" for ${input.targetAudience}, emphasizing ${brand.communicationTone.toLowerCase()} storytelling across ${input.preferredPlatforms.join(", ") || "primary social channels"}.`,
    headline: `${input.campaignName}: Elevate ${input.productOrService} for ${input.targetAudience}`,
    mainMarketingMessage:
      input.mainMessage ||
      `${brand.brandName} helps ${input.targetAudience} achieve measurable results with ${input.productOrService} — ${input.description}`,
    audienceInsights: `${input.targetAudience} in ${brand.industry} prioritize clear ROI, trustworthy proof points, and practical workflows aligned with a ${brand.brandPersonality.join(", ") || "pragmatic"} brand voice.`,
    contentAngles: [
      `Problem-to-outcome breakdown: how ${input.productOrService} removes friction for ${input.targetAudience}`,
      `Behind the Brand DNA: why ${brand.brandName} takes a ${brand.preferredWritingStyle.toLowerCase()} approach`,
      `Actionable customer checklist tied to ${input.objective}`
    ],
    ctaSuggestions: normalizeList([
      input.callToAction,
      `Explore ${input.productOrService} with ${brand.brandName}`,
      `Book a focused walkthrough for your ${brand.industry} team`
    ]).slice(0, 3),
    keywords: seedKeywords
  };
};

export const fallbackGenerateSocial = (
  brand: BrandDnaContext,
  input: SocialGenerateInput,
  charLimit: number
): SocialGenerateOutput => {
  const baseTags = filterHashtags(
    [
      ...brand.preferredHashtags,
      toHashtag(brand.industry),
      toHashtag(brand.brandName),
      "#MarketingStrategy",
      "#ContentWorkflow"
    ],
    brand.prohibitedHashtags
  ).allowed;

  let hook = "";
  let cta = "";
  let hashtags: string[] = [];
  let caption = "";

  if (input.platform === "LINKEDIN") {
    hook = `Most teams in ${brand.industry} treat "${input.brief.slice(0, 70)}" as an afterthought — here is a sharper way forward.`;
    cta = `What is your team's biggest bottleneck with ${brand.productsAndServices[0] || "this workflow"}? Share your perspective below.`;
    hashtags = baseTags.slice(0, 4);
    caption = [
      hook,
      "",
      `At ${brand.brandName}, we work closely with ${brand.targetAudience} to turn strategy into consistent execution.`,
      "",
      `Key focus for this ${input.contentType.toLowerCase()}: ${input.brief}`,
      "",
      `Built on a ${brand.communicationTone.toLowerCase()} standard — no fluff, just practical outcomes.`,
      "",
      cta,
      "",
      hashtags.join(" ")
    ].join("\n");
  } else if (input.platform === "INSTAGRAM") {
    hook = `✨ Ready to rethink how you approach ${input.brief.slice(0, 55)}?`;
    cta = `Save this post for your next sprint & tap the link in bio to explore ${brand.brandName} 👇`;
    hashtags = baseTags.slice(0, 7);
    caption = [
      hook,
      "",
      `💡 ${brand.brandName} brings ${brand.productsAndServices[0] || "smart solutions"} to ${brand.targetAudience}.`,
      `📌 ${input.brief}`,
      "",
      cta,
      "",
      hashtags.join(" ")
    ].join("\n");
  } else {
    hook = `Quick question for our ${brand.industry} community: how are you handling ${input.brief.slice(0, 60)} right now?`;
    cta = `Drop a comment with what's working for your team, or visit ${brand.brandWebsite || brand.brandName} to learn more.`;
    hashtags = baseTags.slice(0, 3);
    caption = [
      hook,
      "",
      `We've been hearing from ${brand.targetAudience} that keeping every channel aligned takes too much manual effort. That's why ${brand.brandName} focuses on ${input.brief}.`,
      "",
      cta,
      "",
      hashtags.join(" ")
    ].join("\n");
  }

  const trimmedCaption =
    caption.length > charLimit
      ? `${caption.slice(0, Math.max(0, charLimit - 3))}...`
      : caption;

  return {
    platform: input.platform,
    hook,
    caption: trimmedCaption,
    cta,
    hashtags,
    characterCount: trimmedCaption.length,
    characterLimit: charLimit
  };
};

export const fallbackGenerateBlog = (
  brand: BrandDnaContext,
  input: BlogGenerateInput
): BlogGenerateOutput => {
  const primaryKeyword = input.keywords[0] || input.topic;
  const seoTitle = `${input.topic}: A Practical ${brand.industry} Guide | ${brand.brandName}`.slice(
    0,
    70
  );
  const metaDescription =
    `Discover how ${input.targetAudience} can apply ${primaryKeyword} with ${brand.brandName}'s ${input.tone.toLowerCase()} framework for ${input.articlePurpose.toLowerCase()}.`.slice(
      0,
      160
    );

  const headings: BlogGenerateOutput["headings"] = [
    { level: "H2", text: `Why ${input.topic} Matters for ${input.targetAudience}` },
    { level: "H3", text: `Common Gaps in ${brand.industry}` },
    { level: "H2", text: `How ${brand.brandName} Approaches ${primaryKeyword}` },
    { level: "H3", text: `Step-by-Step Execution Checklist` },
    { level: "H2", text: `Measuring Impact and Next Steps` }
  ];

  const introduction = `${input.targetAudience} face increasing pressure to deliver consistent outcomes around ${input.topic}. In ${brand.industry}, teams that pair clear positioning with repeatable workflows outperform ad-hoc execution. ${brand.brandName} outlines a structured approach tailored to ${input.articlePurpose.toLowerCase()}.`;

  const body = [
    `## ${headings[0].text}`,
    `Modern marketing and product leaders cannot afford fragmented messaging. Focusing on ${primaryKeyword} ensures every touchpoint reinforces ${brand.brandDescription}`,
    `### ${headings[1].text}`,
    `Many organizations publish without unified brand guardrails, diluting their ${brand.communicationTone.toLowerCase()} voice. Defining clear standards around ${input.keywords.join(", ") || input.topic} eliminates guesswork.`,
    `## ${headings[2].text}`,
    `Using ${brand.productsAndServices.join(", ") || brand.brandName}, teams translate high-level goals into structured assets while maintaining ${brand.preferredWritingStyle.toLowerCase()}.`,
    `### ${headings[3].text}`,
    `1. Align every asset with your core audience: ${input.targetAudience}.\n2. Anchor each section around your target keywords (${input.keywords.join(", ") || input.topic}).\n3. Review clarity, readability, and CTA alignment before publishing.`,
    `## ${headings[4].text}`,
    `Track engagement, qualitative audience feedback, and conversion lift across every channel to refine future iterations.`
  ].join("\n\n");

  const conclusion = `Building durable momentum with ${input.topic} starts with clear Brand DNA and disciplined execution. When your messaging stays consistent across channels, ${input.targetAudience} recognize and trust ${brand.brandName} faster.`;
  const cta = `Ready to put this framework into action? Explore how ${brand.brandName} supports ${input.targetAudience} today.`;

  const fullText = [introduction, body, conclusion, cta].join(" ");
  const wordCount = fullText.trim().split(/\s+/).filter(Boolean).length;

  return {
    seoTitle,
    metaDescription,
    introduction,
    headings,
    body,
    conclusion,
    cta,
    keywords: normalizeList([...input.keywords, input.topic, brand.industry]),
    tags: normalizeList([brand.brandName, brand.industry, ...input.keywords]).slice(
      0,
      6
    ),
    wordCount,
    estimatedReadingMinutes: Math.max(1, Math.ceil(wordCount / 200))
  };
};

export const fallbackRepurpose = (
  brand: BrandDnaContext,
  input: RepurposeInput
): RepurposeOutput => {
  const snippet = input.sourceContent.trim().slice(0, 220);
  const titleLabel = input.sourceTitle?.trim() || `${brand.brandName} Insight`;
  const tags = filterHashtags(
    [
      ...brand.preferredHashtags,
      toHashtag(brand.industry),
      toHashtag(brand.brandName),
      "#BrandDNA"
    ],
    brand.prohibitedHashtags
  ).allowed.slice(0, 5);

  return {
    linkedinPost: [
      `${titleLabel}: Here is the core takeaway for ${brand.targetAudience}.`,
      "",
      snippet,
      "",
      `At ${brand.brandName}, we keep our ${brand.communicationTone.toLowerCase()} focus on measurable value rather than noise.`,
      "",
      `What has worked best for your team in ${brand.industry}?`,
      tags.slice(0, 3).join(" ")
    ].join("\n"),
    instagramCaption: [
      `✨ ${titleLabel}`,
      "",
      `📌 ${snippet}`,
      "",
      `Built for ${brand.targetAudience} with ${brand.brandName} 💡`,
      `👉 Save & share with your team!`,
      "",
      tags.join(" ")
    ].join("\n"),
    facebookPost: [
      `Let's talk about ${titleLabel} 👋`,
      "",
      `We put together a concise breakdown for ${brand.targetAudience}: ${snippet}`,
      "",
      `How is your team approaching this right now? Tell us in the comments!`,
      tags.slice(0, 2).join(" ")
    ].join("\n"),
    promotionalCopy: `${brand.brandName}: ${titleLabel} — ${snippet.slice(0, 140)} Explore ${brand.productsAndServices[0] || "our solution"} today.`,
    hashtags: tags,
    ctaVariations: [
      `Explore ${brand.brandName} for ${brand.targetAudience}`,
      `Read the full breakdown from ${brand.brandName}`,
      `Start your ${brand.industry} workflow with ${brand.brandName}`
    ]
  };
};

export const fallbackGenerateHashtags = (
  brand: BrandDnaContext,
  input: HashtagGenerateInput
): HashtagGenerateOutput => {
  const topicTag = toHashtag(input.topic);
  const industryTag = toHashtag(brand.industry);
  const brandTag = toHashtag(brand.brandName);

  const broadRaw = [industryTag, "#Marketing", "#DigitalStrategy", "#ContentMarketing"];
  const nicheRaw = [
    topicTag,
    `${topicTag}Strategy`,
    toHashtag(`${brand.industry}Tips`),
    "#B2BGrowth"
  ];
  const brandRaw = [...brand.preferredHashtags, brandTag, `${brandTag}Insights`];

  const broadFiltered = filterHashtags(broadRaw, brand.prohibitedHashtags);
  const nicheFiltered = filterHashtags(nicheRaw, brand.prohibitedHashtags);
  const brandFiltered = filterHashtags(brandRaw, brand.prohibitedHashtags);

  return {
    broad: broadFiltered.allowed.slice(0, 5),
    niche: nicheFiltered.allowed.slice(0, 5),
    brandSpecific: brandFiltered.allowed.slice(0, 5),
    filteredProhibitedCount:
      broadFiltered.filteredCount +
      nicheFiltered.filteredCount +
      brandFiltered.filteredCount
  };
};

export const fallbackAnalyzeSeo = (input: SeoAnalyzeInput): SeoAnalyzeOutput => {
  const titleLen = input.title.trim().length;
  const metaLen = input.metaDescription.trim().length;
  const lowerBody = input.body.toLowerCase();
  const lowerTitle = input.title.toLowerCase();

  const titleScore = titleLen >= 40 && titleLen <= 68 ? 90 : titleLen >= 20 ? 70 : 45;
  const metaScore = metaLen >= 120 && metaLen <= 165 ? 90 : metaLen >= 60 ? 70 : 45;

  const foundKeywords: string[] = [];
  const missingKeywords: string[] = [];
  for (const kw of input.targetKeywords) {
    const clean = kw.trim();
    if (!clean) continue;
    if (lowerBody.includes(clean.toLowerCase()) || lowerTitle.includes(clean.toLowerCase())) {
      foundKeywords.push(clean);
    } else {
      missingKeywords.push(clean);
    }
  }

  const headingMatches = input.body.match(/^#{2,3}\s+.+/gm) || [];
  const overallScore = Math.round(
    (titleScore +
      metaScore +
      (missingKeywords.length === 0 ? 90 : 65) +
      (headingMatches.length >= 2 ? 85 : 55)) /
      4
  );

  return {
    overallScore,
    titleAnalysis: {
      score: titleScore,
      feedback:
        titleLen >= 40 && titleLen <= 68
          ? `Title length (${titleLen} chars) sits cleanly inside the recommended 40–68 character range.`
          : `Title length is ${titleLen} characters; aim for 40–68 characters with your primary keyword early.`
    },
    metaDescriptionAnalysis: {
      score: metaScore,
      feedback:
        metaLen >= 120 && metaLen <= 165
          ? `Meta description (${metaLen} chars) is well-sized for search snippets.`
          : `Meta description is ${metaLen} characters; target 120–160 characters summarizing value and CTA.`
    },
    keywordAnalysis: {
      foundKeywords,
      missingKeywords,
      feedback:
        missingKeywords.length === 0
          ? "All target keywords appear naturally in the title or body."
          : `Consider weaving missing keywords into subheadings or body copy: ${missingKeywords.join(", ")}.`
    },
    headingStructure: {
      headingCount: headingMatches.length,
      feedback:
        headingMatches.length >= 2
          ? `Detected ${headingMatches.length} H2/H3 headings supporting scannable structure.`
          : "Add at least 2–4 H2/H3 markdown headings (## / ###) to improve scanability and SEO hierarchy."
    },
    contentOrganization: {
      feedback:
        "Break dense sections into short 2–4 sentence paragraphs with concrete takeaways and a closing CTA."
    },
    internalLinkingOpportunities: [
      "Link to your primary Brand DNA product or solution overview page",
      "Link to a related customer case study or comparison resource"
    ]
  };
};

export const fallbackLocalize = (
  brand: BrandDnaContext,
  input: LocalizeInput
): LocalizeOutput => {
  const cleanTitle = input.title?.trim() || brand.brandName;
  const cleanCta = input.cta?.trim() || `Explore ${brand.brandName}`;

  if (input.targetLanguage === "Tamil") {
    return {
      targetLanguage: "Tamil",
      localizedTitle: `${brand.brandName} — ${cleanTitle} (தமிழ் பதிப்பு)`,
      localizedContent: [
        `${brand.brandName} (${brand.industry}) வழங்கும் முக்கிய செய்தி:`,
        "",
        `இலக்கு வாசகர்கள்: ${brand.targetAudience}.`,
        `அடிப்படை செய்தி: ${input.content}`,
        "",
        `உங்கள் பிராண்ட் குரல் (${brand.communicationTone}) மாறாமல் தமிழ் வாசகர்களுக்கு ஏற்ற தெளிவான நடையில் வடிவமைக்கப்பட்டுள்ளது.`
      ].join("\n"),
      localizedCta: `இப்போதே ${brand.brandName} உடன் இணையுங்கள் — ${cleanCta}`,
      toneNotes:
        "Fallback Tamil localization: preserves original brief/CTA with Tamil framing. Configure GROQ_API_KEY for full neural translation."
    };
  }

  if (input.targetLanguage === "Hindi") {
    return {
      targetLanguage: "Hindi",
      localizedTitle: `${brand.brandName} — ${cleanTitle} (हिन्दी संस्करण)`,
      localizedContent: [
        `${brand.brandName} (${brand.industry}) की ओर से मुख्य संदेश:`,
        "",
        `लक्षित दर्शक: ${brand.targetAudience}.`,
        `मुख्य सामग्री: ${input.content}`,
        "",
        `यह सामग्री आपके ब्रांड टोन (${brand.communicationTone}) और मूल अर्थ को बनाए रखते हुए हिन्दी पाठकों के लिए तैयार की गई है।`
      ].join("\n"),
      localizedCta: `आज ही ${brand.brandName} के साथ जुड़ें — ${cleanCta}`,
      toneNotes:
        "Fallback Hindi localization: preserves original brief/CTA with Hindi framing. Configure GROQ_API_KEY for full neural translation."
    };
  }

  return {
    targetLanguage: "English",
    localizedTitle: cleanTitle,
    localizedContent: input.content,
    localizedCta: cleanCta,
    toneNotes: `Maintains ${brand.brandName}'s ${brand.communicationTone} English voice.`
  };
};
