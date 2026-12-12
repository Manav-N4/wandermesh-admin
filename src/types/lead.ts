export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Booked' | 'Approved';

export interface Lead {
  id: string; // Internal UUID
  name: string;
  gender: string;
  age?: number | string;
  phone: string;
  insta_id: string;
  occupation: string;
  trip: string;
  why_join: string;
  created_at: string;
  status: LeadStatus; // Frontend only state initially

  // Screening answers from the invite form (present once the
  // leads_screening_answers migration has been run; null on older rows).
  price_ok?: string | null;
  dates_ok?: string | null;
  solo_before?: string | null;
  confirm_timeline?: string | null;
  excites_most?: string | null;

  // First-touch attribution (leads_utm_attribution migration).
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  landing_page?: string | null;
}
