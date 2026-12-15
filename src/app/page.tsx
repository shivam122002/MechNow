import Link from "next/link";

const services = [
  { icon: "⌁", name: "Engine repair" },
  { icon: "ϟ", name: "Battery help" },
  { icon: "◉", name: "Tyre puncture" },
  { icon: "⚙", name: "General repair" },
  { icon: "▱", name: "Brake service" },
  { icon: "⌖", name: "Towing" },
  { icon: "◌", name: "AC repair" },
  { icon: "＋", name: "More services" },
];

const steps = [
  ["01", "Tell us what happened", "Choose your vehicle, describe the problem, and share where you are."],
  ["02", "Meet a verified mechanic", "We connect your request with an available mechanic who handles your service."],
  ["03", "Approve before repairs", "Review the itemised estimate and decide before any repair work begins."],
];

const benefits = [
  ["✓", "Verified professionals", "Mechanic profiles go through a review before they can take jobs."],
  ["◎", "Clear estimates", "See labour and parts costs, then approve the work yourself."],
  ["↗", "Know what’s next", "Follow booking updates from request through service completion."],
];

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none">
        <path d="M20 36s13-12.4 13-22A13 13 0 0 0 7 14c0 9.6 13 22 13 22Z" fill="currentColor" />
        <path d="M12 18.5h16l-1.7-5h-4l-1.2-2h-3.3l-1.1 2h-3L12 18.5Z" fill="white" />
        <path d="M13.5 21h13M16 24l-2.8 4M24 24l2.8 4M20 22v5" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="20" cy="19.5" r="1" fill="white" />
      </svg>
    </span>
  );
}

function SearchForm() {
  return (
    <form className="search-panel" action="/find-mechanic" method="get">
      <label className="search-field">
        <span className="search-icon" aria-hidden="true">⌖</span>
        <span className="field-copy">
          <span className="field-label">Your location</span>
          <input name="location" placeholder="Enter area or city" autoComplete="street-address" />
        </span>
      </label>
      <span className="search-divider" aria-hidden="true" />
      <label className="search-field service-field">
        <span className="search-icon" aria-hidden="true">⚙</span>
        <span className="field-copy">
          <span className="field-label">Service needed</span>
          <select name="service" defaultValue="">
            <option value="" disabled>Select a service</option>
            <option>General repair</option>
            <option>Engine repair</option>
            <option>Battery problems</option>
            <option>Tyre puncture</option>
            <option>Emergency assistance</option>
          </select>
        </span>
      </label>
      <button className="button button-primary search-submit" type="submit">Find mechanics <span aria-hidden="true">→</span></button>
    </form>
  );
}

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" href="/" aria-label="MECHNOW home"><BrandMark /><span>MECH<span className="brand-accent">NOW</span></span></Link>
          <nav className="main-nav" aria-label="Main navigation">
            <Link href="/find-mechanic">Find a mechanic</Link>
            <a href="#services">Services</a>
            <a href="#how-it-works">How it works</a>
          </nav>
          <div className="header-actions"><Link className="login-link" href="/login">Log in</Link><Link className="button button-small button-outline" href="/mechanic/register">Join as a mechanic <span aria-hidden="true">↗</span></Link></div>
        </div>
      </header>

      <section className="hero">
        <div className="hero-orbit orbit-one" aria-hidden="true" /><div className="hero-orbit orbit-two" aria-hidden="true" />
        <div className="hero-inner">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-dot" /> ROADSIDE HELP, MADE SIMPLE</p>
            <h1>Car trouble?<br />We’ll <span>get you moving.</span></h1>
            <p className="hero-description">Find a trusted mechanic nearby. Get a clear estimate, approve the work, and follow every step from your phone.</p>
            <div className="hero-proof"><div className="proof-icons" aria-hidden="true"><span>✓</span><span>✓</span><span>✓</span></div><p><strong>Help when you need it.</strong><br /><span>Local professionals for the road ahead.</span></p></div>
          </div>
          <div className="hero-art" aria-label="Illustration of a car with roadside support">
            <div className="art-glow" /><div className="art-label label-verified"><span className="label-check">✓</span><span><b>Verified mechanics</b><small>Reviewed before taking jobs</small></span></div>
            <div className="road-line" />
            <svg className="car-illustration" viewBox="0 0 620 360" fill="none" role="img" aria-label="A navy vehicle ready for roadside assistance">
              <ellipse cx="311" cy="306" rx="248" ry="21" fill="#12304A" opacity=".1" />
              <path d="M92 235c10-35 29-62 65-73l82-25 54-66c11-13 26-20 43-20h87c21 0 39 10 51 27l51 68 40 16c16 7 26 22 26 40v44c0 15-12 27-27 27H107c-17 0-28-17-23-33l8-5Z" fill="#12304A" />
              <path d="m264 131 46-55c7-8 17-13 28-13h83c15 0 28 7 37 19l38 49H264Z" fill="#D7F4EC" />
              <path d="m321 75-44 56h-55l23-8 54-66c6-7 13-12 22-15v33Z" fill="#B5E8DB" />
              <path d="M105 194h46m368 0h45" stroke="#00B894" strokeWidth="8" strokeLinecap="round" />
              <path d="M120 226h28m345 0h42" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".65" />
              <path d="M175 265c0-37 30-67 67-67s67 30 67 67m67 0c0-37 30-67 67-67s67 30 67 67" stroke="#12304A" strokeWidth="13" />
              <circle cx="242" cy="264" r="39" fill="#F5F7FA" stroke="#263746" strokeWidth="9" /><circle cx="443" cy="264" r="39" fill="#F5F7FA" stroke="#263746" strokeWidth="9" />
              <circle cx="242" cy="264" r="13" fill="#00B894" /><circle cx="443" cy="264" r="13" fill="#00B894" />
              <path d="M190 171h57m188 0h62" stroke="#4C6577" strokeWidth="4" strokeLinecap="round" />
              <path d="m77 238 20-8 17 5-8 22-28 6-10-12 9-13Z" fill="#00B894" />
              <path d="m559 237 18-4 14 8 4 14-18 8-20-9 2-17Z" fill="#D8E8EF" />
              <path d="M105 222h35m380 0h27" stroke="#E6F7F2" strokeWidth="4" strokeLinecap="round" />
            </svg>
            <div className="art-label label-estimate"><span className="estimate-icon">≋</span><span><b>Know before we repair</b><small>Review your estimate first</small></span></div>
            <div className="art-pin"><BrandMark /></div>
          </div>
          <div className="search-wrap"><SearchForm /><p className="search-note"><span aria-hidden="true">♧</span> Browse services near you. No commitment to book.</p></div>
        </div>
      </section>

      <section className="service-section" id="services">
        <div className="section-heading"><div><p className="eyebrow">HOW CAN WE HELP?</p><h2>Help for the moments<br className="mobile-break" /> that matter.</h2></div><Link className="text-link" href="/services">Explore all services <span aria-hidden="true">→</span></Link></div>
        <div className="service-grid">{services.map((service, index) => <Link className={`service-card${index === services.length - 1 ? " service-more" : ""}`} href={`/find-mechanic?service=${encodeURIComponent(service.name)}`} key={service.name}><span className="service-icon" aria-hidden="true">{service.icon}</span><span>{service.name}</span><span className="service-arrow" aria-hidden="true">↗</span></Link>)}</div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-inner"><div className="section-heading how-heading"><div><p className="eyebrow">A LITTLE LESS STRESS</p><h2>From stuck to sorted<br />in a few simple steps.</h2></div><p className="how-intro">You stay in control at every step. No surprises, no guesswork—just the help you need.</p></div>
          <ol className="steps-grid">{steps.map(([number, title, description]) => <li className="step-card" key={number}><span className="step-number">{number}</span><span className="step-rule" /><h3>{title}</h3><p>{description}</p></li>)}</ol>
        </div>
      </section>

      <section className="trust-section">
        <div className="trust-inner"><div className="trust-copy"><p className="eyebrow">HELP YOU CAN FEEL GOOD ABOUT</p><h2>Good hands.<br /><span>Clear answers.</span></h2><p>When your vehicle lets you down, you deserve to know who’s coming, what it may cost, and what happens next.</p><Link className="button button-primary" href="/find-mechanic">Find your mechanic <span aria-hidden="true">→</span></Link></div><div className="benefit-list">{benefits.map(([icon, title, description]) => <article className="benefit" key={title}><span className="benefit-icon" aria-hidden="true">{icon}</span><div><h3>{title}</h3><p>{description}</p></div><span className="benefit-check" aria-hidden="true">✓</span></article>)}</div></div>
      </section>

      <section className="mechanic-cta"><div className="cta-mark"><BrandMark /></div><div><p className="eyebrow">FOR THE PEOPLE WHO KEEP US MOVING</p><h2>Are you a mechanic?</h2><p>Meet customers nearby and build your work on your terms.</p></div><Link className="button button-light" href="/mechanic/register">Join MECHNOW <span aria-hidden="true">→</span></Link></section>

      <footer className="site-footer"><div className="footer-main"><Link className="brand footer-brand" href="/"><BrandMark /><span>MECH<span className="brand-accent">NOW</span></span></Link><p>Help for the road ahead.</p><nav aria-label="Footer navigation"><Link href="/find-mechanic">Find a mechanic</Link><Link href="/services">Services</Link><Link href="/mechanic/register">For mechanics</Link><Link href="/login">Log in</Link></nav></div><div className="footer-bottom"><span>© {new Date().getFullYear()} MECHNOW</span><span>Built around trust, clarity, and getting you moving.</span></div></footer>
    </main>
  );
}
