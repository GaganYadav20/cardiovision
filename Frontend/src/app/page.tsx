"use client";
import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { motion } from "framer-motion";
import {
  Brain,
  Shield,
  Zap,
  BarChart3,
  FileText,
  Stethoscope,
  Activity,
  ArrowRight,
  Globe,
  Star,
  Cpu,
  Lock,
} from "lucide-react";

const stats = [
  { value: "95.2%", label: "Model Accuracy" },
  { value: "< 100ms", label: "Inference Time" },
  { value: "14+", label: "Clinical Features" },
  { value: "5+", label: "AI Models" },
];

const featureCards = [
  {
    icon: Brain,
    title: "AI-powered diagnosis",
    desc: "Transparent cardiac risk scoring across multiple models with SHAP-backed insight.",
    tint: "bg-card-tint-peach",
  },
  {
    icon: Activity,
    title: "Live patient monitoring",
    desc: "Track vital trends, anomalies, and outcomes across patient cohorts.",
    tint: "bg-card-tint-mint",
  },
  {
    icon: Shield,
    title: "Clinical explainability",
    desc: "Audit-ready results with clear rationale for every prediction.",
    tint: "bg-card-tint-lavender",
  },
  {
    icon: FileText,
    title: "Report extraction",
    desc: "OCR-driven intake converts clinical PDFs into structured, analysable data.",
    tint: "bg-card-tint-sky",
  },
  {
    icon: BarChart3,
    title: "Research-ready analytics",
    desc: "Cohort comparisons, performance metrics, and publication-ready reporting.",
    tint: "bg-card-tint-rose",
  },
  {
    icon: Lock,
    title: "Enterprise protection",
    desc: "Role-based access, secure APIs, and encrypted persistence for regulated teams.",
    tint: "bg-card-tint-cream",
  },
];

const researchCards = [
  {
    icon: Globe,
    title: "Multi-model confidence",
    desc: "Inspect predictions across CNN, LSTM, XGBoost, and ensemble models in one clear pane.",
  },
  {
    icon: Star,
    title: "Clinical validation",
    desc: "Capture ROC curves, confusion matrices, and explainability detail for compliance.",
  },
  {
    icon: Cpu,
    title: "Scalable architecture",
    desc: "Deploy monitoring across research teams with secure APIs and managed orchestration.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink overflow-hidden">
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-hairline bg-[rgba(255,255,255,0.92)] backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <img src="/Logo.jpeg" alt="CardioVision Logo" className="h-10 w-10 rounded-[12px] object-cover" />
            <span className="text-base font-semibold text-ink">CardioVision</span>
          </div>
          <div className="hidden items-center gap-8 md:flex">
            <a href="#features" className="text-sm text-slate hover:text-ink transition">Features</a>
            <a href="#research" className="text-sm text-slate hover:text-ink transition">Research</a>
            <a href="#about" className="text-sm text-slate hover:text-ink transition">About</a>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="/dashboard" className="text-sm text-slate hover:text-ink rounded-[8px] px-4 py-2 transition">
              Open App
            </Link>
            <Link
              href="/dashboard"
              className="rounded-[8px] bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:bg-primary-pressed"
            >
              Launch Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <section className="relative overflow-hidden bg-brand-navy pt-32 pb-24 px-6 text-on-dark">
        <div className="pointer-events-none absolute inset-0 opacity-50">
          <div className="hero-dot bg-brand-purple-300 left-16 top-12 w-5 h-5" />
          <div className="hero-dot bg-brand-pink left-28 top-44 w-4 h-4" />
          <div className="hero-dot bg-brand-teal right-24 top-24 w-6 h-6" />
          <div className="hero-dot bg-card-tint-yellow right-16 bottom-16 w-5 h-5" />
          <div className="hero-dot bg-card-tint-peach left-1/2 top-48 w-4 h-4" />
          <div className="hero-wire left-16 top-80 h-24" />
          <div className="hero-wire left-24 top-96 h-28" />
          <div className="hero-wire right-28 top-36 h-20" />
        </div>

        <div className="relative mx-auto max-w-7xl">
          <div className="text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[rgba(255,255,255,0.16)] bg-[rgba(255,255,255,0.08)] px-4 py-2 text-sm text-on-dark-muted">
              <Zap className="h-4 w-4 text-brand-purple" />
              Enterprise cardiac intelligence for teams and researchers
            </div>

            <h1 className="mt-8 text-5xl font-semibold leading-tight tracking-[-0.04em] sm:text-6xl lg:text-[5rem]">
              Predict cardiac risk with
              <br />
              confidence and clarity.
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-on-dark-muted sm:text-lg">
              CardioVision blends explainable AI, real-time monitoring, and clinical reporting into one polished workspace.
              Build a safer cardiac care flow with predictive alerts, OCR-powered document ingestion, and research-ready analytics.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-primary px-8 py-4 text-base font-semibold text-on-primary shadow-[0_24px_48px_-18px_rgba(86,69,212,0.9)] transition hover:bg-primary-pressed"
              >
                Start free analysis
                <ArrowRight className="h-5 w-5" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-[rgba(255,255,255,0.18)] bg-white/5 px-8 py-4 text-sm text-on-dark transition hover:border-on-dark"
              >
                Request a demo
              </a>
            </div>
          </div>

          <div className="mx-auto mt-16 max-w-6xl workspace-mockup-card">
            <div className="mockup-header">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-[12px] bg-card-tint-gray" />
                <div>
                  <p className="text-sm font-semibold text-ink">Ramp HQ</p>
                  <p className="text-xs text-slate">Cardiac care workspace</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="mockup-pill" />
                <span className="mockup-pill" />
                <span className="mockup-pill" />
              </div>
            </div>
            <div className="mockup-grid">
              <div className="mockup-panel">
                <div className="h-3 rounded-full bg-card-tint-gray w-3/4" />
                <div className="mt-6 space-y-4">
                  {["Predictive alerts", "Patient risk trends", "Clinical notes"].map((line) => (
                    <div key={line} className="space-y-2">
                      <div className="h-3 rounded-full bg-hairline w-5/6" />
                      <div className="h-3 rounded-full bg-card-tint-gray w-4/6" />
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  <span className="mockup-chip">To do</span>
                  <span className="mockup-chip">Review</span>
                </div>
              </div>
              <div className="mockup-panel">
                <div className="flex items-center justify-between gap-4">
                  <div className="h-3 rounded-full bg-hairline w-1/2" />
                  <div className="h-3 rounded-full bg-card-tint-sky w-1/4" />
                </div>
                <div className="mt-6 space-y-4">
                  {[...Array(4)].map((_, idx) => (
                    <div key={idx} className="h-3 rounded-full bg-card-tint-gray" style={{ width: `${80 - idx * 10}%` }} />
                  ))}
                </div>
              </div>
              <div className="mockup-panel">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-brand-green" />
                  <span className="text-sm font-semibold text-ink">Heart risk</span>
                </div>
                <div className="mt-6 h-24 rounded-[12px] bg-card-tint-peach p-4">
                  <div className="h-3 w-3/4 rounded-full bg-hairline" />
                  <div className="mt-4 flex items-center gap-2">
                    <div className="h-12 w-12 rounded-full bg-brand-purple-300" />
                    <div>
                      <p className="text-sm font-semibold text-ink">82%</p>
                      <p className="text-xs text-slate">High confidence</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 px-6 bg-surface">
        <div className="mx-auto grid max-w-7xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-[12px] border border-hairline bg-canvas px-6 py-8 text-center">
              <p className="text-3xl font-semibold text-ink">{stat.value}</p>
              <p className="mt-3 text-sm text-slate">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="py-24 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand-purple">One workspace for every cardiac workflow</p>
            <h2 className="mt-4 text-4xl font-semibold text-ink sm:text-5xl">Bring data, models, and clinical insight together</h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-slate">
              Build a unified cardiac monitoring experience with predictive alerts, report ingestion, and secure team workflows.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {featureCards.map((feature, index) => (
              <motion.div
                key={feature.title}
                className={`${feature.tint} rounded-[12px] p-8`}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
              >
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-[12px] bg-white/90 text-brand-navy shadow-sm">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-6 text-xl font-semibold text-ink">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-charcoal">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="research" className="py-24 px-6 bg-surface-soft">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 lg:grid-cols-3">
            {researchCards.map((item, index) => (
              <motion.div
                key={item.title}
                className="rounded-[12px] border border-hairline bg-canvas p-8"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
              >
                <item.icon className="h-10 w-10 text-primary" />
                <h3 className="mt-6 text-xl font-semibold text-ink">{item.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="py-24 px-6">
        <div className="mx-auto max-w-4xl rounded-[16px] border border-hairline bg-canvas p-12 text-center shadow-sm">
          <h2 className="text-4xl font-semibold text-ink sm:text-5xl">Ready to transform cardiac care?</h2>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate">
            Join teams using CardioVision to surface risk earlier, collaborate securely, and make cardiac monitoring more predictive.
          </p>
          <Link
            href="/dashboard"
            className="mt-10 inline-flex items-center justify-center gap-2 rounded-[8px] bg-primary px-10 py-4 text-base font-semibold text-on-primary transition hover:bg-primary-pressed"
          >
            Get started for free
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-hairline bg-surface py-12 px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <img src="/Logo.jpeg" alt="CardioVision Logo" className="h-8 w-8 rounded-[12px] object-cover" />
            <span className="text-base font-semibold text-ink">CardioVision Analytics</span>
          </div>
          <p className="text-sm text-slate">© 2026 CardioVision Analytics. Enterprise cardiac risk prediction platform.</p>
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate">
            <a href="#" className="transition hover:text-ink">Privacy</a>
            <a href="#" className="transition hover:text-ink">Terms</a>
            <a href="#" className="transition hover:text-ink">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
