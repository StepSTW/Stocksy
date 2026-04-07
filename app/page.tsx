"use client"

import { useRef } from "react"
import Link from "next/link"
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useInView,
  type Variants,
} from "framer-motion"
import {
  Package, BarChart3, ShoppingCart, Zap,
  Shield, TrendingUp, Store, Car, Shirt,
  Warehouse, ArrowRight, CheckCircle,
} from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"


// ─── Animation variants ────────────────────────────────────────────────────
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: 0.65, ease: "easeOut" },
  },
}
const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
}

// ─── Mock Dashboard ────────────────────────────────────────────────────────
function MockDashboard() {
  const bars = [38, 55, 42, 72, 48, 85, 62, 90, 53, 78, 88, 68]
  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-white/10 bg-[rgba(8,9,14,0.92)] backdrop-blur-2xl shadow-[0_32px_80px_rgba(0,0,0,0.7)]">
      {/* Top chrome */}
      <div className="flex items-center gap-1.5 px-4 py-3 border-b border-white/[0.07]">
        <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]/70" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]/70" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]/70" />
        <div className="ml-4 h-3.5 w-28 rounded-full bg-white/[0.05]" />
        <div className="ml-auto h-3.5 w-16 rounded-full bg-white/[0.04]" />
      </div>

      <div className="p-4 space-y-3">
        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Revenue", value: "$12,480", clr: "#f97316" },
            { label: "Products", value: "248", clr: "#22c55e" },
            { label: "Sales today", value: "34", clr: "#3b82f6" },
          ].map((s) => (
            <div key={s.label} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5">
              <p className="text-[9px] text-white/35 mb-1.5 uppercase tracking-wide">{s.label}</p>
              <p className="text-[15px] font-bold font-mono" style={{ color: s.clr }}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Chart */}
        <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3">
          <p className="text-[9px] text-white/35 mb-3 uppercase tracking-wide">Monthly revenue</p>
          <div className="flex items-end gap-[3px] h-[52px]">
            {bars.map((h, i) => (
              <motion.div
                key={i}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.6, delay: 0.05 * i, ease: "easeOut" }}
                style={{ height: `${h}%`, originY: 1 }}
                className="flex-1 rounded-t-[3px] bg-gradient-to-t from-orange-500/80 to-orange-400/40"
              />
            ))}
          </div>
        </div>

        {/* Product rows */}
        <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl overflow-hidden">
          <p className="text-[9px] text-white/35 px-3 py-2 border-b border-white/[0.05] uppercase tracking-wide">Products</p>
          {[
            { n: "Oil Filter Pro", s: 42, p: "$12.99", low: false },
            { n: "Brake Pads Set", s: 8, p: "$45.00", low: true },
            { n: "Air Filter", s: 67, p: "$9.50", low: false },
          ].map((item) => (
            <div key={item.n} className="flex items-center px-3 py-2 border-b border-white/[0.04] last:border-0">
              <span className="flex-1 text-[10px] text-white/55">{item.n}</span>
              {item.low && (
                <span className="mr-3 text-[8px] px-1.5 py-0.5 rounded-full bg-red-500/15 text-red-400">Low</span>
              )}
              <span className="text-[9px] text-white/25 mr-3">stock {item.s}</span>
              <span className="text-[10px] font-mono text-orange-400">{item.p}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Inner glow overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange-500/[0.03] via-transparent to-blue-500/[0.02] pointer-events-none rounded-2xl" />
    </div>
  )
}

// ─── Floating badge ─────────────────────────────────────────────────────────
function FloatingCard({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay }}
      className={`absolute bg-[rgba(255,255,255,0.04)] backdrop-blur-xl border border-white/10 rounded-xl shadow-xl shadow-black/40 ${className}`}
    >
      {children}
    </motion.div>
  )
}

// ─── Section wrapper ─────────────────────────────────────────────────────────
function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: "-80px" })
  return (
    <motion.section
      ref={ref}
      variants={stagger}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      className={className}
    >
      {children}
    </motion.section>
  )
}

// ─── MAIN PAGE ───────────────────────────────────────────────────────────────
export default function HomePage() {
  const { lang, setLang, t } = useLanguage()
  const l = t.landing
  const containerRef = useRef<HTMLDivElement>(null)

  // Mouse parallax
  const rawX = useMotionValue(0.5)
  const rawY = useMotionValue(0.5)
  const x = useSpring(rawX, { stiffness: 25, damping: 30 })
  const y = useSpring(rawY, { stiffness: 25, damping: 30 })

  const b1x = useTransform(x, [0, 1], ["-8%", "8%"])
  const b1y = useTransform(y, [0, 1], ["-8%", "8%"])
  const b2x = useTransform(x, [0, 1], ["8%", "-8%"])
  const b2y = useTransform(y, [0, 1], ["6%", "-6%"])

  function onMouseMove(e: React.MouseEvent) {
    const r = containerRef.current?.getBoundingClientRect()
    if (!r) return
    rawX.set((e.clientX - r.left) / r.width)
    rawY.set((e.clientY - r.top) / r.height)
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={onMouseMove}
      className="min-h-screen bg-[#07080d] text-white overflow-x-hidden"
    >
      {/* ── Background ──────────────────────────────────────────────────── */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {/* Blob 1 — orange top-left */}
        <motion.div
          style={{ x: b1x, y: b1y, background: "radial-gradient(circle, rgba(249,115,22,0.18) 0%, transparent 65%)" }}
          className="absolute -top-40 -left-40 w-[700px] h-[700px] rounded-full"
        />
        {/* Blob 2 — orange bottom-right */}
        <motion.div
          style={{ x: b2x, y: b2y, background: "radial-gradient(circle, rgba(249,115,22,0.1) 0%, transparent 65%)" }}
          className="absolute -bottom-60 -right-40 w-[600px] h-[600px] rounded-full"
        />
        {/* Dot grid */}
        <div
          className="absolute inset-0 opacity-[0.028]"
          style={{
            backgroundImage: "radial-gradient(circle, #ffffff 1px, transparent 1px)",
            backgroundSize: "36px 36px",
          }}
        />
        {/* Top gradient fade */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-orange-500/30 to-transparent" />
      </div>

      {/* ── Navbar ──────────────────────────────────────────────────────── */}
      <motion.nav
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-50 flex items-center justify-between px-6 md:px-12 py-5 border-b border-white/[0.06] backdrop-blur-md bg-[rgba(7,8,13,0.7)]"
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="Logo" className="h-8 w-auto" />
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* Language toggle */}
          <div className="flex rounded-lg border border-white/[0.1] overflow-hidden text-[11px] font-semibold">
            <button
              onClick={() => setLang("es")}
              className={`px-2.5 py-1.5 transition-colors ${lang === "es" ? "bg-orange-500 text-white" : "bg-transparent text-white/40 hover:text-white/70"}`}
            >
              ES
            </button>
            <button
              onClick={() => setLang("en")}
              className={`px-2.5 py-1.5 transition-colors ${lang === "en" ? "bg-orange-500 text-white" : "bg-transparent text-white/40 hover:text-white/70"}`}
            >
              EN
            </button>
          </div>

          <Link
            href="/login"
            className="px-4 py-2 text-[13px] font-medium text-white/60 hover:text-white transition-colors"
          >
            {l.loginNav}
          </Link>
          <Link
            href="/registro"
            className="px-4 py-2 bg-orange-500 hover:bg-orange-400 text-white text-[13px] font-semibold rounded-lg transition-all shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.02] active:scale-[0.98]"
          >
            {l.startNav}
          </Link>
        </div>
      </motion.nav>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="relative z-10 px-6 md:px-12 pt-20 pb-16 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Left */}
          <motion.div variants={stagger} initial="hidden" animate="visible" className="space-y-6">
            {/* Badge */}
            <motion.div variants={fadeUp}>
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-orange-500/25 bg-orange-500/8 text-orange-400 text-[11px] font-semibold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
                {l.badge}
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1 variants={fadeUp} className="text-4xl md:text-5xl font-bold leading-[1.12] tracking-tight">
              {l.headline1}{" "}
              <span className="bg-gradient-to-r from-orange-400 to-orange-500 bg-clip-text text-transparent">
                {l.headline2}
              </span>
            </motion.h1>

            {/* Subheadline */}
            <motion.p variants={fadeUp} className="text-[15px] text-white/50 leading-relaxed max-w-md">
              {l.sub}
            </motion.p>

            {/* Buttons */}
            <motion.div variants={fadeUp} className="flex items-center gap-3 flex-wrap">
              <Link
                href="/registro"
                className="group flex items-center gap-2 px-6 py-3 bg-orange-500 hover:bg-orange-400 text-white font-semibold text-[14px] rounded-xl transition-all shadow-xl shadow-orange-500/30 hover:shadow-orange-500/50 hover:scale-[1.02] active:scale-[0.98]"
              >
                {l.ctaPrimary}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/login"
                className="px-6 py-3 border border-white/[0.1] hover:border-white/20 text-white/60 hover:text-white font-semibold text-[14px] rounded-xl transition-all hover:bg-white/[0.03]"
              >
                {l.ctaSecondary}
              </Link>
            </motion.div>

            {/* Trust row */}
            <motion.div variants={fadeUp} className="flex items-center gap-4 pt-1">
              {[l.trust1, l.trust2].map((item) => (
                <div key={item} className="flex items-center gap-1.5 text-[11px] text-white/35">
                  <CheckCircle className="w-3 h-3 text-orange-500/70" />
                  {item}
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Right — Mock Dashboard */}
          <motion.div
            initial={{ opacity: 0, x: 40, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            {/* Glow behind dashboard */}
            <div className="absolute inset-0 blur-3xl bg-orange-500/10 rounded-3xl scale-95" />
            <MockDashboard />

            {/* Floating badge — top left */}
            <FloatingCard className="hidden md:flex -left-8 top-8 px-3 py-2 items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-green-500/20 flex items-center justify-center">
                <TrendingUp className="w-3 h-3 text-green-400" />
              </div>
              <div>
                <p className="text-[9px] text-white/40">This month</p>
                <p className="text-[12px] font-bold text-green-400">+18.4%</p>
              </div>
            </FloatingCard>

            {/* Floating badge — bottom right */}
            <FloatingCard
              className="hidden md:flex -right-6 bottom-10 px-3 py-2 items-center gap-2"
              delay={1.5}
            >
              <div className="w-5 h-5 rounded-md bg-orange-500/20 flex items-center justify-center">
                <ShoppingCart className="w-3 h-3 text-orange-400" />
              </div>
              <div>
                <p className="text-[9px] text-white/40">New sale</p>
                <p className="text-[12px] font-bold text-white/80">$245.00</p>
              </div>
            </FloatingCard>
          </motion.div>
        </div>
      </section>

      {/* ── Demo Section ────────────────────────────────────────────────── */}
      <Section className="relative z-10 px-6 md:px-12 py-20 max-w-7xl mx-auto">
        <motion.div variants={fadeUp} className="text-center mb-12">
          <p className="text-[11px] text-orange-500 font-semibold uppercase tracking-widest mb-3">{l.demoBadge}</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">{l.demoTitle}</h2>
          <p className="text-white/45 text-[15px] max-w-lg mx-auto">{l.demoSub}</p>
        </motion.div>

        <motion.div variants={fadeUp} className="relative rounded-2xl border border-white/[0.08] bg-white/[0.02] p-1 shadow-2xl shadow-black/50">
          {/* Tab bar */}
          <div className="flex items-center gap-1 px-4 py-3 border-b border-white/[0.06]">
            {["Dashboard", "Products", "Sales", "History"].map((tab, i) => (
              <span key={tab} className={`px-3 py-1 text-[11px] font-medium rounded-lg ${i === 0 ? "bg-orange-500/15 text-orange-400" : "text-white/30"}`}>
                {tab}
              </span>
            ))}
          </div>

          <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            {[
              { label: "Total revenue", value: "$48,290", sub: "↑ 12% vs last month", clr: "text-orange-400" },
              { label: "Net profit", value: "$14,870", sub: "Margin: 30.8%", clr: "text-green-400" },
              { label: "Active products", value: "248", sub: "6 low stock alerts", clr: "text-white" },
              { label: "Avg. ticket", value: "$87.40", sub: "Based on 34 sales", clr: "text-blue-400" },
            ].map((card) => (
              <div key={card.label} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3.5">
                <p className="text-[10px] text-white/35 uppercase tracking-wide mb-2">{card.label}</p>
                <p className={`text-xl font-bold font-mono ${card.clr}`}>{card.value}</p>
                <p className="text-[10px] text-white/25 mt-1">{card.sub}</p>
              </div>
            ))}
          </div>

          <div className="px-4 pb-4 grid md:grid-cols-2 gap-3">
            {/* Mini chart */}
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3.5">
              <p className="text-[10px] text-white/35 uppercase tracking-wide mb-3">Revenue & Profit</p>
              <div className="flex items-end gap-1 h-16">
                {[45, 60, 38, 75, 50, 88, 65, 92, 55, 80, 95, 70].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col gap-0.5 items-center justify-end h-full">
                    <div className="w-full rounded-t-[2px] bg-green-500/50" style={{ height: `${h * 0.4}%` }} />
                    <div className="w-full rounded-t-[2px] bg-orange-500/60" style={{ height: `${h}%` }} />
                  </div>
                ))}
              </div>
            </div>

            {/* Low stock */}
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3.5">
              <p className="text-[10px] text-white/35 uppercase tracking-wide mb-3">⚠ Low Stock Alerts</p>
              {[
                { n: "Brake Pads Set", s: 3 },
                { n: "Engine Oil 5W30", s: 5 },
                { n: "Spark Plugs", s: 7 },
              ].map((item) => (
                <div key={item.n} className="flex justify-between items-center py-1.5 border-b border-white/[0.04] last:border-0">
                  <span className="text-[11px] text-white/55">{item.n}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/15 text-red-400">{item.s} left</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </Section>

      {/* ── Benefits ────────────────────────────────────────────────────── */}
      <Section className="relative z-10 px-6 md:px-12 py-20 max-w-7xl mx-auto">
        <motion.div variants={fadeUp} className="text-center mb-12">
          <p className="text-[11px] text-orange-500 font-semibold uppercase tracking-widest mb-3">{l.benefitsBadge}</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">{l.benefitsTitle}</h2>
          <p className="text-white/45 text-[15px] max-w-md mx-auto">{l.benefitsSub}</p>
        </motion.div>

        <motion.div variants={stagger} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { icon: Package,    clr: "text-orange-400",  bg: "bg-orange-500/10",  ...l.benefits[0] },
            { icon: BarChart3,  clr: "text-blue-400",    bg: "bg-blue-500/10",    ...l.benefits[1] },
            { icon: Zap,        clr: "text-yellow-400",  bg: "bg-yellow-500/10",  ...l.benefits[2] },
            { icon: ShoppingCart, clr: "text-green-400", bg: "bg-green-500/10",   ...l.benefits[3] },
            { icon: Shield,     clr: "text-purple-400",  bg: "bg-purple-500/10",  ...l.benefits[4] },
            { icon: TrendingUp, clr: "text-orange-400",  bg: "bg-orange-500/10",  ...l.benefits[5] },
          ].map(({ icon: Icon, clr, bg, title, desc }) => (
            <motion.div
              key={title}
              variants={fadeUp}
              whileHover={{ y: -4, scale: 1.01 }}
              transition={{ duration: 0.2 }}
              className="group p-6 rounded-2xl border border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/[0.12] transition-all cursor-default"
            >
              <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-4`}>
                <Icon className={`w-5 h-5 ${clr}`} />
              </div>
              <h3 className="font-semibold text-[14px] mb-2">{title}</h3>
              <p className="text-[13px] text-white/40 leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </Section>

      {/* ── Target Users ────────────────────────────────────────────────── */}
      <Section className="relative z-10 px-6 md:px-12 py-20 max-w-7xl mx-auto">
        <motion.div variants={fadeUp} className="text-center mb-12">
          <p className="text-[11px] text-orange-500 font-semibold uppercase tracking-widest mb-3">{l.usersBadge}</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">{l.usersTitle}</h2>
          <p className="text-white/45 text-[15px] max-w-md mx-auto">{l.usersSub}</p>
        </motion.div>

        <motion.div variants={stagger} className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[Store, Car, Shirt, Warehouse].map((Icon, i) => ({
            icon: Icon, label: l.users[i].label, desc: l.users[i].desc,
          })).map(({ icon: Icon, label, desc }) => (
            <motion.div
              key={label}
              variants={fadeUp}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col items-center text-center p-6 rounded-2xl border border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.04] hover:border-orange-500/20 transition-all cursor-default"
            >
              <div className="w-12 h-12 bg-orange-500/10 rounded-2xl flex items-center justify-center mb-4">
                <Icon className="w-6 h-6 text-orange-400" />
              </div>
              <h3 className="font-semibold text-[14px] mb-1">{label}</h3>
              <p className="text-[12px] text-white/35">{desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </Section>

      {/* ── Trust ───────────────────────────────────────────────────────── */}
      <Section className="relative z-10 px-6 md:px-12 py-16 max-w-7xl mx-auto">
        <motion.div variants={fadeUp} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div>
            <h3 className="text-2xl font-bold mb-1">{l.trustTitle}</h3>
            <p className="text-white/40 text-[14px]">{l.trustSub}</p>
          </div>
          <div className="flex flex-wrap gap-6 justify-center">
            {l.stats.map(({ val, label }) => (
              <div key={label} className="text-center">
                <p className="text-2xl font-bold text-orange-400 font-mono">{val}</p>
                <p className="text-[11px] text-white/35 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </Section>

      {/* ── Final CTA ───────────────────────────────────────────────────── */}
      <Section className="relative z-10 px-6 md:px-12 py-24 max-w-4xl mx-auto text-center">
        {/* Glow */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[500px] h-[300px] bg-orange-500/8 blur-[80px] rounded-full" />
        </div>

        <motion.div variants={fadeUp} className="relative space-y-6">
          <p className="text-[11px] text-orange-500 font-semibold uppercase tracking-widest">{l.ctaBadge}</p>
          <h2 className="text-3xl md:text-5xl font-bold leading-tight">
            {l.ctaTitle.split(".")[0]}.{" "}
            <span className="bg-gradient-to-r from-orange-400 to-orange-500 bg-clip-text text-transparent">
              {l.ctaTitle.split(".")[1]?.trim()}
            </span>
          </h2>
          <p className="text-white/45 text-[15px] max-w-md mx-auto">{l.ctaSub}</p>
          <Link
            href="/registro"
            className="inline-flex items-center gap-2.5 px-8 py-4 bg-orange-500 hover:bg-orange-400 text-white font-bold text-[15px] rounded-xl transition-all shadow-2xl shadow-orange-500/30 hover:shadow-orange-500/50 hover:scale-[1.03] active:scale-[0.98]"
          >
            {l.ctaButton}
            <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </Section>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="relative z-10 border-t border-white/[0.06] px-6 md:px-12 py-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="Logo" className="h-8 w-auto" />
        </div>
        <p className="text-[11px] text-white/25">
          © {new Date().getFullYear()} Stocksy · {l.footerText}
        </p>
        <div className="flex gap-4">
          <Link href="/login" className="text-[12px] text-white/30 hover:text-white/60 transition-colors">{l.loginNav}</Link>
          <Link href="/registro" className="text-[12px] text-orange-500/70 hover:text-orange-400 transition-colors">{l.ctaPrimary}</Link>
        </div>
      </footer>
    </div>
  )
}
