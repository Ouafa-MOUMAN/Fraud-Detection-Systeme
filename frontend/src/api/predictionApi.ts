import axiosInstance from './axiosInstance';
import type { FeatureImportance } from '../types/dashboard';

export interface PredictionRequest {
  transaction_amount: number;
  transaction_amount_bin: 'low' | 'medium' | 'high' | 'very_high';
  avg_amount_deviation_sigma: number;
  merchant_category: 'crypto_giftcard' | 'electronics' | 'grocery' | 'healthcare' | 'luxury' | 'restaurant' | 'retail' | 'travel' | 'utility';
  merchant_risk_score: 'low_risk' | 'medium_risk' | 'high_risk' | 'very_high_risk';
  merchant_category_vs_history: 'frequent_category' | 'never_before_category' | 'no_history' | 'occasional_category' | 'rare_category';
  geo_velocity_kmh: number;
  geo_velocity_bin: 'normal' | 'fast' | 'impossible';
  geo_distance_km: number;
  geo_distance_bin: 'same_location' | 'short' | 'long';
  merchant_location: 'home_city' | 'same_country' | 'neighboring_country' | 'foreign_far';
  country_consistency: number;
  ip_address_type: 'residential' | 'vpn' | 'tor' | 'datacenter';
  device_fingerprint_match: 0 | 1;
  session_duration_sec: number;
  session_duration_bin: number;
  network_carrier_type: 'mobile' | 'wifi' | 'unknown';
  cards_on_device_30d: number;
  cvv_match_status: 'match' | 'no_match' | 'not_provided';
  three_ds_auth_result: 'success' | 'failed' | 'not_used';
  tokenization_used: 0 | 1;
  failed_attempts_before_success: number;
  transaction_velocity_1h: number;
  time_of_transaction: number;
  account_credential_change_recency: number;
  card_present_cnp: 'card_present' | 'cnp';
  order_shipping_speed: 'standard' | 'express' | 'overnight' | 'digital';
  account_age_days: number;
  chargeback_history_count: number;
  customer_id?: number;
  customer_type: 'customer_based' | 'global';
}

export interface PredictionResponse {
  is_fraud: number;
  fraud_probability: number;
  threshold: number;
  model_loaded: boolean;
  feature_importance: FeatureImportance[];
}

export interface MlStatus {
  ml_service_available: boolean;
  ml_service_url: string;
}

export const predictionApi = {
  predict: (data: PredictionRequest) =>
    axiosInstance.post<PredictionResponse>('/api/predict', data, { timeout: 60000 }).then(r => r.data),

  status: () =>
    axiosInstance.get<MlStatus>('/api/predict/status').then(r => r.data),
};
