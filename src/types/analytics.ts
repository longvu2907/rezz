export type AnalyticsEvent = 
  | 'fund_search'
  | 'fund_selected'
  | 'fund_removed'
  | 'preset_applied'
  | 'preset_saved'
  | 'range_changed'
  | 'card_focused'
  | 'cta_opened'
  | 'cta_amount_chosen'
  | 'cta_method_selected'
  | 'cta_submitted';

export interface AnalyticsPayload {
  event: AnalyticsEvent;
  data?: Record<string, any>;
  timestamp: number;
}