import React, { useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { DollarSign, Shield, TrendingUp, UserRound } from 'lucide-react';
import { stats, statsIntro, statsTrustEyebrow, trustPoints } from '../../../data/homeSections';
import { containerVariants, itemVariants } from './homeMotion';
import { getEthPrice } from '../../../shared/api/ethPrice';

function StatLeadingGraphic({ stat }) {
  const className = 'h-10 w-10 shrink-0 text-brand-cyan sm:h-11 sm:w-11';
  const stroke = 1.35;

  if (stat.leading === 'dollar-up') {
    return (
      <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center text-brand-cyan sm:h-11 sm:w-11" aria-hidden>
        <DollarSign className="h-8 w-8 sm:h-9 sm:w-9" strokeWidth={stroke} />
        <TrendingUp className="absolute -right-0.5 -top-0.5 h-4 w-4 sm:h-[1.125rem] sm:w-[1.125rem]" strokeWidth={2.25} />
      </span>
    );
  }

  if (stat.leading === 'user-shield') {
    return (
      <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center text-brand-cyan sm:h-11 sm:w-11" aria-hidden>
        <UserRound className="h-9 w-9 sm:h-10 sm:w-10" strokeWidth={stroke} />
        <Shield className="absolute -bottom-0.5 -right-0.5 h-[1.125rem] w-[1.125rem] sm:h-5 sm:w-5" strokeWidth={2} />
      </span>
    );
  }

  const Icon = stat.icon;
  return <Icon className={className} strokeWidth={stroke} aria-hidden />;
}

const HomeStatsTrustSection = () => {
  const reduceMotion = useReducedMotion();
  const [ethPrice, setEthPrice] = useState(null);
  const [ethStatus, setEthStatus] = useState('loading');

  useEffect(() => {
    let isMounted = true;
    let intervalId = null;

    const fetchEthPrice = async () => {
      try {
        const priceData = await getEthPrice();
        if (isMounted) {
          setEthPrice(priceData);
          setEthStatus('success');
        }
      } catch (error) {
        if (isMounted) {
          console.error('Failed to fetch ETH price:', error);
          setEthStatus('error');
        }
      }
    };

    // Fetch immediately
    fetchEthPrice();

    // Set up polling every 10 seconds as per requirements
    intervalId = setInterval(fetchEthPrice, 10000);

    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  // Helper function to convert USD to ETH
  const convertToETH = (usdAmount) => {
    if (!ethPrice || !ethPrice.price) return null;
    const ethAmount = usdAmount / ethPrice.price;
    return ethAmount.toFixed(4);
  };

  // Helper function to extract numeric value from stat.value (e.g., "$2B+" -> 2000000000)
  const parseStatValue = (valueStr) => {
    if (typeof valueStr !== 'string') return null;
    
    const match = valueStr.match(/([0-9.]+)([KMB]?)/i);
    if (!match) return null;

    let num = parseFloat(match[1]);
    const multiplier = match[2];

    if (multiplier === 'K') num *= 1000;
    else if (multiplier === 'M') num *= 1000000;
    else if (multiplier === 'B') num *= 1000000000;

    return num;
  };

  const liquidityStat = stats.find((stat) => stat.label.includes('Liquidity'));
  const liquidityUsd = liquidityStat ? parseStatValue(liquidityStat.value) : null;
  const liquidityEth = liquidityUsd && ethPrice ? convertToETH(liquidityUsd) : null;

  return (
    <section className="border-b border-white/[0.06] px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
      <motion.div
        className="mx-auto max-w-7xl"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-80px' }}
      >
        <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-brand-bg-panel/50 shadow-glass backdrop-blur-md sm:rounded-3xl">
          <div className="px-5 py-8 sm:px-8 sm:py-9 md:px-10 md:py-10">
            <motion.p
              variants={itemVariants}
              className="text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-gold-light sm:text-xs"
            >
              {statsTrustEyebrow}
            </motion.p>

            <motion.div
              variants={itemVariants}
              className="mt-6 overflow-hidden rounded-xl border border-white/[0.06] bg-brand-bg-base/35 sm:mt-7"
            >
              <div className="flex flex-col divide-y divide-white/[0.07] md:flex-row md:divide-x md:divide-y-0">
                {stats.map((stat, index) => {
                  const numericValue = parseStatValue(stat.value);
                  const ethValue = numericValue && ethPrice ? convertToETH(numericValue) : null;
                  const showEth = Boolean(numericValue && ethValue && stat.label.includes('Liquidity'));

                  return (
                    <motion.div
                      key={stat.label}
                      className="flex flex-1 flex-row items-center gap-4 px-4 py-5 sm:gap-5 sm:px-5 sm:py-6 md:py-6"
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-20px' }}
                      transition={{ duration: 0.35, delay: reduceMotion ? 0 : index * 0.04 }}
                      whileHover={reduceMotion ? undefined : { y: -1 }}
                    >
                      <StatLeadingGraphic stat={stat} />
                      <div className="min-w-0 text-left">
                        <div className="text-xl font-bold tabular-nums tracking-tight text-brand-cyan sm:text-2xl md:text-[1.65rem]">
                          {stat.value}
                        </div>
                        <div className="mt-0.5 text-xs leading-snug text-brand-ink-secondary sm:text-sm">
                          {stat.label}
                          {showEth && (
                            <span className="ml-1.5 inline-flex items-center rounded-full border border-white/[0.12] bg-white/[0.03] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-ink-muted sm:text-[11px]">
                              Live ETH
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div className="border-t border-white/[0.06] bg-brand-bg-base/40 px-4 pb-5 pt-5 sm:px-5 sm:pb-6 sm:pt-6">
                <div className="relative overflow-hidden rounded-2xl border border-brand-cyan/25 bg-[radial-gradient(circle_at_12%_15%,rgba(0,214,255,0.18),transparent_45%),radial-gradient(circle_at_92%_88%,rgba(237,194,99,0.2),transparent_38%),linear-gradient(135deg,rgba(4,16,38,0.96),rgba(8,26,52,0.92))] px-4 py-4 shadow-[0_16px_38px_rgba(0,0,0,0.35)] sm:px-5 sm:py-5">
                  <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-brand-cyan/20 blur-2xl" />
                  <div className="pointer-events-none absolute -bottom-8 left-10 h-20 w-20 rounded-full bg-brand-gold/20 blur-2xl" />

                  <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-brand-cyan sm:text-[11px]">
                        ETH liquidity spotlight
                      </p>
                      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-brand-ink-secondary sm:text-[15px]">
                        Live conversion of the liquidity capacity metric, refreshed every 10 seconds.
                      </p>
                      {ethStatus === 'success' && ethPrice?.price ? (
                        <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-brand-ink-secondary">
                          <span className={ethPrice.up ? 'text-emerald-300' : 'text-rose-300'}>
                            {ethPrice.up ? '▲' : '▼'} {Math.abs(ethPrice.change24h || 0).toFixed(2)}%
                          </span>
                          <span>24h movement</span>
                        </p>
                      ) : null}
                    </div>

                    <div className="rounded-xl border border-white/[0.14] bg-white/[0.05] px-4 py-3 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:min-w-[280px] sm:text-right">
                      {ethStatus === 'success' && liquidityEth ? (
                        <>
                          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-ink-muted">Liquidity Equivalent</p>
                          <p className="mt-1 text-2xl font-bold tabular-nums text-brand-gold-light sm:text-[2rem]">
                            ETH {liquidityEth}
                          </p>
                          <p className="mt-1 text-xs text-brand-ink-muted">
                            $ {liquidityUsd?.toLocaleString?.() || '2,000,000,000'} at ${ethPrice?.price?.toLocaleString?.()} / ETH
                          </p>
                        </>
                      ) : ethStatus === 'loading' ? (
                        <p className="text-sm font-medium text-brand-ink-secondary">Loading ETH price...</p>
                      ) : (
                        <p className="text-sm font-medium text-brand-ink-secondary">ETH conversion unavailable</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              variants={itemVariants}
              className="mt-6 grid auto-rows-fr gap-4 sm:mt-7 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5"
            >
              {trustPoints.map((item) => (
                <motion.article
                  key={item.title}
                  variants={itemVariants}
                  className="flex h-full flex-col items-center rounded-2xl border border-white/[0.08] bg-brand-bg-raised/40 px-4 py-6 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-sm transition-colors hover:border-white/[0.12] sm:px-5 sm:py-7"
                  whileHover={reduceMotion ? undefined : { y: -2 }}
                >
                  <item.icon
                    className="mb-4 h-11 w-11 shrink-0 text-brand-gold sm:mb-5 sm:h-[3.25rem] sm:w-[3.25rem]"
                    strokeWidth={1.12}
                    aria-hidden
                  />
                  <h3 className="mb-2 text-sm font-bold text-white sm:text-base">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-brand-ink-secondary sm:text-sm">{item.body}</p>
                </motion.article>
              ))}
            </motion.div>

            <p className="mx-auto mt-6 max-w-3xl text-center text-[11px] leading-relaxed text-brand-ink-muted sm:mt-7 sm:text-xs">
              {statsIntro}
            </p>
          </div>
        </div>
      </motion.div>
    </section>
  );
};

export default HomeStatsTrustSection;
