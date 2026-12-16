export interface WordPressConnectionInput {
  siteUrl: string;
  username: string;
  applicationPassword: string;
}

export interface WordPressSiteInfo {
  siteName: string;
  siteDescription: string;
  siteUrl: string;
  restApiEnabled: boolean;
  authenticatedUser: {
    id: number;
    name: string;
    slug: string;
  };
}

export interface WordPressPublishInput {
  siteUrl: string;
  username: string;
  applicationPassword: string;
  title: string;
  contentHtml: string;
  excerpt?: string;
  slug?: string;
  status: "publish" | "draft" | "future";
  dateGmt?: string;
  tags?: string[];
}

export interface WordPressPostResult {
  externalPostId: string;
  externalPostUrl: string;
  status: string;
  publishedAt: Date;
}
