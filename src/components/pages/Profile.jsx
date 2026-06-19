import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { UserRound, ShieldCheck, RefreshCw, LogOut } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../features/auth";
import {
  buildMarketplaceSearchPath,
  getSavedSearches,
} from "../../features/listings/savedSearches";

const Profile = () => {
  const { user, refreshUser, signOut } = useAuth();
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

  const onRefresh = async () => {
    await refreshUser();
    toast.success("Profile refreshed");
  };

  const onSignOut = async () => {
    await signOut();
    toast.success("Signed out");
  };

  return (
    <div className="min-h-screen px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <motion.div
          className="rounded-3xl border border-white/[0.08] bg-brand-bg-panel/50 p-8 shadow-glass backdrop-blur-sm"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex items-start justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-cyan/35 bg-brand-cyan/10">
                <UserRound className="h-7 w-7 text-brand-cyan" aria-hidden />
              </div>
              <div>
                <h1 className="text-3xl font-semibold text-white">Account Profile</h1>
                <p className="mt-1 text-sm text-brand-ink-secondary">
                  Review your access and account identity for dashboard features.
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-gold/40 bg-brand-gold/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-gold-light">
              <ShieldCheck className="h-4 w-4" aria-hidden />
              {user?.role || "User"}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2 text-sm text-brand-ink-secondary">
            <Link to="/dashboard" className="font-medium text-brand-cyan hover:text-brand-cyan/85">
              Dashboard
            </Link>
            <span>/</span>
            <span className="font-medium text-white">Profile</span>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-brand-bg-base/40 p-4">
              <p className="text-xs uppercase tracking-wide text-brand-ink-muted">Name</p>
              <p className="mt-2 text-base text-white">{user?.name || "Not provided"}</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-brand-bg-base/40 p-4">
              <p className="text-xs uppercase tracking-wide text-brand-ink-muted">Email</p>
              <p className="mt-2 text-base text-white">{user?.email || "Not provided"}</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-brand-bg-base/40 p-4">
              <p className="text-xs uppercase tracking-wide text-brand-ink-muted">Gender</p>
              <p className="mt-2 text-base text-white">{user?.gender || "Not provided"}</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-brand-bg-base/40 p-4">
              <p className="text-xs uppercase tracking-wide text-brand-ink-muted">Account Role</p>
              <p className="mt-2 text-base text-white">{user?.role || "user"}</p>
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-white/[0.08] bg-brand-bg-base/35 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs uppercase tracking-wide text-brand-ink-muted">Saved Search Shortcuts</p>
              <Link to="/marketplace" className="text-xs font-semibold uppercase tracking-wide text-brand-cyan">
                Edit in marketplace
              </Link>
            </div>
            {savedSearches.length === 0 ? (
              <p className="mt-2 text-sm text-brand-ink-secondary">No saved searches yet.</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {savedSearches.slice(0, 6).map((item) => (
                  <a
                    key={item.id}
                    href={buildMarketplaceSearchPath(item.params)}
                    className="rounded-full border border-white/[0.15] bg-brand-bg-panel/45 px-3 py-1.5 text-xs text-white transition hover:border-brand-cyan/40 hover:text-brand-cyan"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.15] bg-brand-bg-base/50 px-4 py-2.5 text-sm font-medium text-white transition hover:border-brand-cyan/40"
            >
              <RefreshCw className="h-4 w-4" aria-hidden />
              Refresh
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 rounded-xl border border-red-300/20 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-200 transition hover:border-red-300/40"
            >
              <LogOut className="h-4 w-4" aria-hidden />
              Sign out
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Profile;
