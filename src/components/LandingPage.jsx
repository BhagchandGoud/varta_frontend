import { Link } from "react-router-dom";
import {
  FiArrowRight,
  FiCheck,
  FiCheckCircle,
  FiMessageCircle,
  FiMic,
  FiMoreHorizontal,
  FiPaperclip,
  FiSend,
  FiShield,
  FiUsers,
  FiZap,
} from "react-icons/fi";
import logo from "../assets/varta.logo.svg";
import "../css/landing.css";

const LandingPage = () => (
  <main className="landing-page">
    <header className="landing-header">
      <Link className="landing-brand" to="/" aria-label="Varta home">
        <img src={logo} alt="Varta" />
      </Link>
      <nav className="landing-nav" aria-label="Main navigation">
        <a href="#features">Features</a>
        <a href="#how-it-works">How it works</a>
      </nav>
      <div className="landing-header-actions">
        <Link className="landing-sign-in" to="/login">Log in</Link>
        <Link className="landing-button landing-button-small" to="/register">
          Get started <FiArrowRight aria-hidden="true" />
        </Link>
      </div>
    </header>

    <section className="landing-hero">
      <div className="landing-hero-copy">
        <div className="landing-eyebrow">
          <span className="landing-eyebrow-dot" />
          YOUR TEAM, IN SYNC
        </div>
        <h1>
          Good things
          <br />
          happen when
          <br />
          <span>we talk.</span>
        </h1>
        <p className="landing-hero-description">
          Meet Varta — the refreshingly simple place for your team to chat,
          share ideas, and get things moving.
        </p>
        <div className="landing-hero-actions">
          <Link className="landing-button" to="/register">
            Start a conversation <FiArrowRight aria-hidden="true" />
          </Link>
          <Link className="landing-text-link" to="/login">I already have an account</Link>
        </div>
        <div className="landing-social-proof">
          <div className="landing-avatar-stack" aria-hidden="true">
            <span className="landing-avatar landing-avatar-one">A</span>
            <span className="landing-avatar landing-avatar-two">M</span>
            <span className="landing-avatar landing-avatar-three">J</span>
            <span className="landing-avatar landing-avatar-four">S</span>
          </div>
          <p><strong>Better conversations.</strong><br />Happier teams.</p>
        </div>
      </div>

      <div className="landing-hero-art" aria-label="A preview of a team conversation in Varta">
        <div className="landing-orbit landing-orbit-one" />
        <div className="landing-orbit landing-orbit-two" />
        <div className="landing-spark landing-spark-one">✳</div>
        <div className="landing-spark landing-spark-two">✦</div>
        <div className="landing-chat-card">
          <div className="landing-chat-topbar">
            <div className="landing-chat-room">
              <span className="landing-room-icon"><FiUsers aria-hidden="true" /></span>
              <div>
                <strong>the-good-ideas</strong>
                <span>8 people · 3 online</span>
              </div>
            </div>
            <FiMoreHorizontal aria-hidden="true" />
          </div>
          <div className="landing-chat-body">
            <div className="landing-day-divider"><span>TODAY</span></div>
            <div className="landing-message">
              <span className="landing-message-avatar landing-message-avatar-pink">M</span>
              <div className="landing-message-content">
                <div className="landing-message-meta"><strong>Maya</strong><span>10:42 AM</span></div>
                <div className="landing-message-bubble">Quick thought for the launch 👀</div>
              </div>
            </div>
            <div className="landing-message">
              <span className="landing-message-avatar landing-message-avatar-blue">R</span>
              <div className="landing-message-content">
                <div className="landing-message-meta"><strong>Rohan</strong><span>10:43 AM</span></div>
                <div className="landing-message-bubble">I'm all ears! 🎧</div>
              </div>
            </div>
            <div className="landing-message landing-message-own">
              <div className="landing-message-content">
                <div className="landing-message-meta"><strong>You</strong><span>10:44 AM</span></div>
                <div className="landing-message-bubble">
                  What if we made it a team thing?
                  <span className="landing-message-reaction">💜 3</span>
                </div>
              </div>
              <span className="landing-message-avatar landing-message-avatar-violet">Y</span>
            </div>
            <div className="landing-typing"><span /><span /><span /> Maya is typing</div>
          </div>
          <div className="landing-chat-compose">
            <FiPaperclip aria-hidden="true" />
            <span>Message the team...</span>
            <FiMic aria-hidden="true" />
            <span className="landing-send-icon"><FiSend aria-hidden="true" /></span>
          </div>
        </div>
        <div className="landing-float-card landing-float-online">
          <span className="landing-online-check"><FiCheck aria-hidden="true" /></span>
          <div><strong>You're in sync</strong><span>And right on track</span></div>
        </div>
        <div className="landing-float-card landing-float-message">
          <span className="landing-float-message-icon"><FiMessageCircle aria-hidden="true" /></span>
          <div><strong>That’s a great idea!</strong><span>Just now · #the-good-ideas</span></div>
        </div>
      </div>
    </section>

    <section className="landing-feature-strip" id="features">
      <article className="landing-feature">
        <span className="landing-feature-icon landing-feature-icon-purple"><FiMessageCircle aria-hidden="true" /></span>
        <div><h2>Talk it out</h2><p>Keep every conversation flowing, all in one place.</p></div>
      </article>
      <article className="landing-feature">
        <span className="landing-feature-icon landing-feature-icon-yellow"><FiZap aria-hidden="true" /></span>
        <div><h2>Make it happen</h2><p>Move from “what if” to “what’s next” together.</p></div>
      </article>
      <article className="landing-feature">
        <span className="landing-feature-icon landing-feature-icon-green"><FiShield aria-hidden="true" /></span>
        <div><h2>Feel at home</h2><p>A calmer, simpler space for your whole team.</p></div>
      </article>
    </section>

    <section className="landing-bottom-cta" id="how-it-works">
      <div>
        <span className="landing-bottom-kicker"><FiCheckCircle aria-hidden="true" /> IT STARTS WITH A HELLO</span>
        <h2>Your people are one good conversation away.</h2>
      </div>
      <Link className="landing-button landing-button-light" to="/register">
        Find your flow <FiArrowRight aria-hidden="true" />
      </Link>
    </section>

    <footer className="landing-footer">
      <span>© {new Date().getFullYear()} Varta. Made for better conversations.</span>
      <div><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></div>
    </footer>
  </main>
);

export default LandingPage;
