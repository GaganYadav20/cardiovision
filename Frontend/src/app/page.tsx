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
  Activity,
  ArrowRight,
  Globe,
  Star,
  Cpu,
  Lock,
} from "lucide-react";

const stats = [
  { value: "80.2%", label: "Model Accuracy" },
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
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-hairline bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          <Link href="/">
            <div className="flex items-center gap-3 group">
              <div className="relative">
                <img
                  src="/Logo.jpeg"
                  alt="CardioVision Logo"
                  className="h-10 w-10 rounded-xl object-cover shadow-sm group-hover:shadow-md transition-shadow"
                />
                <div className="absolute inset-0 rounded-xl ring-1 ring-inset ring-black/10 dark:ring-white/10" />
              </div>
              <span className="text-lg font-bold tracking-tight text-ink group-hover:text-primary transition-colors">
                CardioVision
              </span>
            </div>
          </Link>
          <div className="hidden items-center gap-8 md:flex">
            <a
              href="#features"
              className="text-sm font-medium text-slate hover:text-ink transition-colors"
            >
              Features
            </a>
            <a
              href="#research"
              className="text-sm font-medium text-slate hover:text-ink transition-colors"
            >
              Research
            </a>
            <a
              href="#about"
              className="text-sm font-medium text-slate hover:text-ink transition-colors"
            >
              About
            </a>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <div className="h-6 w-px bg-hairline hidden md:block" />
            <Link
              href="/login"
              className="hidden md:block text-sm font-medium text-slate hover:text-ink transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg bg-ink px-5 py-2.5 text-sm font-semibold text-canvas transition-transform hover:scale-105 active:scale-95 shadow-sm"
            >
              Launch App
            </Link>
          </div>
        </div>
      </nav>

      <section className="relative overflow-hidden pt-40 pb-32 px-6">
        {/* Background Gradients */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-primary/20 blur-[120px] dark:bg-primary/10 mix-blend-multiply dark:mix-blend-screen" />
          <div className="absolute top-[20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-blue-500/20 blur-[100px] dark:bg-blue-500/10 mix-blend-multiply dark:mix-blend-screen" />
        </div>

        <div className="relative mx-auto max-w-7xl">
          <div className="text-center">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mx-auto inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-4 py-1.5 text-sm font-medium text-ink shadow-sm"
            >
              <span className="flex h-2 w-2 rounded-full bg-primary"></span>
              Enterprise cardiac intelligence for teams and researchers
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mt-8 text-6xl font-extrabold tracking-tight sm:text-7xl lg:text-[5.5rem] bg-clip-text text-transparent bg-gradient-to-br from-gray-900 via-gray-800 to-gray-500 dark:from-white dark:via-gray-200 dark:to-gray-500"
            >
              Predict cardiac risk <br className="hidden sm:block" />
              with absolute clarity.
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-slate sm:text-xl"
            >
              CardioVision blends explainable AI, real-time monitoring, and
              clinical reporting into one polished workspace. Build a safer
              cardiac care flow with predictive alerts and OCR-powered document ingestion.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
            >
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-8 py-4 text-base font-bold text-white shadow-lg shadow-primary/30 transition-all hover:bg-primary-deep hover:-translate-y-1"
              >
                Start free analysis
                <ArrowRight className="h-5 w-5" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-8 py-4 text-base font-semibold text-ink transition-all hover:bg-surface-soft hover:-translate-y-1 shadow-sm"
              >
                Request a demo
              </a>
            </motion.div>
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4, type: "spring" }}
            className="mx-auto mt-24 max-w-6xl relative"
          >
            {/* Decorative Mockup Glow */}
            <div className="absolute -inset-1 rounded-[2rem] bg-gradient-to-b from-hairline to-transparent opacity-50 blur-sm dark:opacity-20" />
            
            <div className="relative rounded-[2rem] border border-hairline bg-surface/50 backdrop-blur-2xl shadow-2xl overflow-hidden ring-1 ring-white/10 dark:ring-black/10">
              <div className="flex items-center justify-between border-b border-hairline bg-surface/80 px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-ink">CardioVision HQ</p>
                    <p className="text-xs font-medium text-slate">Workspace Dashboard</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-red-400" />
                  <div className="h-3 w-3 rounded-full bg-amber-400" />
                  <div className="h-3 w-3 rounded-full bg-green-400" />
                </div>
              </div>
              
              <div className="p-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-4 rounded-2xl border border-hairline bg-canvas p-6 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-2 mb-6">
                      <FileText className="h-5 w-5 text-slate" />
                      <h3 className="font-semibold text-ink">Latest Reports</h3>
                    </div>
                    <div className="space-y-3">
                      <div className="h-3 w-full rounded-full bg-surface-2" />
                      <div className="h-3 w-5/6 rounded-full bg-surface-2" />
                      <div className="h-3 w-4/6 rounded-full bg-surface-2" />
                    </div>
                    <div className="mt-8 flex gap-2">
                      <span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-ink">
                        Pending
                      </span>
                      <span className="rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 px-3 py-1 text-xs font-semibold">
                        Review
                      </span>
                    </div>
                  </div>
                  
                  <div className="space-y-4 rounded-2xl border border-hairline bg-canvas p-6 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-2 mb-6">
                      <Activity className="h-5 w-5 text-slate" />
                      <h3 className="font-semibold text-ink">Vitals Trend</h3>
                    </div>
                    <div className="flex h-32 items-end gap-2">
                      {[40, 70, 45, 90, 65, 80, 50].map((h, i) => (
                        <motion.div 
                          key={i}
                          initial={{ height: 0 }}
                          animate={{ height: `${h}%` }}
                          transition={{ duration: 0.5, delay: 0.6 + i * 0.1 }}
                          className="flex-1 bg-surface-2 rounded-t-sm hover:bg-primary/40 transition-colors cursor-pointer"
                        />
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-4 rounded-2xl border border-hairline bg-canvas p-6 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                      </div>
                      <p className="font-semibold text-ink">Critical Alert</p>
                    </div>
                    <div className="mt-4 rounded-xl bg-red-500/10 p-5 border border-red-500/20">
                      <p className="text-sm font-medium text-red-600 dark:text-red-400 mb-4">Elevated Cardiac Risk Detected</p>
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/20">
                          <Zap className="h-6 w-6 text-red-600 dark:text-red-400" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-ink">82%</p>
                          <p className="text-xs font-medium text-slate">SHAP Confidence</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-16 px-6 bg-surface">
        <div className="mx-auto grid max-w-7xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-[12px] border border-hairline bg-canvas px-6 py-8 text-center"
            >
              <p className="text-3xl font-semibold text-ink">{stat.value}</p>
              <p className="mt-3 text-sm text-slate">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="py-24 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand-purple">
              One workspace for every cardiac workflow
            </p>
            <h2 className="mt-4 text-4xl font-semibold text-ink sm:text-5xl">
              Bring data, models, and clinical insight together
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-slate">
              Build a unified cardiac monitoring experience with predictive
              alerts, report ingestion, and secure team workflows.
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
                <h3 className="mt-6 text-xl font-semibold text-charcoal">
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-charcoal">
                  {feature.desc}
                </p>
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
                <h3 className="mt-6 text-xl font-semibold text-ink">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>{" "}
        
      </section>

      <section id="about" className="py-24 px-6">
        <div className="mx-auto max-w-4xl rounded-[16px] border border-hairline bg-canvas p-12 text-center shadow-sm">
          <h2 className="text-4xl font-semibold text-ink sm:text-5xl">
            Ready to transform cardiac care?
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate">
            Join teams using CardioVision to surface risk earlier, collaborate
            securely, and make cardiac monitoring more predictive.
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
            <img
              src="/Logo.jpeg"
              alt="CardioVision Logo"
              className="h-8 w-8 rounded-[12px] object-cover"
            />
            <span className="text-base font-semibold text-ink">
              CardioVision Analytics
            </span>
          </div>
          <p className="text-sm text-slate">
            © 2026 CardioVision Analytics. Enterprise cardiac risk prediction
            platform.
          </p>
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate">
            <a href="#" className="transition hover:text-ink">
              Privacy
            </a>
            <a href="#" className="transition hover:text-ink">
              Terms
            </a>
            <a href="#" className="transition hover:text-ink">
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
