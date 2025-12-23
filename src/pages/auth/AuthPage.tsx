import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { Mail, Lock, User, UserPlus, LogIn, Sparkles } from "lucide-react";
import { auth } from "../../services/auth";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Card } from "../../components/ui/card";

function useIntended() {
  const [sp] = useSearchParams();
  return sp.get("intended") || "/home";
}

function Login({ intended, onError }: { intended: string; onError: (m: string|null)=>void; }) {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault(); 
    onError(null);
    setIsLoading(true);
    const fd = new FormData(e.target as HTMLFormElement);
    const email = String(fd.get("email") || "");
    const password = String(fd.get("password") || "");
    try { 
      await auth.login(email, password); 
      navigate("/home", { replace: true }); 
    }
    catch (err:any){ 
      onError(err.message || "Login failed."); 
      setIsLoading(false);
    }
  }

  return (
    <motion.form
      onSubmit={onSubmit}
      aria-label="Login"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-4"
      style={{ gap: '16px' }}
    >
      <div style={{ marginBottom: '16px' }}>
        <Label htmlFor="email" className="text-cyan-300 text-sm font-medium mb-2 flex items-center gap-2">
          <Mail className="w-4 h-4 text-cyan-400/60" />
          Email
        </Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          className="w-full h-11 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:ring-cyan-500/50"
          style={{
            background: 'rgba(15, 23, 42, 0.5)',
            border: '1px solid rgba(51, 65, 85, 0.5)',
            paddingLeft: '12px',
            paddingRight: '12px',
          }}
          placeholder="your.email@example.com"
        />
      </div>

      <div style={{ marginBottom: '16px' }}>
        <Label htmlFor="password" className="text-cyan-300 text-sm font-medium mb-2 flex items-center gap-2">
          <Lock className="w-4 h-4 text-cyan-400/60" />
          Password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          minLength={6}
          required
          className="w-full h-11 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:ring-cyan-500/50"
          style={{
            background: 'rgba(15, 23, 42, 0.5)',
            border: '1px solid rgba(51, 65, 85, 0.5)',
            paddingLeft: '12px',
            paddingRight: '12px',
          }}
          placeholder="Minimum 6 characters"
        />
      </div>

      <Button
        type="submit"
        disabled={isLoading}
        className="w-full h-11 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-700 text-white text-sm font-semibold shadow-lg shadow-cyan-500/50 transition-all duration-300"
        style={{
          boxShadow: isLoading ? '0 0 20px rgba(6, 182, 212, 0.5)' : '0 0 30px rgba(6, 182, 212, 0.3)',
        }}
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <motion.div
              className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            Logging in...
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <LogIn className="w-5 h-5" />
            Login
          </span>
        )}
      </Button>
    </motion.form>
  );
}

function Register({ intended, onError }: { intended: string; onError: (m: string|null)=>void; }) {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault(); 
    onError(null);
    setIsLoading(true);
    const fd = new FormData(e.target as HTMLFormElement);
    const name = String(fd.get("name") || "");
    const email = String(fd.get("email") || "");
    const password = String(fd.get("password") || "");
    const confirm = String(fd.get("confirm") || "");
    if (password !== confirm) { 
      onError("Passwords do not match."); 
      setIsLoading(false);
      return; 
    }
    try { 
      await auth.register(name, email, password); 
      navigate("/home", { replace: true }); 
    }
    catch (err:any){ 
      onError(err.message || "Registration failed."); 
      setIsLoading(false);
    }
  }

  return (
    <motion.form
      onSubmit={onSubmit}
      aria-label="Register"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-4"
      style={{ gap: '16px' }}
    >
      <div style={{ marginBottom: '16px' }}>
        <Label htmlFor="name" className="text-cyan-300 text-sm font-medium mb-2 flex items-center gap-2">
          <User className="w-4 h-4 text-cyan-400/60" />
          Name
        </Label>
        <Input
          id="name"
          name="name"
          required
          className="w-full h-11 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:ring-cyan-500/50"
          style={{
            background: 'rgba(15, 23, 42, 0.5)',
            border: '1px solid rgba(51, 65, 85, 0.5)',
            paddingLeft: '12px',
            paddingRight: '12px',
          }}
          placeholder="Your name"
        />
      </div>

      <div style={{ marginBottom: '16px' }}>
        <Label htmlFor="email" className="text-cyan-300 text-sm font-medium mb-2 flex items-center gap-2">
          <Mail className="w-4 h-4 text-cyan-400/60" />
          Email
        </Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          className="w-full h-11 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:ring-cyan-500/50"
          style={{
            background: 'rgba(15, 23, 42, 0.5)',
            border: '1px solid rgba(51, 65, 85, 0.5)',
            paddingLeft: '12px',
            paddingRight: '12px',
          }}
          placeholder="your.email@example.com"
        />
      </div>

      <div style={{ marginBottom: '16px' }}>
        <Label htmlFor="password" className="text-cyan-300 text-sm font-medium mb-2 flex items-center gap-2">
          <Lock className="w-4 h-4 text-cyan-400/60" />
          Password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          minLength={6}
          required
          className="w-full h-11 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:ring-cyan-500/50"
          style={{
            background: 'rgba(15, 23, 42, 0.5)',
            border: '1px solid rgba(51, 65, 85, 0.5)',
            paddingLeft: '12px',
            paddingRight: '12px',
          }}
          placeholder="Minimum 6 characters"
        />
      </div>

      <div style={{ marginBottom: '16px' }}>
        <Label htmlFor="confirm" className="text-cyan-300 text-sm font-medium mb-2 flex items-center gap-2">
          <Lock className="w-4 h-4 text-cyan-400/60" />
          Confirm Password
        </Label>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          minLength={6}
          required
          className="w-full h-11 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:ring-cyan-500/50"
          style={{
            background: 'rgba(15, 23, 42, 0.5)',
            border: '1px solid rgba(51, 65, 85, 0.5)',
            paddingLeft: '12px',
            paddingRight: '12px',
          }}
          placeholder="Confirm your password"
        />
      </div>

      <Button
        type="submit"
        disabled={isLoading}
        className="w-full h-11 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-700 text-white text-sm font-semibold shadow-lg shadow-cyan-500/50 transition-all duration-300"
        style={{
          boxShadow: isLoading ? '0 0 20px rgba(6, 182, 212, 0.5)' : '0 0 30px rgba(6, 182, 212, 0.3)',
        }}
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <motion.div
              className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            Creating account...
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            Create Account
          </span>
        )}
      </Button>
    </motion.form>
  );
}

export default function AuthPage() {
  const [tab, setTab] = useState<"login"|"register">("login");
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const intended = useIntended();

  // Check if already logged in BEFORE rendering anything
  const [shouldRender, setShouldRender] = React.useState(false);
  
  useEffect(() => {
    // Immediate synchronous check
    const currentSession = auth.current();
    if (currentSession) {
      // Already logged in, redirect immediately without rendering
      navigate(intended, { replace: true });
      return;
    }
    
    // Not logged in, safe to render the auth page
    setShouldRender(true);
    
    // Clear any existing guest session
    if (typeof window !== 'undefined') {
      localStorage.removeItem('guest:session');
      localStorage.removeItem('guest:playerId');
    }
  }, [navigate, intended]);
  
  // Don't render anything until we've checked auth
  if (!shouldRender) {
    return null; // Return nothing to prevent any flash
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-purple-900 via-blue-900 to-cyan-900">
      {/* Enhanced animated gradient background */}
      <div className="absolute inset-0">
        {/* Animated light beams - more dynamic */}
        {Array.from({ length: 12 }).map((_, i) => (
          <motion.div
            key={`beam-${i}`}
            className="absolute w-1 h-full opacity-20"
            style={{
              background: 'linear-gradient(to bottom, transparent, #00FFFF, transparent)',
              left: `${5 + i * 8}%`,
              transformOrigin: 'top',
            }}
            animate={{
              opacity: [0.1, 0.4, 0.1],
              scaleY: [0.8, 1.3, 0.8],
            }}
            transition={{
              duration: 4 + i * 0.3,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: i * 0.15,
            }}
          />
        ))}

        {/* Enhanced floating particles */}
        {Array.from({ length: 30 }).map((_, i) => (
          <motion.div
            key={`particle-${i}`}
            className="absolute rounded-full"
            style={{
              width: `${2 + Math.random() * 3}px`,
              height: `${2 + Math.random() * 3}px`,
              background: ['#00FFFF', '#8B5CF6', '#EC4899'][Math.floor(Math.random() * 3)],
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              boxShadow: `0 0 ${4 + Math.random() * 4}px currentColor`,
            }}
            animate={{
              y: [0, -40, 0],
              x: [0, Math.random() * 20 - 10, 0],
              opacity: [0.2, 0.9, 0.2],
              scale: [1, 1.8, 1],
            }}
            transition={{
              duration: 4 + Math.random() * 3,
              repeat: Infinity,
              delay: Math.random() * 3,
              ease: 'easeInOut',
            }}
          />
        ))}

        {/* Animated grid pattern */}
        <div className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `
              linear-gradient(rgba(6, 182, 212, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(6, 182, 212, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
          }}
        />
      </div>

      {/* Enhanced background glow orbs */}
      <motion.div 
        className="absolute top-20 left-20 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
      <motion.div 
        className="absolute bottom-20 right-20 w-96 h-96 bg-purple-500/15 rounded-full blur-3xl"
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 1,
        }}
      />
      <motion.div 
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-pink-500/10 rounded-full blur-3xl"
        animate={{
          scale: [1, 1.1, 1],
          opacity: [0.2, 0.4, 0.2],
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 2,
        }}
      />

      {/* Content */}
      <div className="relative z-10 w-full h-screen flex items-center justify-center px-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="w-full"
          style={{ maxWidth: '520px', minWidth: '350px' }}
        >
          <Card className="relative overflow-hidden"
            style={{
              background: 'rgba(15, 23, 42, 0.7)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '2px solid rgba(6, 182, 212, 0.4)',
              borderRadius: '24px',
              boxShadow: `
                0 8px 32px rgba(0, 0, 0, 0.5),
                0 0 60px rgba(6, 182, 212, 0.2),
                inset 0 1px 0 rgba(255, 255, 255, 0.15),
                0 0 0 1px rgba(139, 92, 246, 0.2)
              `,
              padding: '48px',
            }}
          >
            {/* Enhanced glowing border effect */}
            <motion.div 
              className="absolute inset-0 rounded-lg opacity-60 pointer-events-none"
              style={{
                background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.4), rgba(139, 92, 246, 0.3), rgba(236, 72, 153, 0.2))',
                filter: 'blur(2px)',
              }}
              animate={{
                opacity: [0.4, 0.7, 0.4],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
            {/* Content wrapper with relative positioning */}
            <div className="relative z-10">
            {/* Enhanced Logo/Title */}
            <div className="text-center mb-10">
              <motion.div
                className="inline-flex items-center gap-3 mb-3"
                animate={{
                  scale: [1, 1.08, 1],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                }}
              >
                <motion.div
                  animate={{
                    rotate: [0, 360],
                    scale: [1, 1.1, 1],
                  }}
                  transition={{
                    rotate: { duration: 20, repeat: Infinity, ease: 'linear' },
                    scale: { duration: 3, repeat: Infinity },
                  }}
                >
                  <Sparkles className="w-8 h-8 text-cyan-400" style={{ filter: 'drop-shadow(0 0 12px rgba(6, 182, 212, 1))' }} />
                </motion.div>
                <motion.h1
                  className="text-[32px] font-black bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent leading-tight tracking-tight"
                  style={{
                    textShadow: '0 0 40px rgba(0, 255, 255, 0.3)',
                    letterSpacing: '-0.5px',
                  }}
                  animate={{
                    textShadow: [
                      '0 0 40px rgba(0, 255, 255, 0.3)',
                      '0 0 70px rgba(178, 108, 255, 0.5)',
                      '0 0 50px rgba(236, 72, 153, 0.4)',
                      '0 0 40px rgba(0, 255, 255, 0.3)',
                    ],
                  }}
                  transition={{ duration: 4, repeat: Infinity }}
                >
                  LUMIQ
                </motion.h1>
              </motion.div>
              <motion.p
                className="text-slate-200 text-base font-medium mb-4"
                animate={{
                  opacity: [0.8, 1, 0.8],
                }}
                transition={{ duration: 2.5, repeat: Infinity }}
              >
                Master the Science of Light
              </motion.p>
              <motion.div
                className="mx-auto h-[3px] bg-gradient-to-r from-transparent via-cyan-400 via-purple-400 to-transparent rounded-full"
                style={{ width: '80px' }}
                animate={{
                  boxShadow: [
                    '0 0 10px rgba(0, 255, 255, 0.6)',
                    '0 0 20px rgba(139, 92, 246, 0.8)',
                    '0 0 10px rgba(0, 255, 255, 0.6)',
                  ],
                  width: ['60px', '100px', '60px'],
                }}
                transition={{ duration: 3, repeat: Infinity }}
              />
            </div>

            {/* Enhanced Tab switcher */}
            <div className="flex gap-3 mb-8 p-1.5 rounded-xl" style={{ background: 'rgba(30, 41, 59, 0.6)', border: '1px solid rgba(51, 65, 85, 0.3)' }}>
              <button
                onClick={() => { setTab("login"); setError(null); }}
                className={`flex-1 py-3 px-4 rounded-lg text-sm font-semibold transition-all duration-300 relative overflow-hidden ${
                  tab === "login"
                    ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/50"
                    : "text-slate-400 hover:text-white hover:bg-slate-700/30"
                }`}
              >
                {tab === "login" && (
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    animate={{
                      x: ['-100%', '100%'],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                  />
                )}
                <span className="relative z-10">Login</span>
              </button>
              <button
                onClick={() => { setTab("register"); setError(null); }}
                className={`flex-1 py-3 px-4 rounded-lg text-sm font-semibold transition-all duration-300 relative overflow-hidden ${
                  tab === "register"
                    ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/50"
                    : "text-slate-400 hover:text-white hover:bg-slate-700/30"
                }`}
              >
                {tab === "register" && (
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    animate={{
                      x: ['-100%', '100%'],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                  />
                )}
                <span className="relative z-10">Register</span>
              </button>
            </div>

            {/* Form */}
            <AnimatePresence mode="wait">
              {tab === "login" ? (
                React.createElement(Login, { key: "login", intended, onError: setError })
              ) : (
                React.createElement(Register, { key: "register", intended, onError: setError })
              )}
            </AnimatePresence>

            {/* Enhanced Error message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  role="alert"
                  className="mt-4 p-4 bg-red-500/20 border-2 border-red-500/60 rounded-xl text-red-200 text-sm font-medium backdrop-blur-sm"
                  style={{ 
                    marginBottom: '16px',
                    boxShadow: '0 4px 20px rgba(239, 68, 68, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-red-400 rounded-full animate-pulse" />
                    {error}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}