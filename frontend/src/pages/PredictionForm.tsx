import React, { useState } from 'react';
import {
    Box, Button, Card, CardContent, Chip, CircularProgress,
    FormControl, Grid, InputLabel, LinearProgress, MenuItem,
    Select, TextField, Typography, Alert, Stack, Divider, Avatar,
} from '@mui/material';
import SecurityIcon from '@mui/icons-material/Security';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HelpIcon from '@mui/icons-material/Help';
import { predictionApi, PredictionRequest, PredictionResponse } from '../api/predictionApi';

const DEFAULT: PredictionRequest = {
    transaction_amount: 85.0,
    transaction_amount_bin: 'medium',
    avg_amount_deviation_sigma: 0.5,
    merchant_category: 'retail',
    merchant_risk_score: 'low_risk',
    merchant_category_vs_history: 'frequent_category',
    geo_velocity_kmh: 0,
    geo_velocity_bin: 'normal',
    geo_distance_km: 2,
    geo_distance_bin: 'same_location',
    merchant_location: 'home_city',
    country_consistency: 1.0,
    ip_address_type: 'residential',
    device_fingerprint_match: 1,
    session_duration_sec: 180,
    session_duration_bin: 2,
    network_carrier_type: 'wifi',
    cards_on_device_30d: 1,
    cvv_match_status: 'match',
    three_ds_auth_result: 'success',
    tokenization_used: 1,
    failed_attempts_before_success: 0,
    transaction_velocity_1h: 1,
    time_of_transaction: 14,
    account_credential_change_recency: 180,
    card_present_cnp: 'cnp',
    order_shipping_speed: 'standard',
    account_age_days: 730,
    chargeback_history_count: 0,
    customer_type: 'customer_based',
};

// ── Composants utilitaires ────────────────────────────────────────────────────

const SectionHeader: React.FC<{ icon: React.ReactNode; title: string; color: string }> = ({ icon, title, color }) => (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2.5 }}>
        <Avatar sx={{ bgcolor: color, width: 36, height: 36 }}>{icon}</Avatar>
        <Typography variant="subtitle1" color="text.primary" sx={{ fontWeight: 700 }}>{title}</Typography>
    </Stack>
);

const SelField: React.FC<{ label: string; value: string; onChange: (v: string) => void; options: string[]; fullWidth?: boolean }> =
    ({ label, value, onChange, options, fullWidth }) => (
        <FormControl size="small" fullWidth={fullWidth !== false}>
            <InputLabel>{label}</InputLabel>
            <Select value={value} label={label} onChange={e => onChange(e.target.value)}>
                {options.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}
            </Select>
        </FormControl>
    );

const NumField: React.FC<{ label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }> =
    ({ label, value, onChange, min, max, step = 1 }) => (
        <TextField fullWidth size="small" label={label} type="number"
            value={value} slotProps={{ htmlInput: { min, max, step } }}
            onChange={e => onChange(parseFloat(e.target.value) || 0)} />
    );

// ── Page principale ───────────────────────────────────────────────────────────

export default function PredictionForm() {
    const [form, setForm] = useState<PredictionRequest>(DEFAULT);
    const [result, setResult] = useState<PredictionResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const set = (field: keyof PredictionRequest, value: unknown) =>
        setForm(prev => ({ ...prev, [field]: value }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setResult(null);
        try {
            setResult(await predictionApi.predict(form));
        } catch {
            setError('Service ML inaccessible. Vérifiez que le service tourne sur le port 8000.');
        } finally {
            setLoading(false);
        }
    };

    const prob = result?.fraud_probability ?? -1;
    const riskLevel = prob < 0 ? null : prob < 0.3 ? 'low' : prob < 0.6 ? 'medium' : 'high';
    const riskColor = riskLevel === 'high' ? '#F44336' : riskLevel === 'medium' ? '#FF9800' : '#4CAF50';

    return (
        <Box sx={{ maxWidth: 900, mx: 'auto' }}>

            {/* ── En-tête ── */}
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 3 }}>
                <Avatar sx={{ bgcolor: '#1A2035', width: 48, height: 48 }}>
                    <AnalyticsIcon />
                </Avatar>
                <Box>
                    <Typography variant="h5" sx={{ fontWeight: 700 }}>Analyse de fraude</Typography>
                    <Typography variant="body2" color="text.secondary">
                        Modèle Random Forest · {(0.5961 * 100).toFixed(1)}% seuil de décision · ROC-AUC 0.998
                    </Typography>
                </Box>
            </Stack>

            {/* ── Résultat ── */}
            {result && (
                <Card sx={{ mb: 3, border: `2px solid ${riskColor}`, borderRadius: 3, overflow: 'visible' }}>
                    <CardContent>
                        <Grid container spacing={2} sx={{ alignItems: 'center' }}>
                            <Grid size={{ xs: 12, sm: 'auto' }}>
                                <Avatar sx={{ bgcolor: riskColor, width: 56, height: 56, mx: 'auto' }}>
                                    {result.is_fraud === 1
                                        ? <WarningAmberIcon sx={{ fontSize: 30 }} />
                                        : result.is_fraud === 0
                                            ? <CheckCircleIcon sx={{ fontSize: 30 }} />
                                            : <HelpIcon sx={{ fontSize: 30 }} />}
                                </Avatar>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 'grow' }}>
                                <Typography variant="h6" color={riskColor} sx={{ fontWeight: 700 }}>
                                    {result.is_fraud === 1 ? 'TRANSACTION FRAUDULEUSE'
                                        : result.is_fraud === 0 ? 'TRANSACTION LÉGITIME'
                                            : 'SERVICE ML INDISPONIBLE'}
                                </Typography>
                                <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mt: 0.5 }}>
                                    <Typography variant="body2" color="text.secondary">
                                        Probabilité de fraude
                                    </Typography>
                                    <Typography variant="h6" color={riskColor} sx={{ fontWeight: 800 }}>
                                        {prob >= 0 ? `${(prob * 100).toFixed(1)}%` : 'N/A'}
                                    </Typography>
                                    <Chip label={riskLevel === 'high' ? 'Risque élevé' : riskLevel === 'medium' ? 'Risque modéré' : 'Risque faible'}
                                        size="small"
                                        sx={{ bgcolor: riskColor, color: '#fff', fontWeight: 600 }} />
                                </Stack>
                                {prob >= 0 && (
                                    <Box sx={{ mt: 1.5 }}>
                                        <LinearProgress variant="determinate" value={prob * 100}
                                            sx={{
                                                height: 8, borderRadius: 4,
                                                bgcolor: '#E5E7EB',
                                                '& .MuiLinearProgress-bar': { bgcolor: riskColor, borderRadius: 4 }
                                            }} />
                                        <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 0.5 }}>
                                            <Typography variant="caption" color="text.secondary">0%</Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                Seuil : {(result.threshold * 100).toFixed(1)}%
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">100%</Typography>
                                        </Stack>
                                    </Box>
                                )}
                            </Grid>
                            <Grid size={{ xs: 12, sm: 'auto' }}>
                                <Chip label={result.model_loaded ? '✓ Modèle réel' : '⚠ Mode mock'}
                                    variant="outlined" size="small"
                                    color={result.model_loaded ? 'success' : 'warning'} />
                            </Grid>
                        </Grid>

                        {/* ── Feature Importance ── */}
                        {result.feature_importance && result.feature_importance.length > 0 && (
                            <>
                                <Divider sx={{ my: 2 }} />
                                <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 700 }}>
                                    🔍 Top 5 — Facteurs déterminants
                                </Typography>
                                {result.feature_importance.slice(0, 5).map((f, i) => {
                                    const maxImp = result.feature_importance[0].importance;
                                    const pct = maxImp > 0 ? (f.importance / maxImp) * 100 : 0;
                                    const barColor = i === 0 ? riskColor : i === 1 ? '#FF9800' : '#90A4AE';
                                    return (
                                        <Box key={f.feature} sx={{ mb: 1.5 }}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4 }}>
                                                <Typography variant="body2"
                                                    sx={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '0.8rem' }}>
                                                    {f.feature}
                                                </Typography>
                                                <Typography variant="body2" color={barColor} sx={{ fontWeight: 700 }}>
                                                    {(f.importance * 100).toFixed(2)}%
                                                </Typography>
                                            </Box>
                                            <LinearProgress variant="determinate" value={pct}
                                                sx={{
                                                    height: 8, borderRadius: 4, bgcolor: '#F3F4F6',
                                                    '& .MuiLinearProgress-bar': { bgcolor: barColor, borderRadius: 4 }
                                                }} />
                                        </Box>
                                    );
                                })}
                            </>
                        )}
                    </CardContent>
                </Card>
            )}

            {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

            {/* ── Formulaire ── */}
            <form onSubmit={handleSubmit}>
                <Stack spacing={3}>

                    {/* Section 1 — Transaction */}
                    <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 3 }}>
                        <CardContent>
                            <SectionHeader icon={<ShoppingCartIcon sx={{ fontSize: 20 }} />}
                                title="Transaction" color="#2196F3" />
                            <Grid container spacing={2}>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <NumField label="Montant (€)" value={form.transaction_amount}
                                        onChange={v => set('transaction_amount', v)} min={0} step={0.01} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <SelField label="Tranche montant" value={form.transaction_amount_bin}
                                        onChange={v => set('transaction_amount_bin', v)}
                                        options={['low', 'medium', 'high', 'very_high']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <NumField label="Déviation (σ)" value={form.avg_amount_deviation_sigma}
                                        onChange={v => set('avg_amount_deviation_sigma', v)} step={0.1} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <SelField label="Catégorie marchant" value={form.merchant_category}
                                        onChange={v => set('merchant_category', v)}
                                        options={['crypto_giftcard', 'electronics', 'grocery', 'healthcare', 'luxury', 'restaurant', 'retail', 'travel', 'utility']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <SelField label="Risque marchant" value={form.merchant_risk_score}
                                        onChange={v => set('merchant_risk_score', v)}
                                        options={['low_risk', 'medium_risk', 'high_risk', 'very_high_risk']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <SelField label="Catégorie vs historique" value={form.merchant_category_vs_history}
                                        onChange={v => set('merchant_category_vs_history', v)}
                                        options={['frequent_category', 'never_before_category', 'no_history', 'occasional_category', 'rare_category']} />
                                </Grid>
                            </Grid>
                        </CardContent>
                    </Card>

                    {/* Section 2 — Géolocalisation */}
                    <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 3 }}>
                        <CardContent>
                            <SectionHeader icon={<LocationOnIcon sx={{ fontSize: 20 }} />}
                                title="Géolocalisation" color="#9C27B0" />
                            <Grid container spacing={2}>
                                <Grid size={{ xs: 6, sm: 3 }}>
                                    <NumField label="Vitesse (km/h)" value={form.geo_velocity_kmh}
                                        onChange={v => set('geo_velocity_kmh', v)} min={0} />
                                </Grid>
                                <Grid size={{ xs: 6, sm: 3 }}>
                                    <SelField label="Vitesse bin" value={form.geo_velocity_bin}
                                        onChange={v => set('geo_velocity_bin', v)}
                                        options={['normal', 'fast', 'impossible']} />
                                </Grid>
                                <Grid size={{ xs: 6, sm: 3 }}>
                                    <NumField label="Distance (km)" value={form.geo_distance_km}
                                        onChange={v => set('geo_distance_km', v)} min={0} />
                                </Grid>
                                <Grid size={{ xs: 6, sm: 3 }}>
                                    <SelField label="Distance bin" value={form.geo_distance_bin}
                                        onChange={v => set('geo_distance_bin', v)}
                                        options={['same_location', 'short', 'long']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <SelField label="Localisation marchant" value={form.merchant_location}
                                        onChange={v => set('merchant_location', v)}
                                        options={['home_city', 'same_country', 'neighboring_country', 'foreign_far']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <NumField label="Cohérence pays (0–1)" value={form.country_consistency}
                                        onChange={v => set('country_consistency', v)} min={0} max={1} step={0.1} />
                                </Grid>
                            </Grid>
                        </CardContent>
                    </Card>

                    {/* Section 3 — Sécurité */}
                    <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 3 }}>
                        <CardContent>
                            <SectionHeader icon={<SecurityIcon sx={{ fontSize: 20 }} />}
                                title="Sécurité & Authentification" color="#F44336" />
                            <Grid container spacing={2}>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <SelField label="Type IP" value={form.ip_address_type}
                                        onChange={v => set('ip_address_type', v)}
                                        options={['residential', 'vpn', 'tor', 'datacenter']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <SelField label="Empreinte appareil" value={String(form.device_fingerprint_match)}
                                        onChange={v => set('device_fingerprint_match', Number(v))}
                                        options={['1', '0']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <SelField label="Réseau" value={form.network_carrier_type}
                                        onChange={v => set('network_carrier_type', v)}
                                        options={['mobile', 'wifi', 'unknown']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 3 }}>
                                    <SelField label="CVV" value={form.cvv_match_status}
                                        onChange={v => set('cvv_match_status', v)}
                                        options={['match', 'no_match', 'not_provided']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 3 }}>
                                    <SelField label="3DS Auth" value={form.three_ds_auth_result}
                                        onChange={v => set('three_ds_auth_result', v)}
                                        options={['success', 'failed', 'not_used']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 3 }}>
                                    <SelField label="Tokenisation" value={String(form.tokenization_used)}
                                        onChange={v => set('tokenization_used', Number(v))}
                                        options={['1', '0']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 3 }}>
                                    <NumField label="Tentatives échouées" value={form.failed_attempts_before_success}
                                        onChange={v => set('failed_attempts_before_success', v)} min={0} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <NumField label="Durée session (sec)" value={form.session_duration_sec}
                                        onChange={v => set('session_duration_sec', v)} min={0} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <NumField label="Cartes sur appareil (30j)" value={form.cards_on_device_30d}
                                        onChange={v => set('cards_on_device_30d', v)} min={0} />
                                </Grid>
                            </Grid>
                        </CardContent>
                    </Card>

                    {/* Section 4 — Compte client */}
                    <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 3 }}>
                        <CardContent>
                            <SectionHeader icon={<AccountCircleIcon sx={{ fontSize: 20 }} />}
                                title="Profil client" color="#4CAF50" />
                            <Grid container spacing={2}>
                                <Grid size={{ xs: 12, sm: 3 }}>
                                    <NumField label="Ancienneté (jours)" value={form.account_age_days}
                                        onChange={v => set('account_age_days', v)} min={0} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 3 }}>
                                    <NumField label="Chargebacks" value={form.chargeback_history_count}
                                        onChange={v => set('chargeback_history_count', v)} min={0} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 3 }}>
                                    <NumField label="Vélocité (1h)" value={form.transaction_velocity_1h}
                                        onChange={v => set('transaction_velocity_1h', v)} min={0} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 3 }}>
                                    <NumField label="Heure (0–23)" value={form.time_of_transaction}
                                        onChange={v => set('time_of_transaction', v)} min={0} max={23} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <NumField label="Modif. credentials (jours)" value={form.account_credential_change_recency}
                                        onChange={v => set('account_credential_change_recency', v)} min={0} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <SelField label="Type de paiement" value={form.card_present_cnp}
                                        onChange={v => set('card_present_cnp', v)}
                                        options={['card_present', 'cnp']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <SelField label="Livraison" value={form.order_shipping_speed}
                                        onChange={v => set('order_shipping_speed', v)}
                                        options={['standard', 'express', 'overnight', 'digital']} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <SelField label="Type client" value={form.customer_type}
                                        onChange={v => set('customer_type', v)}
                                        options={['customer_based', 'global']} />
                                </Grid>
                            </Grid>
                        </CardContent>
                    </Card>

                    {/* Boutons */}
                    <Stack direction="row" spacing={2}>
                        <Button type="submit" variant="contained" size="large" disabled={loading}
                            startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <AnalyticsIcon />}
                            sx={{
                                px: 4, py: 1.5, fontWeight: 700, borderRadius: 2, fontSize: 15,
                                background: 'linear-gradient(135deg, #1A2035 0%, #2d3a5c 100%)',
                                '&:hover': { background: 'linear-gradient(135deg, #2d3a5c 0%, #1A2035 100%)' }
                            }}>
                            {loading ? 'Analyse en cours...' : 'Analyser la transaction'}
                        </Button>
                        <Button type="button" variant="outlined" size="large"
                            onClick={() => { setForm(DEFAULT); setResult(null); setError(null); }}
                            sx={{ px: 3, borderRadius: 2 }}>
                            Réinitialiser
                        </Button>
                    </Stack>

                </Stack>
            </form>
        </Box>
    );
}
