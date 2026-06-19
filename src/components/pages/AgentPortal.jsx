import React from "react";
import { motion } from "framer-motion";
import { Briefcase, Building2, Users, MessageSquare, BadgeCheck } from "lucide-react";

const kpis = [
  { label: "Active Listings", value: "24", icon: Building2 },
  { label: "Leads in Pipeline", value: "18", icon: Users },
  { label: "Open Conversations", value: "37", icon: MessageSquare },
  { label: "Deals Closing This Week", value: "6", icon: BadgeCheck },
];

const queue = [
  {
    property: "Aurora Residences - Tower B",
    task: "Upload refreshed legal docs",
    due: "Today",
    priority: "High",
  },
  {
    property: "Harbor District Lofts",
    task: "Respond to investor diligence questions",
    due: "Tomorrow",
    priority: "Medium",
  },
  {
    property: "Crescent Tech Park",
    task: "Schedule virtual walkthrough",
    due: "2 days",
    priority: "Medium",
  },
];

const AgentPortal = () => {
  return (
    <div className="min-h-screen px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <motion.section
          className="rounded-3xl border border-white/[0.08] bg-brand-bg-panel/50 p-6 shadow-glass backdrop-blur-sm"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold text-white">Agent Portal</h1>
              <p className="mt-1 text-sm text-brand-ink-secondary">
                Manage listings, conversations, and client actions from one command center.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-gold/35 bg-brand-gold/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-gold-light">
              <Briefcase className="h-4 w-4" aria-hidden />
              Operations View
            </div>
          </div>
        </motion.section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {kpis.map((item) => (
            <div key={item.label} className="rounded-2xl border border-white/[0.08] bg-brand-bg-panel/45 p-5 shadow-glass">
              <div className="inline-flex rounded-xl border border-brand-cyan/30 bg-brand-cyan/10 p-2.5 text-brand-cyan">
                <item.icon className="h-5 w-5" aria-hidden />
              </div>
              <p className="mt-4 text-sm text-brand-ink-secondary">{item.label}</p>
              <p className="mt-1 text-3xl font-semibold text-white">{item.value}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl border border-white/[0.08] bg-brand-bg-panel/45 p-5 shadow-glass">
            <h2 className="text-xl font-semibold text-white">Priority Queue</h2>
            <p className="mt-1 text-sm text-brand-ink-secondary">Tasks that unblock listing readiness and investor response time.</p>

            <div className="mt-4 space-y-3">
              {queue.map((task) => (
                <div key={task.property} className="rounded-xl border border-white/[0.08] bg-brand-bg-base/35 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-white">{task.property}</p>
                    <span className="rounded-full border border-white/[0.15] px-2.5 py-1 text-xs text-brand-ink-secondary">
                      {task.priority}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-brand-ink-secondary">{task.task}</p>
                  <p className="mt-2 text-xs uppercase tracking-wide text-brand-ink-muted">Due {task.due}</p>
                </div>
              ))}
            </div>
          </div>

          <aside className="rounded-2xl border border-white/[0.08] bg-brand-bg-panel/45 p-5 shadow-glass">
            <h2 className="text-xl font-semibold text-white">Upcoming Enhancements</h2>
            <ul className="mt-4 space-y-3 text-sm text-brand-ink-secondary">
              <li className="rounded-lg border border-white/[0.08] bg-brand-bg-base/35 px-3 py-2.5">CRM sync for client updates</li>
              <li className="rounded-lg border border-white/[0.08] bg-brand-bg-base/35 px-3 py-2.5">On-chain listing verification badge</li>
              <li className="rounded-lg border border-white/[0.08] bg-brand-bg-base/35 px-3 py-2.5">Automated document request reminders</li>
              <li className="rounded-lg border border-white/[0.08] bg-brand-bg-base/35 px-3 py-2.5">Virtual tour scheduling workflow</li>
            </ul>
          </aside>
        </section>
      </div>
    </div>
  );
};

export default AgentPortal;