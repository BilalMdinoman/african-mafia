export type FeedItem = {
  id: string;
  time: string;
  tag: string;
  body: string;
  tone?: "neutral" | "positive" | "caution" | "risk";
};

export type SocialClubData = {
  regime: { value: string; hint: string; tone: "positive" | "caution" | "risk" | "neutral" };
  intake: { value: string; hint: string; tone: "positive" | "caution" | "risk" | "neutral" };
  members: { value: string; hint: string; tone: "positive" | "caution" | "risk" | "neutral" };
  health: { value: string; hint: string; tone: "positive" | "caution" | "risk" | "neutral" };
  feed: FeedItem[];
};