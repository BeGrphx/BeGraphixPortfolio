/** Props sent to analytics sinks. Keep values serializable and non-PII. */
export type AnalyticsProps = Record<
  string,
  string | number | boolean | null | undefined
>;

export type AnalyticsEventName =
  | "session_start"
  | "page_view"
  | "page_leave"
  | "engagement_heartbeat"
  | "scroll_depth"
  | "click"
  | "outbound_click"
  | "nav_click"
  | "cta_click"
  | "filter_change"
  | "language_change"
  | "project_card_click"
  | "project_card_hover"
  | "chapter_nav_click"
  | "chapter_view"
  | "lightbox_open"
  | "lightbox_nav"
  | "lightbox_close"
  | "video_play"
  | "video_pause"
  | "video_progress"
  | "video_ended"
  | "video_fullscreen"
  | "video_mute"
  | "search_intent"
  | "error"
  | "web_vital"
  | "rage_click"
  | "dead_click"
  | "copy"
  | "visibility_hidden"
  | "visibility_visible"
  | "return_visitor";

export interface AnalyticsContextSnapshot {
  sessionId: string;
  visitorId: string;
  locale: string;
  path: string;
  referrer: string;
  viewport: string;
  device: "mobile" | "tablet" | "desktop";
  isReturnVisitor: boolean;
}
