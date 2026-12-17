import React, { useCallback } from 'react';
import {
  Grid, Card, CardContent, CardHeader, Typography, Box,
  Table, TableBody, TableCell, TableHead, TableRow,
  Chip, Skeleton, LinearProgress,
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useDashboard } from '../hooks/useDashboard';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { getTransactions } from '../api/transactionApi';
import KpiCard from '../components/common/KpiCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import DemoModeBanner from '../components/common/DemoModeBanner';
import TransactionTrendChart from '../components/charts/TransactionTrendChart';
import FraudDistributionChart from '../components/charts/FraudDistributionChart';
import { formatAmount, formatNumber } from '../utils/formatters';
import { COLORS } from '../utils/constants';
import type { Transaction } from '../types/transaction';

const SectionTitle: React.FC<{ children: string }> = ({ children }) => (
  <Typography variant="h6" sx={{ fontWeight: 600 }}>
    {children}
  </Typography>
);

const Dashboard: React.FC = () => {
  const { data, loading, error, refresh } = useDashboard();
  const [recentTx, setRecentTx] = React.useState<Transaction[]>([]);
  const [recentLoading, setRecentLoading] = React.useState(true);

  const fetchRecent = useCallback(async () => {
    try {
      const result = await getTransactions({ page: 0, size: 5, sortBy: 'transactionDT', sortDir: 'desc' });
      setRecentTx(result.content);
    } catch {
      // silently ignore
    } finally {
      setRecentLoading(false);
    }
  }, []);

  React.useEffect(() => { void fetchRecent(); }, [fetchRecent]);
  useAutoRefresh(refresh, 30_000, true);

  // Couleur par taux de fraude
  const fraudRateColor = (rate: number) =>
    rate > 10 ? COLORS.fraud : rate > 5 ? '#FF9800' : COLORS.legitimate;

  // Label lisible pour les segments
  const segmentLabel = (s: string) =>
    s.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());

  // Label pour les tranches
  const binLabel: Record<string, string> = {
    low: '< $50', medium: '$50-200', high: '$200-1000', very_high: '> $1000',
  };

  if (loading && !data.summary) return <LoadingSpinner minHeight="60vh" />;
  if (error && !data.summary) return <ErrorAlert error={error} onRetry={refresh} />;

  const summary = data.summary;
  const demoMode = summary?.demoMode ?? false;

  return (
    <Box>
      {demoMode && <DemoModeBanner />}

      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <KpiCard
            title="Total Transactions"
            value={summary ? formatNumber(summary.totalTransactions) : '—'}
            icon={<AssessmentIcon />}
            accentColor={COLORS.blue}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <KpiCard
            title="Fraudes Confirmées"
            value={summary ? formatNumber(summary.fraudCount) : '—'}
            icon={<WarningAmberIcon />}
            accentColor={COLORS.fraud}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <KpiCard
            title="Légitimes"
            value={summary ? formatNumber(summary.legitimateCount) : '—'}
            icon={<CheckCircleOutlinedIcon />}
            accentColor={COLORS.legitimate}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <KpiCard
            title="Taux de Fraude"
            value={summary ? `${summary.fraudRate.toFixed(2)}%` : '—'}
            icon={<TrendingUpIcon />}
            accentColor={COLORS.accentOrange}
            subtitle="Sur transactions étiquetées"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <KpiCard
            title="Montant Total"
            value={summary ? formatAmount(summary.totalAmount) : '—'}
            icon={<AttachMoneyIcon />}
            accentColor={COLORS.blue}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <KpiCard
            title="Transactions Récentes"
            value={summary ? formatNumber(summary.recentCount) : '—'}
            icon={<AccessTimeIcon />}
            accentColor={COLORS.legitimate}
            subtitle="Dernières 24h"
          />
        </Grid>
      </Grid>

      {/* Charts row 1 */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}>
            <CardHeader title={<SectionTitle>Volume des transactions</SectionTitle>} />
            <CardContent>
              {loading ? (
                <Skeleton variant="rectangular" height={300} />
              ) : (
                <TransactionTrendChart data={data.trends} />
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}>
            <CardHeader title={<SectionTitle>Répartition fraude / légitime</SectionTitle>} />
            <CardContent>
              {loading ? (
                <Skeleton variant="rectangular" height={300} />
              ) : (
                <FraudDistributionChart data={data.distribution} />
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts row 2 — Statistiques segments + montants */}
      <Grid container spacing={3} sx={{ mb: 3 }}>

        {/* Graphique par segment */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}>
            <CardHeader title={<SectionTitle>Transactions par segment</SectionTitle>} />
            <CardContent>
              {data.segmentStats.length === 0 ? (
                <Skeleton variant="rectangular" height={220} />
              ) : (
                <Box>
                  {data.segmentStats.map((s) => (
                    <Box key={s.segment} sx={{ mb: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{segmentLabel(s.segment)}</Typography>
                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                          <Typography variant="caption" color="text.secondary">
                            {formatNumber(s.totalCount)} txns
                          </Typography>
                          <Chip label={`${s.fraudRate.toFixed(1)}% fraude`} size="small"
                            sx={{ bgcolor: fraudRateColor(s.fraudRate), color: '#fff', fontWeight: 600, fontSize: '0.7rem' }} />
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', height: 10, borderRadius: 5, overflow: 'hidden', bgcolor: '#F3F4F6' }}>
                        <Box sx={{ width: `${(s.totalCount - s.fraudCount) / s.totalCount * 100}%`, bgcolor: COLORS.legitimate }} />
                        <Box sx={{ width: `${s.fraudCount / s.totalCount * 100}%`, bgcolor: COLORS.fraud }} />
                      </Box>
                    </Box>
                  ))}
                  <Box sx={{ display: 'flex', gap: 2, mt: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: COLORS.legitimate }} />
                      <Typography variant="caption" color="text.secondary">Légitime</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: COLORS.fraud }} />
                      <Typography variant="caption" color="text.secondary">Fraude</Typography>
                    </Box>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Distribution par tranche de montant */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}>
            <CardHeader title={<SectionTitle>Distribution par tranche de montant</SectionTitle>} />
            <CardContent>
              {data.amountBinStats.length === 0 ? (
                <Skeleton variant="rectangular" height={220} />
              ) : (
                <Box>
                  {data.amountBinStats.map((b) => {
                    const maxCount = Math.max(...data.amountBinStats.map(x => x.totalCount));
                    const pct = maxCount > 0 ? (b.totalCount / maxCount) * 100 : 0;
                    return (
                      <Box key={b.bin} sx={{ mb: 2.5 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{binLabel[b.bin] ?? b.bin}</Typography>
                          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                            <Typography variant="caption" color="text.secondary">
                              {formatNumber(b.totalCount)}
                            </Typography>
                            <Chip label={`${b.fraudRate.toFixed(1)}%`} size="small"
                              sx={{ bgcolor: fraudRateColor(b.fraudRate), color: '#fff', fontWeight: 600, fontSize: '0.7rem' }} />
                          </Box>
                        </Box>
                        <LinearProgress variant="determinate" value={pct}
                          sx={{
                            height: 10, borderRadius: 5, bgcolor: '#F3F4F6',
                            '& .MuiLinearProgress-bar': { bgcolor: fraudRateColor(b.fraudRate), borderRadius: 5 }
                          }} />
                      </Box>
                    );
                  })}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Top 5 segments frauduleux */}
      <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 2, mb: 3 }}>
        <CardHeader title={<SectionTitle>Top segments — taux de fraude</SectionTitle>} />
        <CardContent sx={{ p: 0 }}>
          {data.segmentStats.length === 0 ? (
            <Box sx={{ p: 2 }}><Skeleton height={200} /></Box>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow sx={{ backgroundColor: '#F9FAFB' }}>
                  <TableCell sx={{ fontWeight: 600 }}>#</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Segment</TableCell>
                  <TableCell sx={{ fontWeight: 600 }} align="right">Total</TableCell>
                  <TableCell sx={{ fontWeight: 600 }} align="right">Fraudes</TableCell>
                  <TableCell sx={{ fontWeight: 600 }} align="right">Taux</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Répartition</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {[...data.segmentStats]
                  .sort((a, b) => b.fraudRate - a.fraudRate)
                  .slice(0, 5)
                  .map((s, i) => (
                    <TableRow key={s.segment} hover>
                      <TableCell sx={{ color: 'text.secondary' }}>{i + 1}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{segmentLabel(s.segment)}</TableCell>
                      <TableCell align="right">{formatNumber(s.totalCount)}</TableCell>
                      <TableCell align="right" sx={{ color: COLORS.fraud, fontWeight: 600 }}>
                        {formatNumber(s.fraudCount)}
                      </TableCell>
                      <TableCell align="right">
                        <Chip label={`${s.fraudRate.toFixed(2)}%`} size="small"
                          sx={{ bgcolor: fraudRateColor(s.fraudRate), color: '#fff', fontWeight: 700 }} />
                      </TableCell>
                      <TableCell sx={{ minWidth: 120 }}>
                        <Box sx={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', bgcolor: '#F3F4F6' }}>
                          <Box sx={{ width: `${(s.totalCount - s.fraudCount) / s.totalCount * 100}%`, bgcolor: COLORS.legitimate }} />
                          <Box sx={{ width: `${s.fraudCount / s.totalCount * 100}%`, bgcolor: COLORS.fraud }} />
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Recent transactions */}
      <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}>
        <CardHeader title={<SectionTitle>Dernières transactions</SectionTitle>} />
        <CardContent sx={{ p: 0 }}>
          {recentLoading ? (
            <Box sx={{ p: 2 }}>
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} height={52} sx={{ mb: 0.5 }} />
              ))}
            </Box>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow sx={{ backgroundColor: '#F9FAFB' }}>
                  <TableCell sx={{ fontWeight: 600 }}>ID</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Montant</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Segment</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Statut</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recentTx.map((tx) => (
                  <TableRow key={tx.transactionId} hover>
                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{tx.transactionId}</TableCell>
                    <TableCell>{formatAmount(tx.transactionAmt)}</TableCell>
                    <TableCell>{tx.timestamp ? new Date(tx.timestamp).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—'}</TableCell>
                    <TableCell>{tx.segment ?? '—'}</TableCell>
                    <TableCell>
                      {tx.isFraud === null ? (
                        <Chip label="Inconnu" size="small" sx={{ backgroundColor: '#E5E7EB' }} />
                      ) : tx.isFraud === 1 ? (
                        <Chip label="Fraude" size="small" color="error" />
                      ) : (
                        <Chip label="Légitime" size="small" color="success" />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {recentTx.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
                      <Typography color="text.secondary">Aucune transaction récente</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default Dashboard;
