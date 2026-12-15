import { useState, useEffect, useRef } from 'react';
import { animate } from 'animejs';
import { Youtube, Twitter, Instagram, Twitch, Music, MessageCircle, Music2 } from 'lucide-react';
import LoadingScreen from './components/LoadingScreen';
import P3Background from './components/P3Background';
import SocialLink from './components/SocialLink';
import Profile3D from './components/Profile3D';
import DonationMenu from './components/DonationMenu';
import MusicDock from './components/MusicDock';
import StatusPanel from './components/StatusPanel';
import cutinImg from './img/hakase-cutin.png';
import faceImg from './img/hakase-face.png';

const socialLinks = [
  { icon: Music2, label: 'TikTok', href: 'https://www.tiktok.com/@haskaseshiro0' },
  { icon: Youtube, label: 'YouTube', href: 'https://www.youtube.com/@ShironoHakase' },
  { icon: Twitch, label: 'Twitch', href: 'https://www.twitch.tv/hakaseshiro7' },
  { icon: Twitter, label: 'Twitter / X', href: 'https://x.com/HakaseShiro' },
  { icon: Instagram, label: 'Instagram', href: 'https://www.instagram.com/hakaseshiro/' },
  { icon: Music, label: 'Spotify', href: 'https://open.spotify.com/user/31wkz7xsm7ku4phsag67k5ynioje' },
  { icon: MessageCircle, label: 'Discord', href: 'https://discord.gg/wj52UEaqsV' },
];

const stats = [
  { label: 'DIGITAL CREATOR', value: 92 },
  { label: 'STREAMER', value: 85 },
  { label: 'TECH ENTHUSIAST', value: 90 },
  { label: 'HORROR FANATIC', value: 99 },
];

type Tab = 'about' | 'links' | 'support' | 'merch';

const menu: { id: Tab; label: string; desc: string; kicker: string; title: string }[] = [
  { id: 'about', label: 'ABOUT ME', desc: 'View Profile / Check Stats', kicker: 'PROFILE // 01', title: 'ABOUT ME' },
  { id: 'links', label: 'LINKS', desc: 'Connect / Social Links', kicker: 'CONNECT // 02', title: 'SOCIAL LINKS' },
  { id: 'support', label: 'SUPPORT', desc: 'Support the Creator', kicker: 'SUPPORT // 03', title: 'SUPPORT CREATOR' },
  { id: 'merch', label: 'MERCHANDISE', desc: 'Merch / Coming Soon', kicker: 'SHOP // 04', title: 'MERCHANDISE' },
];

// Last two letters get the red accent, like "ABO|UT" in the P3R menu
function MenuLabel({ text }: { text: string }) {
  if (text.length < 4) return <>{text}</>;
  return (
    <>
      {text.slice(0, -2)}
      <span className="accent">{text.slice(-2)}</span>
    </>
  );
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('about');
  const [hover, setHover] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);

  // Intro stagger once the login screen is gone
  useEffect(() => {
    if (loading) return;
    document.querySelectorAll<HTMLElement>('.p3-reveal').forEach((el, i) => {
      animate(el, { opacity: [0, 1], translateY: [40, 0], duration: 800, delay: 200 + i * 100, ease: 'outExpo' });
    });
  }, [loading]);

  // Tab change: slide in stage + fill stat bars
  useEffect(() => {
    if (loading) return;
    const stage = stageRef.current;
    if (stage) animate(stage, { opacity: [0, 1], translateX: [24, 0], duration: 450, ease: 'outExpo' });
    if (tab === 'about') {
      document.querySelectorAll<HTMLElement>('.p3-stat__fill').forEach((el, i) => {
        const target = el.dataset.value ?? '0';
        animate(el, { width: ['0%', `${target}%`], duration: 900, delay: 150 + i * 90, ease: 'outExpo' });
      });
    }
  }, [tab, loading]);

  const current = menu.find(m => m.id === tab)!;
  const hint = menu.find(m => m.id === hover) ?? current;

    // Arrow keys move focus through the menu (touch users just tap)
  const onNavKey = (e: React.KeyboardEvent) => {
    const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'];
    if (!keys.includes(e.key) || !navRef.current) return;
    e.preventDefault();
    const items = Array.from(navRef.current.querySelectorAll<HTMLButtonElement>('button'));
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
    items[(i + dir + items.length) % items.length]?.focus();
  };

  return (
    <>
    {loading ? (
      <LoadingScreen onComplete={() => setLoading(false)} />
    ) : (
    <div className="relative min-h-screen" style={{ overflowX: 'clip' }}>
      <P3Background />

      {/* Desktop-only decor (hidden under 1240px, see index.css) */}
      <div className="p3-watermark" aria-hidden="true">HAKASE</div>

      <div className="p3-wallet" aria-hidden="true">
        <div className="p3-wallet__main">HAKASE SHIRO</div>
        <div className="p3-wallet__sub">CREATOR // SYS.ACTIVE</div>
      </div>

      <aside className="p3-cutin" aria-hidden="true">
        <img src={cutinImg} alt="" />
      </aside>

      <div className="p3-hud" aria-hidden="true">
        <div className="p3-hud__avatar"><img src={faceImg} alt="" /></div>
        <div className="p3-hud__bars">
          <div className="p3-hud__name">HAKASE</div>
          <div className="p3-bar p3-bar--hp"><i style={{ width: '94%' }} /></div>
          <div className="p3-bar p3-bar--sp"><i style={{ width: '88%' }} /></div>
        </div>
      </div>

      <div className="p3-hint" aria-hidden="true">
        <div className="p3-hint__title">{hint.desc}</div>
        <div className="p3-hint__line">{'//'} COMMAND</div>
        <div className="p3-hint__keys">
          <span><span className="p3-key">↑↓</span>Select</span>
          <span><span className="p3-key">Enter</span>Confirm</span>
        </div>
      </div>

      <main className="p3-main">
        {/* Tilted P3R command menu (horizontal swipe tabs on mobile) */}
        <div className="p3-menu-wrap p3-reveal" style={{ opacity: 0 }}>
        <nav ref={navRef} className="p3-menu" aria-label="Main menu" onKeyDown={onNavKey}>
          {menu.map(m => (
            <button
              key={m.id}
              className={`p3-menu__item ${m.id === tab ? 'is-active' : ''}`}
              aria-current={m.id === tab ? 'page' : undefined}
              onClick={() => setTab(m.id)}
              onMouseEnter={() => setHover(m.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(m.id)}
              onBlur={() => setHover(null)}
            >
              <MenuLabel text={m.label} />
            </button>
          ))}
        </nav>
        </div>

        <section className="p3-stage p3-reveal" style={{ opacity: 0 }}>
          <div className="p3-stage-head">
            <div className="p3-kicker">{current.kicker}</div>
            <h1 className="p3-title">{current.title}</h1>
          </div>

          <div ref={stageRef}>
            {tab === 'about' && (
              <>
                <StatusPanel />
                <div className="p3-card">
                  <div className="p3-about">
                    <div>
                      <Profile3D imageUrl={faceImg} name="Hakase" />
                      <div style={{ height: 14 }} />
                    </div>
                    <div>
                      <div className="p3-subhead">HAKASE SHIRO</div>
                      <div className="p3-pill"><span>ROLE</span><span>Digital Creator</span></div>
                      <div className="p3-pill"><span>CLASS</span><span>Streamer / Tech / Horror</span></div>
                      <div style={{ height: 10 }} />
                      {stats.map(s => (
                        <div className="p3-stat" key={s.label}>
                          <div className="p3-stat__head"><span>{s.label}</span><span>{s.value}</span></div>
                          <div className="p3-stat__track">
                            <div className="p3-stat__fill" data-value={s.value} style={{ width: 0 }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p3-card">
                  <div className="p3-subhead">PROFILE</div>
                  <p className="p3-body">Digital creator / Streamer / Tech Enthusiast / Horror Fanatic</p>
                </div>
              </>
            )}

            {tab === 'links' && (
              <div className="p3-rows">
                {socialLinks.map((l, i) => (
                  <SocialLink key={l.label} icon={l.icon} label={l.label} href={l.href} delay={i * 70} />
                ))}
              </div>
            )}

            {tab === 'support' && (
              <>
                <DonationMenu />
                <p className="font-mono" style={{ marginTop: 18, fontSize: 12, color: 'var(--p3-cyan-bright)' }}>
                  {'>'} Every support fuels more content_
                </p>
              </>
            )}

            {tab === 'merch' && (
              <div className="p3-card">
                <div className="p3-soon">
                  <div className="p3-soon__big">COMING SOON</div>
                  <p className="p3-body" style={{ marginTop: 22 }}>Merchandise will be available soon. Stay tuned!</p>
                  <div className="p3-soon__grid" aria-hidden="true">
                    {[1, 2, 3].map(n => (
                      <div className="p3-soon__tile" key={n}>?<span className="p3-chip">LOCKED</span></div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <footer className="font-mono" style={{ marginTop: 36, fontSize: 11, color: 'rgba(166,242,255,.6)', textAlign: 'center' }}>
            Hakase.VER_2.0 <span style={{ color: 'var(--p3-red)' }}>|</span> {new Date().getFullYear()}
          </footer>
        </section>
      </main>

    </div>
    )}
    <MusicDock />
    </>
  );
}
