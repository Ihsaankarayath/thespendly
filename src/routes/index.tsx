import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Spendly — Plan Your Month Before You Spend It" },
      {
        name: "description",
        content:
          "A student budget planner built for Bangalore: allocate rent, food and transport up front, track categories, set savings goals, and get AI budget guidance.",
      },
      { property: "og:title", content: "Spendly — Student Budget Planner" },
      {
        property: "og:description",
        content:
          "Estimate and allocate your monthly budget before the month begins. Built for students in Bangalore.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const nav = [
  "Home",
  "Budget Planner",
  "Expenses",
  "Dashboard",
  "History",
  "Goals",
  "AI Assistant",
  "Profile",
];

const tags = ["STUDENT BUDGET PLANNER", "BUILT FOR BANGALORE", "PLAN BEFORE YOU SPEND"];

const questions = [
  "Is ₹12,000 enough for a month?",
  "How much should I spend on food?",
  "Can I afford a PG near my college?",
  "How much do I keep aside for transport?",
  "What's left after paying rent?",
];

const scenario = [
  { label: "Monthly Budget", value: "₹18,000" },
  { label: "Rent", value: "₹8,000" },
  { label: "Food", value: "₹4,000" },
  { label: "Transport", value: "₹1,500" },
  { label: "Internet", value: "₹500" },
  { label: "Entertainment", value: "₹2,000" },
];

const features = [
  {
    n: "01",
    title: "Budget Planner",
    body: "Enter allowance, scholarship, money from parents and part-time income. Set a savings target and see remaining balance with a health verdict: healthy, moderate or overspending.",
  },
  {
    n: "02",
    title: "Expense Categories",
    body: "Accommodation, Food, Transport, Bills, Education, Personal, Entertainment and Emergency — each with its own sub-categories. Add, edit, delete and search every entry.",
  },
  {
    n: "03",
    title: "Dashboard",
    body: "Budget, total expenses, remaining balance and savings as cards. A pie chart for category split, a bar chart for weekly spend, plus highest and lowest spending insights.",
  },
  {
    n: "04",
    title: "Monthly History",
    body: "Compare January to March side by side. Budget trend line, expense comparison, and a downloadable monthly report so you can see whether you're improving.",
  },
  {
    n: "05",
    title: "Savings Goals",
    body: "Laptop, phone, bike, college trip or an emergency fund. Set a target amount and deadline, log what you saved this month, and watch the progress bar close.",
  },
  {
    n: "06",
    title: "AI Budget Assistant",
    body: "Not another chatbot — it reads your actual budget. Ask for a plan on ₹20,000 in Koramangala, or where you're overspending, and get numbers back, not platitudes.",
  },
];

const categories = [
  ["Accommodation", "PG Rent · Hostel Fee · Electricity"],
  ["Food", "Mess · Restaurants · Groceries · Snacks"],
  ["Transport", "Metro · BMTC · Auto · Fuel"],
  ["Bills", "Recharge · Internet · OTT"],
  ["Education", "Books · Stationery · Lab Fees · Courses"],
  ["Personal", "Shopping · Clothes · Haircut"],
  ["Entertainment", "Movies · Cafés · Trips · Gaming"],
  ["Emergency", "Medicine · Hospital · Unexpected"],
];

const months = [
  { m: "January", b: "₹18,000", e: "₹15,000", s: "₹3,000" },
  { m: "February", b: "₹18,000", e: "₹16,200", s: "₹1,800" },
  { m: "March", b: "₹18,000", e: "₹13,500", s: "₹4,500" },
];

const aiPlan = [
  ["Rent", "₹8,000"],
  ["Food", "₹4,500"],
  ["Transport", "₹1,200"],
  ["Internet", "₹500"],
  ["Shopping", "₹2,000"],
  ["Emergency", "₹1,000"],
  ["Savings", "₹2,800"],
];

function Index() {
  return (
    <div className="min-h-screen grid-bg">
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto grid max-w-[110rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-6 py-5 lg:px-12">
          <a href="#top" className="min-w-0 font-display text-xl font-bold tracking-tight">
            Spendly<span className="text-primary">.</span>
          </a>
          <nav className="hidden shrink-0 items-center gap-7 lg:flex">
            {nav.map((item) => (
              <span key={item} className="label-mono text-muted-foreground">
                {item}
              </span>
            ))}
          </nav>
          <span className="label-mono shrink-0 text-primary lg:hidden">Bangalore</span>
        </div>
      </header>

      <main id="top">
        <section className="mx-auto max-w-[110rem] px-6 pt-20 pb-24 lg:px-12 lg:pt-28">
          <div className="flex flex-wrap gap-4">
            {tags.map((t) => (
              <span
                key={t}
                className="rule-tick label-mono bg-secondary/60 px-4 py-3 text-muted-foreground"
              >
                {t}
              </span>
            ))}
          </div>

          <h1 className="mt-16 font-display text-[22vw] leading-[0.82] font-bold tracking-[-0.05em] lg:mt-24 lg:text-[16rem]">
            SPEND
            <br />
            LESS
          </h1>

          <p className="mt-16 max-w-3xl font-serif text-3xl leading-[1.35] lg:mt-24 lg:text-[2.6rem]">
            We help students plan a month before they live it — rent, food, transport and savings,
            allocated up front instead of regretted later.{" "}
            <span className="font-mono text-base text-primary lg:text-lg">
              Currently planning: 1,240 student budgets
            </span>
          </p>

          <a
            href="#planner"
            className="mt-14 inline-flex items-center gap-3 bg-primary px-9 py-5 font-mono text-sm tracking-[0.14em] text-primary-foreground uppercase transition-opacity hover:opacity-90"
          >
            Start your budget →
          </a>
        </section>

        <section className="border-y border-border">
          <div className="mx-auto grid max-w-[110rem] gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Monthly Budget", "₹18,000"],
              ["Total Expenses", "₹12,350"],
              ["Remaining", "₹5,650"],
              ["Savings", "₹2,400"],
            ].map(([label, value]) => (
              <div key={label} className="bg-background px-8 py-12">
                <p className="label-mono text-muted-foreground">{label}</p>
                <p className="mt-4 font-display text-5xl font-bold tracking-tight text-primary">
                  {value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-[110rem] px-6 py-28 lg:px-12">
          <p className="label-mono text-primary">The questions</p>
          <div className="mt-12 grid gap-16 lg:grid-cols-[1.2fr_1fr]">
            <ul className="divide-y divide-border border-y border-border">
              {questions.map((q) => (
                <li key={q} className="py-7 font-serif text-2xl lg:text-3xl">
                  “{q}”
                </li>
              ))}
            </ul>
            <div id="planner" className="border border-border bg-card p-8">
              <p className="label-mono text-muted-foreground">Example scenario</p>
              <dl className="mt-8 space-y-5">
                {scenario.map(({ label, value }) => (
                  <div key={label} className="flex items-baseline justify-between gap-4">
                    <dt className="font-mono text-sm text-muted-foreground">{label}</dt>
                    <dd className="font-display text-lg font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-8 border-t border-border pt-6">
                <div className="flex items-baseline justify-between">
                  <span className="label-mono text-muted-foreground">Remaining</span>
                  <span className="font-display text-3xl font-bold text-primary">₹2,000</span>
                </div>
                <p className="mt-4 font-mono text-xs tracking-widest text-primary uppercase">
                  ● Healthy budget · 11% saved
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-[110rem] px-6 py-28 lg:px-12">
            <h2 className="font-display text-6xl font-bold tracking-tighter lg:text-8xl">
              Eight screens.
              <br />
              One clear month.
            </h2>
            <div className="mt-20 grid gap-px bg-border md:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <article key={f.n} className="bg-background px-8 py-12">
                  <span className="label-mono text-primary">{f.n}</span>
                  <h3 className="mt-6 font-display text-2xl font-medium tracking-tight">
                    {f.title}
                  </h3>
                  <p className="mt-4 font-serif text-lg leading-relaxed text-muted-foreground">
                    {f.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-[110rem] px-6 py-28 lg:px-12">
            <p className="label-mono text-primary">Categories</p>
            <div className="mt-12 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
              {categories.map(([name, subs]) => (
                <div key={name} className="bg-background p-8">
                  <h3 className="font-display text-xl font-medium">{name}</h3>
                  <p className="mt-3 font-mono text-xs leading-relaxed text-muted-foreground">
                    {subs}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto grid max-w-[110rem] gap-16 px-6 py-28 lg:grid-cols-2 lg:px-12">
            <div>
              <p className="label-mono text-primary">Monthly history</p>
              <h2 className="mt-6 font-display text-5xl font-bold tracking-tighter lg:text-6xl">
                Watch the trend, not the receipt.
              </h2>
              <table className="mt-12 w-full text-left">
                <thead>
                  <tr className="border-b border-border">
                    {["Month", "Budget", "Expenses", "Savings"].map((h) => (
                      <th key={h} className="label-mono py-4 font-normal text-muted-foreground">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {months.map((r) => (
                    <tr key={r.m} className="border-b border-border">
                      <td className="py-5 font-display">{r.m}</td>
                      <td className="py-5 font-mono text-sm">{r.b}</td>
                      <td className="py-5 font-mono text-sm">{r.e}</td>
                      <td className="py-5 font-mono text-sm text-primary">{r.s}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <p className="label-mono text-primary">Savings goal</p>
              <h2 className="mt-6 font-display text-5xl font-bold tracking-tighter lg:text-6xl">
                Buy a laptop.
              </h2>
              <div className="mt-12 border border-border bg-card p-8">
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-sm text-muted-foreground">Target</span>
                  <span className="font-display text-2xl font-bold">₹80,000</span>
                </div>
                <div className="mt-5 flex items-baseline justify-between">
                  <span className="font-mono text-sm text-muted-foreground">Saved so far</span>
                  <span className="font-display text-2xl font-bold text-primary">₹28,000</span>
                </div>
                <div className="mt-8 h-2 w-full bg-secondary">
                  <div className="h-full w-[35%] bg-primary" />
                </div>
                <p className="mt-4 font-mono text-xs tracking-widest text-muted-foreground uppercase">
                  35% · Target date December 2026 · +₹3,500 this month
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto grid max-w-[110rem] gap-16 px-6 py-28 lg:grid-cols-[1fr_1fr] lg:px-12">
            <div>
              <p className="label-mono text-primary">AI budget assistant</p>
              <h2 className="mt-6 font-display text-6xl font-bold tracking-tighter lg:text-7xl">
                It reads your budget, not the internet.
              </h2>
              <div className="mt-12 space-y-8">
                <div className="rule-tick pl-6">
                  <p className="font-serif text-2xl italic">“I only have ₹3,000 left.”</p>
                  <p className="mt-3 font-mono text-sm leading-relaxed text-muted-foreground">
                    Cut restaurant visits · BMTC over cabs · pause shopping — estimated saving
                    ₹1,200.
                  </p>
                </div>
                <div className="rule-tick pl-6">
                  <p className="font-serif text-2xl italic">“I want to save ₹50,000 this year.”</p>
                  <p className="mt-3 font-mono text-sm leading-relaxed text-muted-foreground">
                    ₹4,167 a month — here's where to trim it from.
                  </p>
                </div>
                <div className="rule-tick pl-6">
                  <p className="font-serif text-2xl italic">“Where am I spending most?”</p>
                  <p className="mt-3 font-mono text-sm leading-relaxed text-muted-foreground">
                    38% of this month went to food.
                  </p>
                </div>
              </div>
            </div>

            <div className="border border-border bg-card p-8">
              <p className="font-serif text-xl italic">
                “Create a monthly budget for a Christ University student in Koramangala with
                ₹20,000.”
              </p>
              <dl className="mt-8 divide-y divide-border border-t border-border">
                {aiPlan.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between py-4">
                    <dt className="font-mono text-sm text-muted-foreground">{k}</dt>
                    <dd className="font-display text-lg">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-[110rem] px-6 py-32 text-center lg:px-12">
            <h2 className="font-display text-[14vw] leading-[0.85] font-bold tracking-tighter lg:text-[11rem]">
              PLAN FIRST
            </h2>
            <a
              href="#top"
              className="mt-12 inline-flex items-center gap-3 bg-primary px-9 py-5 font-mono text-sm tracking-[0.14em] text-primary-foreground uppercase transition-opacity hover:opacity-90"
            >
              Create your budget →
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto grid max-w-[110rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-6 py-10 lg:px-12">
          <span className="label-mono min-w-0 text-muted-foreground">
            Spendly — Student Budget Planner
          </span>
          <span className="label-mono shrink-0 text-primary">Bangalore, 2026</span>
        </div>
      </footer>
    </div>
  );
}
