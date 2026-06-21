// Splash.tsx - Premium animated splash screen
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const slides = [
  {
    image: "/images/pajero-front.png",
    fallback: "/images/Fortuner-front.png",
    title: "Butuh Kendaraan?",
    subtitle: "Kami Siap Melayani Anda!",
    description: "Mulai dari berkendara singkat di dalam kota hingga perjalanan akhir pekan, kami menyediakan kendaraan yang sempurna untuk Anda."
  },
  {
    image: "/images/alpard-front.png",
    fallback: "/images/Alphard-11.png",
    title: "Kenyamanan Premium.",
    subtitle: "Armada mewah siap melayani",
    description: "Nikmati perjalanan bisnis atau keluarga dengan kenyamanan maksimal menggunakan kelas eksekutif kami."
  },
  {
    image: "/images/civic-front.png",
    fallback: "/images/Civic-2.png",
    title: "Performa & Gaya.",
    subtitle: "Tampil sporty di setiap sudut kota",
    description: "Pilihan mobil sport dan sedan modern untuk menunjang penampilan dan performa berkendara Anda."
  },
  {
    image: "/images/brio-front.png",
    fallback: "/images/Brio-10.png",
    title: "Efisien & Lincah.",
    subtitle: "Ideal untuk mobilitas kota padat",
    description: "Pilihan mobil city car yang gesit, hemat bahan bakar, dan sangat cocok untuk jalanan perkotaan."
  }
];


export function Splash() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<"enter" | "idle" | "exit">("enter");
  const [hasSeenSplash] = useState(() => localStorage.getItem("hasSeenSplash") === "true");
  const [activeSlide, setActiveSlide] = useState(0);

  // Swipe gesture support
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const minSwipeDistance = 50;

  useEffect(() => {
    if (hasSeenSplash) {
      navigate("/home", { replace: true });
      return;
    }

    // After entrance animation completes, switch to idle phase
    const idleTimer = setTimeout(() => setPhase("idle"), 2400);
    return () => clearTimeout(idleTimer);
  }, [hasSeenSplash, navigate]);

  useEffect(() => {
    if (phase === "exit") return;
    const slideTimer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(slideTimer);
  }, [phase]);

  const handleEnter = () => {
    if (phase === "exit") return;
    localStorage.setItem("hasSeenSplash", "true");
    setPhase("exit");
    setTimeout(() => navigate("/home"), 800);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    } else if (isRightSwipe) {
      setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length);
    }
  };

  const isExiting = phase === "exit";

  if (hasSeenSplash) {
    return <div style={{ background: "#060A14", minHeight: "100vh" }} />;
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        background: "#060A14", // Hitam kebiruan premium
        overflow: "hidden",
        userSelect: "none",
      }}
    >
      {/* ── PREMIUM BACKGROUND EFFECTS ── */}
      <div
        className={isExiting ? "bg-exit" : "bg-enter"}
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          zIndex: 0,
          background: "radial-gradient(circle at 50% 35%, rgba(30, 58, 138, 0.25) 0%, rgba(6, 10, 20, 1) 80%)",
        }}
      />

      {/* Floating abstract particles */}
      <div className="particles-container">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="particle"
            style={{
              left: `${10 + Math.random() * 80}%`,
              top: `${20 + Math.random() * 60}%`,
              animationDelay: `${Math.random() * 2}s`,
              animationDuration: `${3 + Math.random() * 3}s`
            }}
          />
        ))}
      </div>

      {/* Bottom overlay gradient to guarantee text and button readability */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "45%",
          background: "linear-gradient(to top, #060A14 0%, rgba(6, 10, 20, 0.95) 60%, rgba(6, 10, 20, 0) 100%)",
          pointerEvents: "none",
          zIndex: 1,
        }}
      />

      {/* ── LOGO BRANDING AT TOP ── */}
      <div
        style={{
          position: "absolute",
          top: "50px",
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "8px",
          zIndex: 10,
          animation: isExiting
            ? "fadeOutUp 0.6s cubic-bezier(0.5, 0, 0.2, 1) forwards"
            : "fadeInDown 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) both",
        }}
      >
        <div
          style={{
            width: "48px",
            height: "48px",
            background: "#ffffff",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 8px 20px rgba(0,0,0,0.4), 0 0 20px rgba(59, 130, 246, 0.2)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            padding: "8px",
            boxSizing: "border-box",
          }}
        >
          <img src="/logo.png" alt="Logo" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        </div>
        <span
          style={{
            fontSize: "13px",
            fontWeight: 800,
            color: "#ffffff",
            textTransform: "uppercase",
            letterSpacing: "3px",
            fontFamily: "'Inter', sans-serif",
            textShadow: "0 2px 10px rgba(0,0,0,0.5)",
          }}
        >
          Sewa Mobil Yuk
        </span>
      </div>

      {/* ── HORIZONTAL SLIDING CAROUSEL ── */}
      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        style={{
          display: "flex",
          width: `${slides.length * 100}%`,
          height: "100%",
          transform: `translateX(-${activeSlide * (100 / slides.length)}%)`,
          transition: "transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
          zIndex: 2,
        }}
      >
        {slides.map((slide, index) => {
          const isActive = index === activeSlide;
          return (
            <div
              key={index}
              style={{
                width: `${100 / slides.length}%`,
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                padding: "90px 24px 130px 24px",
                boxSizing: "border-box",
                position: "relative",
              }}
            >
              {/* Car Visual Area */}
              <div
                style={{
                  width: "100%",
                  height: "42vh",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  overflow: "visible",
                }}
              >
                {/* Glow background behind active car */}
                <div
                  style={{
                    position: "absolute",
                    width: "280px",
                    height: "280px",
                    background: "radial-gradient(circle, rgba(59, 130, 246, 0.18) 0%, transparent 70%)",
                    borderRadius: "50%",
                    zIndex: 0,
                    transform: isActive ? "scale(1)" : "scale(0.8)",
                    transition: "transform 1s ease",
                  }}
                />

                {/* Car Ground shadow */}
                <div
                  style={{
                    position: "absolute",
                    bottom: "15%",
                    width: "70%",
                    height: "20px",
                    background: "radial-gradient(ellipse at center, rgba(0,0,0,0.8) 0%, transparent 70%)",
                    opacity: isActive ? 0.7 : 0,
                    transition: "opacity 0.6s ease",
                    animation: isActive && !isExiting ? "shadowPulse 4s ease-in-out infinite" : "none",
                    zIndex: 0,
                  }}
                />

                <img
                  src={slide.image}
                  alt={slide.title}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = slide.fallback;
                  }}
                  style={{
                    width: "115%",
                    maxWidth: "500px",
                    objectFit: "contain",
                    filter: "drop-shadow(0 20px 30px rgba(0,0,0,0.6))",
                    zIndex: 1,
                    transform: isActive ? "translateY(0)" : "translateY(20px)",
                    transition: "transform 0.8s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.8s ease",
                    opacity: isActive ? 1 : 0.3,
                    animation: isActive
                      ? isExiting
                        ? "carExit 0.8s cubic-bezier(0.5, 0, 0.2, 1) forwards"
                        : "carFloat 4s ease-in-out 0.5s infinite"
                      : "none",
                  }}
                />
              </div>

              {/* Slide Text overlay directly on page bottom area */}
              <div
                style={{
                  width: "100%",
                  textAlign: "center",
                  zIndex: 2,
                  marginTop: "20px",
                  padding: "0 12px",
                  boxSizing: "border-box",
                  opacity: isActive ? 1 : 0,
                  transform: isActive ? "translateY(0)" : "translateY(10px)",
                  transition: "transform 0.6s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.6s ease",
                }}
              >
                <h1
                  style={{
                    margin: 0,
                    fontSize: "24px",
                    fontWeight: 800,
                    background: "linear-gradient(135deg, #ffffff 0%, #93c5fd 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    lineHeight: 1.2,
                    letterSpacing: "-0.5px",
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  {slide.title}
                </h1>
                <h2
                  style={{
                    margin: "5px 0 0",
                    fontSize: "16px",
                    fontWeight: 600,
                    color: "#3b82f6", // Brand Blue accent
                    lineHeight: 1.3,
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  {slide.subtitle}
                </h2>
                <p
                  style={{
                    margin: "8px 0 0",
                    fontSize: "12px",
                    color: "#94a3b8",
                    lineHeight: 1.4,
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  {slide.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── FIXED CAROUSEL INDICATORS ── */}
      <div
        style={{
          position: "absolute",
          bottom: "90px",
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          gap: "8px",
          zIndex: 10,
          animation: isExiting
            ? "fadeOutDown 0.6s cubic-bezier(0.5, 0, 0.2, 1) forwards"
            : "fadeInUp 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) 0.4s both",
        }}
      >
        {slides.map((_, index) => (
          <div
            key={index}
            onClick={() => setActiveSlide(index)}
            style={{
              width: index === activeSlide ? "32px" : "12px",
              height: "4px",
              background: index === activeSlide ? "#3b82f6" : "rgba(255, 255, 255, 0.2)",
              borderRadius: "2px",
              transition: "all 0.3s ease",
              cursor: "pointer",
            }}
          />
        ))}
      </div>

      {/* ── FIXED ACTION BUTTON ── */}
      <div
        style={{
          position: "absolute",
          bottom: "20px",
          left: "24px",
          right: "24px",
          zIndex: 10,
          animation: isExiting
            ? "fadeOutDown 0.6s cubic-bezier(0.5, 0, 0.2, 1) forwards"
            : "fadeInUp 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) 0.6s both",
        }}
      >
        <button
          onClick={handleEnter}
          disabled={isExiting}
          className="premium-btn"
          style={{
            position: "relative",
            width: "100%",
            padding: "16px",
            background: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
            color: "#ffffff",
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: "100px",
            fontWeight: 700,
            fontSize: "16px",
            cursor: "pointer",
            fontFamily: "'Inter', sans-serif",
            boxShadow: "0 10px 25px -5px rgba(59, 130, 246, 0.45), inset 0 2px 4px rgba(255,255,255,0.25)",
            overflow: "hidden",
            transition: "all 0.3s ease",
          }}
        >
          <span style={{ position: "relative", zIndex: 1, letterSpacing: "0.5px" }}>Mulai Sekarang</span>
          <div className="btn-glow" />
        </button>
      </div>

      {/* ── CSS STYLES FOR ANIMATIONS ── */}
      <style>{`
        /* Floating animations */
        @keyframes carFloat {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-10px); }
        }

        @keyframes shadowPulse {
          0%, 100% { transform: scale(1); opacity: 0.7; }
          50%      { transform: scale(0.85); opacity: 0.35; }
        }

        /* Exit Transitions */
        @keyframes carExit {
          0%   { opacity: 1; transform: scale(1) translateY(0); filter: blur(0); }
          100% { opacity: 0; transform: scale(1.6) translateY(-60px); filter: blur(6px); }
        }

        @keyframes fadeInDown {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes fadeOutUp {
          from { opacity: 1; transform: translateY(0); }
          to { opacity: 0; transform: translateY(-20px); }
        }

        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes fadeOutDown {
          from { opacity: 1; transform: translateY(0); }
          to { opacity: 0; transform: translateY(30px); }
        }

        /* Floating background dust/particles */
        .particles-container {
          position: absolute;
          inset: 0;
          overflow: hidden;
          pointer-events: none;
          z-index: 0;
        }

        .particle {
          position: absolute;
          width: 4px;
          height: 4px;
          background: rgba(147, 197, 253, 0.3);
          border-radius: 50%;
          box-shadow: 0 0 10px rgba(147, 197, 253, 0.7);
          animation: floatParticle 4s infinite linear;
          opacity: 0;
        }

        @keyframes floatParticle {
          0% { transform: translateY(100px) scale(0); opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { transform: translateY(-100px) scale(1.5); opacity: 0; }
        }

        /* Sweep glow effect for premium button */
        .premium-btn .btn-glow {
          position: absolute;
          top: 0;
          left: -100%;
          width: 50%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent);
          transform: skewX(-20deg);
          animation: sweepGlow 3s infinite;
        }

        @keyframes sweepGlow {
          0% { left: -100%; }
          20% { left: 200%; }
          100% { left: 200%; }
        }

        .premium-btn:active {
          transform: scale(0.97);
          box-shadow: 0 5px 15px -5px rgba(59, 130, 246, 0.4), inset 0 2px 4px rgba(255,255,255,0.2);
        }
      `}</style>
    </div>
  );
}

