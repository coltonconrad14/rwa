import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { UserRound, Receipt, ArrowRight, ShieldCheck } from "lucide-react";
import { useAuth } from "../../features/auth";
import {
  buildMarketplaceSearchPath,
  getSavedSearches,
} from "../../features/listings/savedSearches";

const cards = [
  {
    title: "Profile",
    description: "Manage account identity, role visibility, and authentication session controls.",
    href: "/dashboard/profile",
    icon: UserRound,
  },
  {
    title: "Transactions",
    description: "Review payment status, order progression, and reconciliation opportunities.",
    href: "/dashboard/transactions",
    icon: Receipt,
  },
];

const DashboardHome = () => {
  const { user, isPreviewMode } = useAuth();
  const [savedSearches, setSavedSearches] = useState([]);

  useEffect(() => {
    let isMounted = true;

    const loadSavedSearches = async () => {
      const data = await getSavedSearches();
      if (isMounted) {
        setSavedSearches(data);
      }
    };

    loadSavedSearches();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <motion.section
          className="rounded-3xl border border-white/[0.08] bg-brand-bg-panel/55 p-8 shadow-glass backdrop-blur-sm"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold text-white sm:text-4xl">Dashboard</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-brand-ink-secondary sm:text-base">
                Central place for account and transaction operations. Use this view to quickly validate UI flow and hierarchy.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-gold/35 bg-brand-gold/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-gold-light">
              <ShieldCheck className="h-4 w-4" aria-hidden />
              {isPreviewMode ? "Preview Mode" : user?.role || "User"}
            </div>
          </div>
        </motion.section>

        <section className="grid gap-4 md:grid-cols-2">
          {cards.map((card, index) => (
            <motion.div
              key={card.href}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.05 }}
            >
              <Link
                to={card.href}
                className="group block rounded-3xl border border-white/[0.08] bg-brand-bg-panel/45 p-6 shadow-glass backdrop-blur-sm transition hover:border-brand-cyan/35"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-brand-cyan/30 bg-brand-cyan/10 text-brand-cyan">
                  <card.icon className="h-6 w-6" aria-hidden />
                </div>
                <h2 className="text-xl font-semibold text-white">{card.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-brand-ink-secondary">{card.description}</p>
                <div className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-brand-cyan">
                  Open
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
                </div>
              </Link>
            </motion.div>
          ))}
        </section>

        <section className="rounded-3xl border border-white/[0.08] bg-brand-bg-panel/45 p-6 shadow-glass backdrop-blur-sm">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-white">Saved Searches</h2>
            <Link to="/marketplace" className="text-sm font-medium text-brand-cyan hover:text-brand-cyan/85">
              Manage
            </Link>
          </div>
          {savedSearches.length === 0 ? (
            <p className="mt-3 text-sm text-brand-ink-secondary">
              Save filter sets in Marketplace to get one-click quick apply chips here.
            </p>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              {savedSearches.slice(0, 6).map((item) => (
                <a
                  key={item.id}
                  href={buildMarketplaceSearchPath(item.params)}
                  className="rounded-full border border-white/[0.15] bg-brand-bg-base/40 px-3 py-1.5 text-xs text-white transition hover:border-brand-cyan/40 hover:text-brand-cyan"
                >
                  {item.label}
                </a>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default DashboardHome;
