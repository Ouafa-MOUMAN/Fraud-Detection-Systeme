import React, { useEffect, useState, useCallback } from 'react';
import {
    Box, Card, Chip,
    IconButton, LinearProgress, Stack, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow, TablePagination,
    Typography, Alert, Button, Avatar, Collapse,
} from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import axiosInstance from '../api/axiosInstance';

interface HistoryEntry {
    id: string;
    createdAt: string;
    isFraud: number;
    fraudProbability: number;
    threshold: number;
    modelLoaded: boolean;
    transactionAmount: number;
    transactionAmountBin: string;
    merchantCategory: string;
    merchantRiskScore: string;
    ipAddressType: string;
    geoVelocityBin: string;
    cvvMatchStatus: string;
    threeDsAuthResult: string;
    featureImportance: { feature: string; importance: number; value?: number }[];
}

interface PagedResponse {
    content: HistoryEntry[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
}

interface Stats {
    total: number;
    frauds: number;
    legitimes: number;
    fraudRate: number;
}

const riskColor = (p: number) => p > 0.596 ? '#F44336' : p > 0.3 ? '#FF9800' : '#4CAF50';

export default function PredictionHistory() {
    const [data, setData] = useState<PagedResponse | null>(null);
    const [stats, setStats] = useState<Stats | null>(null);
    const [page, setPage] = useState(0);
    const [size, setSize] = useState(10);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [histRes, statsRes] = await Promise.all([
                axiosInstance.get<PagedResponse>(`/api/predict/history?page=${page}&size=${size}`),
                axiosInstance.get<Stats>('/api/predict/history/stats'),
            ]);
            setData(histRes.data);
            setStats(statsRes.data);
        } catch {
            setError('Impossible de charger l\'historique.');
        } finally {
            setLoading(false);
        }
    }, [page, size]);

    useEffect(() => { void load(); }, [load]);

    const handleClear = async () => {
        if (!window.confirm('Supprimer tout l\'historique ?')) return;
        await axiosInstance.delete('/api/predict/history');
        void load();
    };

    const formatDate = (iso: string) =>
        new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' });

    return (
        <Box sx={{ maxWidth: 1100, mx: 'auto' }}>

            {/* En-tête */}
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                    <Avatar sx={{ bgcolor: '#1A2035', width: 48, height: 48 }}>
                        <HistoryIcon />
                    </Avatar>
                    <Box>
                        <Typography variant="h5" sx={{ fontWeight: 700 }}>Historique des analyses</Typography>
                        <Typography variant="body2" color="text.secondary">
                            Toutes les prédictions effectuées via le formulaire
                        </Typography>
                    </Box>
                </Stack>
                <Button variant="outlined" color="error" startIcon={<DeleteSweepIcon />}
                    onClick={handleClear} size="small">
                    Vider
                </Button>
            </Stack>

            {/* Stats rapides */}
            {stats && (
                <Stack direction="row" spacing={2} sx={{ mb: 3, flexWrap: 'wrap' }}>
                    <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 2, px: 2, py: 1.5, minWidth: 130 }}>
                        <Typography variant="caption" color="text.secondary">Total analyses</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 700 }}>{stats.total}</Typography>
                    </Card>
                    <Card elevation={0} sx={{ border: '1px solid #F44336', borderRadius: 2, px: 2, py: 1.5, minWidth: 130 }}>
                        <Typography variant="caption" color="text.secondary">Fraudes détectées</Typography>
                        <Typography variant="h5" color="error" sx={{ fontWeight: 700 }}>{stats.frauds}</Typography>
                    </Card>
                    <Card elevation={0} sx={{ border: '1px solid #4CAF50', borderRadius: 2, px: 2, py: 1.5, minWidth: 130 }}>
                        <Typography variant="caption" color="text.secondary">Légitimes</Typography>
                        <Typography variant="h5" color="success.main" sx={{ fontWeight: 700 }}>{stats.legitimes}</Typography>
                    </Card>
                    <Card elevation={0} sx={{ border: '1px solid #FF9800', borderRadius: 2, px: 2, py: 1.5, minWidth: 130 }}>
                        <Typography variant="caption" color="text.secondary">Taux de fraude</Typography>
                        <Typography variant="h5" color="warning.main" sx={{ fontWeight: 700 }}>{stats.fraudRate}%</Typography>
                    </Card>
                </Stack>
            )}

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}>
                {loading && <LinearProgress />}

                <TableContainer>
                    <Table size="small">
                        <TableHead>
                            <TableRow sx={{ backgroundColor: '#F9FAFB' }}>
                                <TableCell sx={{ fontWeight: 600, width: 40 }} />
                                <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>Montant</TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>Catégorie</TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>IP</TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>CVV</TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>Probabilité</TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>Verdict</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {!loading && data?.content.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                                        <Typography color="text.secondary">
                                            Aucune analyse effectuée. Utilisez le formulaire "Analyse Fraudes".
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            )}
                            {data?.content.map(entry => (
                                <React.Fragment key={entry.id}>
                                    <TableRow hover sx={{ cursor: 'pointer' }}
                                        onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}>
                                        <TableCell>
                                            <IconButton size="small">
                                                {expandedId === entry.id ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                                            </IconButton>
                                        </TableCell>
                                        <TableCell sx={{ fontSize: '0.8rem' }}>{formatDate(entry.createdAt)}</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>{entry.transactionAmount.toFixed(2)} €</TableCell>
                                        <TableCell>
                                            <Chip label={entry.merchantCategory} size="small" variant="outlined" />
                                        </TableCell>
                                        <TableCell>
                                            <Chip label={entry.ipAddressType} size="small"
                                                sx={{ bgcolor: ['tor', 'vpn'].includes(entry.ipAddressType) ? '#FEE2E2' : '#F3F4F6' }} />
                                        </TableCell>
                                        <TableCell>
                                            <Chip label={entry.cvvMatchStatus} size="small"
                                                sx={{ bgcolor: entry.cvvMatchStatus === 'match' ? '#DCFCE7' : '#FEE2E2' }} />
                                        </TableCell>
                                        <TableCell>
                                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                                <Typography variant="body2"
                                                    color={riskColor(entry.fraudProbability)} sx={{ fontWeight: 700 }}>
                                                    {(entry.fraudProbability * 100).toFixed(1)}%
                                                </Typography>
                                                <LinearProgress variant="determinate"
                                                    value={entry.fraudProbability * 100}
                                                    sx={{
                                                        width: 60, height: 6, borderRadius: 3, bgcolor: '#F3F4F6',
                                                        '& .MuiLinearProgress-bar': { bgcolor: riskColor(entry.fraudProbability) }
                                                    }} />
                                            </Stack>
                                        </TableCell>
                                        <TableCell>
                                            {entry.isFraud === 1 ? (
                                                <Chip icon={<WarningAmberIcon />} label="Fraude" size="small" color="error" />
                                            ) : (
                                                <Chip icon={<CheckCircleIcon />} label="Légitime" size="small" color="success" />
                                            )}
                                        </TableCell>
                                    </TableRow>

                                    {/* Ligne expandable — feature importance */}
                                    <TableRow>
                                        <TableCell colSpan={8} sx={{ p: 0, border: 0 }}>
                                            <Collapse in={expandedId === entry.id} timeout="auto">
                                                <Box sx={{ px: 3, py: 2, bgcolor: '#FAFAFA', borderBottom: '1px solid #E5E7EB' }}>
                                                    <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 700 }}>
                                                        🔍 Facteurs déterminants
                                                    </Typography>
                                                    {entry.featureImportance && entry.featureImportance.length > 0 ? (
                                                        entry.featureImportance.slice(0, 5).map((f, i) => {
                                                            const max = entry.featureImportance[0].importance;
                                                            const pct = max > 0 ? (f.importance / max) * 100 : 0;
                                                            const color = i === 0 ? riskColor(entry.fraudProbability) : i < 3 ? '#FF9800' : '#90A4AE';
                                                            return (
                                                                <Box key={f.feature} sx={{ mb: 1 }}>
                                                                    <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.3 }}>
                                                                        <Typography variant="caption" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>
                                                                            {f.feature}
                                                                        </Typography>
                                                                        <Typography variant="caption" color={color} sx={{ fontWeight: 700 }}>
                                                                            {(f.importance * 100).toFixed(2)}%
                                                                        </Typography>
                                                                    </Stack>
                                                                    <LinearProgress variant="determinate" value={pct}
                                                                        sx={{
                                                                            height: 6, borderRadius: 3, bgcolor: '#E5E7EB',
                                                                            '& .MuiLinearProgress-bar': { bgcolor: color }
                                                                        }} />
                                                                </Box>
                                                            );
                                                        })
                                                    ) : (
                                                        <Typography variant="caption" color="text.secondary">
                                                            Pas de données d'importance disponibles.
                                                        </Typography>
                                                    )}
                                                </Box>
                                            </Collapse>
                                        </TableCell>
                                    </TableRow>
                                </React.Fragment>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>

                <TablePagination
                    component="div"
                    count={data?.totalElements ?? 0}
                    page={page}
                    onPageChange={(_, p) => setPage(p)}
                    rowsPerPage={size}
                    onRowsPerPageChange={e => { setSize(Number(e.target.value)); setPage(0); }}
                    rowsPerPageOptions={[10, 20, 50]}
                    labelRowsPerPage="Lignes / page"
                    labelDisplayedRows={({ from, to, count }) => `${from}–${to} sur ${count}`}
                />
            </Card>
        </Box>
    );
}
