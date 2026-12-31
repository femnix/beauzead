import { lazy, Suspense, useEffect, useLayoutEffect, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import EmployeeRoute from "./EmployeeRoute.jsx";
import AdminRoute from "./AdminRoute.jsx";

const AdminDashboard = lazy(() => import("./AdminDashboard.jsx"));
const EmployeeOnboarding = lazy(() => import("./EmployeeOnboarding.jsx"));
const EmployeeDashboard = lazy(() => import("./EmployeeDashboard.jsx"));
const AdminSetup = lazy(() => import("./AdminSetup.jsx"));
import { supabase } from "./supabase";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BriefcaseBusiness, Building2, UserRound,
  Check, ChevronDown, Code2, Eye, EyeOff, Globe2, LockKeyhole, Mail, MapPin, Menu, Network,
  Newspaper, Package, Send, ShieldCheck, Sparkles, FileText, X, LoaderCircle
} from "lucide-react";

const businesses = [
  {
    id: "metric-flux",
    name: "Metric Flux Solutions",
    category: "Technology & Digital Transformation",
    status: "Subsidiary",
    description: "A software development and digital solutions company delivering web and mobile applications, ecommerce platforms, AI services, IT solutions and digital growth services.",
    detail: "Metric Flux Solutions is the group's technology and digital transformation business. Founded in Kerala, India, the company builds software, web and mobile applications, ecommerce platforms and AI-enabled solutions, while supporting businesses with design, IT and digital marketing capabilities.",
    services: ["Website and web application development", "Android and iOS app development", "Custom software and ecommerce platforms", "AI solutions and technology integration", "Graphic design, branding and UI/UX", "Digital marketing, SEO and IT solutions"],
    profile: {
      overview: "Metric Flux Solutions helps businesses plan, build and grow their digital presence through software engineering, digital products and technology services. Its offering spans the full journey from design and development to online visibility and ongoing technology support.",
      founded: "12 May 2023",
      foundedLocation: "Mattannur, Kannur, Kerala, India",
      expansion: "July 2025 — expanded global operations with a branch in Northamptonshire, United Kingdom.",
      mission: "To build impactful digital solutions that help businesses of every size scale efficiently and compete in global markets.",
      indiaOffice: "46/A1, PKP Building, Mattannur, Kannur, Kerala, India",
      ukOffice: "86, Stanwellway, Northamptonshire, United Kingdom",
      email: "info@metricfluxsolutions.com",
      phone: "+44 7599577719",
      serviceLines: [
        ["Website Development", "Custom, responsive websites tailored to each brand's identity and business goals."],
        ["Android & iOS App Development", "Native and cross-platform mobile applications designed around usability and performance."],
        ["Graphic Designing", "Creative visual design, branding, UI/UX and marketing materials."],
        ["Digital Marketing", "SEO, SEM and social media strategies to improve visibility, engagement and growth."],
        ["Customised Ecommerce", "Scalable ecommerce solutions for retail and online businesses."],
        ["Web Application Development", "Secure, scalable web applications designed around business requirements and workflows."]
      ],
      capabilities: ["Custom software development", "Web and mobile platforms", "Ecommerce development", "AI services and integration", "UI/UX and brand design", "SEO and digital marketing", "Managed IT and network solutions", "Cybersecurity", "Cloud infrastructure", "Data backup and recovery"],
      milestones: [
        ["May 2023", "Founded in Mattannur, Kannur, Kerala, India."],
        ["2023–2025", "Expanded capabilities across web, mobile, AI, ecommerce and digital marketing."],
        ["July 2025", "Expanded global operations with a branch in Northamptonshire, United Kingdom."]
      ],
      website: "https://www.metricfluxsolutions.com/"
    },
    icon: Code2,
    url: "https://www.metricfluxsolutions.com/",
    number: "01",
  },
  {
    id: "bzead",
    name: "BZEAD",
    category: "Digital commerce",
    status: "Subsidiary",
    description: "A multi-vendor marketplace connecting independent sellers with customers.",
    detail: "BZEAD is the group's digital commerce business, developing a marketplace experience for sellers and buyers across markets.",
    services: ["Multi-vendor marketplace", "Seller and buyer experiences", "Product discovery and commerce", "Cross-border marketplace ambitions"],
    icon: Globe2,
    url: "https://www.bzead.com",
    number: "02",
  },
  {
    id: "beauzead-logistics",
    name: "Beauzead Logistics",
    category: "Global logistics",
    status: "Planned venture",
    description: "A planned venture exploring global logistics and supply-chain opportunities.",
    detail: "Beauzead Logistics is a future business initiative. Its services and operating model are still being developed.",
    services: ["Global logistics planning", "Freight and shipping opportunities", "Fulfilment concepts", "Supply-chain development"],
    icon: Package,
    url: null,
    number: "03",
  },
];

const navItems = [
  ["Home", "/"],
  ["Businesses", "/businesses"],
  ["Careers", "/careers"],
  ["About", "/about"],
  ["News", "/news"],
  ["Contact", "/contact"],
];

function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand-slot" to="/" aria-label="BEAUZEAD home">
          <img src="/beauzead-wordmark.png" alt="BEAUZEAD" />
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navItems.map(([label, path]) => (
            <NavLink key={path} to={path} end={path === "/"} className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
              {label}
            </NavLink>
          ))}
        </nav>
        <Link className="header-signin" to="/sign-in">Sign In</Link>
        <button className="mobile-menu-toggle" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"}>
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
      {open && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {navItems.map(([label, path]) => <Link key={path} to={path} onClick={() => setOpen(false)}>{label}</Link>)}
          <Link to="/sign-in" className="mobile-signin" onClick={() => setOpen(false)}>Sign In</Link>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="footer-brand">
          <img className="footer-logo" src="/beauzead-wordmark.png" alt="BEAUZEAD" />
          <p>Building businesses and creating opportunities across technology, digital commerce and future ventures.</p>
        </div>
        <div className="footer-col">
          <span className="footer-heading">Explore</span>
          <Link to="/about">About us</Link>
          <Link to="/businesses">Our businesses</Link>
          <Link to="/vision">Our vision</Link>
          <Link to="/careers">Careers</Link>
        </div>
        <div className="footer-col">
          <span className="footer-heading">Businesses</span>
          <span>Metric Flux Solutions</span>
          <a href="https://www.bzead.com" target="_blank" rel="noreferrer">BZEAD <ArrowUpRight size={12} /></a>
          <span>Beauzead Logistics <small>Planned</small></span>
        </div>
        <div className="footer-col">
          <span className="footer-heading">Get in touch</span>
          <Link to="/contact">Corporate enquiries</Link>
          <Link to="/contact">Partnerships</Link>
          <Link to="/careers">Work with us</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} BEAUZEAD LTD. All rights reserved.</span>
        <div><Link to="/legal">Legal</Link><Link to="/privacy">Privacy</Link><Link to="/contact">Contact</Link></div>
      </div>
    </footer>
  );
}

function Eyebrow({ children }) {
  return <div className="eyebrow"><span />{children}</div>;
}


function BusinessCard({ business, compact = false }) {
  const Icon = business.icon;
  return (
    <article className={compact ? "business-card compact" : "business-card"}>
      <div className="business-card-top">
        <span className="business-number">{business.number}</span>
        <span className={business.status === "Planned venture" ? "status planned" : "status"}>{business.status}</span>
      </div>
      <div className="business-icon"><Icon size={22} strokeWidth={1.5} /></div>
      <span className="business-category">{business.category}</span>
      <h3>{business.name}</h3>
      <p>{business.description}</p>
      {business.url
        ? <a className="text-link" href={business.url} target="_blank" rel="noreferrer">Explore business <ArrowUpRight size={15} /></a>
        : <Link className="text-link" to={`/businesses/${business.id}`}>View business profile <ArrowRight size={15} /></Link>}
    </article>
  );
}

function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-grid" />
        <div className="hero-content">
          <Eyebrow>BEAUZEAD LTD · INTERNATIONAL BUSINESS GROUP</Eyebrow>
          <h1>Building businesses.<br /><em>Connecting the world.</em></h1>
          <p className="hero-copy">A growing business group developing opportunities across technology, digital commerce and the ventures of tomorrow.</p>
          <div className="hero-actions">
            <Link to="/businesses" className="button button-gold">Explore our businesses <ArrowUpRight size={16} /></Link>
            <Link to="/about" className="button button-outline">Discover BEAUZEAD <ArrowRight size={16} /></Link>
          </div>
        </div>
        <div className="hero-aside">
          <span className="aside-rule" />
          <span>INDEPENDENT THINKING</span>
          <span>LONG-TERM BUILDING</span>
          <span>GLOBAL AMBITION</span>
        </div>
        <a href="#intro" className="scroll-cue"><span>SCROLL TO DISCOVER</span><ArrowDownRight size={16} /></a>
        <div className="hero-index">01 <span>/</span> 04</div>
      </section>

      <section className="intro-section section-pad" id="intro">
        <div className="intro-label"><Eyebrow>WHO WE ARE</Eyebrow><span className="side-note">A parent company with a forward-looking portfolio.</span></div>
        <div className="intro-copy">
          <h2>Different businesses.<br /><span>One shared ambition.</span></h2>
          <p>BEAUZEAD LTD is a parent company bringing together businesses with distinct capabilities and a shared ambition to build useful, forward-looking services.</p>
          <Link to="/about" className="text-link">More about BEAUZEAD <ArrowUpRight size={15} /></Link>
        </div>
      </section>

      <section className="businesses-section section-pad">
        <div className="section-heading">
          <div><Eyebrow>OUR BUSINESS PORTFOLIO</Eyebrow><h2>Built across <em>industries.</em></h2></div>
          <Link to="/businesses" className="round-link" aria-label="View all businesses"><ArrowUpRight size={19} /></Link>
        </div>
        <div className="business-grid">{businesses.map((business) => <BusinessCard key={business.id} business={business} />)}</div>
      </section>

      <section className="principles-section">
        <div className="principles-image">
          <div className="image-caption"><span>OUR APPROACH</span><span>01 — 03</span></div>
        </div>
        <div className="principles-content">
          <Eyebrow>HOW WE THINK</Eyebrow>
          <h2>Progress is built<br />with <em>purpose.</em></h2>
          <p>We believe meaningful businesses are built through clear thinking, responsible decisions and a commitment to keep improving.</p>
          <div className="principle-list">
            <div><span>01</span><b>Think long term</b><p>Build with a clear view of what comes next.</p></div>
            <div><span>02</span><b>Stay curious</b><p>Explore ideas, technology and new possibilities.</p></div>
            <div><span>03</span><b>Act with intent</b><p>Make decisions grounded in purpose and value.</p></div>
          </div>
          <Link to="/vision" className="text-link">Our vision and values <ArrowUpRight size={15} /></Link>
        </div>
      </section>

      <section className="journey-section section-pad">
        <div className="section-heading">
          <div><Eyebrow>LOOKING AHEAD</Eyebrow><h2>A journey still <em>unfolding.</em></h2></div>
          <p>We are focused on strengthening our existing businesses while exploring opportunities for the future.</p>
        </div>
        <div className="journey-line">
          <div><span className="journey-dot filled" /><small>ESTABLISHED</small><h3>Technology</h3><p>Metric Flux Solutions begins its journey.</p></div>
          <div><span className="journey-dot filled" /><small>INCORPORATED</small><h3>BEAUZEAD LTD</h3><p>The parent company is incorporated in the UK.</p></div>
          <div><span className="journey-dot" /><small>IN DEVELOPMENT</small><h3>New horizons</h3><p>Building the next chapter of the group.</p></div>
        </div>
      </section>

      <section className="careers-banner">
        <div><Eyebrow>CAREERS AT BEAUZEAD</Eyebrow><h2>Good work starts<br />with <em>good people.</em></h2><p>Explore opportunities across our business group and be part of what comes next.</p></div>
        <Link to="/careers" className="button button-gold">Explore careers <ArrowUpRight size={16} /></Link>
        <div className="careers-watermark">B</div>
      </section>
    </>
  );
}

function About() {
  return (
    <>
      <section className="content-split section-pad">
        <div><Eyebrow>OUR COMPANY</Eyebrow><h2>Independent businesses.<br /><em>Shared direction.</em></h2></div>
        <div className="prose"><p>We are building a portfolio of businesses with their own focus, capabilities and customers. Our role is to provide a shared direction while allowing each business to concentrate on what it does best.</p><p>Today, the group’s portfolio includes technology and digital commerce. We are also exploring future opportunities in global logistics.</p></div>
      </section>
      <section className="values-section section-pad">
        <Eyebrow>WHAT GUIDES US</Eyebrow><h2>Principles that shape<br /><em>our decisions.</em></h2>
        <div className="values-grid">
          {[
            ["01","Clarity","We value clear goals, thoughtful strategy and honest communication."],
            ["02","Innovation","We remain open to better ideas, new technology and fresh perspectives."],
            ["03","Responsibility","We aim to build carefully, act with integrity and learn from every step."],
            ["04","Long-term thinking","We look beyond the immediate moment and focus on sustainable progress."]
          ].map(([n,t,d]) => <div className="value-card" key={n}><span>{n}</span><h3>{t}</h3><p>{d}</p></div>)}
        </div>
      </section>
      <section className="dark-statement"><Eyebrow>OUR OUTLOOK</Eyebrow><h2>Build with purpose.<br /><em>Grow with perspective.</em></h2></section>
    </>
  );
}

function Businesses() {
  return (
    <>
      <section className="businesses-page section-pad">
        {businesses.map((b) => {
          const Icon = b.icon;
          return <article className="business-row" key={b.id}>
            <div className="business-row-number">{b.number}</div>
            <div className="business-row-icon"><Icon size={25} strokeWidth={1.4} /></div>
            <div className="business-row-main"><span className="business-category">{b.category} · {b.status}</span><h2>{b.name}</h2><p>{b.detail}</p><ul>{b.services.map((s) => <li key={s}><Check size={13} />{s}</li>)}</ul></div>
            <div className="business-row-action">{b.url ? <a href={b.url} target="_blank" rel="noreferrer" className="round-link" aria-label={`Visit ${b.name}`}><ArrowUpRight size={18} /></a> : b.status === "Planned venture" ? <span className="coming-soon">COMING SOON</span> : <Link to={`/businesses/${b.id}`} className="round-link" aria-label={`View ${b.name}`}><ArrowRight size={18} /></Link>}</div>
          </article>;
        })}
      </section>
    </>
  );
}

function BusinessDetail() {
  const { pathname } = useLocation();
  const slug = pathname.split("/").pop();
  const business = businesses.find((b) => b.id === slug);
  if (!business) return <NotFound />;
  const Icon = business.icon;
  return <><section className="detail-section section-pad"><div className="detail-icon"><Icon size={34} /></div><div><Eyebrow>FOCUS AREAS</Eyebrow><h2>Areas of <em>focus.</em></h2><ul className="detail-list">{business.services.map(s => <li key={s}><Check size={15}/>{s}</li>)}</ul>{business.url && <a className="button button-dark" href={business.url} target="_blank" rel="noopener noreferrer">Visit official website <ArrowUpRight size={15}/></a>}{business.profile && <div className="company-profile">
      <div className="company-profile-intro"><Eyebrow>ABOUT THE BUSINESS</Eyebrow><p>{business.profile.overview}</p></div>
      <div className="company-facts">
        <div><small>ESTABLISHED</small><b>{business.profile.founded}</b><span>{business.profile.foundedLocation}</span></div>
        <div><small>GLOBAL PRESENCE</small><b>India & United Kingdom</b><span>{business.profile.expansion}</span></div>
        <div><small>CONTACT</small><b><a href={`mailto:${business.profile.email}`}>{business.profile.email}</a></b><span><a href={`tel:${business.profile.phone.replace(/[^+\d]/g, "")}`}>{business.profile.phone}</a></span></div>
      </div>
      <div className="company-profile-block"><h3>Our mission</h3><p>{business.profile.mission}</p></div>
      <div className="company-profile-block"><h3>Services</h3><div className="company-service-grid">{business.profile.serviceLines.map(([name, description]) => <article key={name}><h4>{name}</h4><p>{description}</p></article>)}</div></div>
      <div className="company-profile-block"><h3>Additional capabilities</h3><ul className="company-capabilities">{business.profile.capabilities.map(item => <li key={item}><Check size={14}/>{item}</li>)}</ul></div>
      <div className="company-profile-block"><h3>Our journey</h3><div className="company-milestones">{business.profile.milestones.map(([date, description]) => <article key={date}><b>{date}</b><p>{description}</p></article>)}</div></div>
      <div className="company-offices"><article><small>INDIA OFFICE</small><p>{business.profile.indiaOffice}</p></article><article><small>UNITED KINGDOM OFFICE</small><p>{business.profile.ukOffice}</p></article></div>
      <a className="company-site-link" href={business.profile.website} target="_blank" rel="noopener noreferrer">www.metricfluxsolutions.com <ArrowUpRight size={15}/></a>
    </div>}{!business.url && (business.status === "Planned venture" ? <span className="coming-soon">PLANNED VENTURE · NOT YET OPERATING</span> : <span className="detail-note">Official website details will be added here.</span>)}</div></section></>;
}

function Vision() {
  return <><section className="vision-cards section-pad"><div><Sparkles/><span>01</span><h3>Build useful things</h3><p>Focus on products and services that create practical value.</p></div><div><Network/><span>02</span><h3>Connect capabilities</h3><p>Bring different strengths together while respecting each business’s identity.</p></div><div><Globe2/><span>03</span><h3>Think beyond borders</h3><p>Explore opportunities in new markets with care and discipline.</p></div></section><section className="dark-statement"><Eyebrow>THE ROAD AHEAD</Eyebrow><h2>Ambition is a direction.<br /><em>Progress is the work.</em></h2></section></>;
}

const JOBS_PER_PAGE = 6;

function formatJobSalary(job) {
  const currency = job.currency_code || "USD";
  const formatAmount = (amount) => {
    const value = Number(amount);
    if (!Number.isFinite(value)) return "";
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(value);
    } catch {
      return currency + " " + value.toLocaleString();
    }
  };

  if (job.salary_min == null && job.salary_max == null) return "";
  if (job.salary_min != null && job.salary_max != null) {
    return formatAmount(job.salary_min) + " – " + formatAmount(job.salary_max);
  }
  return job.salary_min != null
    ? "From " + formatAmount(job.salary_min)
    : "Up to " + formatAmount(job.salary_max);
}

function formatJobDeadline(value) {
  if (!value) return "No deadline";
  const date = new Date(value + "T00:00:00");
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function Careers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const requestedPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const safeRequestedPage = Number.isFinite(requestedPage) ? Math.max(1, requestedPage) : 1;

  useEffect(() => {
    let cancelled = false;
    const loadJobs = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const { data, error } = await supabase
          .from("public_careers_jobs")
          .select("*")
          .order("published_at", { ascending: false })
          .order("title", { ascending: true });
        if (cancelled) return;
        if (error) throw error;
        setJobs(Array.isArray(data) ? data : []);
      } catch (error) {
        if (cancelled) return;
        console.error("Unable to load public careers listings:", error);
        setJobs([]);
        setLoadError("We couldn't load vacancies right now. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadJobs();
    return () => { cancelled = true; };
  }, [refreshKey]);

  const totalPages = Math.max(1, Math.ceil(jobs.length / JOBS_PER_PAGE));
  const currentPage = Math.min(safeRequestedPage, totalPages);
  const visibleJobs = jobs.slice((currentPage - 1) * JOBS_PER_PAGE, currentPage * JOBS_PER_PAGE);

  useEffect(() => {
    if (!loading && searchParams.has("page") && String(currentPage) !== searchParams.get("page")) {
      const nextParams = new URLSearchParams(searchParams);
      if (currentPage === 1) nextParams.delete("page");
      else nextParams.set("page", String(currentPage));
      setSearchParams(nextParams, { replace: true });
    }
  }, [currentPage, loading, searchParams, setSearchParams]);

  const pageUrl = (page) => page === 1 ? "/careers" : "/careers?page=" + page;
  const roleCountLabel = jobs.length === 1 ? "ROLE" : "ROLES";

  return (
    <section className="jobs-section section-pad">
      <div className="section-heading">
        <div><Eyebrow>OPEN POSITIONS</Eyebrow><h2>Find your <em>opportunity.</em></h2></div>
        <span className="job-count">
          {loading ? "LOADING OPEN ROLES" : loadError ? "VACANCIES UNAVAILABLE" : jobs.length + " OPEN " + roleCountLabel}
        </span>
      </div>

      {loading ? (
        <div className="jobs-state" role="status">
          <span className="jobs-state-mark"><BriefcaseBusiness size={22}/></span>
          <h3>Loading open positions</h3>
          <p>Checking the latest opportunities at BEAUZEAD.</p>
        </div>
      ) : loadError ? (
        <div className="jobs-state jobs-error" role="alert">
          <span className="jobs-state-mark"><BriefcaseBusiness size={22}/></span>
          <h3>Vacancies couldn't be loaded</h3>
          <p>{loadError}</p>
          <button type="button" className="jobs-retry" onClick={() => setRefreshKey(value => value + 1)}>Try again</button>
        </div>
      ) : jobs.length === 0 ? (
        <div className="no-jobs">
          <span><BriefcaseBusiness size={23}/></span>
          <h3>No open positions right now</h3>
          <p>We are not currently advertising vacancies. Please revisit this page for future opportunities.</p>
          <Link to="/contact" className="text-link">Make a general enquiry <ArrowUpRight size={15}/></Link>
        </div>
      ) : (
        <>
          <div className="jobs-list">
            {visibleJobs.map(job => {
              const salary = formatJobSalary(job);
              const meta = [
                job.company_name,
                job.department_name,
                job.location,
                job.employment_type_label,
                job.workplace_type_label,
              ].filter(Boolean);
              return (
                <article className="job-card job-card-compact" key={job.id}>
                  <div className="job-card-main">
                    <div className="job-card-meta">
                      {meta.map((item, index) => <span key={job.id + "-meta-" + index}>{item}</span>)}
                    </div>
                    <h3>{job.title}</h3>
                    <p className="job-card-summary">{(job.description || "").replace(/\s+/g, " ").trim()}</p>
                    <div className="job-card-quick-facts">
                      {salary && <span>{salary}</span>}
                      <span>{job.openings} {Number(job.openings) === 1 ? "opening" : "openings"}</span>
                      <span>Apply by {formatJobDeadline(job.application_deadline)}</span>
                    </div>
                  </div>
                  <div className="job-card-action">
                    <Link className="job-view-button" to={"/careers/" + job.id}>View details <ArrowUpRight size={15}/></Link>
                    <span>Applications open</span>
                  </div>
                </article>
              );
            })}
          </div>
          {totalPages > 1 && (
            <nav className="job-pagination" aria-label="Careers pages">
              <Link className={currentPage === 1 ? "page-control disabled" : "page-control"}
                to={pageUrl(Math.max(1, currentPage - 1))}
                aria-disabled={currentPage === 1}
                tabIndex={currentPage === 1 ? -1 : 0}>Previous</Link>
              <div className="page-numbers">
                {Array.from({ length: totalPages }, (_, index) => index + 1).map(page => (
                  <Link key={page} className={page === currentPage ? "page-number current" : "page-number"}
                    to={pageUrl(page)} aria-current={page === currentPage ? "page" : undefined}>{page}</Link>
                ))}
              </div>
              <Link className={currentPage === totalPages ? "page-control disabled" : "page-control"}
                to={pageUrl(Math.min(totalPages, currentPage + 1))}
                aria-disabled={currentPage === totalPages}
                tabIndex={currentPage === totalPages ? -1 : 0}>Next</Link>
            </nav>
          )}
        </>
      )}
    </section>
  );
}

function usePublicJob(jobId) {
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data, error: queryError } = await supabase
          .from("public_careers_jobs")
          .select("*")
          .eq("id", jobId)
          .maybeSingle();
        if (cancelled) return;
        if (queryError) throw queryError;
        if (!data) setError("This vacancy is no longer available.");
        setJob(data || null);
      } catch (error) {
        if (cancelled) return;
        console.error("Unable to load vacancy:", error);
        setError("We couldn't load this vacancy right now. Please try again.");
        setJob(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    if (jobId) load();
    else { setError("The selected vacancy is invalid."); setLoading(false); }
    return () => { cancelled = true; };
  }, [jobId]);

  return { job, loading, error };
}

function CareersUnavailable({ loading, error }) {
  return (
    <section className="job-detail-page section-pad">
      <Link to="/careers" className="job-back-link"><ArrowRight size={14}/> Back to careers</Link>
      <div className="jobs-state" role={loading ? "status" : "alert"}>
        <span className="jobs-state-mark"><BriefcaseBusiness size={22}/></span>
        <h3>{loading ? "Loading vacancy" : "Vacancy unavailable"}</h3>
        <p>{loading ? "Retrieving the full job description." : error}</p>
        {!loading && <Link className="text-link" to="/careers">View all open positions <ArrowUpRight size={15}/></Link>}
      </div>
    </section>
  );
}

function JobDetails() {
  const { jobId } = useParams();
  const { job, loading, error } = usePublicJob(jobId);

  if (loading || error || !job) return <CareersUnavailable loading={loading} error={error}/>;
  const salary = formatJobSalary(job);

  return (
    <section className="job-detail-page section-pad">
      <Link to="/careers" className="job-back-link"><ArrowRight size={14}/> Back to careers</Link>
      <div className="job-detail-layout">
        <article className="job-detail-main">
          <div className="job-detail-kicker"><Eyebrow>CAREERS AT BEAUZEAD</Eyebrow></div>
          <div className="job-detail-meta">
            {[job.company_name, job.department_name, job.location, job.employment_type_label, job.workplace_type_label].filter(Boolean).map((item,index) => <span key={index}>{item}</span>)}
          </div>
          <h1>{job.title}</h1>
          <div className="job-detail-section">
            <h2>About the role</h2>
            <p className="job-detail-copy">{job.description}</p>
          </div>
          {job.requirements && (
            <div className="job-detail-section">
              <h2>Requirements</h2>
              <p className="job-detail-copy">{job.requirements}</p>
            </div>
          )}
          <div className="job-detail-section job-detail-about-company">
            <h2>About the company</h2>
            <p>{job.company_name} is part of the BEAUZEAD group.</p>
          </div>
        </article>
        <aside className="job-detail-aside">
          <div className="job-apply-panel">
            <span className="job-apply-eyebrow">POSITION OVERVIEW</span>
            <h2>{job.title}</h2>
            {salary && <div className="job-overview-item"><small>Salary range</small><b>{salary}</b></div>}
            <div className="job-overview-item"><small>Location</small><b>{job.location}</b></div>
            <div className="job-overview-item"><small>Employment type</small><b>{job.employment_type_label}</b></div>
            <div className="job-overview-item"><small>Work arrangement</small><b>{job.workplace_type_label}</b></div>
            <div className="job-overview-item"><small>Openings</small><b>{job.openings}</b></div>
            <div className="job-overview-item"><small>Application deadline</small><b>{formatJobDeadline(job.application_deadline)}</b></div>
            <Link to={"/careers/" + job.id + "/apply"} className="job-apply-button">Apply now <ArrowUpRight size={16}/></Link>
            <p className="job-apply-note">No account or sign-in is required to apply.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}

function JobApplication() {
  const { jobId } = useParams();
  const { job, loading, error } = usePublicJob(jobId);
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", website: "" });
  const [cv, setCv] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState(null);

  const update = event => {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
    setSubmitError("");
  };

  const selectCv = event => {
    const file = event.target.files?.[0] || null;
    setSubmitError("");
    if (!file) { setCv(null); return; }
    const extension = file.name.split(".").pop()?.toLowerCase();
    const allowed = ["pdf", "doc", "docx"];
    if (!allowed.includes(extension)) {
      setCv(null);
      event.target.value = "";
      setSubmitError("Upload your CV as a PDF, DOC or DOCX file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setCv(null);
      event.target.value = "";
      setSubmitError("Your CV must be 5 MB or smaller.");
      return;
    }
    setCv(file);
  };

  const submit = async event => {
    event.preventDefault();
    setSubmitError("");
    if (!cv) {
      setSubmitError("Please attach your CV before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const body = new FormData();
      body.append("jobId", job.id);
      body.append("fullName", form.fullName.trim());
      body.append("email", form.email.trim());
      body.append("phone", form.phone.trim());
      body.append("website", form.website);
      body.append("cv", cv, cv.name);

      const { data, error: functionError } = await supabase.functions.invoke("submit-job-application", { body });
      if (functionError) {
        let message = functionError.message || "Your application could not be submitted.";
        try {
          const payload = await functionError.context?.json?.();
          if (payload?.error) message = payload.error;
        } catch {}
        throw new Error(message);
      }
      if (!data?.success) throw new Error(data?.error || "Your application could not be submitted.");
      setSuccess(data);
      setForm({ fullName: "", email: "", phone: "", website: "" });
      setCv(null);
    } catch (submitFailure) {
      setSubmitError(submitFailure?.message || "Your application could not be submitted. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || error || !job) return <CareersUnavailable loading={loading} error={error}/>;

  if (success) {
    return (
      <section className="job-application-page section-pad">
        <div className="application-success">
          <span className="application-success-icon"><Check size={28}/></span>
          <Eyebrow>APPLICATION RECEIVED</Eyebrow>
          <h1>Thank you for applying.</h1>
          <p>Your application for <strong>{job.title}</strong> has been submitted successfully. Our recruitment team will review your details.</p>
          {success.reference && <span className="application-reference">Application reference: {success.reference}</span>}
          <Link className="job-view-button" to="/careers">Back to careers <ArrowUpRight size={15}/></Link>
        </div>
      </section>
    );
  }

  return (
    <section className="job-application-page section-pad">
      <Link to={"/careers/" + job.id} className="job-back-link"><ArrowRight size={14}/> Back to job details</Link>
      <div className="job-application-layout">
        <div className="job-application-intro">
          <Eyebrow>JOIN BEAUZEAD</Eyebrow>
          <h1>Apply for<br/><em>{job.title}</em></h1>
          <p>Complete the form below and attach your CV. No registration or sign-in is needed.</p>
          <div className="application-job-summary">
            <b>{job.title}</b>
            <span>{job.company_name} · {job.location}</span>
            <span>Apply by {formatJobDeadline(job.application_deadline)}</span>
          </div>
        </div>

        <form className="job-application-form" onSubmit={submit}>
          <div className="application-form-heading">
            <span>APPLICATION FORM</span>
            <h2>Your details</h2>
            <p>Fields marked with * are required.</p>
          </div>
          <label>Full name <b>*</b>
            <input name="fullName" type="text" required minLength={2} maxLength={120} autoComplete="name"
              value={form.fullName} onChange={update} placeholder="Enter your full name"/>
          </label>
          <label>Email address <b>*</b>
            <input name="email" type="email" required maxLength={254} autoComplete="email"
              value={form.email} onChange={update} placeholder="you@example.com"/>
          </label>
          <label>Contact number <b>*</b>
            <input name="phone" type="tel" required minLength={7} maxLength={30} autoComplete="tel"
              value={form.phone} onChange={update} placeholder="+44 7000 000000"/>
          </label>
          <label className="application-file-field">Upload CV <b>*</b>
            <span className={"application-file-drop " + (cv ? "has-file" : "")}>
              <FileText size={23}/>
              <strong>{cv ? cv.name : "Choose your CV"}</strong>
              <small>{cv ? (cv.size / (1024 * 1024)).toFixed(2) + " MB · Ready to upload" : "PDF, DOC or DOCX · Maximum 5 MB"}</small>
              <input type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                required={!cv} onChange={selectCv}/>
            </span>
          </label>
          <label className="application-honeypot" aria-hidden="true">
            Website
            <input name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={update}/>
          </label>
          {submitError && <p className="application-form-error" role="alert">{submitError}</p>}
          <button className="job-apply-button application-submit" type="submit" disabled={submitting}>
            {submitting ? "Submitting application..." : "Submit application"} <ArrowUpRight size={16}/>
          </button>
          <p className="application-privacy-note">Your details and CV will only be available to the authorised BEAUZEAD recruitment team for this vacancy.</p>
        </form>
      </div>
    </section>
  );
}
function News() {
  return <><section className="news-empty section-pad"><Newspaper size={30}/><Eyebrow>THE NEWSROOM</Eyebrow><h2>Stories worth<br /><em>sharing, soon.</em></h2><p>There are no published announcements yet. Check back as our businesses and initiatives develop.</p></section></>;
}

function Contact() {
  const [searchParams] = useSearchParams();
  const hasPortalRequest = searchParams.get("subject") === "Portal account access";
  const requestedRole = searchParams.get("role");
  const isCareersEnquiry = Boolean(requestedRole);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: hasPortalRequest ? "Portal account access" : isCareersEnquiry ? "Careers enquiry" : "General enquiry",
    message: hasPortalRequest
      ? "I need assistance with access to the BEAUZEAD portal."
      : isCareersEnquiry
        ? "I would like to enquire about the " + requestedRole + " position. Please share the application process and next steps."
        : ""
  });
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    setSent(true);
  };
  return <><section className="contact-section section-pad"><div className="contact-info"><Eyebrow>GET IN TOUCH</Eyebrow><h2>We welcome<br /><em>good conversations.</em></h2><div className="contact-method"><Mail/><div><small>CORPORATE EMAIL</small><span>Contact details will be published here.</span></div></div><div className="contact-method"><Building2/><div><small>COMPANY</small><span>BEAUZEAD LTD · United Kingdom</span></div></div><div className="contact-method"><MapPin/><div><small>REGISTERED OFFICE</small><span>Wellingborough, England, United Kingdom</span></div></div></div><form className="contact-form" onSubmit={submit}><label>Your name<input name="name" value={form.name} onChange={update} required placeholder="Full name"/></label><label>Email address<input name="email" type="email" value={form.email} onChange={update} required placeholder="you@example.com"/></label><label>Enquiry type<select name="subject" value={form.subject} onChange={update}><option>General enquiry</option><option>Careers enquiry</option><option>Portal account access</option><option>Business partnership</option><option>Media enquiry</option></select></label><label>Message<textarea name="message" rows="5" value={form.message} onChange={update} required placeholder="How can we help?"/></label><button className="button button-dark" type="submit">Send enquiry <Send size={15}/></button>{sent && <p className="form-note">This form is currently a UI preview and is not connected to an inbox or submission service.</p>}</form></section></>;
}

function Legal() {
  return <><section className="legal-section section-pad"><h2>BEAUZEAD LTD</h2><p>Registered in England and Wales. Company number: 16766954.</p><p>Registered office: 86 Stanwell Way, Wellingborough, NN8 3DL, United Kingdom.</p><p>Business and subsidiary descriptions on this website should be read alongside the legal disclosures of the relevant operating entity.</p><p>For privacy, data protection and website terms, contact the company before relying on this website for legal notices. Full policies must be approved and published before collecting personal information through production forms.</p></section></>;
}
function Privacy() {
  return <><section className="legal-section section-pad"><h2>Privacy notice pending</h2><p>The final notice should explain what personal information is collected, why it is used, lawful bases, retention, service providers, international transfers and how individuals can exercise their rights.</p></section></>;
}
function NotFound() { return <section className="not-found"><Eyebrow>PAGE NOT FOUND</Eyebrow><h1>This page isn’t<br/><em>here.</em></h1><Link className="button button-dark" to="/">Return home <ArrowRight size={15}/></Link></section>; }


function SignIn({ portalRole = "employee" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState(location.state?.message || "");
  const [submitting, setSubmitting] = useState(false);
  const [roleChoice, setRoleChoice] = useState(portalRole === "employer" ? "administrator" : "employee");
  const [forcePasswordChange, setForcePasswordChange] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [form, setForm] = useState({ userId: "", password: "" });

  useEffect(() => {
    let current = true;
    const checkFirstLogin = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data: profile } = await supabase
        .from("user_profiles")
        .select("role_code,must_change_password,is_active")
        .eq("id", session.user.id)
        .maybeSingle();
      if (current && profile?.is_active && profile.must_change_password) {
        setRoleChoice(profile.role_code === "employee" ? "employee" : "administrator");
        setForcePasswordChange(true);
        setFeedback("For your security, create a new password before continuing.");
      }
    };
    checkFirstLogin();
    return () => { current = false; };
  }, []);

  const update = (event) => {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
    setFeedback("");
  };

  const goToPortal = roleCode => {
    if (roleCode === "employee") navigate("/employee/dashboard", { replace: true });
    else navigate("/admin/dashboard", { replace: true });
  };

  const submit = async event => {
    event.preventDefault();
    setSubmitting(true);
    setFeedback("");
    try {
      const { data, error } = await supabase.functions.invoke("admin-auth", {
        body: { action: "login", userId: form.userId, password: form.password, roleCode: roleChoice },
      });
      if (error) {
        let message = error.message || "Sign in failed.";
        try { const payload = await error.context?.json?.(); if (payload?.error) message = payload.error; } catch {}
        throw new Error(message);
      }
      if (!data?.success || !data?.session || !data?.profile?.id) throw new Error(data?.error || "Invalid User ID or password.");
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
      if (sessionError) throw sessionError;

      if (data.profile.must_change_password) {
        setForcePasswordChange(true);
        setFeedback("Your administrator-issued password is temporary. Set a new password to continue.");
        return;
      }
      goToPortal(data.profile.role_code);
    } catch (error) {
      setFeedback(error.message || "Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const changePassword = async event => {
    event.preventDefault();
    setFeedback("");
    if (newPassword.length < 14) {
      setFeedback("Your new password must contain at least 14 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback("The passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-auth", {
        body: { action: "change-password", newPassword },
      });
      if (error) {
        let message = error.message || "Could not update your password.";
        try { const payload = await error.context?.json?.(); if (payload?.error) message = payload.error; } catch {}
        throw new Error(message);
      }
      if (!data?.success) throw new Error(data?.error || "Could not update your password.");
      goToPortal(data.roleCode);
    } catch (error) {
      setFeedback(error.message || "Could not update your password.");
    } finally {
      setSubmitting(false);
    }
  };

  const contactUrl = "/contact?subject=Portal%20account%20access";

  return (
    <section className="portal-page">
      <div className="portal-shell">
        <aside className="portal-aside">
          <img className="portal-wordmark" src="/beauzead-wordmark.png" alt="BEAUZEAD" />
          <div className="portal-aside-copy">
            <Eyebrow>SECURE CORPORATE ACCESS</Eyebrow>
            <h1>{forcePasswordChange ? <>One more<br /><em>step.</em></> : <>Welcome<br /><em>back.</em></>}</h1>
            <p>{forcePasswordChange ? "Protect your account by replacing the temporary password issued by your administrator." : "One place to access the work, tools and information that keep our business group moving."}</p>
          </div>
          <div className="portal-assurance"><ShieldCheck size={17} /><span>Secure access to the BEAUZEAD portal</span></div>
        </aside>

        <div className="portal-form-panel">
          <div className="portal-form-heading">
            <span className="portal-kicker">BEAUZEAD LTD · PORTAL</span>
            <h2>{forcePasswordChange ? "Set your new password" : "Sign in to your account"}</h2>
            <p>{forcePasswordChange ? "This step is required before you can access your employee workspace." : "Choose your portal role, then enter your assigned credentials."}</p>
          </div>

          {forcePasswordChange ? (
            <form className="portal-form" onSubmit={changePassword}>
              <label className="portal-field"><span>New password</span><input type="password" value={newPassword} onChange={event => {setNewPassword(event.target.value);setFeedback("");}} autoComplete="new-password" minLength={14} maxLength={128} required placeholder="At least 14 characters"/></label>
              <label className="portal-field"><span>Confirm new password</span><input type="password" value={confirmPassword} onChange={event => {setConfirmPassword(event.target.value);setFeedback("");}} autoComplete="new-password" minLength={14} maxLength={128} required placeholder="Enter the new password again"/></label>
              <p className="portal-helper-copy">Use at least 14 characters. Your temporary password will stop working after this change.</p>
              <button className="portal-submit" type="submit" disabled={submitting}>{submitting ? "Updating password…" : "Save new password"} <ArrowUpRight size={15}/></button>
              {feedback && <p className="portal-feedback" role="status">{feedback}</p>}
            </form>
          ) : (
            <>
              <div className="portal-role-selector" role="group" aria-label="Select portal role">
                <button type="button" className={roleChoice === "employee" ? "active" : ""} onClick={() => {setRoleChoice("employee");setFeedback("");}}><UserRound size={16}/><span>Employee</span><small>Employee workspace</small></button>
                <button type="button" className={roleChoice === "administrator" ? "active" : ""} onClick={() => {setRoleChoice("administrator");setFeedback("");}}><ShieldCheck size={16}/><span>Administrator</span><small>Management workspace</small></button>
              </div>
              <form className="portal-form" onSubmit={submit}>
                <label className="portal-field"><span>User ID</span><input type="text" name="userId" value={form.userId} onChange={update} autoComplete="username" placeholder="Enter your User ID" required /></label>
                <label className="portal-field">
                  <span>Password</span>
                  <span className="portal-password-wrap">
                    <input type={showPassword ? "text" : "password"} name="password" value={form.password} onChange={update} autoComplete="current-password" placeholder="Enter your password" required />
                    <button className="password-visibility" type="button" onClick={() => setShowPassword(visible => !visible)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button>
                  </span>
                </label>
                <div className="portal-form-options"><span className="portal-helper-copy">Use the credentials assigned by BEAUZEAD.</span><Link to={contactUrl} className="portal-text-link">Forgot password?</Link></div>
                <button className="portal-submit" type="submit" disabled={submitting}>{submitting ? "Verifying…" : "Sign In"} <ArrowUpRight size={15}/></button>
                {feedback && <p className="portal-feedback" role="status">{feedback}</p>}
              </form>
              <div className="portal-signup"><span>Need an account?</span><Link to={contactUrl} className="portal-text-link">Contact BEAUZEAD</Link></div>
              {roleChoice === "administrator" && <div className="portal-contact-note"><LockKeyhole size={15}/><p>First administrator? <Link to="/admin/setup">Set up the initial admin account</Link>.</p></div>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  // Every route or query-string navigation starts at the top of the page.
  // This also covers browser back/forward navigation and careers pagination.
  useLayoutEffect(() => {
    // Admin section and pagination state lives in the URL; keep the table position
    // stable when its query string changes, including Previous/Next page actions.
    if (location.pathname === "/admin/dashboard") return;
    // Use the broadly supported positional overload for older Safari releases.
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [location.pathname, location.search]);

  // Keep the admin shell outside Framer Motion transforms so its navigation
  // and full-width layout are not affected by a transformed containing block.
  if (location.pathname === "/admin/dashboard") {
    return <AdminRoute>{profile => <Suspense fallback={<div className="ad-auth-state"><LoaderCircle className="ad-auth-spinner" size={24}/><span>Loading administrator workspace…</span></div>}><AdminDashboard profile={profile}/></Suspense>}</AdminRoute>;
  }
  if (location.pathname === "/employee/dashboard") {
    return <EmployeeRoute>{profile => <Suspense fallback={<div className="employee-auth-loading"><LoaderCircle className="employee-spin" size={25}/>Loading employee workspace…</div>}><EmployeeDashboard profile={profile}/></Suspense>}</EmployeeRoute>;
  }

  return <AnimatePresence mode="wait"><motion.main key={location.pathname} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-7}} transition={{duration:.24}}><Routes location={location}>
    <Route path="/" element={<Home/>}/><Route path="/about" element={<About/>}/><Route path="/businesses" element={<Businesses/>}/><Route path="/businesses/:slug" element={<BusinessDetail/>}/><Route path="/vision" element={<Vision/>}/><Route path="/careers" element={<Careers/>}/><Route path="/careers/onboarding/:token" element={<Suspense fallback={<div className="employee-auth-loading"><LoaderCircle className="employee-spin" size={25}/>Loading onboarding…</div>}><EmployeeOnboarding/></Suspense>}/><Route path="/careers/:jobId/apply" element={<JobApplication/>}/><Route path="/careers/:jobId" element={<JobDetails/>}/><Route path="/admin/setup" element={<Suspense fallback={<div className="ad-auth-state"><LoaderCircle className="ad-auth-spinner" size={24}/><span>Loading administrator setup…</span></div>}><AdminSetup/></Suspense>}/><Route path="/sign-in" element={<SignIn portalRole="employee"/>}/><Route path="/employee/sign-in" element={<SignIn portalRole="employee"/>}/><Route path="/employer/sign-in" element={<SignIn portalRole="employer"/>}/><Route path="/admin/sign-in" element={<SignIn portalRole="employer"/>}/><Route path="/news" element={<News/>}/><Route path="/contact" element={<Contact/>}/><Route path="/legal" element={<Legal/>}/><Route path="/privacy" element={<Privacy/>}/><Route path="*" element={<NotFound/>}/>
  </Routes></motion.main></AnimatePresence>;
}

function AppLayout() {
  const location = useLocation();
  const isAdminArea = location.pathname.startsWith("/admin/") || location.pathname.startsWith("/employer/") || location.pathname.startsWith("/employee/");
  return <>{!isAdminArea && <Header/>}<AnimatedRoutes/>{!isAdminArea && <Footer/>}</>;
}

export default function App() {
  return <AppLayout/>;
}